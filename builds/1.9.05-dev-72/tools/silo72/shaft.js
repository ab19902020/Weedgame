// ---- the round shaft: one sixth of a level is worked out and set down six times on every level ----
const R7=SILO.wellRadius,O7=SILO.deckOuter,H7=SILO.levelHeight,C7=SILO.stairColumn,S7=SILO.stairRadius,GAP7=Math.asin((SILO.landingHalf+.02)/R7);
function sectorParts(k,d){// d: 2 near, 1 middle, 0 far
 const seg=d>1?24:d?12:6,P=TAU/12,gapR=2.05/O7;
 k.arc('concrete',R7,O7,.42,-.42,-P,P*2,seg);if(d)k.arc('darkConcrete',R7-.08,R7+.5,.72,-.67,-P,P*2,seg);
 if(d){for(const[a,b]of[[-P,-gapR],[gapR,P]])k.arc('darkConcrete',O7-.2,O7+.2,3.35,0,a,b-a,d>1?8:4)}else k.arc('darkConcrete',O7-.2,O7,3.35,0,-P,P*2,6);
 k.arc('concrete',O7-.3,O7+.3,H7-3.35,3.35,-P,P*2,seg);
 for(const a of[-.28,0,.28]){const r=O7-.36,c=Math.cos(a),s=Math.sin(a),ry=Math.PI/2-a;k.box('window',c*(r-.1),6.7,s*(r-.1),2.3,1.65,.04,ry);if(d){k.box('darkMetal',c*r,6.7,s*r,2.6,1.9,.13,ry);k.box('metal',c*(r-.15),6.7,s*(r-.15),.05,1.75,.08,ry)}if(d>1){k.portal('concrete',c*(r-.16),5.75,s*(r-.16),2.46,1.9,.14,ry,.31,.10);k.box('metal',c*(r-.15),7.1,s*(r-.15),2.3,.04,.06,ry)}}
 if(d)for(const y of d>1?[3.42,3.60,8.77,8.95]:[3.5,8.86])k.arc('darkConcrete',O7-.37,O7-.30,d>1?.055:.2,y,-P,P*2,seg);
 for(let i=0;i<4;i++){const a=((i+1)/5-.5)*TAU/6,r=O7-1,x=Math.cos(a)*r,z=Math.sin(a)*r;if(d>1){k.cylinder('concrete',x,H7/2,z,.68,H7);k.cylinder('darkConcrete',x,1.18,z,.71,.24);k.cylinder('lamp',x,1.6,z,.72,.59);for(const y of[1.27,1.94])k.torus('darkMetal',x,y,z,.75,.044,Math.PI/2);for(let c=0;c<10;c++){const q=c*TAU/10;k.beam('darkMetal',[x+Math.cos(q)*.725,1.3,z+Math.sin(q)*.725],[x+Math.cos(q)*.725,1.9,z+Math.sin(q)*.725],.018)}for(const y of[3.4,8.8])k.torus('darkConcrete',x,y,z,.72,.045,Math.PI/2);for(let f=0;f<12;f++){const q=f*TAU/12;for(const[y,h]of[[.61,1.05],[5.33,6.64]])k.beam('darkConcrete',[x+Math.cos(q)*.666,y-h/2,z+Math.sin(q)*.666],[x+Math.cos(q)*.666,y+h/2,z+Math.sin(q)*.666],.018)}for(const y of[.12,9.84])k.cylinder('concrete',x,y,z,.73,.2)}
  else{const g=cylRaw(d?10:6,d?3:1);k.mesh(g,'concrete',x,H7/2,z,.68,H7,.68,0,0,0,[.68,H7]);k.mesh(cylRaw(d?10:6),'lamp',x,1.6,z,.72,.59,.72,0,0,0,[.72,.59])}
  const la=a+.045;if(d)fixture(k,Math.cos(la)*(O7-.9),3.15,Math.sin(la)*(O7-.9),1.1,false,i===0);else k.box('lamp',Math.cos(la)*(O7-.9),3.1,Math.sin(la)*(O7-.9),1.1,.05,.14)}}
const NEWELS7=(k,d)=>{for(let b=1;b<=3;b++)for(const s of[-1,1]){const p=landingPoint(b,NEWEL.x,s*NEWEL.z);if(d>1)buildNewel(k,p.cx,p.cz,H7);else if(d)buildNewel(k,p.cx,p.cz,H7,{slats:8,rings:false});else k.mesh(cylRaw(6),'concrete',p.cx,H7/2,p.cz,.24,H7,.24,0,0,0,[.24,H7])}};
function landingParts(k,d){const n=d>1?112:d?48:28,path=Array.from({length:n+1},(_,i)=>{const a=GAP7+(TAU-GAP7*2)*i/n;return[Math.cos(a)*(R7+.04),0,Math.sin(a)*(R7+.04)]});
 if(d)sweepParapet(k,path,d>1?6:3);else k.arc('concrete',R7-.09,R7+.17,1.12,0,GAP7,TAU-GAP7*2,28);
 k.box('concrete',(terminalStart+R7+.3)/2,-.2,0,R7+.3-terminalStart,.4,(SILO.landingHalf+.16)*2);for(const s of[-1,1])sweepParapet(k,straightPath(BRIDGE_GUARD_START,NEWEL.x,s*guardZ),d>1?6:3);
 if(d){k.box('darkConcrete',(S7+R7)/2,-.85,0,R7-S7,.85,1.1);if(d>1)for(let x=S7+.5;x<R7;x+=1.4)k.box('yellow',x,.012,-1.56,.65,.025,.08)}}
