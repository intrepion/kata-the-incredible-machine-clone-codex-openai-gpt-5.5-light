import test from "node:test";
import assert from "node:assert/strict";
import {getLevel,levels} from "../../../src/levels.ts";
test("every launch campaign fixture has one in-bounds ball and basket with unique level/object IDs",()=>{
 assert.equal(new Set(levels.map(level=>level.id)).size,5);
 for(const level of levels){
   assert.equal(getLevel(level.id),level);
   const objects=[...level.fixedObjects,...level.fixtureParts];
   assert.equal(new Set(objects.map(o=>o.id)).size,objects.length);
   const start=level.fixtureParts.filter(x=>x.kind==="ball"),goal=level.fixtureParts.filter(x=>x.kind==="basket");
   assert.deepEqual(start.map(x=>x.id),[level.ballPartId]);
   assert.deepEqual(goal.map(x=>x.id),[level.goalPartId]);
   for(const o of [...start,...goal]) assert.ok(o.position.x>0&&o.position.y>0&&o.position.x<level.board.width&&o.position.y<level.board.height);
   assert.ok(level.timeoutMs>0);
 }
 assert.throws(()=>getLevel("no-such-level"),/Unknown level: no-such-level/);
});
test("toolbox introduces each late mechanic only on its authored level",()=>{
 const expected=[{ramp:1},{ramp:1,block:1},{ramp:1,bumper:1},{ramp:1,fan:1},{ramp:1,conveyor:1,button:1}];
 assert.deepEqual(levels.map(l=>l.toolbox),expected);
});
