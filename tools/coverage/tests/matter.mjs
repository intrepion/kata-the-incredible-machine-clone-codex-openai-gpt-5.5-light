export const physicsFixture={beforeStep:null};
const bounds=points=>({min:{x:Math.min(...points.map(p=>p.x)),y:Math.min(...points.map(p=>p.y))},max:{x:Math.max(...points.map(p=>p.x)),y:Math.max(...points.map(p=>p.y))}});
const make=(shape,position,dimensions,opts)=>{
 const [w,h]=shape==='circle'?[dimensions[0]*2,dimensions[0]*2]:dimensions;
 const vertices=[{x:position.x-w/2,y:position.y-h/2},{x:position.x+w/2,y:position.y+h/2}];
 return {shape,position,dimensions,vertices,bounds:bounds(vertices),velocity:{x:0,y:0},angularVelocity:0,...opts};
};
export default {
 Engine:{create:()=>({gravity:{},world:[],steps:[]}),update:(engine,delta)=>{engine.steps.push(delta);physicsFixture.beforeStep?.(engine);}},
 Body:{applyForce:(body,pos,force)=>{body.lastForce=force},setVelocity:(body,velocity)=>{body.velocity=velocity}},
 Bounds:{create:bounds},Composite:{allBodies:world=>world,add:(world,body)=>world.push(body)},
 Bodies:{rectangle:(x,y,w,h,opts)=>make('rectangle',{x,y},[w,h],opts),circle:(x,y,r,opts)=>make('circle',{x,y},[r],opts)},
};