function coreParts(k,d){k.mesh(cylRaw(d>1?32:d?18:10,d?5:1),'concrete',0,H7/2,0,C7,H7,C7,0,0,0,[C7,H7]);for(let j=0;j<8;j++){const a=j*TAU/8;for(const e of d>1?[-.06,0,.06]:[0])k.box('darkMetal',Math.cos(a+e)*(C7+.018),H7/2,Math.sin(a+e)*(C7+.018),d>1?.12:.4,H7-.5,.04,Math.PI/2-a-e);if(j%2===0)for(const y of[2.7,7.1]){const x=Math.cos(a)*(C7+.19),z=Math.sin(a)*(C7+.19);if(d>1){k.cylinder('metal',Math.cos(a)*(C7+.17),y,Math.sin(a)*(C7+.17),.19,1.95);k.cylinder('lamp',x,y,z,.17,1.72);k.sphere('lamp',x,y+.87,z,.17);k.sphere('lamp',x,y-.87,z,.17);for(const q of[-.47,.47])k.torus('darkMetal',x,y+q,z,.185,.025,Math.PI/2)}else k.mesh(cylRaw(6),'lamp',x,y,z,.18,1.9,.18,0,0,0,[.18,1.9])}}}
function flightParts(k,d){if(d>1)buildStairFlight(k,{quality:6,density:40});else buildStairFlight(k,{steps:d?36:24,quality:3,density:d?12:6})}
// the lamps every part of the shaft sees: collars, wall lamps and the lights on the spine, three levels of them
function shaftLamps(cx=0){const L=[],w=[1,.906,.735],cw=[.83,.95,.98];for(const l of[-1,0,1]){const y=l*H7;PYLON_ANGLES.forEach((a,j)=>{L.push({p:[Math.cos(a)*(O7-1),y+1.6,Math.sin(a)*(O7-1)],c:w.map(v=>v*10)});const b=a+.045,c=j%4===0?cw:w;L.push({p:[Math.cos(b)*(O7-.9),y+2.95,Math.sin(b)*(O7-.9)],c:c.map(v=>v*6.5)})});for(let j=0;j<4;j++)for(const h of[2.7,7.1]){const a=j*TAU/4+cx;L.push({p:[Math.cos(a)*(C7+.55),y+h,Math.sin(a)*(C7+.55)],c:w.map(v=>v*11)})}}return L}
const AMB7=[.15,.137,.113];
// ---- where you can walk in the shaft: known by numbers, not by boxes ----
const ang7=a=>{a%=TAU;return a<0?a+TAU:a},rel7=a=>{a=ang7(a);return a>Math.PI?a-TAU:a};
const flightY=(l,a)=>{// height of the flight that starts at the landing of level l, at angle a
 const q=ang7(a-landingAngle(l));return q>STAIR_SWEEP?null:levelY(l)+stairStepY(Math.min(SILO.stairSteps-1,Math.floor(q/STAIR_SWEEP*SILO.stairSteps)))};
