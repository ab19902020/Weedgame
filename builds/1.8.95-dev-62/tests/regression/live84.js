{
 const check=(x,t)=>{if(!x)throw Error(t)}
 const fs=disk73
 const bytes=fs.readFileSync("assets/www/characters/cal.glb")
 const asset=await new os().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),"")
 const clocks=new Pace62;clocks.headroom=.2
 const inv=1/60
 let ratio=2,draws=0
 const game={people:{rigs:{load(){},templates:new Map([["cal",asset]])}},padActive:false,thermalGov:clocks,
 input:{pressed:new Set,keys:new Set,takeLook(){}},renderer:{getPixelRatio:()=>ratio,setPixelRatio:x=>ratio=x,render(s,c){draws++;s.updateMatrixWorld();c.updateMatrixWorld()}}}
 const pace=new DHt(game),start=ratio
 for(let i=0;i<120;i++)pace.tick(inv*1000)
 check(pace.label==="60 FPS","real FPS 60")
 // 1.8.95: a warm phone changes nothing, the game has no heat limiter any more
 clocks.headroom=.99;clocks.cool=.99;clocks.update(5)
 for(let i=0;i<600;i++)pace.tick(1000/60)
 check(pace.label==="60 FPS"&&ratio>=start&&clocks.pacing.limit===60&&clocks.trim===1,"no heat limit "+[pace.label,ratio,start,clocks.pacing.limit,clocks.trim])
 for(let i=0;i<90;i++)pace.tick(50)
 check(pace.label==="20 FPS","no false heat")
 pace.close();check(ratio===2,"resolution restore")
 console.log('PASS measured 60, no heat limit, measured 20, free roam resolution')
 const scene=ZHt(game)
 for(let i=0;i<120&&!game.xiData.parts;i++)await new Promise(r=>setTimeout(r,20))
 const parts=game.xiData.parts
 check(parts.length===16,"all tiers")
 for(const p of parts){
  check(!p.index.some(i=>i>=p.n)&&!p.joint.some(i=>i>=54),"bounds")
  for(let k=0;k<p.n;k++){
   let s=0;for(let h=0;h<4;h++)s+=p.weight[4*k+h]
   check(Math.abs(s-1)<.00001,"normal weight")
  }
 }
 for(let i=0;i<22;i++){
  const sizes=[]
  for(let tier=0;tier<=3;tier++){
   const geo=xiShape(parts,i,i===9,tier)
   sizes.push(geo.index.count/3)
   for(const att of Object.values(geo.attributes))check(att.array.every(Number.isFinite),"bad geo")
  }
  check(sizes.every((n,j)=>j===0||sizes[j-1]>=n),"level order")
 }
 console.log("PASS 88 squad builds, 16 meshes, joints, normalised weights, triangles, UVs")
 let seed=902;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const m=new IHt("team",0,2,()=>{})
 const career=book28.season84={year:1,div:1,club:4,results:[],goals:0};m.fixture84=fixture84(career);m.side=m.fixture84.side;check(fc26Stats(m).includes(m.fixture84.clubs[0][0]),"report");console.log("Club match",m.fixture84.clubs.map(c=>c[1]))
 const input={x:.92,y:.29}
 const labels=Array.from({length:14},()=>dummy82());labels[0].parentElement=dummy82()
 const app=game.stadium=Object.assign(Object.create(oht.prototype),{G:game,world:scene,active:true,m,axis26:()=>input,labels,pace:new DHt(game),view:0,nextRadar:0,acc:0,pad26:{},ctrlWrap:{},radar:make82(228,154).getContext("2d"),audio:{minute43(){}},until:0})
 const snap=new PitchFrame82(m),p=m.players[0]
 p.x=3;p.face=Math.PI-.1;snap.save();p.x+=.22;p.face=-Math.PI+.1
 const q=snap.view(.5).players[0]
 check(Math.abs(q.x-3.11)<1e-7&&Math.abs(Math.cos(q.face)+1)<1e-6&&p.x===3.22,"interpolation wrap")
 p.x=33;check(snap.view(.33).players[0].x===33,"teleport")
 m.reset(0)
 let elapsed=0
 for(let i=0;i<720;i++){
  const dt=[1/120,1/60,1/30,.05,.014][i%5]
  elapsed+=dt
  game._renderMs=dt*1000
  if(i%90===0){app.view=(i/90)%4;game.padActive=!game.padActive}
  if(i===105||i===270||i===455)m.restart(0,7,-33.75,"Throw in",null)
  if(i===170||i===350||i===540)m.command("pass",1,-.7)
  input.x=Math.cos(i*.015);input.y=Math.sin(i*.015)
  app.frame(dt)
  const scr=app.screen82.screen
  check(scr!==m&&scr.b!==m.b&&(!m.owner||scr.owner===scr.players[m.owner.id]),"presentation alias")
  check(Number.isFinite(scr.b.x+scr.b.y+scr.b.z+scene.camera.fov),"bad ball/camera")
  const seen=[]
  scene.scene.traverseVisible(o=>{
   if(o.isInstancedMesh)check(o.count<=o.instanceMatrix.count,'overflow')
   if(o.isSkinnedMesh){
    seen.push(o)
    if(i%7===0)check(o.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),"finite skeleton")
   }
  })
  check(seen.length>0,"rendered rigs")
  if(i===30&&globalThis.capture82){
   fs.writeFileSync('kit82.png',seen[0].material.map.image.toBuffer('image/png'))
   scene.scene.traverseVisible(o=>{const img=o.material?.map?.image;if(img?.height===1344)fs.writeFileSync('field82.png',img.toBuffer('image/png'))})
  }
 }
 check(draws===720&&Math.abs(elapsed-m.age)<.02,"time step "+m.age+" "+elapsed)
 const old=m.age
 app.paused=true
 for(let i=0;i<120;i++)app.frame(inv)
 check(draws===721&&old===m.age,"paused redraw")
 app.paused=false;app.frame(inv)
 check(draws===722&&old<m.age,"resume")
 console.log("PASS 720 uneven frames, touch and controller HUD, 4 cameras, ball, assistant flags, pose, interpolation, clock, pause, resume")
}
