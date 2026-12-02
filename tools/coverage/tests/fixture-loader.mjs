import {registerHooks} from 'node:module';
const module=(path)=>new URL(path,import.meta.url).href;
const physics=new Set(['../../../src/physics.ts','../../../src/ui/game.ts'].map(module));
registerHooks({resolve(spec,ctx,next){
 if(spec==='matter-js'&&physics.has(ctx.parentURL))return next(module('./matter.mjs'),ctx);
 if(spec==='./styles.css'&&ctx.parentURL===module('../../../src/main.ts'))return next(module('./css.mjs'),ctx);
 return next(spec,ctx);
}});