class Walk7{
 constructor(place){this.w=place;this.lo=1;this.hi=SILO.levels}
 // the nearest point you may stand on; x,z from the middle of the shaft, y height, r half your width
 shaft(x,z,y,r,o){let best=1e9,bx=x,bz=z,by=y;const R=Math.hypot(x,z)||1e-6,A=Math.atan2(z,x),put=(px,pz,py)=>{const d=(px-x)**2+(pz-z)**2+(py-y)**2*.35;if(d<best){best=d;bx=px;bz=pz;by=py}};
  for(let l=Math.max(1,levelAt(y)-1),e=Math.min(SILO.levels,levelAt(y)+1);l<=e;l++){const Y=levelY(l),up=Math.abs(y-Y);
   if(up<1.5){// the gallery
    const q=Math.max(R7+.17+r,Math.min(O7-.2-r,R));put(x/R*q,z/R*q,Y);
    // the bridge
    const a=landingAngle(l),c=Math.cos(a),s=Math.sin(a),u=x*c+z*s,v=-x*s+z*c,w=SILO.landingHalf-r,uu=Math.max(C7+r*.6,Math.min(R7+1.3,u)),vv=Math.max(-w,Math.min(w,v)),h=Math.hypot(uu,vv),f=h<C7+r?(C7+r)/h:1;put((uu*c-vv*s)*f,(uu*s+vv*c)*f,Y);
    // doorways that stand open
    if(R>O7-2.4)for(let j=0;j<6;j++){const D=this.w.door(l,j);if(!D||D.amount<.55)continue;const da=j*TAU/6,dc=Math.cos(da),ds=Math.sin(da),t=x*dc+z*ds-O7,n=-x*ds+z*dc,m=1.95-r,tt=Math.max(-1.4,Math.min(1.2,t)),nn=Math.max(-m,Math.min(m,n));put((tt+O7)*dc-nn*ds,(tt+O7)*ds+nn*dc,Y)}}
   if(l>1){// the flight up from this level
    const a=landingAngle(l),q=rel7(A-a-STAIR_SWEEP/2),h=STAIR_SWEEP/2-.02,qq=Math.max(-h,Math.min(h,q)),fy=flightY(l,qq+a+STAIR_SWEEP/2);if(fy!=null&&Math.abs(fy-y)<1.5){const m=Math.max(C7+r,Math.min(railRadius-.16-r,R)),b=qq+a+STAIR_SWEEP/2;put(Math.cos(b)*m,Math.sin(b)*m,fy)}}}
  o.x=bx;o.z=bz;o.y=by;
  // the columns
  const l=levelAt(by-.01+.5);if(Math.hypot(bx,bz)>R7-1.5){const a=Math.atan2(bz,bx);for(const p of PYLON_ANGLES)if(Math.abs(rel7(a-p))<.12)this.col(o,Math.cos(p)*(O7-1),Math.sin(p)*(O7-1),.70+r);for(let b=1;b<=3;b++)for(const s of[-1,1]){const p=landingPoint(b,NEWEL.x,s*NEWEL.z);this.col(o,p.cx,p.cz,.25+r)}}return o}
 col(o,x,z,r){const dx=o.x-x,dz=o.z-z,d=Math.hypot(dx,dz);if(d<r&&d>1e-5){o.x=x+dx/d*r;o.z=z+dz/d*r}}
}
// ---- one place under the ground: the shaft, the rooms, the way up ----
class Deep72{
 constructor(look,o={}){this.look=look;this.o=o;this.root=new THREE.Group;this.root.matrixAutoUpdate=false;this.sets=[];this.levels=new Map;this.rooms=[];this.jobs=[];this.level=1;this.ready=false;this.low=look.low;this.keep=o.keep||(look.low?4:look.high?9:6);this.walk=new Walk7(this);this.feed=o.feed||null;this.p={x:0,y:0,z:0};this.lampList=[];this.t=0;this.progress=0;this.where={k:'shaft'}}
 mesh(buf,mat){const m=new at(buf.geo(),mat);m.matrixAutoUpdate=false;m.frustumCulled=true;return m}
 *bake(fn,mk,o){const k=new Kit;fn(k);const g=k.group();return yield*bakery(g,mk,{slice:this.slice||4,...o})}
 slice=5;
 *start(){// the shaft
  yield*(function*(l){const p=l.load();let d=false,er=null;p.then(()=>d=true,e=>{er=e;d=true});while(!d)yield;if(er)throw er})(this.look);
  const occ=new Shaft7(PYLON_ANGLES),mk=()=>new Lit7(shaftLamps(),{amb:AMB7,occ,floor:0}),opt={noLamps:true,step:1.6},add=(name,buf,n,turn)=>{const m=new we(buf.geo(),this.look.solid,n);m.frustumCulled=false;m.matrixAutoUpdate=false;m.instanceMatrix.setUsage(ve);m.count=0;m.name=name;this.root.add(m);this.sets.push(m);this[name]=m};
  const N=SILO.levels,steps=[['near',2,k=>sectorParts(k,2),18],['nearL',2,k=>landingParts(k,2),3],['nearN',2,k=>{NEWELS7(k,2);coreParts(k,2)},3],['nearF',2,k=>flightParts(k,2),4],['mid',1,k=>sectorParts(k,1),6*10],['midL',1,k=>landingParts(k,1),10],['midN',1,k=>{NEWELS7(k,1);coreParts(k,1)},10],['midF',1,k=>flightParts(k,1),10],['far',0,k=>sectorParts(k,0),6*N],['farL',0,k=>landingParts(k,0),N],['farN',0,k=>{NEWELS7(k,0);coreParts(k,0)},N],['farF',0,k=>flightParts(k,0),N]];
  let i=0;for(const[n,,f,c]of steps){const b=yield*this.bake(f,mk,opt);add(n,b.solid,c);this.progress=++i/(steps.length+3);yield}
  // the lid on top and the bottom of the well
  const cap=yield*this.bake(k=>{k.cylinder('darkConcrete',0,H7+.33,0,O7+1,.65);for(let i=0;i<12;i++){const a=i*TAU/12;k.beam('concrete',[Math.cos(a)*C7,H7-.6,Math.sin(a)*C7],[Math.cos(a)*O7,H7-.6,Math.sin(a)*O7],.35)}},mk,opt);this.cap=this.mesh(cap.solid,this.look.solid);this.root.add(this.cap);
  const pit=yield*this.bake(k=>{k.arc('rock',0,R7+.3,.4,-6.4,0,TAU,48);k.arc('darkConcrete',R7-.1,R7+.4,6,-6.2,0,TAU,48);k.cylinder('concrete',0,-3.2,0,C7,6.4)},()=>new Lit7([{p:[8,-3,5],c:[1,.35,.2]},{p:[-9,-3,-4],c:[1,.35,.2]}],{amb:[.03,.026,.02],occ:{blocked:()=>0,near:()=>1}}),opt);this.pit=this.mesh(pit.solid,this.look.solid);this.pit.matrix.makeTranslation(0,levelY(N),0);this.root.add(this.pit);
  // both ends of the stairs are closed by a last piece of parapet
  for(const s of[1,-1]){const b=yield*this.bake(k=>buildTerminalLanding(k,s),mk,opt),m=this.mesh(b.solid,this.look.solid),l=s>0?1:N;m.matrix.makeRotationY(-landingAngle(l)).setPosition(0,levelY(l),0);this.root.add(m)}
  // doors: one leaf for the left, one for the right, set down where they are needed
  for(const s of[-1,1]){const b=yield*this.bake(k=>{k.box('green',-s*.975,1.6,0,1.95,3.2,.12);k.box('darkMetal',-s*.975,2.15,-.075,1.25,.85,.04);k.box('window',-s*.975,2.15,-.105,1.1,.7,.02);k.box('brass',-s*1.7,1.35,-.12,.065,.34,.07);k.box('darkMetal',-s*.975,2.15,.075,1.25,.85,.04);k.box('window',-s*.975,2.15,.105,1.1,.7,.02);k.box('brass',-s*1.7,1.35,.12,.065,.34,.07);for(let z=0;z<5;z++)k.box('metal',-s*.975,.38+z*.11,-.08,1.45,.03,.025);for(const x of[.12,1.83])for(const y of[.2,1.05,3])k.cylinder('metal',-s*x,y,-.07,.03,.03,Math.PI/2)},()=>new Lit7([{p:[-2.2,3,-2.4],c:[3,2.7,2.2]},{p:[2.2,3,-2.4],c:[3,2.7,2.2]},{p:[0,4.6,3],c:[4,3.6,3]}],{amb:[.12,.11,.09],occ:{blocked:()=>0,near:()=>1}}),opt);add(s<0?'leafL':'leafR',b.solid,6*3)}
  const sr=yield*this.bake(k=>{k.portal('concrete',0,.01,0,3.9,3.2,.48,0,.34,.18);k.portal('metal',0,.02,-.27,3.85,3.16,.045,0,.32,.045)},()=>new Lit7([{p:[-2.4,3,-2.4],c:[3.4,3,2.5]},{p:[2.4,3,-2.4],c:[3.4,3,2.5]},{p:[0,4.4,3],c:[4,3.6,3]}],{amb:[.1,.09,.08],occ:{blocked:()=>0,near:()=>1}}),opt);add('frame7',sr.solid,6*3);
  this.lampsShaft=shaftLamps().filter(l=>l.p[1]>=0&&l.p[1]<H7);this.setLevel(this.level,true);this.progress=1;this.ready=true}
 // which levels are drawn how
 setLevel(l,force){if(l===this.level&&!force)return;this.level=l;const N=SILO.levels,M=new THREE.Matrix4,Y=new THREE.Vector3(0,1,0),near=[],mid=[],far=[],g=this.low?1:1;for(let i=1;i<=N;i++){const d=Math.abs(i-l);(d<=g?near:d<=(this.low?3:5)?mid:far).push(i)}
  const put=(m,L,six,turn,skip)=>{let n=0;for(const i of L){if(skip&&skip(i))continue;for(let j=0;j<(six?6:1);j++){M.makeRotationY(six?-j*TAU/6:turn?-landingAngle(i):0).setPosition(0,levelY(i),0);m.setMatrixAt(n++,M)}}m.count=n;m.instanceMatrix.needsUpdate=true};
  for(const[k,L]of[['near',near],['mid',mid],['far',far]]){put(this[k],L,true);put(this[k+'L'],L,false,true);put(this[k+'N'],L,false,false)}
  // flights belong to the level they start from
  const nf=[],mf=[],ff=[];for(let i=2;i<=N;i++){const d=Math.min(Math.abs(i-l),Math.abs(i-1-l));(i===l||i===l+1||i===l-1||i===l+2?nf:d<=(this.low?3:5)?mf:ff).push(i)}put(this.nearF,nf,false,true);put(this.midF,mf.slice(0,10),false,true);put(this.farF,ff.concat(mf.slice(10)),false,true);
  this.cap.visible=l<9;this.pit.visible=l>N-9;this.want()}
 lv(l){let e=this.levels.get(l);if(!e){e={l,doors:Array.from({length:6},(_,w)=>({w,l,amount:0,want:OPEN7.has(roomType(l,w))?1:0,room:null,type:roomType(l,w)})),used:0};this.levels.set(l,e)}return e}
 door(l,w){if(l<1||l>SILO.levels)return null;return this.lv(l).doors[w]}
 want(){const l=this.level;for(const i of[l,l-1,l+1])if(i>=1&&i<=SILO.levels&&!this.lv(i).plates&&!this.lv(i).busy){this.lv(i).busy=true;this.jobs.push({k:'plates',l:i,run:this.plates(i)})}}
 *plates(l){// numbers beside the doors, names above them
  const root=new THREE.Group,occ=new Shaft7(PYLON_ANGLES);for(let w=0;w<6;w++){const a=w*TAU/6,b=a+3.3/O7,n=TYPE_NAMES[roomType(l,w)];curvedWallSign(root,null,String(l).padStart(2,'0'),b,2.15,O7-.2,1.8,1.25,{background:'#34453b'});curvedWallSign(root,null,n,a,3.72,O7-.3,4.6,.55)}
  const p=landingPoint(l,13,-(SILO.landingHalf+.09+SIGN_DEPTH/2));addSign(root,'LEVEL '+String(l).padStart(2,'0'),[p.cx,.44,p.cz],2.4,.42,Math.PI-landingAngle(l));const q=landingPoint(l,13,SILO.landingHalf+.09+SIGN_DEPTH/2);addSign(root,'LEVEL '+String(l).padStart(2,'0'),[q.cx,.44,q.cz],2.4,.42,-landingAngle(l));
  {const k=new Kit;liftGate(k,l,root);root.add(k.group())}
  const b=yield*bakery(root,()=>new Lit7(shaftLamps(),{amb:AMB7,occ}),{noLamps:true}),s=this.look.sheet(),r=printFaces(s,b.faces);yield;const e=this.lv(l),g=new THREE.Group;g.matrixAutoUpdate=false;g.matrix.makeTranslation(0,levelY(l),0);g.add(this.mesh(b.solid,this.look.solid),this.mesh(facesGeo(b.faces,r,b.lit),s.m));e.plates=g;e.sheet=s;e.busy=false;this.root.add(g);
  for(const[i,o]of this.levels)if(Math.abs(i-this.level)>2&&o.plates){this.root.remove(o.plates);o.plates.traverse(m=>m.geometry?.dispose());o.plates=null;o.sheet.busy=false}}
 *room(l,w){const type=roomType(l,w),a=w*TAU/6,top=l===1&&w===0,g=top?buildTopFloor(MATS7):type==='bazaar'?buildBazaar(MATS7):buildRoom(MATS7,type,l,w,{}),u=g.userData;yield;if(top)rampParts(g,u);this.o.dress?.(g,u,l,w,type);yield;
  const scr=u.outsideScreen?screenLight(u.outsideScreen):null,b=yield*bakery(g,(L,B)=>new Lit7(L,{amb:type==='generator'||type==='mechanical'?[.10,.09,.07]:[.17,.16,.135],occ:new Grid7(B[0],B[2],B[3],B[5],top?.3:.2),floor:0,scr:top?topLight(u):scr}),{slice:this.slice});
  const r={l,w,type,top,u,g:new THREE.Group,lamps:b.lamps,at:this.t,cos:Math.cos(a),sin:Math.sin(a),live:[]};r.g.matrixAutoUpdate=false;r.g.matrix.makeRotationY(Math.PI/2-a).setPosition(r.cos*O7,levelY(l),r.sin*O7);
  r.g.add(this.mesh(b.solid,this.look.solid));if(b.glass.k)r.g.add(this.mesh(b.glass,this.look.pane));yield;if(b.faces.length){const s=r.sheet=this.look.sheet(),R=printFaces(s,b.faces);yield;r.g.add(this.mesh(facesGeo(b.faces,R,b.lit),s.m))}
  for(const s of b.screens){if(!this.feed)break;const m=new at(s.g,this.look.screen(this.feed,s.g.boundingSphere?.radius>6||s.g.attributes.position.count>400));m.matrixAutoUpdate=false;m.matrix.copy(s.m);m.renderOrder=1;r.g.add(m);(r.screens||=[]).push(m)}
  for(const v of b.live){const q=yield*bakery(v.g,()=>shift7(b.lit,v.m),{noLamps:true}),m=this.mesh(q.solid,this.look.solid);m.matrix.copy(v.m);m.userData={o:v.g,home:v.m.clone(),key:v.g.userData.live};v.g.userData.mesh=m;r.g.add(m);r.live.push(m)}
  yield;r.g.updateMatrixWorld?.(true);this.o.built?.(r);this.rooms.push(r);this.lv(l).doors[w].room=r;this.root.add(r.g);r.g.updateMatrixWorld(true);this.trim();return r}
 *passage(l){const types=Array.from({length:6},(_,w)=>roomType(l,w)),g=buildPassages(MATS7,l,types),b=yield*bakery(g,(L,B)=>new Lit7(L,{amb:[.05,.046,.04],occ:{blocked:()=>0,near:()=>1},floor:0}),{slice:this.slice}),e=this.lv(l),m=new THREE.Group;m.matrixAutoUpdate=false;m.matrix.makeTranslation(0,levelY(l),0);m.add(this.mesh(b.solid,this.look.solid));if(b.faces.length){const s=e.psheet=this.look.sheet();m.add(this.mesh(facesGeo(b.faces,printFaces(s,b.faces),b.lit),s.m))}e.pass=m;e.plamps=b.lamps;this.root.add(m);m.updateMatrixWorld(true);
  for(const[i,o]of this.levels)if(i!==l&&o.pass){this.root.remove(o.pass);o.pass.traverse(m=>m.geometry?.dispose());if(o.psheet)o.psheet.busy=false;o.pass=o.psheet=null}}
 drop(r){this.root.remove(r.g);r.g.traverse(m=>m.geometry?.dispose());if(r.sheet)r.sheet.busy=false;const d=this.lv(r.l).doors[r.w];d.room=null;d.amount=0;this.rooms.splice(this.rooms.indexOf(r),1);this.o.dropped?.(r)}
 trim(){const cur=this.where;while(this.rooms.length>this.keep){let o=null;for(const r of this.rooms)if(!(cur.r===r)&&!r.top&&!(r.l===this.level&&this.rooms.length<=this.keep+3)&&(!o||r.at<o.at))o=r;if(!o)break;this.drop(o)}}
 ask(l,w){if(this.lv(l).doors[w].room||this.jobs.some(j=>j.k==='room'&&j.l===l&&j.w===w))return;this.jobs.push({k:'room',l,w,run:this.room(l,w)})}
 // work for a few milliseconds
 work(ms){const T=performance.now();while(this.jobs.length){const j=this.jobs.find(j=>j.k==='room'&&j.l===this.level&&j.w===this.next)||this.jobs[0];if(j.k==='room'&&j.l!==this.level&&!j.on){this.jobs.splice(this.jobs.indexOf(j),1);continue}j.on=true;this.slice=Math.max(1,ms);let d;try{d=j.run.next()}catch(e){console.error('silo',e);window.S72ERR=String(e.stack||e);d={done:true}}if(d.done)this.jobs.splice(this.jobs.indexOf(j),1);if(performance.now()-T>ms)break}}
 // p: where you are, measured from the middle of the top level
 update(dt,p,ms=3){this.t+=dt;this.p=p;this.look.U.t.value+=dt;if(!this.ready){return}const l=levelAt(p.y+.6);this.setLevel(l);const R=Math.hypot(p.x,p.z),A=Math.atan2(p.z,p.x),w=this.next=((Math.round(A/(TAU/6))%6)+6)%6;
  this.locate(p);if(R>R7-5&&Math.abs(p.y-levelY(l))<2){this.ask(l,w);if(R>R7&&!this.low){const o=rel7(A-w*TAU/6)>0?(w+1)%6:(w+5)%6;if(!this.jobs.length)this.ask(l,o)}}
  const e=this.lv(l);if(this.where.k!=='shaft'&&(this.where.k==='pass'||this.where.lz>13)&&!e.pass&&!e.pj&&l>1){e.pj=true;const s=this;this.jobs.unshift({k:'pass',l,on:true,run:(function*(){yield*s.passage(l);e.pj=false})()})}
  this.work(ms);this.doors(dt,p);this.shine(p)}
 locate(p){const R=Math.hypot(p.x,p.z),l=this.level,W=this.where;if(R<O7+.3){W.k='shaft';W.r=null;return}const t=this.lv(l);
  if(l===1){const r=t.doors[0].room,a=p.x-O7,b=-p.z;if(r&&a>.3&&(a<10?Math.abs(b)<10.2:Math.abs(b)<18.3||a>24&&b>0)){W.k='room';W.r=r;W.lx=b;W.lz=a;r.at=this.t;return}}
  const w=((Math.round(Math.atan2(p.z,p.x)/(TAU/6))%6)+6)%6,a=w*TAU/6,c=Math.cos(a),s=Math.sin(a),lz=p.x*c+p.z*s-O7,lx=p.x*s-p.z*c;if(R>51.4&&!(Math.abs(lx)<1.6&&lz<26)){W.k='pass';W.r=null;W.lz=lz;W.lx=lx;return}const r=t.doors[w].room;W.k='room';W.r=r;W.lx=lx;W.lz=lz;if(r)r.at=this.t}
 // from a room to the shaft and back: x across the room, z away from the shaft
 out(w,x,z){const a=w*TAU/6,c=Math.cos(a),s=Math.sin(a);return{x:(z+O7)*c+x*s,z:(z+O7)*s-x*c}}
 doors(dt,p){const M=new THREE.Matrix4,T=new THREE.Matrix4;let n=0;const L=[];for(let l=this.level-1;l<=this.level+1;l++){if(l<1||l>SILO.levels)continue;for(const d of this.lv(l).doors){const a=d.w*TAU/6,x=Math.cos(a)*O7,z=Math.sin(a)*O7,near=l===this.level&&Math.abs(p.y-levelY(l))<2&&(p.x-x)**2+(p.z-z)**2<(d.amount>.3?16:9.5),lock=this.o.locked?.(l,d.w),go=d.room&&!lock&&(near||d.hold||OPEN7.has(d.type)&&l===this.level)?1:0;if(go!==d.go){d.go=go;if(near||d.amount>.02)this.o.sound?.(go?'door':'shut',{x,y:levelY(l)+1.5,z})}d.amount+=Math.sign(go-d.amount)*Math.min(Math.abs(go-d.amount),dt*1.35);const q=d.amount*d.amount*(3-2*d.amount);
    M.makeRotationY(Math.PI/2-a).setPosition(x,levelY(l),z);this.frame7.setMatrixAt(n,M);for(const s of[-1,1]){T.makeRotationY(s*q*Math.PI*.52).setPosition(s*1.95,0,0);(s<0?this.leafL:this.leafR).setMatrixAt(n,T.premultiply(M))}n++}}
  for(const m of[this.leafL,this.leafR,this.frame7]){m.count=n;m.instanceMatrix.needsUpdate=true}
  // what is drawn: rooms you can see into
  const W=this.where;for(const r of this.rooms){const d=this.lv(r.l).doors[r.w];r.g.visible=r.l===this.level&&(W.r===r||W.k==='pass'||d.amount>.01)}for(const e of this.levels.values())if(e.pass)e.pass.visible=e.l===this.level&&(W.k==='pass'||W.k==='room'&&W.lz>6);
  const deep=W.k==='pass'||W.k==='room'&&W.r&&this.lv(W.r.l).doors[W.r.w].amount<.01;for(const s of this.sets)s.visible=!deep;if(this.cap)this.cap.visible=!deep&&this.level<9}
 shine(p){// the three lamps that shine on wet and polished things
  const U=this.look.U,W=this.where,L=[];if(W.k==='room'&&W.r){for(const l of W.r.lamps){const q=this.out(W.r.w,l.p[0],l.p[2]);L.push([q.x,l.p[1]+levelY(this.level),q.z,l.c])}}else if(W.k==='pass'){for(const l of this.lv(this.level).plamps||[])L.push([l.p[0],l.p[1]+levelY(this.level),l.p[2],l.c])}else if(this.lampsShaft){const y=levelY(this.level);for(const l of this.lampsShaft)L.push([l.p[0],l.p[1]+y,l.p[2],l.c])}
  for(const l of L)l[4]=(l[0]-p.x)**2+(l[1]-p.y-1.6)**2+(l[2]-p.z)**2;L.sort((a,b)=>a[4]-b[4]);this.nearLamps=L.slice(0,4);for(let i=0;i<3;i++){const l=L[i];if(l){U.lp[i].value.set(l[0],l[1],l[2]).applyMatrix4(this.root.matrixWorld);U.lc[i].value.set(...l[3]).multiplyScalar(1.1)}else U.lc[i].value.set(0,0,0)}}
 // ---- feet and walls ----
 floor(x,z,y){const R=Math.hypot(x,z);const l=levelAt(y+.6),Y=levelY(l);if(R<O7+.25){let f=Y,b=1e9;if(R<R7+.2){for(const i of[l-1,l,l+1]){if(i<1||i>SILO.levels)continue;const a=landingAngle(i),u=x*Math.cos(a)+z*Math.sin(a),v=-x*Math.sin(a)+z*Math.cos(a),yy=levelY(i);if(u>C7-.5&&Math.abs(v)<2&&Math.abs(yy-y)<b){b=Math.abs(yy-y);f=yy}if(i>1&&R<S7+.2){const q=flightY(i,Math.atan2(z,x));if(q!=null&&Math.abs(q-y)<b){b=Math.abs(q-y);f=q}}}}return f}
  const w=this.where;if(l===1&&w.r?.top){let f=null;for(const q of w.r.u.floors)if(Math.abs(w0(x)-q.z)<=q.d/2+.02&&Math.abs(-z-q.x)<=q.w/2+.02&&q.y<=y+.7)f=Math.max(f??-99,q.y);const lz=x-O7;if(lz>63.9&&-z>22.6&&-z<29.4)return Math.max(0,Math.min(1,(lz-64)/44))*14;return f==null?Y:Y+f}return Y}
 collide(x,z,r,y,o={x:0,z:0}){o.x=x;o.z=z;for(let n=0;n<3;n++){const R=Math.hypot(o.x,o.z),px=o.x,pz=o.z;if(R<O7+.32){this.walk.shaft(o.x,o.z,y,r,o)}else this.hall(o,r,y);if(Math.abs(px-o.x)+Math.abs(pz-o.z)<1e-4)break}return o}
 hall(o,r,y){const keep=this.where,q={k:'room'};const sv={...keep};this.locate({x:o.x,y,z:o.z});const W={...this.where};Object.assign(this.where,sv);const Y=levelY(this.level);
  if(W.k==='pass'||W.k==='room'&&W.lz>24.6&&!W.r?.top){// the ring behind the rooms
   const R=Math.hypot(o.x,o.z),a=Math.atan2(o.z,o.x);let bx=0,bz=0,b=1e9;const put=(x,z)=>{const d=(x-o.x)**2+(z-o.z)**2;if(d<b){b=d;bx=x;bz=z}};const m=Math.max(PASSAGE.inner+.1+r,Math.min(PASSAGE.outer-.2-r,R));put(Math.cos(a)*m,Math.sin(a)*m);for(let w=0;w<6;w++){if(!hasRearPassage(this.level,roomType(this.level,w)))continue;const e=w*TAU/6,c=Math.cos(e),s=Math.sin(e),lz=o.x*c+o.z*s-O7,lx=o.x*s-o.z*c,n=1.5-r;const p=this.out(w,Math.max(-n,Math.min(n,lx)),Math.max(this.lv(this.level).doors[w].room?23:24.9,Math.min(27.6,lz)));put(p.x,p.z)}o.x=bx;o.z=bz;return}
  const w=W.r?.w??(((Math.round(Math.atan2(o.z,o.x)/(TAU/6))%6)+6)%6),a=w*TAU/6,c=Math.cos(a),s=Math.sin(a);let lz=o.x*c+o.z*s-O7,lx=o.x*s-o.z*c;if(!W.r){const p=this.out(w,Math.max(-1.6,Math.min(1.6,lx)),.2);o.x=p.x;o.z=p.z;return}
  const u=W.r.u,h=y-Y;for(let n=0;n<2;n++)for(const S of[u.solids,u.more])if(S)for(const b of S){if(b.off||b.y0>h+1.65||b.y1<h+.42)continue;let dx=lx-b.x,dz=lz-b.z;const q=b.ry||0,C=q?Math.cos(q):1,N=q?Math.sin(q):0,ux=q?dx*C-dz*N:dx,uz=q?dx*N+dz*C:dz,ex=b.w/2,ez=b.d/2;if(Math.abs(ux)>ex+r||Math.abs(uz)>ez+r)continue;const kx=Math.max(-ex,Math.min(ex,ux)),kz=Math.max(-ez,Math.min(ez,uz));let ox=ux-kx,oz=uz-kz;const D=ox*ox+oz*oz;if(D>=r*r)continue;let nx=ux,nz=uz;if(D>1e-8){const f=r/Math.sqrt(D);nx=kx+ox*f;nz=kz+oz*f}else{const l=ex+r-Math.abs(ux),m=ez+r-Math.abs(uz);if(l<m)nx=(ux<0?-1:1)*(ex+r);else nz=(uz<0?-1:1)*(ez+r)}lx=b.x+(q?nx*C+nz*N:nx);lz=b.z+(q?-nx*N+nz*C:nz)}
  if(W.r.top){for(const d of u.doors||[]){if(d.amount>.7)continue;if(Math.abs(lx-d.x)<2.1&&Math.abs(lz-d.z)<.25+r)lz=d.z+(lz<d.z?-1:1)*(.25+r)}if(lz>63.5)lx=Math.max(23+r,Math.min(29-r,lx));if(this.o.end&&lz>this.o.end)lz=this.o.end}
  else{lx=Math.max(-SILO.roomHalf+r,Math.min(SILO.roomHalf-r,lx))}
  const p=this.out(w,lx,lz);o.x=p.x;o.z=p.z}
 // how far a look or a shot goes: walks along the line
 ray(ox,oy,oz,dx,dy,dz,max){const s=.18;let y;for(let t=.1;t<max;t+=s){const x=ox+dx*t,z=oz+dz*t;y=oy+dy*t;if(this.solid(x,y,z))return t-s*.5}return max}
 solid(x,y,z){const R=Math.hypot(x,z),l=Math.max(1,Math.min(SILO.levels,Math.ceil(-y/H7+1e-6)+ (y>0?0:0)))||1,L=Math.max(1,Math.min(SILO.levels,Math.floor(-y/H7)+1+(y<0&&-y%H7!==0?0:0))),lv=y>=0?1:Math.min(SILO.levels,Math.floor(-y/H7-1e-9)+2),Y=levelY(lv),h=y-Y;if(R<C7)return true;
  if(R<O7+.25){if(R>R7&&h<0)return true;if(R>R7&&h>H7-.42)return true;if(R>R7-.05&&R<R7+.2&&h<1.12){const a=Math.atan2(z,x);if(Math.abs(rel7(a-landingAngle(lv)))>GAP7)return true}if(R>O7-.2){if(h>3.3)return true;const a=Math.atan2(z,x),w=((Math.round(a/(TAU/6))%6)+6)%6,d=this.lv(lv).doors[w];return!(Math.abs(rel7(a-w*TAU/6))<1.95/O7&&d.amount>.6)}
   if(R>O7-1.7&&R<O7-.3){const a=Math.atan2(z,x);for(const p of PYLON_ANGLES)if(Math.abs(rel7(a-p))<.03)return true}if(R<R7){const a=landingAngle(lv),u=x*Math.cos(a)+z*Math.sin(a),v=Math.abs(-x*Math.sin(a)+z*Math.cos(a));if(u>0&&v<1.96&&(h<0||h>H7-.4&&lv>1&&false))return true;if(u>S7&&v>1.72&&v<1.98&&h<1.12)return true;if(R<S7&&lv>1){const q=flightY(lv,Math.atan2(z,x));if(q!=null&&y<q&&y>q-.3)return true}}return false}
  if(lv!==this.level)return true;const sv={...this.where};this.locate({x,y,z});const W={...this.where};Object.assign(this.where,sv);if(W.k==='pass')return h<0||h>PASSAGE.height||R<PASSAGE.inner||R>PASSAGE.outer;if(!W.r)return true;if(h<0&&!(W.r.top&&W.lz>63))return true;if(h>(W.r.top?(W.lz<40&&W.lx<18.2?8.3:W.lz>64?rampY7(W.lz)+4.7:4.7):W.r.type==='bazaar'?9:5.75))return true;if(W.r.top&&W.lz>64)return W.lx<23||W.lx>29||h<rampY7(W.lz);
  for(const b of W.r.u.solids){if(b.off||h<b.y0||h>b.y1)continue;const dx=W.lx-b.x,dz=W.lz-b.z,q=b.ry||0;if(q){const C=Math.cos(q),N=Math.sin(q);if(Math.abs(dx*C-dz*N)<b.w/2&&Math.abs(dx*N+dz*C)<b.d/2)return true}else if(Math.abs(dx)<b.w/2&&Math.abs(dz)<b.d/2)return true}return false}
 dispose(){this.root.traverse(m=>m.geometry?.dispose());this.root.removeFromParent();this.jobs.length=0;this.rooms.length=0;this.levels.clear()}
}
const LIFT7=18*Math.PI/180;
function liftGate(k,l,root){// the goods lift: a scissor gate between two columns, the same on every level
 const g=new Kit,c=Math.cos(LIFT7),s=Math.sin(LIFT7),r=O7-.2,ry=Math.PI/2-LIFT7;g.portal('concrete',0,.01,0,2.5,2.62,.42,0,.18,.2);g.box('black',0,1.32,-.012,2.5,2.6,.02);g.portal('green',0,.02,-.22,2.42,2.56,.06,0,.14,.07);
 for(let i=0;i<=10;i++)g.box('metal',-1.15+i*.23,1.31,-.13,.028,2.46,.028);for(let r=0;r<4;r++)for(let i=0;i<5;i++){const x=-1.15+i*.46,y=.18+r*.6;g.beam('darkMetal',[x,y,-.155],[x+.46,y+.5,-.155],.011);g.beam('darkMetal',[x+.46,y,-.165],[x,y+.5,-.165],.011)}
 for(const y of[.09,2.52])g.box('darkMetal',0,y,-.14,2.44,.07,.09);g.box('brass',.98,1.18,-.19,.05,.34,.07);g.box('yellow',0,.025,-.55,2.4,.012,.12);
 g.box('darkMetal',1.72,1.35,-.03,.26,.44,.07);g.box('brass',1.72,1.35,-.07,.22,.4,.012);for(const[y,m]of[[1.44,'red'],[1.31,'white']])g.cylinder(m,1.72,y,-.085,.034,.03,Math.PI/2);g.box('indicator',1.72,1.2,-.08,.09,.04,.012);
 g.cylinder('brass',1.72,1.95,-.03,.21,.05,Math.PI/2);g.cylinder('white',1.72,1.95,-.058,.185,.012,Math.PI/2);{const a=Math.PI*(.12+.76*(l-1)/49);g.beam('black',[1.72,1.91,-.07],[1.72+Math.cos(a)*.15,1.91+Math.sin(a)*.15,-.07],.008)}
 place(k,g,c*r,0,s*r,ry);addSign(root,'GOODS LIFT',[c*(r-.14),3.08,s*(r-.14)],1.9,.36,ry+Math.PI,{background:'#5b2a1e'})}
