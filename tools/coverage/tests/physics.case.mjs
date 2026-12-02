import test from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../../../src/levels.ts';
import {createPhysicsWorld,stepWorld} from '../../../src/physics.ts';
test('world construction maps fixtures and each placeable part to the expected physics properties',()=>{
 const level=getLevel('level-1');
 const kinds=['ramp','bumper','fan','conveyor','button','gate'];
 const parts=kinds.map((kind,i)=>({id:kind,kind,position:{x:50+i,y:60},angle:0.3}));
 const world=createPhysicsWorld(level,parts), get=id=>world.bodiesById.get(id);
 assert.equal(world.engine.gravity.y,1);
 assert.deepEqual(world.engine.world.map(o=>o.label),[...level.fixedObjects,...level.fixtureParts,...parts].map(o=>o.id));
 for(const f of level.fixedObjects){const b=get(f.id);assert.equal(b.isStatic,true);assert.deepEqual(b.dimensions,[f.size.width,f.size.height]);assert.equal(b.angle,f.angle??0);}
 const ball=get(level.ballPartId),basket=get(level.goalPartId);
 assert.equal(ball.shape,'circle');assert.equal(ball.restitution,0.55);assert.equal(basket.isStatic,true);assert.equal(basket.isSensor,true);
 assert.equal(get('ramp').angle,0.3);assert.equal(get('ramp').friction,0.01);assert.equal(get('bumper').restitution,1.4);
 assert.equal(get('fan').isSensor,true);assert.equal(get('conveyor').friction,0.01);assert.equal(get('button').isSensor,true);assert.equal(get('gate').angle,0.3);
 for(const part of parts)assert.deepEqual(get(part.id).position,part.position);
 stepWorld(world,1000/60);stepWorld(world,12);
 assert.deepEqual(world.engine.steps,[1000/60,12]);
});
