{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const g={scene:{add(){}},tiles:{ground:()=>0,bodyClear:()=>true},people:{constructor:Es},peds:{list:[]},hud:{toast(){}},brothers:{me:{x:0,z:0,y:0,vehicle:{}}}}
 const run=g.outbreak=new sD(g)
 Object.assign(run,{stage:3,time:0,seq:0,sfx(){},swarm35:false,watch29:false})
 const roles=new Set,wear=new Set,looks=new Set,skins=new Set
 for(let i=0;i<180;i++){
  let a=run.spawn(g.brothers.me,i===179)
  roles.add(a.strain68);wear.add(a.ward68);skins.add(a.look.skin)
  looks.add([a.look.skin,a.look.style,a.look.top,a.look.legs,a.look.face].join('/'))
 }
 check(roles.size===10&&wear.size===16&&skins.size===12&&looks.size>150,'variety '+[roles.size,wear.size,skins.size,looks.size])
 const pack={}
 for(let key of cX)pack[key]={array:new Float32Array(4*180)}
 for(let frame=0;frame<180;frame++){
  run.time+=1/60
  for(let [i,a] of g.peds.list.entries()){
   let d=Math.hypot(a.x,a.z)
   run.step(a,1/60,g.brothers.me,d)
   rF(pack,i,a)
   check(Number.isFinite(a.x+a.z+a.phase+a.y+a.heading),'movement')
   check((pack.iExt.array[4*i+2]>>13)===a.strain68,'strain flags')
  }
  for(let k of cX)check(pack[k].array.every(Number.isFinite),'finite '+k)
 }
 let a=g.peds.list[1];a.stun=.34;let phase=a.phase;run.step(a,.016,g.brothers.me,5);check(a.phase===phase,'stun')
 a.stun=0;g.tiles.bodyClear=()=>false;run.step(a,.016,g.brothers.me,5);check(a.phase===phase&&a.gaitSpeed===0,'blocked')
 const human={look:Es.randomLook(),x:0,y:0,z:0,heading:0,phase:0}
 rF(pack,0,human);check(pack.iExt.array[2]<256,'civilian mask')
 console.log('PASS 32400 horde updates, 180 spawns, '+roles.size+' profiles, '+wear.size+' outfits, '+skins.size+' skin shades, '+looks.size+' combinations, blocked gait and civilian mask')
 let material=bft();check(material.colorNode&&material.positionNode,'human material')
 console.log('PASS human shader node creation')
 let scene=new bl(),s=new FN(scene),camera=new Xn()
 const v={model:'sports',player:true,def:Os.sports,x:10,y:45,z:-4,heading:0,cache61:{heights:[45,45.2,44.8,45.05]},touch61:[0,0,0,0]}
 const def={d:v.def,wb:v.def.wb,W:v.def.W},ph={vx:0,vz:0,slip:0,thr:0,spin45:0}
 const emit=(count,wet=0)=>{ph.nextSmoke68=0;let n=s.si;s.track(v,def,ph,wet);check((s.si-n+160)%160===count,'puff count '+[count,s.si,n]);s.update(.016,[1,0],camera)}
 emit(0);ph.vx=19;emit(0);ph.vx=0;ph.thr=1;ph.spin45=1;emit(2)
 check(s.smoke.count===2&&s.smoke.visible&&s.live68[3]>.05,'visible')
 check(s.sPos[0]<v.x&&s.sPos[4]<v.x&&Math.abs(s.sPos[1]-44.935)<.05&&s.sPos[2]>v.z&&s.sPos[6]<v.z,'contact')
 v._air=true;emit(0);v._air=false;v.lostW=4;emit(1);v.lostW=0;v.custom={smoke:1};emit(2)
 let c=(s.si-1)*4;check(Math.abs(s.sCol[c]-.76)>.001||Math.abs(s.sCol[c+2]-.81)>.001,'paint')
 ph.spin45=0;ph.hb=true;ph.vx=10;emit(2);ph.hb=false;ph.vz=2.6;emit(2);ph.vz=3;emit(4);ph.vz=0;ph.brk=1;emit(4)
 emit(4,.9);check(s.sCol[(s.si-1)*4+2]>.78,'wet spray')
 ph.soft=true;emit(4);check(s.sCol[(s.si-1)*4+2]<.3,'dirt')
 for(let i=0;i<300;i++)emit(4)
 check(s.smoke.count<=160&&s.smoke.instanceMatrix.array.every(Number.isFinite)&&s.live68.every(Number.isFinite),'bounds')
 for(let i=0;i<160;i++)s.update(1/60,[0,0],camera)
 check(!s.smoke.visible&&!s.smoke.count,'expiry')
 console.log('PASS wheel positions, burnout, coast, handbrake, drift, braking, lost wheel, airborne, colour, rain, dirt, 160 instance limit and fade')
}