const w0=x=>x-O7,rampY7=z=>Math.max(0,Math.min(1,(z-64)/44))*14,MATS7=Object.fromEntries(Object.keys(MT).map(k=>[k,k]));
const shift7=(lit,m)=>{const q=new THREE.Vector3,n=new THREE.Vector3,e=new THREE.Matrix3().getNormalMatrix(m);return{occ:{},pick(b){const c=new THREE.Vector3((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2).applyMatrix4(m),r=Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]);lit.pick([c.x-r,c.y-r,c.z-r,c.x+r,c.y+r,c.z+r])},see(x,y,z){q.set(x,y,z).applyMatrix4(m);lit.see(q.x,q.y,q.z)},at(x,y,z,a,b,c,own){q.set(x,y,z).applyMatrix4(m);n.set(a,b,c).applyMatrix3(e).normalize();lit.at(q.x,q.y,q.z,n.x,n.y,n.z,own)}}};
// light from the great screen into the hall
function screenLight(s){const P=[];s.updateMatrix();for(let i=0;i<7;i++)for(const h of[.25,.7])P.push(V3((i/6-.5)*26,h*6.8,34-Math.sqrt(34*34-((i/6-.5)*26)**2)).applyMatrix4(s.matrix));return(x,y,z,a,b,c,occ)=>{let e=0;for(const p of P){const dx=p.x-x,dy=p.y-y,dz=p.z-z,q=dx*dx+dy*dy+dz*dz,l=Math.sqrt(q),n=(dx*a+dy*b+dz*c)/l;if(n<-.1)continue;e+=(n+.1)*Math.max(.1,dz/l)/(q+3)}return Math.min(1,e*2.9)}}
function topLight(u){const s=screenLight(u.outsideScreen);return(x,y,z,a,b,c,o)=>{if(z<40.2&&x<18.5)return s(x,y,z,a,b,c,o);if(z>66){const f=(z-66)/42;return Math.min(1,f*f*(b>.3?1.1:.7)*(.5+.5*Math.max(0,c+.35)))}return 0}}
function rampParts(g,u){// the way up: a tunnel with steel ribs, light strips and a slatted floor
 const k=new Kit;for(let z=64;z<108;z+=2){const y=rampY7(z+1);for(const x of[22.75,29.25]){const b=y-.35,t=Math.min(y+5.15,z>=90?14:14.5);k.box('concrete',x,(b+t)/2,z+1,.5,t-b,2.03);k.box('darkMetal',x<26?23.05:28.95,y+.16,z+1,.075,.08,2.03);u.solids.push({x,z:z+1,w:.5,d:2.03,y0:b,y1:t})}if(z<98){k.box('darkConcrete',26,z>=90?13.775:y+4.95,z+1,6.8,.45,2.04);if(z%6===4)for(const x of[23.05,28.95]){k.box('darkMetal',x,y+2.5,z+.8,.12,.95,.45);k.box('coldLamp',x<26?23.13:28.87,y+2.5,z+.8,.04,.8,.19)}}for(const x of[23.45,28.55])k.box('yellow',x,rampY7(z)+.022,z,.11,.025,.75)}
 const s=new Kit;k.mesh(raw('ramp7',()=>{const P=[],N=[],U=[],I=[],n=[0,.953,-.303];for(let j=0;j<=36;j++)for(const x of[23,24.5,26,27.5,29]){const z=64+44*j/36;P.push(x,rampY7(z),z);N.push(...n);U.push(x,z)}for(let j=0;j<36;j++)for(let i=0;i<4;i++){const a=j*5+i;I.push(a,a+5,a+1,a+1,a+5,a+6)}return QW(P,N,U,I)}),'concrete',0,0,0,1,1,1,0,0,0,[1,1]);
 for(let z=64.2;z<95;z+=.24)k.box('metal',26,rampY7(z)+.014,z,5.55,.018,.045);
 for(let z=65;z<95;z+=2){const y=rampY7(z);for(const s of[-1,1]){const x=26+s*2.93;k.beam('darkMetal',[x,y+.1,z],[x,y+3.15,z],.065);k.beam('darkMetal',[x,y+3.15,z],[26+s*1.9,y+4.72,z],.065);k.box('metal',26+s*2.43,y+3.94,z,1.9,.08,1.91,0,0,-s*.99);for(let j=0;j<8;j++)k.box('darkMetal',x,y+.5+j*.28,z,.025,.035,1.75)}k.beam('darkMetal',[24.1,y+4.72,z],[27.9,y+4.72,z],.065);if(z%6===5)k.box('redLamp',26,y+4.69,z,.12,.035,.12)}
 for(let z=95;z<108;z+=.65){const y=rampY7(z);k.box('concrete',26,y-.04,z,5.92,.10,.60);k.box('darkConcrete',26,y-.11,z-.29,5.92,.10,.045)}
 u.floors.push({x:26,z:86,w:6,d:44.2,y:-99});g.add(k.group())}
