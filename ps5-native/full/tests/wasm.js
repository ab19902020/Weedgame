// Physics and mesh decoding: TEST=wasm.js ../county '' 5
(async()=>{
 const ok=(n,v)=>print((v?'pass ':'FAIL ')+n),m=await import('./rapier.js'),R=m.default||m;await R.init()
 const w=new R.World({x:0,y:-9.81,z:0});w.timestep=1/60;w.createCollider(R.ColliderDesc.cuboid(10,.1,10))
 const L=[];for(let i=0;i<200;i++){const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(i%10-5,3+i*.1,(i/10|0)%10-5));w.createCollider(R.ColliderDesc.cuboid(.25,.25,.25),b);L.push(b)}
 const t=clock();for(let i=0;i<240;i++)w.step();const ms=(clock()-t)/240
 ok('200 boxes at rest, '+ms.toFixed(2)+' ms a step',L.every(b=>{const y=b.translation().y;return y>-.5&&y<3||b.translation().y<-1})&&L.filter(b=>b.translation().y>.3).length>150)
 const hit=w.castRay(new R.Ray({x:9,y:5,z:9},{x:0,y:-1,z:0}),20,true);ok('ray '+hit?.timeOfImpact,Math.abs(hit.timeOfImpact-4.9)<.01)
 w.free();let caught='';try{w.step()}catch(e){caught=String(e)}ok('errors reach the script: '+caught,caught)
})().catch(e=>print('FAIL '+e+e.stack))
