import test from 'node:test';
import assert from 'node:assert/strict';
import {physicsFixture} from './matter.mjs';
import {getLevel} from '../../../src/levels.ts';
import {ClockworkGame} from '../../../src/ui/game.ts';
class Element {
 constructor(tag){this.tag=tag}
 children=[];handlers={};dataset={};hidden=false;
 append(...children){this.children.push(...children)}
 set innerHTML(html){this.html=html;this.children=[]}
 addEventListener(t,f){this.handlers[t]=f}
 fire(t,event={}){event.preventDefault=()=>event.prevented=true;this.handlers[t](event);return event}
 getContext(){return Object.fromEntries('clearRect fillRect strokeRect beginPath moveTo lineTo closePath fill stroke'.split(' ').map(n=>[n,()=>{}]))}
 getBoundingClientRect(){return {left:10,top:20,width:480,height:270}}
}
const root=new Element('div'), win=new Element('window'), frames=new Map(), saves=new Map();
let id=0;
Object.assign(win,{matchMedia:()=>({matches:true}),localStorage:{getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)},requestAnimationFrame:f=>{frames.set(++id,f);return id},cancelAnimationFrame:n=>frames.delete(n)});
Object.assign(globalThis,{window:win,document:{querySelector:s=>s==='#app'?root:null,createElement:t=>new Element(t)}});
test('entry wires pointer placement, keyboard editing, level selection and run/reset into the visible editor',async()=>{
 await import('../../../src/main.ts');
 const [header,list,objective,tools,hint,canvas,status]=root.children, game=win.clockworkMischiefTest;
 const [start,reset]=header.children[1].children;
 const pointer=(x,y)=>canvas.fire('pointerdown',{clientX:10+x/2,clientY:20+y/2});
 const key=(key,code)=>win.fire('keydown',{key,code});
 const placed=()=>game.snapshot().placedParts.find(p=>p.id==='ramp-1');
 assert.equal(status.textContent,'Build mode ready.'); assert.equal(list.children.length,5);assert.equal(objective.textContent,'Get the ball into the basket.');
 assert.equal(hint.hidden,true);key('H');assert.equal(hint.hidden,false);
 tools.children[0].fire('click');pointer(480,220);assert.deepEqual(placed().position,{x:480,y:220});
 pointer(480,220);assert.equal(status.textContent,'ramp selected.');
 const initial=placed().angle;
 key(']');assert.equal(placed().angle,initial*2);key('[');assert.equal(placed().angle,initial);
 pointer(300,110);assert.equal(status.textContent,'Blocked placement.');assert.deepEqual(placed().position,{x:480,y:220});
 start.fire('click');assert.equal(game.snapshot().mode,'run');assert.ok(start.disabled);assert.equal(frames.size,1);
 key('Delete');pointer(700,220);assert.ok(placed());assert.equal(game.snapshot().mode,'run');
 const stop=key(' ','Space');assert.ok(stop.prevented);assert.equal(game.snapshot().mode,'build');assert.equal(frames.size,0);
 list.children[1].fire('click');assert.equal(game.snapshot().levelId,'level-2');assert.equal(placed(),undefined);
 list.children[0].fire('click');assert.deepEqual(placed().position,{x:480,y:220});
 pointer(480,220);key('Backspace');assert.equal(placed(),undefined);assert.equal(status.textContent,'Part removed.');
 reset.fire('click');assert.equal(status.textContent,'Build mode ready.');
 assert.equal(Object.values(JSON.parse([...saves.values()][0]).solutions).flat().length,0);
});
test('landing at the goal completes once; leaving the board fails and keeps the saved build',()=>{
 const game=win.clockworkMischiefTest, level=getLevel('level-1'), status=root.children.at(-1);
 const persisted=()=>JSON.parse([...saves.values()][0]);
 const toolList=root.children[1];
 const ramp={id:'ramp-outcome',kind:'ramp',position:{x:480,y:240},angle:.2};
 game.loadLevel(level.id);game.placePart(ramp);
 let result=game.start();assert.equal(result.outcome,'running');assert.equal(frames.size,1);
 const frame=()=>{const [n,f]=frames.entries().next().value;frames.delete(n);f();};
 const ball=world=>world.find(body=>body.label===level.ballPartId);
 try {
  physicsFixture.beforeStep=({world})=>{ball(world).position.x=-61};
  frame();
  assert.equal(game.snapshot().outcome,'soft-failure');assert.match(status.textContent,/Reset and revise/);assert.equal(frames.size,0);
  assert.deepEqual(persisted().solutions[level.id],[ramp]);
  game.reset();assert.equal(game.snapshot().outcome,'idle');
  physicsFixture.beforeStep=({world})=>Object.assign(ball(world).position,world.find(body=>body.label===level.goalPartId).position);
  result=game.start();assert.equal(result.outcome,'success');assert.equal(status.textContent,'Success!');assert.equal(frames.size,0);
  assert.deepEqual(persisted().completedLevels,[level.id]);assert.match(toolList.children[0].textContent,/✓/);
  assert.equal(game.start().outcome,'success');assert.deepEqual(persisted().completedLevels,[level.id]);
 } finally {physicsFixture.beforeStep=null;game.reset();}
});
test('fan only pushes in its stream; conveyor waits for the button and reset clears it',()=>{
 const game=win.clockworkMischiefTest;
 const part=(kind,x,y)=>({id:kind,kind,position:{x,y},angle:0});
 const frame=()=>{const [n,f]=frames.entries().next().value;frames.delete(n);f();};
 let tracked;
 const at=(level,x,y,vx=0)=>{
  physicsFixture.beforeStep=({world})=>{
   tracked=world.find(b=>b.label===level.ballPartId);
   Object.assign(tracked,{position:{x,y},velocity:{x:vx,y:2},lastForce:undefined});
  };
 };
 try{
  let level=getLevel('level-4');game.loadLevel(level.id);assert.ok(game.placePart(part('fan',430,270)).placedParts.some(p=>p.id==='fan'));
  at(level,360,270);game.start();assert.equal(tracked.lastForce,undefined);
  at(level,730,270);frame();assert.equal(tracked.lastForce,undefined);
  at(level,500,390);frame();assert.equal(tracked.lastForce,undefined);
  at(level,510,275);frame();assert.deepEqual(tracked.lastForce,{x:.008,y:-.00035});
  level=getLevel('level-5');game.loadLevel(level.id);
  assert.ok(game.placePart(part('button',300,260)).placedParts.some(p=>p.id==='button'));
  assert.ok(game.placePart(part('conveyor',620,300)).placedParts.some(p=>p.id==='conveyor'));
  at(level,620,300);game.start();assert.deepEqual(tracked.velocity,{x:0,y:2});
  at(level,300,320);frame();
  at(level,620,300);frame();assert.deepEqual(tracked.velocity,{x:0,y:2});
  at(level,300,260);frame();
  at(level,620,300,-1);frame();assert.deepEqual(tracked.velocity,{x:6,y:2});
  at(level,620,300,8);frame();assert.deepEqual(tracked.velocity,{x:8,y:2});
  at(level,800,300,3);frame();assert.deepEqual(tracked.velocity,{x:3,y:2});
  game.reset();at(level,620,300);game.start();assert.deepEqual(tracked.velocity,{x:0,y:2});
 }finally{physicsFixture.beforeStep=null;game.reset();}
});

