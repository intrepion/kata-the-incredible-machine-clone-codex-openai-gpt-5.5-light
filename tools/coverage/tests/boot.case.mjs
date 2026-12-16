import test from 'node:test';
import assert from 'node:assert/strict';
import {ClockworkGame} from '../../../src/ui/game.ts';

test('a missing host or 2D context produces an actionable startup error',async()=>{
 globalThis.document={querySelector:()=>null,createElement:()=>({getContext:()=>null})};
 await assert.rejects(import('../../../src/main.ts'),/Missing #app host/);
 assert.throws(()=>new ClockworkGame({}),/Canvas 2D context is unavailable/);
});