test('placing, replacing and rejecting pieces respects geometry, stock and run state',()=>{
 const game=win.clockworkMischiefTest, tools=root.children[3], status=root.children.at(-1);
 const piece=(id,kind,x,y)=>({id,kind,position:{x,y},angle:0});
 game.loadLevel('level-2');
 const ramp=piece('vertical-check','ramp',480,220);
 const actual=()=>game.snapshot().placedParts.find(p=>p.id===ramp.id);
 assert.ok(game.placePart(ramp).placedParts.some(p=>p.id===ramp.id));
 const replacement={...ramp,position:{x:520,y:220}};
 game.placePart(replacement);
 assert.deepEqual(actual(),replacement);
 game.placePart(piece('extra','ramp',720,195));
 assert.match(status.textContent,/No ramp parts left/);
 game.placePart(piece('overlap','block',520,220));
 assert.equal(status.textContent,'Blocked placement.');
 assert.ok(!game.snapshot().placedParts.some(p=>p.id==='overlap'));
 game.placePart(piece('unavailable','bumper',700,200));
 assert.match(status.textContent,/No bumper parts left/);
 const fixed=getLevel('level-2').fixedObjects[0];
 game.placePart(piece('fixedOverlap','block',fixed.position.x,fixed.position.y));
 assert.equal(status.textContent,'Blocked placement.');
 game.start();
 game.placePart(piece('duringRun','block',720,170));
 assert.ok(!game.snapshot().placedParts.some(p=>p.id==='duringRun'));
 win.fire('keydown',{key:'r'});
 assert.equal(game.snapshot().outcome,'idle');
 tools.children.at(-3).fire('click');assert.equal(actual().angle,-Math.PI/12);
 tools.children.at(-2).fire('click');assert.equal(actual().angle,0);
 tools.children.at(-1).fire('click');assert.equal(actual(),undefined);
 tools.children.at(-3).fire('click');assert.equal(status.textContent,'Part removed.');
 game.loadLevel('level-3'); // Valid bounded round part has different placement bounds.
 assert.ok(game.placePart(piece('bumper-check','bumper',540,240)).placedParts.some(p=>p.id==='bumper-check'));
});

test('a stationary machine soft-fails and preserves its arrangement',()=>{
 const game=win.clockworkMischiefTest, level=getLevel('level-1');
 game.loadLevel(level.id);
 const priorRamp=game.snapshot().placedParts.find(part=>part.kind==='ramp');
 const part={id:priorRamp?.id??'settled-build',kind:'ramp',position:{x:520,y:270},angle:.2};
 game.placePart(part);
 const frame=()=>{const [n,f]=frames.entries().next().value;frames.delete(n);f();};
 try {
  physicsFixture.beforeStep=({world})=>{
   const ball=world.find(x=>x.label===level.ballPartId);
   Object.assign(ball,{position:{x:300,y:135},velocity:{x:0,y:0},angularVelocity:0});
  };
  win.fire('keydown',{key:' ',code:'Space'});
  for(let i=0;i<415 && game.snapshot().outcome==='running';i++)frame();
  assert.equal(game.snapshot().outcome,'soft-failure');
  assert.equal(frames.size,0);
  assert.deepEqual(game.snapshot().placedParts.find(p=>p.id===part.id),part);
 }finally{physicsFixture.beforeStep=null;game.reset();}
});

test('startup recovers from a broken save and reports an empty prior world',()=>{
 const storageKey='clockwork-mischief-state-v1';
 const previous=saves.get(storageKey);
 try {
  saves.set(storageKey,'{broken');
  const newRoot=new Element('div');
  const restored=new ClockworkGame(newRoot);
  assert.deepEqual(restored.snapshot().bodyPositions,{});
  restored.mount();
  assert.equal(restored.snapshot().levelId,'level-1');
  assert.deepEqual(restored.snapshot().completedLevels,[]);
  assert.equal(newRoot.children.at(-1).textContent,'Build mode ready.');
 } finally {
  if(previous===undefined)saves.delete(storageKey);
  else saves.set(storageKey,previous);
 }
});
