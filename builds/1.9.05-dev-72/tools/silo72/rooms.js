const random=(seed=18)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},temp=new THREE.Object3D;
function fixture(k,x,y,z,length=1.2,vertical=false,cold=false){
  k.box('darkMetal',x,y,z,length+.18,.16,.25);
  if(vertical){k.box(cold?'coldLamp':'lamp',x,y,z,.16,length,.12);}else{k.box(cold?'coldLamp':'lamp',x,y-.085,z,length,.04,.14);}
}

function railing(k,a,b,y=0){
  for(const h of [.55,1.05])k.beam('metal',[a[0],y+h,a[1]],[b[0],y+h,b[1]],.035);
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(length/1.8));
  for(let i=0;i<=n;i++){const t=i/n;k.cylinder('metal',THREE.MathUtils.lerp(a[0],b[0],t),y+.52,THREE.MathUtils.lerp(a[1],b[1],t),.04,1.04);}
}

function desk(k,x,z,angle=0){(k.spots||=[]).push([x,z,'desk']);// a ministry desk of 1953: typewriter, telephone, trays, a lamp
  const h=Math.abs(Math.sin(x*12.9+z*78.2)*43758.5)%1,g=new Kit;g.bevel('wood',0,.82,0,2,.12,.95);for(const s of[-1,1])g.box('wood',s*.72,.38,0,.46,.76,.82);for(const s of[-1,1])for(let i=0;i<3;i++)g.cylinder('brass',s*.72,.18+i*.23,-.425,.018,.03,Math.PI/2);
  const f=h<.5?1:-1,T=f*-.12;g.box('black',T,.935,-.02,.36,.11,.32);g.box('darkMetal',T,1.0,.07,.34,.05,.16);g.cylinder('bakelite',T,1.045,.13,.028,.42,0,0,Math.PI/2);for(const s of[-1,1])g.cylinder('metal',T+s*.225,1.045,.13,.03,.02,0,0,Math.PI/2);g.box('paper',T,1.13,.145,.21,.17,.004,0,.18);for(let r=0;r<3;r++)g.box('white',T,.965+r*.014,-.155+r*.045,.27,.012,.024);
  const P=f*.62;g.box('bakelite',P,.915,.12,.19,.07,.17);g.cylinder('white',P,.955,.075,.043,.008,-.25);g.beam('bakelite',[P-.1,.985,.16],[P+.1,.985,.16],.016);for(const s of[-1,1])g.cylinder('bakelite',P+s*.1,.965,.16,.028,.04);
  const Q=-f*.66;g.box('darkWood',Q,.90,.08,.3,.03,.38);g.box('paper',Q,.935,.08,.24,.04+h*.05,.32);if(h>.35){g.cylinder('brass',Q+f*.24,.89,.3,.07,.02);g.beam('brass',[Q+f*.24,.89,.3],[Q+f*.24,1.24,.27],.012);g.cylinder('green',Q+f*.24,1.25,.2,.07,.24,0,0,Math.PI/2)}if(h>.62)g.box('red',f*.3,.888,-.25,.16,.018,.22,.3);
  place(k,g,x,0,z,angle+Math.PI)}

function chair(k,x,z,rot=0){
  const base=new Kit(k.m);base.bevel('wicker',0,.425,0,.46,.06,.46);base.bevel('wicker',0,.72,-.21,.46,.46,.05);for(const dx of [-.185,.185]){base.beam('black',[dx,.05,.215],[dx,.40,.175],.022);base.beam('black',[dx,.05,-.225],[dx,.95,-.195],.022);base.beam('black',[dx,.20,-.21],[dx,.20,.20],.015);for(const y of [.60,.94])base.cylinder('brass',dx,y,-.248,.018,.02,Math.PI/2);}
  temp.position.set(x,0,z);temp.rotation.set(0,rot,0);temp.scale.set(1,1,1);temp.updateMatrix();for(const p of base.parts)k.parts.push({...p,matrix:temp.matrix.clone().multiply(p.matrix)});temp.rotation.set(0,0,0);
}

function table(k,x,z,w=2,d=1,surface='wood'){k.bevel(surface,x,.79,z,w,.09,d);for(const dz of [-d*.2,d*.2])k.box('darkMetal',x,.837,z+dz,w-.08,.007,.008);for(const dx of [-w*.4,w*.4]){for(const dz of [-d*.35,d*.35])k.beam('black',[x+dx*.94,.04,z+dz*1.2],[x+dx,.75,z+dz],.028);k.beam('black',[x+dx,.69,z-d*.35],[x+dx,.69,z+d*.35],.025);}k.beam('black',[x-w*.4,.59,z],[x+w*.4,.59,z],.024);}

function shelf(k,x,z,w=2,h=2.2){(k.spots||=[]).push([x,z,'shelf']);for(const dx of [-w/2,w/2])for(const dz of [-.34,.34])k.box('metal',x+dx,h/2,z+dz,.055,h,.055);for(const y of [.15,.8,1.45,2.1])k.box('metal',x,y,z,w,.06,.8);}

function bed(k,x,z){(k.spots||=[]).push([x,z,'bed']);k.box('metal',x,.29,z,1.05,.12,2.15);k.bevel('linen',x,.45,z,1,.24,2);k.box('fabric',x,.61,z+.27,1.03,.08,1.32);k.bevel('white',x,.63,z-.68,.78,.14,.42);for(const dx of [-.45,.45])for(const dz of [-.9,.9])k.box('metal',x+dx,.15,z+dz,.06,.3,.06);}

function pipe(k,x,z,y=3,length=8,r=.14,mat='rust'){k.cylinder(mat,x,y,z,r,length,Math.PI/2);for(let dz=-length/2;dz<=length/2;dz+=2)k.torus('metal',x,y,z+dz,r+.025,.025);}

const stairOpening=Math.asin((SILO.landingHalf+.22)/SILO.stairRadius);
function hasStairGuard(angle){return angle>stairOpening&&angle<STAIR_SWEEP-stairOpening;}
const PARAPET=Object.freeze({half:.13,base:-.06,crown:1});
const PARAPET_TOP=PARAPET.crown+PARAPET.half;
const railRadius=SILO.stairRadius+PARAPET.half-.1;
const BRIDGE_GUARD_START=railRadius+.95;
const guardZ=SILO.landingHalf+PARAPET.half-.1;
const terminalStart=Math.sqrt(SILO.stairColumn**2-SILO.landingHalf**2)-.025;
const NEWEL=Object.freeze({radius:.24,x:SILO.wellRadius-.34,z:SILO.landingHalf+.06});
function section(quality){
  const points=[[PARAPET.half,PARAPET.base]];
  for(let i=0;i<=quality;i++){const a=i*Math.PI/quality;points.push([Math.cos(a)*PARAPET.half,PARAPET.crown+Math.sin(a)*PARAPET.half]);}
  points.push([-PARAPET.half,PARAPET.base]);return points;
}
function parapetGeometry(path,quality=7){
  const shape=section(quality),m=shape.length,position=[],uv=[],index=[];
  let run=0;
  for(let i=0;i<path.length;i++){
    const previous=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)];
    let dx=next[0]-previous[0],dz=next[2]-previous[2];const length=Math.hypot(dx,dz)||1;dx/=length;dz/=length;
    if(i)run+=Math.hypot(path[i][0]-path[i-1][0],path[i][2]-path[i-1][2]);
    for(const [lateral,height] of shape){position.push(path[i][0]-dz*lateral,path[i][1]+height,path[i][2]+dx*lateral);uv.push(run,height);}
    if(i)for(let j=0;j<m;j++){const a=(i-1)*m+j,b=(i-1)*m+(j+1)%m,c=i*m+j,d=i*m+(j+1)%m;index.push(a,c,b,b,c,d);}
  }
  const last=(path.length-1)*m;
  for(let j=1;j<m-1;j++){index.push(0,j,j+1,last,last+j+1,last+j);}
  let volume=0;
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    volume+=position[a]*(position[b+1]*position[c+2]-position[b+2]*position[c+1])
      -position[a+1]*(position[b]*position[c+2]-position[b+2]*position[c])
      +position[a+2]*(position[b]*position[c+1]-position[b+1]*position[c]);
  }
  if(volume<0)for(let i=0;i<index.length;i+=3){const swap=index[i+1];index[i+1]=index[i+2];index[i+2]=swap;}
  const geometry=new THREE.BufferGeometry();geometry.userData.own=1;
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);geometry.computeVertexNormals();return geometry;
}
const sweepParapet=(k,path,quality=7,material='concrete')=>k.mesh(parapetGeometry(path,quality),material,0,0,0,1,1,1,0,0,0,[1,1]);
function helixPath(from,to,radius,lift=0,density=44){
  const segments=Math.max(2,Math.ceil(Math.abs(to-from)*density)),path=[];
  for(let i=0;i<=segments;i++){
    const a=THREE.MathUtils.lerp(from,to,i/segments);
    path.push([Math.cos(a)*radius,lift+stairStepY(a/STAIR_SWEEP*SILO.stairSteps-.5),Math.sin(a)*radius]);
  }
  return path;
}
const straightPath=(fromX,toX,z,y=0)=>[[fromX,y,z],[toX,y,z]];
function landingPath(side,lift,segments=14){
  const a=stairOpening,z=side*guardZ,end=BRIDGE_GUARD_START;
  const p0=[Math.cos(a)*railRadius,side*Math.sin(a)*railRadius];
  const c1=[p0[0]+Math.sin(a)*.22,p0[1]-side*Math.cos(a)*.22],c2=[end-.62,z],path=[];
  for(let i=0;i<=segments;i++){
    const t=i/segments,u=1-t,at=(p,q,r,s)=>u*u*u*p+3*u*u*t*q+3*u*t*t*r+t*t*t*s;
    const across=at(p0[1],c1[1],c2[1],z);
    path.push([at(p0[0],c1[0],c2[0],end),lift,side>0?Math.max(z,across):Math.min(z,across)]);
  }
  return path;
}
function treadDepth(steps=SILO.stairSteps){
  const climbing=steps*(SILO.stairSteps-2*SILO.stairLandingSteps)/SILO.stairSteps;
  return SILO.levelHeight/climbing+.02;   // 20 mm of overlap: no slot, no coplanar faces
}
function flatTread(k,start,span,y,depth=treadDepth()){
  const end=y===SILO.levelHeight,rotation=end?STAIR_SWEEP:0,side=end?-1:1,edge=SILO.landingHalf+.16;
  let polygon=[];for(const [r,reverse] of [[SILO.stairRadius,false],[SILO.stairColumn,true]])for(let i=0;i<=2;i++){
    const a=start+span*(reverse?1-i/2:i/2)-rotation;polygon.push([Math.cos(a)*r,Math.sin(a)*r]);
  }
  const clipped=[];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],da=side*a[1]-edge,db=side*b[1]-edge;
    if(da>=0)clipped.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }
  if(clipped.length<3)return;const shape=new THREE.Shape();shape.moveTo(...clipped[0]);for(const p of clipped.slice(1))shape.lineTo(...p);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});geometry.rotateX(Math.PI/2);geometry.rotateY(-rotation);k.mesh(geometry,'concrete',0,y,0);
}
function buildStairFlight(k,{steps=SILO.stairSteps,quality=7,density=44}={}){
  const C=SILO.stairColumn,S=SILO.stairRadius,stepAngle=STAIR_SWEEP/steps,depth=treadDepth(steps);
  for(let j=0;j<steps;j++){
    const y=stairStepY((j+1)*SILO.stairSteps/steps-1);
    if(y===0||y===SILO.levelHeight)flatTread(k,j*stepAngle,stepAngle,y,depth);
    else k.arc('concrete',C,S,depth,y-depth,j*stepAngle,stepAngle,2);
  }
  sweepParapet(k,helixPath(stairOpening,STAIR_SWEEP-stairOpening,railRadius,0,density),quality);
  sweepParapet(k,landingPath(1,0),quality);
  sweepParapet(k,landingPath(-1,SILO.levelHeight).map(([x,y,z])=>[x*Math.cos(STAIR_SWEEP)-z*Math.sin(STAIR_SWEEP),y,x*Math.sin(STAIR_SWEEP)+z*Math.cos(STAIR_SWEEP)]),quality);
}
function buildTerminalLanding(k,side){
  const C=SILO.stairColumn,S=SILO.stairRadius;
  sweepParapet(k,straightPath(terminalStart,BRIDGE_GUARD_START,side*guardZ));
}
function buildNewel(k,x,z,height,{collar=PARAPET.crown,slats=26,rings=true}={}){
  const r=NEWEL.radius;
  k.cylinder('concrete',x,height/2,z,r,height);
  k.cylinder('darkMetal',x,collar,z,r+.008,.34);
  if(rings)for(const dy of [-.185,.185])k.cylinder('darkMetal',x,collar+dy,z,r+.035,.045);
  for(let i=0;i<slats;i++){const a=i*TAU/slats;k.box('lamp',x+Math.cos(a)*(r+.022),collar,z+Math.sin(a)*(r+.022),.05,.3,.042,-a);}
}

function hangingSign(root,m,text,position,w,h,ry,ceiling,options={}){
  const sign=addSign(root,text,position,w,h,ry,options),k=new Kit(m);
  const top=(h+.055)/2;
  for(const x of [-w*.36,w*.36]){
    k.beam('darkMetal',[x,top,0],[x,ceiling-position[1],0],.012);
    k.box('metal',x,ceiling-position[1],0,.12,.035,.12);
  }
  sign.add(k.group());sign.userData.mount='ceiling';sign.userData.mountTop=ceiling;return sign;
}
function wallSign(root,m,text,position,w,h,ry,gap=.002,options={}){
  const sign=addSign(root,text,position,w,h,ry,options),k=new Kit(m);
  for(const x of [-w*.37,w*.37])k.box('darkMetal',x,0,-SIGN_DEPTH/2-gap/2,.045,Math.min(h*.65,.18),Math.max(.004,gap));
  sign.add(k.group());sign.userData.mount='wall';return sign;
}
function curvedWallSign(root,m,text,angle,y,radius,w,h,options={}){
  const half=(w+.055)/2,r=Math.sqrt(radius*radius-half*half)-SIGN_DEPTH/2-.006;
  const group=addSign(root,text,[Math.cos(angle)*r,y,Math.sin(angle)*r],w,h,Math.PI*1.5-angle,options),k=new Kit(m);
  for(const x of [-w*.37,w*.37]){
    const gap=Math.sqrt(radius*radius-x*x)-r-SIGN_DEPTH/2;
    k.box('darkMetal',x,0,-SIGN_DEPTH/2-gap/2,.05,Math.min(h*.7,.24),gap+.008);
  }
  group.add(k.group());group.userData.mount='curved-wall';group.userData.wallRadius=radius;return group;
}

function pendant(k,x,y,z,shade='green',cold=false){
  const top=SILO.roomHeight-.05;
  k.cylinder('darkMetal',x,(y+.2+top)/2,z,.012,top-y-.2);k.cylinder('darkMetal',x,top,z,.11,.035);
  k.lathe(shade,x,y,z,[[.33,-.045],[.31,0],[.18,.13],[.09,.2],[0,.18]]);k.cylinder('darkMetal',x,y-.05,z,.34,.035);
  k.cylinder(cold?'coldLamp':'lamp',x,y-.075,z,.27,.018);k.sphere('lamp',x,y-.1,z,.075,.035,.075);
}
function wallGauge(k,x,y,z,r=.16,ry=0){
  const f=new Kit(k.m);f.cylinder('metal',0,0,0,r,.065,Math.PI/2);f.cylinder('paper',0,0,.038,r*.86,.012,Math.PI/2);
  for(let j=0;j<10;j++){const a=-.75*Math.PI+j*Math.PI*1.5/9;f.beam('black',[Math.sin(a)*r*.63,Math.cos(a)*r*.63,.049],[Math.sin(a)*r*.79,Math.cos(a)*r*.79,.049],.005);}
  f.beam('red',[0,0,.053],[r*.43,r*.35,.053],.007);f.cylinder('darkMetal',0,0,.055,.019,.016,Math.PI/2);
  place(k,f,x,y,z,ry);
}
function place(k,source,x,y,z,ry=0){const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(1,1,1));for(const p of source.parts)k.parts.push({...p,matrix:matrix.clone().multiply(p.matrix)});}
function bookStack(k,x,y,z,seed=1){const rng=random(seed);for(let j=0;j<4;j++){const w=.26+rng()*.12;k.bevel(j%2?'paper':'fabric',x+(rng()-.5)*.055,y+.020+j*.045,z,w,.04,.23,(rng()-.5)*.15);k.box('paper',x,y+.034+j*.045,z+.122,w-.025,.015,.008);}}
function mug(k,x,y,z,color='white'){k.cylinder(color,x,y+.06,z,.067,.12);k.cylinder('black',x,y+.125,z,.052,.006);k.torus(color,x+.071,y+.065,z,.044,.013);}
function deskDressing(k,x,z,seed=0){
  k.bevel('paper',x-.55,.886,z+.03,.36,.012,.27,.08);for(let j=0;j<5;j++)k.box('darkMetal',x-.55,.893,z-.045+j*.035,.24,.001,.003,.08);
  k.cylinder('green',x+.70,.955,z-.19,.058,.15);for(let j=0;j<4;j++)k.cylinder(j%2?'wood':'brass',x+.67+j*.017,1.09,z-.19,.006,.20);
  mug(k,x+.65,.88,z+.18);bookStack(k,x-.68,.90,z-.24,seed);
}
function homeDetails(k,root,x,base,seed){
  for(let row=0;row<3;row++)for(let col=0;col<14;col++){
    const z=base+.65+col*.32;k.bevel('tile',x(8.40),1.22+row*.20,z,.025,.19,.30);
    k.sphere('enamel',x(8.38),1.22+row*.20,z,.025,.072,.105);
  }
  for(const v of [0.15,6.22,11.16]){k.box('wood',x(4.15),2.83,base+v,7.8,.035,.035);}
  k.bevel('wood',x(.55),.76,base+5.7,.5,.32,.26);k.bevel('fabric',x(.55),.80,base+5.545,.34,.15,.016);
  for(let j=0;j<7;j++)k.box('darkMetal',x(.55)-.14+j*.046,.8,base+5.528,.016,.12,.014);
  for(const dx of [-.15,.15])k.cylinder('brass',x(.55)+dx,.664,base+5.52,.022,.019,Math.PI/2);
  k.bevel('enamel',x(7.7),1.27,base+4.55,.59,.35,.43);k.box('metal',x(7.7),1.24,base+4.32,.23,.035,.02);
  bookStack(k,x(2.4),.848,base+4.18,seed);mug(k,x(4.3),.84,base+2.35);
  k.box('rug',x(3.4),.024,base+8.48,1.6,.023,2.75);
  for(const edge of [-1,1])for(let j=0;j<24;j++)k.box('linen',x(3.4)-.76+j*.066,.027,base+8.48+edge*1.4,.019,.01,.095);
  for(const v of [7.2,9.6]){k.box('wood',x(5.38),1.65,base+v,.32,.065,1.28);bookStack(k,x(5.37),1.71,base+v,seed+v);}
  const artwork=addSign(root,'HOME\nDEFENCE',[x(4.2),2.18,base+.095],.63,.84,0,{background:'#8b8168',color:'#302f29',font:'bold 66px Georgia',glow:0});
  artwork.userData.environmentDetail='framed household copy';
  for(const v of [6.65,10.76]){k.box('metal',x(7.1),2.32,base+v,1.5,.03,.05);for(let j=0;j<6;j++)k.cylinder('metal',x(7.1)-.64+j*.25,2.08,base+v,.009,.45);}
  k.bevel('linen',x(7.35),1.82,base+6.72,.5,.68,.07);
}

function dressRoom(k,root,type,level,wing){
  const lightPoints=[],warm=level<18?'enamel':level>36?'rust':'green';
  for(const side of (type==='vault'?[]:[-1,1])){
    const x=side*9.6;
    for(const z of [2.2,8.5,15,21.8]){
      k.bevel(warm,x,2.14,z,.23,.65,.56);k.box('black',x-side*.13,2.14,z,.01,.42,.35);
      for(const y of [1.91,2.36])for(const dz of [-.2,.2])k.sphere('metal',x-side*.14,y,z+dz,.016);
      for(const yy of [3.5,3.8])k.cylinder('metal',x-side*.09,yy,z,.052,.7,Math.PI/2);
    }
    k.box('darkMetal',side*8.75,5.15,12,.38,.065,23.5);
    for(const z of [2,7,12,17,22]){k.box('metal',side*9.25,5.10,z,1.3,.065,.10);k.box('metal',side*9.83,4.95,z,.075,.36,.16);}
    for(let z=.8;z<24;z+=.7)k.box('metal',side*8.75,5.24,z,.42,.018,.025);
    for(const dx of [-.1,0,.1])k.cylinder('black',side*8.75+dx,5.22,12,.028,23.5,Math.PI/2);
  }
  for(const z of [3.4,10.4,17.4,22.6]){
    if(type==='vault'){lightPoints.push({position:[0,4.3,z],color:0xbcd6d8,intensity:78});continue;}
    if(type!=='residential'){pendant(k,0,4.35,z,level>36?'rust':'green',type==='medical'||type==='it');lightPoints.push({position:[0,4.15,z],color:type==='medical'?0xd7e5d9:type==='it'?0xc8dcd3:0xf5d8ad,intensity:110});}
  }
  if(type==='residential'){
    for(const s of [-1,1])for(const row of [0,1]){
      const base=1+row*11.4;homeDetails(k,root,u=>s*(1.5+u),base,level*100+row+wing*11);
      lightPoints.push({position:[s*5.1,2.88,base+3.5],color:level<18?0xffdeb3:0xe7cd9b,intensity:65},{position:[s*4.5,2.88,base+8.7],color:0xe8d5b3,intensity:48});
    }
    lightPoints.push({position:[0,3.1,7],color:0xc5d3bd,intensity:40},{position:[0,3.1,19],color:0xc5d3bd,intensity:40});
  }
  if(['office','judicial'].includes(type)){
    for(const s of [-1,1])for(let z=2;z<24;z+=.23)k.box('wood',s*9.84,1.7,z,.04,3.25,.12);
    for(const s of [-1,1]){k.portal('concrete',s*6.5,0,23.69,4.2,4.65,.28,0,.75,.18);for(let j=0;j<8;j++)k.box('brass',s*6.5-1.65+j*.47,1.1,23.51,.035,1.8,.035);}
    const deskZ=18,deskTop=.97;
    bookStack(k,.65,deskTop+.02,deskZ,level);k.box('fabric',-.05,deskTop+.0125,deskZ,1.04,.025,.64);mug(k,1.5,deskTop,deskZ+.35);
    wallGauge(k,-7.6,3.5,23.68,.38,Math.PI);
  }
  if(['it','surveillance','janitorial','sheriff'].includes(type)){
    const desks=type==='sheriff'?[6,10]:[];
    for(const z of desks)for(const x of (type==='sheriff'?[-6,-2]:[-5,0,5]))deskDressing(k,x,z,level+z+x);
    for(const s of [-1,1])for(const z of [5,11,17,22]){
      for(let j=0;j<10;j++)k.box('darkMetal',s*9.79,3.2+j*.075,z,.035,.037,1.36);
      k.bevel('green',s*9.77,.49,z,.10,.75,.68);
      wallGauge(k,s*9.65,1.16,z,.13,s>0?-Math.PI/2:Math.PI/2);
    }
  }
  if(type==='medical'){
    for(const x of [-7.4,7.4])for(const z of [5,10,15,20]){
      k.bevel('white',x,.83,z-.82,1.07,.40,.075);
      for(const dx of [-.53,.53]){k.beam('metal',[x+dx,.71,z-.45],[x+dx,.71,z+.65],.018);k.cylinder('black',x+dx,.09,z+.78,.055,.045,Math.PI/2);}
      k.bevel('enamel',x+(x<0?-.9:.9),.72,z-.6,.47,.60,.5);mug(k,x+(x<0?-.9:.9),1.025,z-.55);
      k.cylinder('metal',x,2.87,z+1.5,.023,3.7,0,0,Math.PI/2);for(let j=0;j<11;j++)k.torus('metal',x-1.5+j*.3,2.8,z+1.5,.043,.008,0,Math.PI/2);
      addSign(root,`BED ${x<0?'A':'B'}${Math.round(z/5)}`,[x,1.08,z-.875],.35,.10,Math.PI,{glow:.12,font:'bold 52px Arial'});
    }
    for(const x of [-2,2])for(let j=0;j<8;j++){k.cylinder('white',x-.44+j*.13,1.71,22.8,.039,.15);k.cylinder('blue',x-.44+j*.13,1.796,22.8,.041,.027);}
  }
  if(['mechanical','workshop','water','utility','recycling'].includes(type)){
    for(const s of [-1,1])for(const z of [3.5,10.5,17.5]){
      const x=s*9.27;k.cylinder('rust',x,2.7,z,.19,4.8);for(const y of [.42,1.7,3.65,4.6]){k.torus('metal',x,y,z,.228,.03,Math.PI/2);for(let j=0;j<6;j++){const a=j*Math.PI/3;k.cylinder('brass',x+Math.cos(a)*.224,y,z+Math.sin(a)*.224,.019,.09);}}
      k.beam('metal',[x,1.5,z],[x-s*.31,1.5,z],.043);k.torus('red',x-s*.36,1.5,z,.23,.025,0,Math.PI/2);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;k.beam('red',[x-s*.36,1.5,z],[x-s*.36,1.5+Math.cos(a)*.21,z+Math.sin(a)*.21],.015);}
      wallGauge(k,x-s*.28,2.25,z,.19,s>0?-Math.PI/2:Math.PI/2);
    }
    addSign(root,'ISOLATE BEFORE MAINTENANCE',[9.79,2.9,8],2.2,.31,-Math.PI/2,{background:'#b39a5d',color:'#292b27',glow:.08});
  }
  if(['supply','porter','school'].includes(type)){
    for(const side of [-1,1])for(const z of [5,11,17,22]){
      k.bevel('wood',side*9.25,1.35,z,.45,2.5,1.6);
      for(let y=.4;y<2.5;y+=.42)for(let j=0;j<6;j++)k.bevel(j%3===0?'paper':j%3===1?'fabric':'red',side*9.0,y,z-.62+j*.24,.33,.3,.19);
    }
    if(type==='porter')for(let i=0;i<12;i++){k.box('paper',-7.3+i*.58,1.46,6,.38,.045,.23);}
  }
  if(type==='bar'){
    for(const z of [6,12,18]){pendant(k,4,2.7,z,'ochre');mug(k,3.5,.84,z);mug(k,4.5,.84,z);lightPoints.push({position:[4,2.55,z],color:0xffba70,intensity:42});}
    for(let z=5;z<21;z+=.6){k.cylinder('glass',-5,1.51,z,.07,.20);k.torus('metal',-5,1.62,z,.071,.008,Math.PI/2);}
  }
  if(['park','farm'].includes(type)){
    for(const s of [-1,1])for(const z of [2,10,18]){
      k.cylinder('wood',s*9.1,.73,z,.21,.6);k.torus('metal',s*9.1,.51,z,.215,.025,Math.PI/2);k.torus('metal',s*9.1,.96,z,.215,.025,Math.PI/2);
      k.beam('wood',[s*9.1,.4,z],[s*9.1,1.5,z+.16],.021);k.bevel('metal',s*9.1,.37,z,.16,.27,.035);
    }
  }
  if(type==='laundry')for(const s of [-1,1])for(const z of [6,10,14,18,22]){
    for(let j=0;j<7;j++)k.box('darkMetal',s*7-.75+j*.25,1.2,z-.795,.04,.17,.017);
    k.cylinder('brass',s*7-.8,1.31,z-.806,.046,.035,Math.PI/2);k.bevel('paper',s*7+.25,1.32,z-.81,.33,.10,.008);
  }
  for(const z of [4,12,20])for(const x of [-9.72,9.72]){
    k.box('darkMetal',x,.006,z,.24,.01,1.25);for(let j=0;j<9;j++)k.box('metal',x,.014,z-.55+j*.14,.20,.007,.042);
  }
  root.userData.lightPoints=lightPoints;root.userData.detailRevision=2;
}
function dressCafeteria(k,root,tables={}){
  const rows=tables.rows||[12.8,17,22,27,32],columns=tables.columns||[-11,-5,2,9],clear=tables.clear||null;
  for(const s of [-1,1])for(const z of [12,20,28,36]){
    for(let j=0;j<7;j++)k.box('darkConcrete',s*(17.2+j*.07),4.2,z,.035,7.7,.78);
    k.bevel('wood',s*17.54,1.0,z,.22,.075,3.0);for(const dz of [-1.12,1.12])k.box('metal',s*17.65,.68,z+dz,.1,.64,.08);
  }
  for(let x=-16;x<=16;x+=4)k.box('brass',x,.006,24,.016,.009,28);
  for(const z of [11,19,27,35])k.box('brass',0,.007,z,35,.009,.016);
  for(const x of [-15.8,-12.5,-9.2]){
    for(let j=0;j<3;j++){k.bevel('metal',x-.95+j*.9,1.53,7,.72,.075,.95);k.bevel('black',x-.95+j*.9,1.566,7,.6,.015,.78);}
    for(const dx of [-1.3,1.3])k.cylinder('metal',x+dx,1.9,7,.018,.8);
    k.box('glass',x,2.14,7,2.65,.018,1.32);pendant(k,x,3.0,7,'ochre');
  }
  k.bevel('enamel',-6.1,1.74,7,.65,1.12,.65);wallGauge(k,-6.1,1.99,7.36,.10);
  for(const dx of [-.18,.18]){k.beam('metal',[-6.1+dx,1.55,7.3],[-6.1+dx,1.55,7.49],.025);k.cylinder('black',-6.1+dx,1.6,7.51,.026,.09);}
  for(const z of rows)for(const x of columns){
    if(clear&&x===clear[0]&&z===clear[1])continue;
    k.bevel('metal',x,.85,z,.3,.038,.2);for(let j=0;j<6;j++)k.box('paper',x,.8755+j*.013,z,.19,.013,.11);mug(k,x+1.15,.837,z-.27);
  }
  hangingSign(root,k.m,'RETURN TRAYS',[0,3.0,9.83],2.3,.3,0,8.3,{glow:.1});
  root.userData.detailRevision=2;
}
const REPAIR_COUNTER=Object.freeze({x:6.52,z:6.35,surface:.835,top:.855,clear:.30});

function dressBazaar(k,root){
  for(const side of [-1,1])for(let row=0;row<3;row++){
    const z=4.5+row*6.55,x=side*6.6,front=side*3.3,ry=side===1?-Math.PI/2:Math.PI/2;
    for(let j=0;j<14;j++){const zz=z-2.56+j*.395;k.bevel(row%2?'rug':'fabric',front-side*.7,3.15,zz,.66,.2,.37);}
    for(const dz of [-1.3,1.3])k.box('darkMetal',front,1.48,z+dz,.075,2.9,.075);
    k.bevel('enamel',side*8.83,1.0,z-1.7,.80,.3,.50);wallGauge(k,side*8.83,1.24,z-1.96,.14,Math.PI);
    for(let j=0;j<3;j++){
      const xx=x-1.3+j*1.25;
      if(Math.abs(xx-REPAIR_COUNTER.x)<.535+REPAIR_COUNTER.clear
        &&Math.abs(z+1.85-REPAIR_COUNTER.z)<.38+REPAIR_COUNTER.clear)continue;
      k.bevel('wood',xx,.92,z+1.85,1.07,.19,.76);for(let n=0;n<5;n++)k.box('wood',xx-.42+n*.21,1.01,z+2.22,.06,.2,.035);
    }
    for(let j=0;j<8;j++){const zz=z-2.0+j*.48;k.cylinder('enamel',side*9.21,1.07,zz,.09,.24);k.cylinder('brass',side*9.21,1.20,zz,.095,.025);}
    wallSign(root,k.m,row===0?'RATION BOOKS':row===1?'REPAIR & REUSE':'TELEGRAMS',[front-side*.207,1.64,z-2.05],.87,.27,ry,.002,{background:'#c2b994',color:'#363c31',glow:.05});
  }
  for(const z of [1.2,7.8,14.4,21])k.portal('concrete',0,0,z,5.65,7.85,.20,0,1.0,.14);
  root.userData.detailRevision=2;
}

function dressWorkshop(k,root){
  for(const side of [-1,1])for(const z of [6,13,20]){
    const x=side*6.5;
    k.bevel('darkMetal',x,1.34,z,.89,.83,.73);
    k.bevel('green',x,1.37,z-.39,.81,.69,.09);
    k.portal('black',x,1.13,z-.455,.53,.41,.04,0,.075,.04);
    k.bevel('screen',x,1.34,z-.443,.48,.35,.025);
    for(const y of [1.16,1.29,1.42])k.cylinder('brass',x+.32,y,z-.46,.038,.07,Math.PI/2);
    for(let j=0;j<8;j++)k.box('black',x-.26+j*.074,1.81,z,.026,.02,.38);
    k.bevel('pale',x+1.07,1.08,z-.02,.77,.43,.52);
    k.bevel('black',x+.95,1.1,z-.3,.35,.25,.028);
    for(let j=0;j<6;j++)k.box('indicator',x+.81+j*.05,1.09+Math.sin(j*1.6)*.06,z-.321,.036,.022,.004);
    for(const dx of [1.28,1.39])for(const y of [1.01,1.17])k.cylinder('metal',x+dx,y,z-.32,.026,.04,Math.PI/2);
    k.cylinder('darkMetal',x-1.22,.86,z+.36,.17,.06);
    k.beam('metal',[x-1.22,.9,z+.36],[x-1.08,1.63,z+.35],.022);
    k.beam('metal',[x-1.08,1.63,z+.35],[x-.52,1.99,z+.2],.022);
    for(const p of [[x-1.08,1.63,z+.35],[x-.52,1.99,z+.2]])k.sphere('brass',...p,.05);
    k.sphere('green',x-.5,1.94,z+.14,.2,.12,.22);k.sphere('lamp',x-.5,1.87,z+.14,.15,.035,.17);
    for(let j=0;j<8;j++)k.torus('brass',x-.5,.91,z+.4+j*.013,.13,.012,Math.PI/2);
    k.beam('darkMetal',[x+.42,.91,z-.15],[x+.67,.93,z+.28],.045);
    k.beam('metal',[x+.67,.93,z+.28],[x+.82,.93,z+.53],.014);
    const points=[new THREE.Vector3(x+.3,1.09,z-.29),new THREE.Vector3(x+.5,.88,z-.6),new THREE.Vector3(x-.4,.79,z-.72),new THREE.Vector3(x-.8,.87,z-.1)];
    const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),18,.013,5,false),wire=new THREE.Mesh(g,k.m.black);wire.userData.ownedGeometry=true;root.add(wire);
    k.bevel('metal',x-1.2,.88,z-.2,.54,.035,.52);
    for(let j=0;j<7;j++)k.cylinder('brass',x-1.4+j*.059,.92,z-.15,.021,.08);
    addSign(root,'REPAIR / RETURN',[x,2.45,z+.65],1.9,.24,Math.PI,{background:'#473d2e',color:'#c9c1a2'});
    k.box('wood',side*9.3,1.95,z,.08,1.6,2.7);
    for(let j=0;j<8;j++){
      const zz=z-1.05+j*.3;k.cylinder('darkMetal',side*9.2,1.83,zz,.028,.55);
      if(j%2)k.beam('metal',[side*9.12,2.13,zz-.075],[side*9.12,2.13,zz+.075],.052);
      else k.torus('metal',side*9.15,2.13,zz,.065,.016,0,Math.PI/2);
    }
  }
  for(const x of [-7.8,7.8]){
    k.box('metal',x,4.38,12,.45,.18,22);
    for(let z=1.5;z<23;z+=.45)k.box('darkMetal',x,4.51,z,.58,.035,.035);
    for(const dx of [-.13,0,.13])k.cylinder('black',x+dx,4.53,12,.034,22,Math.PI/2);
  }
}

function buildCafeteriaCeiling(m){
  const k=new Kit(m),root=new THREE.Group();root.name='cafeteria-petal-ceiling';
  const rounded=(p,w,d,r)=>{const x=-w/2,z=-d/2;p.moveTo(x+r,z);p.lineTo(x+w-r,z);p.quadraticCurveTo(x+w,z,x+w,z+r);p.lineTo(x+w,z+d-r);p.quadraticCurveTo(x+w,z+d,x+w-r,z+d);p.lineTo(x+r,z+d);p.quadraticCurveTo(x,z+d,x,z+d-r);p.lineTo(x,z+r);p.quadraticCurveTo(x,z,x+r,z);};
  for(const [w,d,r,y,depth] of [[35,29,5.7,8.03,.30],[33.5,27.5,5.4,7.80,.26],[31.9,25.9,5.1,7.57,.22]]){
    const shape=new THREE.Shape(),hole=new THREE.Path();rounded(shape,w,d,r);rounded(hole,w-.58,d-.58,r-.29);shape.holes.push(hole);
    const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.07,bevelThickness:.06,bevelSegments:3,curveSegments:16,steps:1});g.rotateX(Math.PI/2);k.mesh(g,'concrete',0,y,24);
  }
  k.cylinder('darkConcrete',0,7.45,24,12.5,.32);k.cylinder('concrete',0,7.20,24,2.13,.18);
  k.cylinder('coldLamp',0,7.094,24,1.82,.035);
  const petal=new THREE.Shape();petal.moveTo(2.55,-.19);
  petal.bezierCurveTo(4.4,-.44,8.6,-1.90,10.5,-1.47);petal.bezierCurveTo(12.1,-1.15,12.1,1.15,10.5,1.47);petal.bezierCurveTo(8.6,1.90,4.4,.44,2.55,.19);petal.quadraticCurveTo(2.25,0,2.55,-.19);
  const geometry=new THREE.ExtrudeGeometry(petal,{depth:.045,bevelEnabled:true,bevelThickness:.025,bevelSize:.04,bevelSegments:3,curveSegments:18,steps:1});geometry.rotateX(Math.PI/2);
  for(let i=0;i<16;i++)k.mesh(geometry,'lamp',0,7.10,24,1,1,1,0,i*Math.PI/8);
  for(const [r,y,t] of [[2.14,7.1,.075],[12.13,7.12,.12],[12.58,7.34,.12]])k.torus('concrete',0,y,24,r,t,Math.PI/2);
  for(const x of [-15,15])for(const z of [14,24,34]){k.bevel('darkMetal',x,7.99,z,.80,.17,2.6);k.bevel('lamp',x,7.88,z,.46,.025,2.13);}
  root.add(k.group());root.userData.petals=16;return root;
}

function repairDrop(k){
  const {x,z,surface,top}=REPAIR_COUNTER;
  k.bevel('linen',x,(surface+top)/2,z,.52,top-surface,.34);
  k.box('ochre',x+.185,top+.006,z-.085,.075,.012,.05);              // the repair ticket
  k.cylinder('brass',x-.205,top+.017,z+.055,.019,.034);             // a loupe, stood on end
  k.torus('brass',x-.205,top+.035,z+.055,.018,.004,0);
  for(let i=0;i<4;i++)k.cylinder('darkMetal',x-.115+i*.032,top+.005,z+.105,.005,.01);   // spare pins
  k.cylinder('fabric',x+.02,top+.04,z+.30,.038,.34,Math.PI/2);
}
function buildBazaar(m){
  const root=new THREE.Group(),k=new Kit(m),solids=[],floors=[],lightPoints=[];
  const box=(mat,x,y,z,w,h,d,solid=true)=>{k.box(mat,x,y,z,w,h,d);if(solid)solids.push({x,z,w,d,y0:y-h/2,y1:y+h/2});};
  const floor=(x,z,w,d,y=0)=>{box('floor',x,y-.15,z,w,.3,d,false);floors.push({x,z,w,d,y});};
  const label=(t,x,y,z,w=2.6,ry=Math.PI)=>addSign(root,t,[x,y,z],w,.34,ry);
  floor(0,12,20,24);box('darkConcrete',0,9.1,12,20,.28,24,false);
  for(const side of [-1,1]){
    box('darkConcrete',side*10.1,4.5,12,.2,9,24);
    box('darkConcrete',side*5.78,4.5,24.12,8.45,9,.24);
    box('darkConcrete',side*6,4.5,0,8,9,.24);
  }
  box('darkConcrete',0,6.5,24.12,3.1,5,.24);
  const stores=['BAKERY','GREENGROCER','WIRELESS REPAIRS','DRAPER','IRONMONGER','PAWNBROKER'];
  const rng=random(10018);
  for(const side of [-1,1])for(let row=0;row<3;row++){
    const z=4.5+row*6.55,cx=side*6.6,front=side*3.3,ry=side===1?-Math.PI/2:Math.PI/2;
    const n=(side===1?3:0)+row,name=stores[n];
    box('pale',cx,1.8,z-2.85,6.6,3.6,.2);box('pale',cx,1.8,z+2.85,6.6,3.6,.2);
    box('pale',front,1.8,z-2.02,.36,3.6,1.55);box('pale',front,1.8,z+2.02,.36,3.6,1.55);
    box('pale',front,3.26,z,.36,.68,2.5);k.portal('concrete',front,0,z,2.5,2.93,.5,ry,.4,.2);
    k.slab('concrete',side*3.45,3.65,z,2.25,6.12,.44,.48);
    for(let j=0;j<5;j++)k.bevel('darkConcrete',side*2.29,3.48+j*.09,z,.07,.034,5.45);
    box('concrete',front,5.9,z,.45,4,5.65);
    for(const dz of [-1.4,1.4]){
      k.portal('darkConcrete',front-side*.27,4.45,z+dz,1.72,2.45,.22,ry,.36,.12);
      k.box('window',front-side*.23,5.67,z+dz,.02,2.4,1.68);
      k.box('darkMetal',front-side*.31,5.66,z+dz,.055,2.15,.05);
    }
    for(const dz of [-2.55,2.55]){
      k.cylinder('metal',front-side*.4,3.7,z+dz,.045,7.4);
      for(const y of [1.5,3.1,5.2])k.torus('rust',front-side*.4,y,z+dz,.068,.018,Math.PI/2);
    }
    wallSign(root,m,name,[front-side*.277,3.32,z],2.3,.34,ry,.07);fixture(k,front-side*.6,3.38,z,1.7,false,true);
    lightPoints.push({position:[side*2.2,2.8,z],color:n===0||n===4?0xffab68:0xb7d2c9,intensity:70});
    const counterZ=z+1.85;
    table(k,cx,counterZ,4.3,1.1);solids.push({x:cx,z:counterZ,w:4.3,d:1.1,y0:0,y1:.9});
    shelf(k,side*8.9,z-1.7,1.25,2.2);
    if(n===0||n===1){
      for(let tray=0;tray<3;tray++){
        const x=cx-1.4+tray*1.3;k.bevel('metal',x,.87,counterZ,1.17,.09,.82);
        for(let j=0;j<9;j++){const xx=x+(j%3-1)*.3,zz=counterZ+(Math.floor(j/3)-1)*.25;k.sphere(n===0?'bread':'leafLight',xx,1.02,zz,n===0?.17:.11,.11,.1);}
      }
      for(const dz of [-.9,.9]){k.cylinder('darkMetal',side*2.5,3.1,z+dz,.018,1.1);k.sphere('red',side*2.5,2.57,z+dz,.27,.2,.27);k.cylinder('redLamp',side*2.5,2.49,z+dz,.23,.018);}
    }else if(n===2||n===5){
      for(let i=0;i<7;i++){const x=cx-1.7+i*.53;k.bevel(i%2?'green':'metal',x,1.01,counterZ,.43,.25,.42);for(let j=0;j<3;j++)k.cylinder('brass',x-.13+j*.13,1.16,counterZ,.022,.07);}
      for(let i=0;i<5;i++)k.torus('rust',cx-1.1+i*.52,1.1,counterZ-.3,.14,.024,Math.PI/2);
    }else if(n===3){
      for(let i=0;i<7;i++){if(i===3&&side===1&&row===0)continue;const x=cx-1.55+i*.49;k.bevel(i%3===0?'blue':i%3===1?'fabric':'linen',x,.96,counterZ,.44,.27,.85);}
      if(side===1&&row===0)repairDrop(k);
      k.beam('metal',[side*8.3,2.45,z-2.3],[side*8.3,2.45,z+1.1],.025);
      for(let i=0;i<7;i++)k.bevel(i%2?'linen':'fabric',side*8.3,1.85,z-2+i*.42,.6,1.1,.11);
    }else{
      for(let i=0;i<8;i++){const x=cx-1.65+i*.47;k.cylinder('metal',x,1.08,counterZ,.15,.38);k.torus('metal',x,1.29,counterZ,.17,.025,Math.PI/2);k.beam('brass',[x,1.32,counterZ],[x,1.6,counterZ],.019);}
    }
    const banner=wallSign(root,m,'CORONATION\nDAY',[front-side*.277,5.5,z+2.2],.6,2.2,ry,.027,{color:'#c3ab7c',background:n%2?'#254b4b':'#6b3427',font:'bold 70px Georgia',border:true});
    void banner;
  }
  hangingSign(root,m,'THE HIGH STREET',[0,4.1,.3],4.7,.5,0,8.95);
  hangingSign(root,m,'SERVICE GALLERY  ↔',[0,3.7,23.88],2.85,.34,Math.PI,4.0);
  for(const z of [3,9.5,16,22]){
    k.beam('darkMetal',[-3,6.7,z],[3,6.7,z+.7],.018);
    for(let j=0;j<9;j++){
      const x=-2.7+j*.65,top=6.7-.35*Math.sin(j/8*Math.PI),geom=new THREE.BufferGeometry();
      geom.setAttribute('position',new THREE.Float32BufferAttribute([x,top,z,x+.45,top,z+.07,x+.25,top-.7,z+.05],3));geom.computeVertexNormals();
      k.mesh(geom,j%3===0?'navy':j%3===1?'white':'red');k.mesh(geom,j%3===0?'navy':j%3===1?'white':'red',0,0,.012);
    }
  }
  for(const x of [-2.12,2.12])for(let z=1;z<24;z+=.26)k.box('darkMetal',x,.018,z,.2,.02,.09);
  for(const x of [-9.6,9.6])pipe(k,x,12,8.5,23,.18,'rust');
  dressBazaar(k,root);root.add(k.group());root.userData={...root.userData,solids,floors,interactions:[],animated:[],type:'bazaar',lightPoints};return root;
}

const RANGE = Object.freeze({
  x: 26, z: 13, width: 16, depth: 22,      // x 18..34, z 2..24
  door: 24,                                 // the wall it shares with the station
  line: 20.5,                               // where the shooter stands
  targets: 7.5,                             // where the targets hang
  backstop: 3.2,
  height: 4.7,
});
const LONG = ['rifle', 'shotgun', 'sniper', 'smg'];

function buildGunRange(m) {
  const root = new THREE.Group();
  root.name = 'sheriff-gun-range';
  const k = new Kit(m), solids = [], floors = [], interactions = [], targets = [];
  const box = (mat, x, y, z, w, h, d, solid = true) => {
    k.box(mat, x, y, z, w, h, d);
    if (solid) solids.push({ x, z, w, d, y0: y - h / 2, y1: y + h / 2 });
  };
  const { x: cx, z: cz, width, depth, height } = RANGE;
  k.box('floor', cx, -.2, cz, width, .4, depth);
  floors.push({ x: cx, z: cz, w: width, d: depth, y: 0 });
  box('darkConcrete', cx, height + .2, cz, width, .4, depth, false);          // ceiling
  box('pale', cx - width / 2, height / 2, cz, .3, height, depth);             // west
  box('pale', cx + width / 2, height / 2, cz, .3, height, depth);             // east
  box('pale', cx, height / 2, cz - depth / 2, width, height, .3);             // far end, behind the backstop
  for (const side of [-1, 1]) box('pale', cx + side * 3.15, height / 2, RANGE.door, 9.7, height, .3);
  box('pale', cx, height - .55, RANGE.door, 2.6, 1.1, .3);
  addSign(root, 'RANGE', [cx, 3.42, RANGE.door - .17], 2.2, .42, Math.PI);
  const bs = RANGE.backstop;
  k.bevel('darkMetal', cx, 1.55, bs, width - .8, 3.1, .35, 0);
  for (let i = 0; i < 9; i++) k.beam('rust', [cx - width / 2 + .9 + i * 1.7, .1, bs + .3], [cx - width / 2 + .9 + i * 1.7, 3.05, bs + .12], .045);
  box('soil', cx, .55, bs + .75, width - .8, 1.1, 1.2);
  k.bevel('darkMetal', cx, 1.18, bs + 1.35, width - .8, .12, .5);
  addSign(root, 'NO ENTRY BEYOND THIS LINE', [cx, 3.35, bs + .2], 5.2, .4, 0);
  const lanes = [-6, -2, 2, 6].map(dx => cx + dx);
  for (const x of [cx - 4, cx, cx + 4]) box('pale', x, .8, RANGE.line - 1.9, .1, 1.6, 4.6);
  for (let i = 0; i < lanes.length; i++) {
    const x = lanes[i];
    box('green', x, .45, RANGE.line, 2.4, .9, .72);
    k.bevel('metal', x, .93, RANGE.line, 2.5, .08, .8);
    k.box('darkMetal', x, .9, RANGE.line - .42, 2.5, .05, .04);
    for (const dx of [-.5, .5]) k.cylinder('rust', x + dx, 1.03, RANGE.line - .12, .055, .5, 0, 0, Math.PI / 2);
    k.bevel('darkMetal', x + .85, .99, RANGE.line + .1, .5, .05, .34);
    addSign(root, `LANE ${i + 1}`, [x, 2.55, RANGE.line - .1], 1.15, .3, 0);
  }
  for (let i = 0; i < lanes.length; i++) {
    const x = lanes[i], z = RANGE.targets;
    k.beam('darkMetal', [x - 1.05, 0, z], [x - 1.05, 2.9, z], .045);
    k.beam('darkMetal', [x + 1.05, 0, z], [x + 1.05, 2.9, z], .045);
    k.beam('darkMetal', [x - 1.05, 2.85, z], [x + 1.05, 2.85, z], .04);

    const paper = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.28), 'paper');
    paper.position.set(x, 1.72, z + .02);
    paper.userData.ownedGeometry = paper.userData.ownedMaterial = true;
    root.add(paper);
    const figure = new THREE.Mesh(new THREE.PlaneGeometry(.42, .96), 'black');
    figure.position.set(x, 1.78, z + .035);
    figure.userData.ownedGeometry = figure.userData.ownedMaterial = true;
    root.add(figure);

    const plate = new THREE.Group();
    plate.position.set(x, 1.05, z - .35);
    const pk = new Kit(m);
    pk.cylinder('metal', 0, 0, 0, .21, .035, Math.PI / 2);
    pk.torus('darkMetal', 0, 0, .02, .215, .02, Math.PI / 2);
    plate.add(pk.group());
    root.add(plate);
    k.beam('darkMetal', [x, 0, z - .35], [x, .84, z - .35], .035);

    targets.push({ lane: i + 1, plate, paper, figure, x, z, swing: 0, rate: 0, hits: 0 });
  }
  racks72(k,root,solids);
  addSign(root, 'LONG ARMS', [RANGE.x - RANGE.width / 2 + .2, 3.15, RANGE.targets + 6], 3, .38, Math.PI / 2);
  addSign(root, 'SIDEARMS', [RANGE.x + RANGE.width / 2 - .2, 3.15, RANGE.targets + 6], 3, .38, -Math.PI / 2);
  const ammoZ = RANGE.line + 1.6;
  box('green', cx - 6.2, .55, ammoZ, 2.6, 1.1, .9);
  k.bevel('metal', cx - 6.2, 1.14, ammoZ, 2.7, .09, 1);
  for (const dx of [-.7, 0, .7]) for (const dz of [-.2, .2]) k.cylinder('brass', cx - 6.2 + dx, 1.26, ammoZ + dz, .085, .16);
  addSign(root, 'AMMUNITION', [cx - 6.2, 2.05, ammoZ - .5], 2.2, .34, 0);
  
  solids.push({ x: cx - 6.2, z: ammoZ, w: 2.6, d: .9, y0: 0, y1: 1.2 });
  
  box('green', cx + 6.2, .55, ammoZ, 2.6, 1.1, .9);
  k.bevel('metal', cx + 6.2, 1.14, ammoZ, 2.7, .09, 1);
  for (let i = 0; i < 3; i++) {
    const z = RANGE.line + 2.9 + i * .1, x = cx + 4.4 + (i % 2) * .9;
    box('wood', x, .22 + i * .44, z, .84, .42, .58);
    k.box('brass', x, .22 + i * .44, z - .3, .3, .1, .02);
  }
  for (let i = 0; i < 4; i++) {
    const z = RANGE.door - 1.1, x = cx - 1.8 + i * 1.2;
    k.beam('darkMetal', [x, 2.1, z], [x, 1.95, z], .02);
    k.torus('red', x, 1.87, z, .11, .045, Math.PI / 2);
    k.box('darkMetal', x, 1.87, z, .24, .1, .05);
  }
  addSign(root, 'HEARING PROTECTION BEYOND THIS POINT', [cx, 2.55, RANGE.door - .95], 4.6, .34, Math.PI);
  for (const z of [RANGE.targets - 1.5, RANGE.targets + 1, RANGE.targets + 7, RANGE.line + 1.5])
    for (const x of [cx - 5, cx + 5]) fixture(k, x, height - .18, z, 3.2);

  root.add(k.group());
  root.userData = { solids, floors, interactions, targets };
  return { root, solids, floors, interactions, targets };
}
const TABLE_ROWS=Object.freeze([12.8,17,22,27,32]);
const TABLE_COLUMNS=Object.freeze([-11,-5,2,9]);
const TABLE_TOP=.835;
const BOOK_TABLE=Object.freeze([2,32]);

function makeDisplayGeometry(w,h,radius=34){
  const positions=[],uv=[],indices=[],cols=96,rows=16,r=1.15;
  for(let i=0;i<=cols;i++){const x=(i/cols-.5)*w,dx=Math.max(0,Math.abs(x)-(w/2-r)),clip=r-Math.sqrt(Math.max(0,r*r-dx*dx));for(let j=0;j<=rows;j++){const y=clip+(h-2*clip)*j/rows;positions.push(x,y,radius-Math.sqrt(radius*radius-x*x));uv.push(i/cols,y/h);}}
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const a=i*(rows+1)+j,b=(i+1)*(rows+1)+j;indices.push(a,b,b+1,a,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function buildTopFloor(m) {
  const root=new THREE.Group(),k=new Kit(m),solids=[],floors=[],interactions=[],animated=[],doors=[];
  const box=(mat,x,y,z,w,h,d,solid=true)=>{k.box(mat,x,y,z,w,h,d);if(solid)solids.push({x,z,w,d,y0:y-h/2,y1:y+h/2});};
  const floor=(x,z,w,d,y=0)=>{box('floor',x,y-.2,z,w,.4,d,false);floors.push({x,z,w,d,y});};
  const label=(t,x,y,z,w=4,h=.5,ry=Math.PI)=>addSign(root,t,[x,y,z],w,h,ry);
  const wall=(x,z,w,d,h=8.3)=>box('pale',x,h/2,z,w,h,d);
  wall(-6,0,8,.25);wall(6,0,8,.25);
  floor(0,5,20,10);floor(0,24.5,36,29);floor(0,39.5,36,1);
  wall(-10,5,.3,10);wall(10,5,.3,10);wall(-14,10,8,.3);wall(14,10,8,.3);
  wall(-18,25,.35,30);wall(18,17,.35,14);wall(18,36,.35,8);wall(0,40,36,.35);
  box('darkConcrete',0,8.5,25,36,.4,30,false);box('darkConcrete',0,8.5,5,20,.4,10,false);
  for(const z of [10,18,26,34,39]){k.box('concrete',0,7.9,z,36,.7,.75);for(const x of [-17.65,17.65]){k.bevel('concrete',x,4,z,.8,8,.9);k.box('darkConcrete',x,.55,z,.94,1.1,1.05);}}
  root.add(buildCafeteriaCeiling(m));
  for(const x of [-17.45,17.45])for(const z of [14,22,36]){k.bevel('brass',x,3.3,z,.22,.75,.35);k.sphere('lamp',x,3.4,z,.18,.27,.18);}
  for(const z of TABLE_ROWS)for(const x of TABLE_COLUMNS){
    table(k,x,z,3.3,1.4,'tabletop');solids.push({x,z,w:3.3,d:1.4,y0:0,y1:.9});
    for(const dx of [-1.05,0,1.05]){chair(k,x+dx,z-1.15);chair(k,x+dx,z+1.15);for(const side of [-1,1])solids.push({x:x+dx,z:z+side*1.15,w:.48,d:.5,y0:0,y1:.96});}
    if(x===BOOK_TABLE[0]&&z===BOOK_TABLE[1])continue;
    k.bevel('metal',x,TABLE_TOP+.009,z,1.65,.018,.64);
    k.cylinder('white',x+.6,TABLE_TOP+.018+.065,z,.085,.13);k.cylinder('white',x-.6,TABLE_TOP+.028,z,.22,.02);
  }
  for(const x of [-15.8,-12.5,-9.2]){box('green',x,.7,7,3.1,1.4,1.5);k.bevel('metal',x,1.45,7,3.2,.1,1.6);}
  for(let j=0;j<10;j++){k.cylinder('white',-16+j*.7,1.57,7,.2,.15);}
  k.box('darkMetal',0,4.1,1.10,5.2,.82,.10);for(const x of [-2,2])k.beam('metal',[x,4.48,1.10],[x,8.3,1.10],.016);
  label('CANTEEN',0,4.1,1,5,.7);hangingSign(root,m,'GUARD ROOM  →',[15,3.7,30],3.1,.4,Math.PI/2,8.3);
  const frame=new THREE.Mesh(makeDisplayGeometry(31.1,7.3),m.darkMetal);frame.position.set(0,.35,39.56);frame.rotation.y=Math.PI;frame.userData.ownedGeometry=true;root.add(frame);
  const screen=new THREE.Mesh(makeDisplayGeometry(30,6.8),'SCREEN');screen.rotation.y=Math.PI;screen.position.set(0,.6,39.34);screen.userData.ownedGeometry=true;screen.userData.ownedMaterial=true;root.add(screen);
  for(const x of [-16.15,16.15]){k.bevel('concrete',x,4.0,38.1,.55,7.8,.65);for(const y of [.22,7.62])k.bevel('darkConcrete',x,y,38.1,.72,.18,.80);}
  for(const side of [-1,1])for(const y of [.2,.38,7.6])k.bevel('darkConcrete',side*17.77,y,25,.09,.12,29.6);
  floor(26,34,16,20);wall(21.3,24,6.8,.3,4.7);wall(30.7,24,6.8,.3,4.7);wall(34,34,.3,20,4.7);wall(18,42,.3,4,4.7);
  box('darkConcrete',26,4.9,34,16,.4,20,false);
  for(const x of [22,28])for(const z of [29,35]){desk(k,x,z);chair(k,x,z+1);solids.push({x,z,w:2,d:1,y0:0,y1:1.5});}
  for(const x of [20,22,24]){box('green',x,1.25,42,1.6,2.5,.7);for(const y of [.4,.9,1.4,1.9]){k.box('brass',x,y,41.61,.28,.04,.03);}}
  {
    const rx=-6.1,rz=4.3,ry=0;
    const at=(x,y,z)=>[rx+Math.cos(ry)*x+Math.sin(ry)*z,y,rz-Math.sin(ry)*x+Math.cos(ry)*z];
    const put=(mat,x,y,z,w,h,d)=>{const p=at(x,y,z);k.box(mat,p[0],p[1],p[2],ry?d:w,h,ry?w:d);};
    for(const x of [-.78,.78])put('darkMetal',x,.47,0,.09,.94,.34);
    put('darkMetal',0,.055,0,1.68,.11,.34);
    put('wood',0,.905,0,1.68,.07,.38);                       // the writing shelf
    solids.push({x:at(0,0,0)[0],z:at(0,0,0)[2],w:1.74,d:.42,y0:0,y1:.94});
    put('wood',0,1.40,-.10,1.68,.035,.26);                   // pigeonholes
    for(const y of [1.08,1.24])put('wood',0,y,-.10,1.62,.018,.24);
    for(let i=0;i<6;i++)put('wood',-.66+i*.264,1.24,-.10,.018,.35,.24);
    for(let r=0;r<3;r++)for(let c=0;c<5;c++)if((r+c)%3)put('paper',-.53+c*.264,1.32-r*.16,-.06,.13,.005,.16);
    put('black',0,1.55,-.10,1.62,.13,.025);                  // the chalked shift list
    for(let r=0;r<4;r++)for(let c=0;c<4;c++)put('pale',-.58+c*.39,1.59-r*.028,-.086,.24,.005,.003);
    addSign(root,'MESSENGERS',at(0,1.75,-.10).map((v,i)=>i===1?v:v),1.5,.26,ry+Math.PI,{background:'#34453b'});
  }
  hangingSign(root,m,'GUARD ROOM',[26,3.8,24.2],6,.7,0,4.7);for(const z of [28,37])fixture(k,26,4.55,z,5);
  const dutyFrame=new THREE.Mesh(new THREE.BoxGeometry(.10,1.18,1.86),m.darkMetal);dutyFrame.position.set(33.79,2.28,32);dutyFrame.userData.ownedGeometry=true;root.add(dutyFrame);
  const dutyScreen=new THREE.Mesh(new THREE.PlaneGeometry(1.66,.96),'SCREEN');
  dutyScreen.rotation.y=-Math.PI/2;dutyScreen.position.set(33.72,2.28,32);dutyScreen.userData.ownedGeometry=true;dutyScreen.userData.ownedMaterial=true;root.add(dutyScreen);
  wall(21,44,6,.3,4.7);wall(31,44,6,.3,4.7);box('pale',26,4.25,44,4,.9,.3);
  floor(26,49,8,10);wall(30,49,.3,10,4.7);wall(22,45,.3,2,4.7);wall(22,53,.3,2,4.7);box('darkConcrete',26,4.85,49,8,.3,10,false);
  floor(18,49,8,6);wall(14,49,.3,6,3.7);wall(18,46,8,.3,3.7);wall(18,52,8,.3,3.7);box('pale',18,3.85,49,8,.3,6,false);
  bed(k,15.3,49);k.box('wood',19.5,.5,51.5,2,.15,.5);hangingSign(root,m,'CELL 3',[21.8,2.8,47],2,.35,Math.PI/2,3.7);
  const cellFrame=new THREE.Mesh(new THREE.BoxGeometry(.12,1.5,2.4),m.darkMetal);cellFrame.position.set(14.28,1.85,49);cellFrame.userData.ownedGeometry=true;root.add(cellFrame);
  const cellScreen=new THREE.Mesh(new THREE.PlaneGeometry(2.16,1.28),'SCREEN');
  cellScreen.rotation.y=Math.PI/2;cellScreen.position.set(14.35,1.85,49);cellScreen.userData.ownedGeometry=true;cellScreen.userData.ownedMaterial=true;root.add(cellScreen);
  fixture(k,17,3.6,49,2.2);
  for(const z of [46.2,46.45,46.7,47,47.25,50.75,51,51.3,51.6,51.8])k.cylinder('darkMetal',22,1.6,z,.026,3.2);
  box('green',29,.55,49,1,1.1,5);for(const z of [47.5,49,50.5]){k.bevel('linen',29,1.18,z,.72,.13,.65);k.torus('brass',29,1.27,z,.17,.035,Math.PI/2);}
  wallSign(root,m,'DECONTAMINATION',[26,4.3,44.177],3.5,.42,0);fixture(k,26,4.5,49,3.2,true,true);
  floor(26,59,6,10);wall(23,59,.45,10,4.8);wall(29,59,.45,10,4.8);box('darkConcrete',26,5,59,6,.4,10,false);
  for(const x of [23.27,28.73])box('airlockTile',x,2.4,59,.075,4.8,9.7,false);
  for(const z of [54,64]){
    wall(23.5,z,1,.6,5);wall(28.5,z,1,.6,5);box('concrete',26,4.5,z,4.2,1,.65);
    const outline=(path,x,y,w,h,r)=>{path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r);path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h);path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r);path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);};
    const shape=new THREE.Shape(),hole=new THREE.Path();outline(shape,-2.9,-.25,5.8,5.5,1.2);outline(hole,-2.03,0,4.06,4.15,.55);shape.holes.push(hole);const frameGeo=new THREE.ExtrudeGeometry(shape,{depth:.55,bevelEnabled:true,bevelSize:.055,bevelThickness:.05,bevelSegments:2,steps:1,curveSegments:12});const frame=new THREE.Mesh(frameGeo,m.concrete);frame.position.set(26,0,z-.27);frame.castShadow=frame.receiveShadow=true;frame.userData.ownedGeometry=true;root.add(frame);
    const pivot=new THREE.Group(),dk=new Kit(m);pivot.position.set(26,0,z);
    dk.bevel('metal',0,2,0,3.95,4,.4);dk.box('green',0,2,-.23,3.4,3.45,.08);dk.beam('darkMetal',[-1.55,.25,-.29],[1.55,3.7,-.29],.035);dk.beam('darkMetal',[-1.55,3.7,-.29],[1.55,.25,-.29],.035);
    for(const x of [-1.65,1.65])dk.bevel('brass',x,2,-.32,.06,.5,.1);
    for(const x of [-1.78,1.78])for(const y of [.25,1.15,2.85,3.75])dk.cylinder('brass',x,y,-.27,.065,.1,Math.PI/2);
    pivot.add(dk.group());pivot.userData.live='air'+z;root.add(pivot);
    const id=z===54?'inner':'outer';doors.push({id,pivot,x:26,z,w:3.95,h:4,open:false,amount:0,requested:false,collider:null});
    for(const side of [-1,1]){label(id==='inner'?'INNER DOOR':'SURFACE',26,4.5,z+side*.36,2.7,.35,side<0?Math.PI:0);interactions.push({position:[26,1.5,z+side*1.25],label:`Cycle ${id} airlock door`,action:`airlock-${id}`});}
  }
  for(const z of [56,60,63]){fixture(k,23.32,2.7,z,1.4,true,true);fixture(k,28.68,2.7,z,1.4,true,true);}
  for(const x of [24,28])pipe(k,x,59,4.4,9,.08,'metal');
  for(let z=55;z<64;z+=.35)k.box('darkMetal',26,.008,z,4.8,.012,.06);
  hangingSign(root,m,'RANGE  ↓',[26,3.8,25.4],3.1,.4,0,4.7);
  const range=buildGunRange(m);root.add(range.root);
  solids.push(...range.solids);floors.push(...range.floors);interactions.push(...range.interactions);
  box('green',-6.1,.59,7,.86,1.18,.82);
  dressCafeteria(k,root,{rows:TABLE_ROWS,columns:TABLE_COLUMNS,clear:BOOK_TABLE});root.add(k.group());
  root.userData={...root.userData,spots:k.spots||[],solids,floors,interactions,animated,doors,type:'cafeteria',outsideScreen:screen,extraScreens:[cellScreen,dutyScreen],rangeTargets:range.targets,bespoke:true};return root;
}


function buildRoom(materials,type,level,wing,assets) {
  const root=new THREE.Group(),k=new Kit(materials), solids=[],interactions=[],animated=[];
  let livestock=null;
  const rng=random(level*107+wing*7919), H=SILO.roomHeight, W=SILO.roomHalf, D=SILO.roomDepth;
  const box=(mat,x,y,z,w,h,d,solid=true,ry=0)=>{(Math.min(w,h,d)>.22&&Math.max(w,h,d)<6?k.bevel.bind(k):k.box.bind(k))(mat,x,y,z,w,h,d,ry);if(solid)solids.push({x,z,w,d,y0:y-h/2,y1:y+h/2,ry});};
  const label=(text,x,y,z,w=3,h=.5,ry=Math.PI)=>{
    if(z<1.2&&y>3.4&&ry===Math.PI)ry=0;
    if(z>.8&&z<1.2&&y>3.4){k.box('darkMetal',x,y,z+.06,w+.12,h+.12,.08);for(const dx of [-w*.38,w*.38])k.beam('metal',[x+dx,y+h/2,z+.06],[x+dx,H-.1,z+.06],.012);}
    return addSign(root,text,[x,y,z],w,h,ry);
  };
  const prop=(name,x,z,scale=1,ry=0)=>{const source=assets[name];if(!source)return false;const model=source.clone(true);model.position.set(x,0,z);model.scale.setScalar(scale);model.rotation.y=ry;root.add(model);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());if(size.x<8&&size.z<8)solids.push({x:center.x,z:center.z,w:size.x,d:size.z,y0:0,y1:size.y});return true;};
  box('darkConcrete',-6,H/2,0,8,H,.24);box('darkConcrete',6,H/2,0,8,H,.24);
  box('floor',0,-.18,D/2,W*2,.36,D,false);
  box('darkConcrete',-W-.12,H/2,D/2,.24,H,D);box('darkConcrete',W+.12,H/2,D/2,.24,H,D);
  if(hasRearPassage(level,type)){
    for(const side of [-1,1])box('darkConcrete',side*5.775,H/2,D+.12,8.45,H,.24);
    box('darkConcrete',0,4.65,D+.12,3.1,2.3,.24);
    label('SERVICE GALLERY  ↔',0,3.8,D-.03,2.8,.32);
  }else box('darkConcrete',0,H/2,D+.12,W*2,H,.24);
  box('darkConcrete',0,H+.15,D/2,W*2,.3,D,false);
  for(const z of [3,10,17,23]){box('concrete',-W+.35,H/2,z,.7,H,.65);box('concrete',W-.35,H/2,z,.7,H,.65);k.box('concrete',0,H-.25,z,W*2,.5,.7);fixture(k,0,H-.6,z,3.2,false,type==='medical'||type==='water');}
  for(const x of [-8.8,8.8])pipe(k,x,D/2,H-.6,D,.12);
  k.box('darkMetal',0,3.7,.12,5.2,.82,.15);
  label(TYPE_NAMES[type]||type.toUpperCase(),0,3.7,.24,5,.68);

  const furnishings={
    residential(){
      for(const side of [-1,1])for(const row of [0,1]){
        const start=1+row*11.4,doorZ=start+3.7,homeX=u=>side*(1.5+u),base=start;
        const unitBox=(mat,u,y,v,w,h,d,solid=true)=>box(mat==='pale'&&level<18?'plaster':mat,homeX(u),y,base+v,w,h,d,solid);
        unitBox('pale',0,1.65,1.475,.14,3.3,2.95);unitBox('pale',0,1.65,7.975,.14,3.3,6.55);unitBox('pale',0,3.02,3.7,.14,.56,1.5);
        unitBox('pale',4.25,1.65,0,8.5,3.3,.14);unitBox('pale',4.25,1.65,11.3,8.5,3.3,.14);
        unitBox('pale',4.25,3.45,5.65,8.5,.2,11.3,false);
        for(const v of [2.95,4.45])unitBox('wood',0,1.35,v,.19,2.7,.09,false);
        k.portal('concrete',side*1.5,.02,doorZ,1.5,2.7,.22,side===1?-Math.PI/2:Math.PI/2,.23,.085);
        unitBox('pale',1.25,1.45,6.4,2.5,2.9,.12);unitBox('pale',6.4,1.45,6.4,4.2,2.9,.12);unitBox('pale',3.4,2.62,6.4,1.8,.55,.12);
        unitBox('pale',6,1.45,6.95,.12,2.9,1.1);unitBox('pale',6,1.45,10.05,.12,2.9,2.5);unitBox('pale',6,2.62,8.15,.12,.55,1.3);
        k.portal('concrete',homeX(5.8),.02,base+2.85,4.5,2.8,.2,side===1?-Math.PI/2:Math.PI/2,.42,.13);
        for(const v of [.46,5.24])unitBox('plaster',5.8,1.5,v,.16,3,.4);
        unitBox('plaster',5.8,3.03,2.85,.16,.35,4.5);
        for(const v of [1.5,2.9,4.3]){unitBox('blue',8,2.27,v,.9,.95,1.28,false);unitBox('metal',7.52,2.28,v,.03,.26,.06,false);}
        fixture(k,homeX(7.45),1.77,base+2.85,2.7,false,true);
        unitBox(row?'fabric':'linen',2.1,.43,2.2,2.5,.52,1);unitBox('fabric',2.1,.92,2.7,2.5,.75,.19);
        for(const u of [.84,3.36]){unitBox('wood',u,.65,2.2,.16,.75,1.08);k.beam('metal',[homeX(u),.44,base+1.8],[homeX(u),.74,base+2.4],.025);}
        for(const u of [1.36,2.1,2.84]){unitBox('fabric',u,.73,2.2,.7,.13,.84,false);unitBox('blue',u,.99,2.53,.52,.43,.19,false);}
        for(const u of [1.01,1.72,2.46,3.19])unitBox('linen',u,.806,2.19,.012,.015,.82,false);
        unitBox('red',2.2,.018,4.1,3.9,.024,2.15,false);table(k,homeX(2.2),base+4.1,1.6,.85);solids.push({x:homeX(2.2),z:base+4.1,w:1.6,d:.85,y0:0,y1:.85});
        unitBox('wood',2.2,.89,4.1,.4,.025,.28,false);k.cylinder('white',homeX(2.8),.93,base+4.1,.09,.13);
        unitBox('green',7.75,.5,2.8,1.1,1,4.1);unitBox('white',7.75,1.045,2.8,1.14,.09,4.15,false);
        unitBox('metal',7.75,1.11,1.8,.8,.035,.7,false);k.cylinder('metal',homeX(8.1),1.3,base+1.8,.026,.38);
        for(const u of [7.48,7.98])for(const v of [3.3,3.75])k.torus('black',homeX(u),1.12,base+v,.14,.028,Math.PI/2);
        for(const v of [1.2,2.2,3.2,4.2]){unitBox('brass',7.15,.72,v,.025,.035,.24,false);unitBox('wood',8.36,2.05,v,.04,.055,.8,false);k.cylinder('white',homeX(8.08),2.15,base+v,.12,.16);}
        unitBox('green',7.7,1.05,5.6,1.1,2.1,.75);
        table(k,homeX(4.2),base+2.4,1.3,.8);chair(k,homeX(4.2),base+1.55,Math.PI);chair(k,homeX(4.2),base+3.3);
        for(const [u,v] of [[.65,.7],[4.85,10.4]]){k.cylinder('brass',homeX(u),.91,base+v,.06,.24);k.sphere('linen',homeX(u),1.14,base+v,.21,.25,.21);}
        for(const u of [4.5,5.1]){k.sphere('wood',homeX(u),.36,base+.65,.22,.3,.22);k.cylinder('brass',homeX(u),.65,base+.65,.11,.16);}
        unitBox('wood',.55,.54,5.7,.7,.08,.55,false);k.cylinder('metal',homeX(.55),.77,base+5.7,.035,.4);k.torus('metal',homeX(.55),1.04,base+5.7,.27,.02);
        for(let j=0;j<12;j++){const a=j*Math.PI/6;k.beam('metal',[homeX(.55),1.04,base+5.7],[homeX(.55)+Math.cos(a)*.27,1.04+Math.sin(a)*.27,base+5.7],.008);}
        for(const v of [.11,6.28,11.18])unitBox('wood',4.1,.075,v,7.9,.15,.035,false);
        bed(k,homeX(2.3),base+8.7);solids.push({x:homeX(2.3),z:base+8.7,w:1.1,d:2.15,y0:0,y1:.7});
        if(row===1){bed(k,homeX(.9),base+8.7);solids.push({x:homeX(.9),z:base+8.7,w:1.1,d:2.15,y0:0,y1:.7});}
        unitBox('wood',4.75,1.05,10.7,1.6,2.1,.65);for(const u of [4.65,4.85])unitBox('brass',u,1.05,10.33,.025,.23,.035,false);
        unitBox('tile',7.3,.016,8.8,2.45,.024,4.6,false);unitBox('white',7.65,.55,6.95,.85,1.1,.55);k.sphere('white',homeX(6.8),.5,base+10.05,.3,.23,.44);unitBox('white',6.8,.76,10.45,.55,.75,.18);
        unitBox('glass',7.6,1.1,9.32,1.2,2.2,.035,false);unitBox('metal',8.27,1.8,10.2,.025,.5,.06,false);
        fixture(k,homeX(3.8),3.28,base+3.3,1.8);fixture(k,homeX(3.2),3.28,base+8.6,1.2);
        const name=row===0&&side===1?(`QUARTERS ${level}-${wing+1}A`):`QUARTERS ${level}-${wing+1}${side===1?'B':row===0?'C':'D'}`;
        label(name,side*1.39,2.3,doorZ,1.1,.22,side===1?-Math.PI/2:Math.PI/2);
      }
      label('MARRIED QUARTERS',0,3.8,23.9,3.2,.5);
    },
    cafeteria(){
      for(const z of [6,10.3,14.6,18.4])for(const x of [-6,-1,4]){table(k,x,z,2.7,1.25);solids.push({x,z,w:2.7,d:1.25,y0:0,y1:.9});for(const dx of [-.85,.85]){chair(k,x+dx,z-1,Math.PI);chair(k,x+dx,z+1);}}
      box('wood',-8.8,.7,6.5,1.2,1.4,8);for(let i=0;i<8;i++){k.cylinder('white',-8.7,1.49,3+i*.9,.17,.2);}
      const screen=new THREE.Mesh(makeDisplayGeometry(17,4.7,26),'SCREEN');screen.position.set(0,.6,23.8);screen.rotation.y=Math.PI;screen.userData.ownedGeometry=true;screen.userData.ownedMaterial=true;root.add(screen);root.userData.outsideScreen=screen;
      for(let i=0;i<12;i++){const a=i*TAU/12;k.box('lamp',Math.sin(a)*2.6,H-.32,11+Math.cos(a)*2.6,.27,.06,4.4,-a);}
      if(level>1)label('CANTEEN No. 2',0,4.7,1,6,.45);
    },
    office(){
      
      box('wood',0,.88,18,4.6,.18,1.4);for(const x of [-1.8,1.8])box('wood',x,.42,18,.7,.84,1.1);
      chair(k,0,19.3);chair(k,-1,16.3,Math.PI);chair(k,1,16.3,Math.PI);k.box('wood',0,1.05,18,1.2,.18,.7);
      for(let i=0;i<6;i++){shelf(k,-8.5+i*3.3,22.3,2.7);for(let j=0;j<12;j++)k.box(j%3?'fabric':'red',-9.6+i*3.3+j*.18,.99,22.3,.12,.3,.4);}
      table(k,-4,8,6,2);for(let i=0;i<4;i++){chair(k,-6.3+i*1.5,6.4,Math.PI);chair(k,-6.3+i*1.5,9.6);}
      label('CIVIL DEFENCE · REGION 6',0,3.9,23.96,5,.7);
    },
    sheriff(){
      for(const [x,z] of [[-6,6],[-2,6],[-6,10],[-2,10]]){desk(k,x,z);chair(k,x,z+1);solids.push({x,z,w:2,d:1,y0:0,y1:1.5});}
      for(const z of [16,21]){box('concrete',5,1.8,z,8,3.6,.18);for(let x=1.1;x<9;x+=.22){if(x>2.1&&x<3.6)continue;k.cylinder('darkMetal',x,1.6,z-2.4,.027,3.2);}solids.push({x:1.6,z:z-2.4,w:1,d:.09,y0:0,y1:3.2},{x:6.3,z:z-2.4,w:5.4,d:.09,y0:0,y1:3.2});bed(k,7,z-1);}
      label('CELLS',5,3.6,13.65,3,.5);label('MILITARY POLICE',-4,2.8,23.94,5,.7);
      prop('wall_camera',-9.4,12,.7);
    },
    judicial(){furnishings.office();box('wood',0,.15,18,8,.3,5);label('CABINET ROOM',0,4.8,23.9,5,.75);for(const x of [-6.7,6.7])box('green',x,1.8,18,2,3.6,.6);},
    it(){exchange72(k,root,{box,solids,label,rng});},
    vault(){
      treasury72(k,root,{box,solids,label,rng});
    },
    surveillance(){
      for(let x=-8;x<=8;x+=2.1)for(const y of [1.6,2.9,4.2]){k.box('darkMetal',x,y,22.7,1.94,1.18,.45);k.box('screen',x,y,22.45,1.7,.93,.015);for(let j=0;j<5;j++)k.box('darkMetal',x-.65+j*.3,y,22.43,.05,.8,.01);}
      for(const x of [-5,0,5]){desk(k,x,15);chair(k,x,13.9,Math.PI);}
      label('WAR ROOM · REGION 6',0,4.1,1,4,.55);
    },
    medical(){
      box('tile',0,.015,12,19.5,.03,23.8,false);
      for(const x of [-7.4,7.4])for(const z of [5,10,15,20]){bed(k,x,z);solids.push({x,z,w:1.1,d:2.2,y0:0,y1:.7});k.cylinder('metal',x+1,1.1,z,.025,2.2);k.box('glass',x+1,1.85,z,.18,.45,.12);k.box('linen',x<0?-5.5:5.5,1.4,z+1.5,3.4,2.7,.025);}
      box('white',0,.75,19,2.3,1.5,1.1);k.cylinder('metal',0,3.3,19,.035,2.6);k.cylinder('coldLamp',0,2.3,19,.6,.15);
      for(let i=0;i<6;i++){k.box('white',-3+i*1.2,1.2,23.25,1,2.4,.65);k.box('glass',-3+i*1.2,1.55,22.9,.8,1,.02);}
      label('MEDICAL · WARD & THEATRE',0,4.5,1,6,.7);
    },
    school(){
      for(const z of [5,8,11,14])for(const x of [-6,-2,2,6]){table(k,x,z,1.35,.85);chair(k,x,z-1,Math.PI);}
      box('green',0,2.4,23.82,9,2.8,.06,false);label('MONDAY 22nd OCTOBER 1962',0,2.9,23.72,8,.6);label('WHAT TO DO WHEN THE SIREN SOUNDS',0,1.9,23.72,8,.6);
      for(const x of [-8,8]){shelf(k,x,20,2);for(let i=0;i<10;i++)k.box(i%3?'wood':'red',x-.8+i*.16,1.15,20,.12,.6,.4);}
    },
    water(){
      for(const x of [-5.8,5.8])for(const z of [7,14,21]){k.cylinder('green',x,2,z,1.7,4);k.sphere('metal',x,4,z,1.7,.45,1.7);k.torus('metal',x,1,z,1.73,.075,Math.PI/2);solids.push({x,z,w:3.4,d:3.4,y0:0,y1:4.5});pipe(k,x,z,1.2,5,.18,'blue');}
      for(const x of [-2,2])pipe(k,x,12,4.8,22,.25,'blue');desk(k,0,21);chair(k,0,22);
      label('WATER WORKS',0,4.6,1,6,.6);
    },
    farm(){
      for(const x of [-7.4,-2.6,2.6,7.4]){
        box('darkConcrete',x,.26,8.6,3.5,.52,10.2);k.box('soil',x,.54,8.6,3.2,.06,9.9);
        for(let z=4.2;z<13.2;z+=.75)for(let dx=-1.1;dx<1.3;dx+=.72){const p=x+dx+(rng()-.5)*.18;k.cylinder('leaf',p,.88,z,.035,.65);for(let j=0;j<3;j++)k.leaf(j%2?'leafLight':'leaf',p+(rng()-.5)*.25,.8+j*.17,z,.24,.07,.48,rng()*TAU);}
        fixture(k,x,4.7,8.6,9,false,true);
        pipe(k,x,8.6,.8,11,.04,'blue');
      }
      prop('hydroponics',-8,1.7,.72);
      pens72(k,root,solids,rng);
      label('FARM · GROWING HALL',0,4.6,1,7,.6);
      
    },
    supply(){
      for(const x of [-7.6,-3.7,3.7,7.6])for(const z of [6,11,16,21]){
        shelf(k,x,z,2.6,2.3);solids.push({x,z,w:2.7,d:.85,y0:0,y1:2.3});
        for(const y of [.5,1.15,1.8])for(const dx of [-.75,0,.75])k.box(rng()>.5?'wood':'fabric',x+dx,y,z,.62,.55,.67);
      }
      table(k,0,4.4,3,1.2);solids.push({x:0,z:4.4,w:3,d:1.2,y0:0,y1:.85});
      label('STORES · SIGN FOR EVERYTHING',0,4.4,1,6,.6);
    },
    workshop(){
      for(const x of [-6.5,6.5])for(const z of [6,13,20]){table(k,x,z,3.4,1.4);solids.push({x,z,w:3.4,d:1.4,y0:0,y1:.9});k.box('green',x,.96,z,.7,.3,.5);for(let i=0;i<5;i++){k.torus('rust',x-1+i*.42,.93,z+.3,.13,.025,Math.PI/2);}}
      prop('workbench',0,20,.75);dressWorkshop(k,root);
      for(const z of [4,9,14,19]){shelf(k,-8.8,z,1.4);k.cylinder('rust',8.5,1,z,.5,2);}
      label('WORKSHOP',0,4.2,1,6,.55);
      
    },
    mechanical(){furnishings.workshop();for(const x of [-3.5,3.5]){k.cylinder('metal',x,1.1,11,1,2.5,Math.PI/2);solids.push({x,z:11,w:2,d:2.6,y0:0,y1:2.2});pipe(k,x,13,3.8,17,.32,'rust');}},
    recycling(){
      box('metal',0,.7,13,3,1.4,15);k.box('black',0,1.43,13,2.7,.05,14.8);for(let z=6;z<20;z+=.4)k.box('metal',0,1.49,z,2.65,.035,.04);
      for(let i=0;i<18;i++)k.box(i%3?'rust':'wood',(rng()-.5)*2,1.7,6+rng()*13,.3+rng()*.5,.3,.4,false);
      for(const x of [-6.5,6.5])for(const z of [7,14,21]){box('rust',x,.6,z,2.8,1.2,2.2);k.box('black',x,1.22,z,2.5,.02,1.9);}
      box('darkMetal',0,2.7,23,4.5,5.4,1.4);label('REFUSE CHUTE',0,3,22.25,3,.6);
    },
    porter(){
      box('wood',-4,.7,6,8,1.4,1.1);for(const x of [-7,-4,0,4,7])for(const z of [12,18,22]){shelf(k,x,z,2.3);for(const y of [.5,1.15,1.8])k.bevel('fabric',x,y,z,1.8,.5,.62);}
      label('POST ROOM',0,4.3,1,5,.65);label('DELIVERIES · COLLECTIONS',0,3.4,23.9,5,.45);desk(k,6,5);chair(k,6,6);
    },
    bar(){
      box('wood',-5,.65,13,1.3,1.3,17);k.bevel('metal',-5,1.33,13,1.6,.1,17);
      for(const z of [5,8,11,14,17,20]){k.cylinder('metal',-3.1,.4,z,.04,.8);k.cylinder('wood',-3.1,.83,z,.33,.13);}
      for(const z of [6,12,18]){table(k,4,z,3,1.5);for(const x of [2.9,5.1]){chair(k,x,z-1.1,Math.PI);chair(k,x,z+1.1);}}
      for(const y of [1.3,2.3,3.3]){k.box('wood',-8.5,y,13,1,.08,17);for(let z=5;z<21;z+=.5){k.cylinder('green',-8.5,y+.2,z,.1,.36);k.cylinder('brass',-8.5,y+.42,z,.044,.13);}}
      label('THE LAST ORDERS',0,4.2,1,4,.75);
    },
    park(){
      for(const x of [-6.5,6.5])for(const z of [7,15,21]){box('darkConcrete',x,.2,z,4.4,.4,4.4);k.box('soil',x,.42,z,4.1,.05,4.1);k.cylinder('wood',x,1.7,z,.18,2.7);for(let j=0;j<8;j++){const a=j*TAU/8;k.leaf(j%2?'leaf':'leafLight',x+Math.cos(a),3+Math.sin(j)*.3,z+Math.sin(a),1.2,.45,1.5,a);}}
      for(const z of [5,12,19])for(const x of [-2.6,2.6]){k.bevel('wood',x,.55,z,1.7,.13,.65);k.box('wood',x,.94,z+.34,1.7,.7,.09);}
      label('THE PARK',0,4.6,1,5,.55);
    },
    laundry(){
      for(const x of [-7,7])for(const z of [6,10,14,18,22]){box('pale',x,.75,z,2.2,1.5,1.5);k.torus('metal',x,.83,z-.79,.49,.055);k.cylinder('black',x,.83,z-.78,.41,.04,Math.PI/2);k.box('brass',x+.6,1.31,z-.79,.14,.06,.03);}
      for(const z of [7,14,21]){table(k,0,z,4,1.5);for(const x of [-1,0,1])k.bevel('linen',x,.95,z,.65,.24,1.1);}
      label('LAUNDRY',0,4.5,1,5,.65);
    },
    janitorial(){
      box('pale',-5.9,2.2,8,8.2,4.4,.2);box('pale',5.9,2.2,8,8.2,4.4,.2);k.box('pale',0,3.9,8,3.6,1,.2);
      for(const x of [-7,7]){shelf(k,x,4,2.6);for(let j=0;j<6;j++){k.cylinder('blue',x-1+j*.4,1,4,.14,.32);k.cylinder('wood',x-1+j*.4,1.55,5,.018,2.7);}}
      furnishings.surveillance();label('CLEANERS',0,3.8,1,4,.6);label('AUTHORISED PERSONS ONLY',0,3,7.85,2.8,.4);
    },
    utility(){
      for(const x of [-7,-3.5,3.5,7]){box('green',x,1.4,21,2.2,2.8,.7);for(const y of [.6,1.2,1.8,2.4]){k.box('black',x,y,20.61,1.8,.34,.03);k.box('indicator',x+.65,y,20.57,.07,.07,.02);}}
      prop('pipes',-7,10);prop('lockers',6,10,.7);for(const x of [-5,5])pipe(k,x,12,3.8,18,.32);
      label('VENTILATION · ELECTRICAL · SERVICES',0,4.6,1,7,.6);
    },
    generator(){
      const center=14, cy=2.1, rotor=new THREE.Group();rotor.position.set(0,cy,center);root.add(rotor);
      k.cylinder('darkMetal',0,.25,center,4.4,.5);k.cylinder('darkMetal',0,4,center,3.6,.4);
      const rk=new Kit(materials);rk.cylinder('brass',0,0,0,.42,3.3);for(let j=0;j<24;j++){const a=j*TAU/24;rk.box('metal',Math.cos(a)*1.7,0,Math.sin(a)*1.7,.12,2.8,2.6,-a+.5);}rotor.add(rk.group());animated.push({object:rotor,axis:'y',speed:.5});
      for(let j=0;j<6;j++){
        const a=j*TAU/6,x=Math.sin(a)*3.45,z=center+Math.cos(a)*3.45;
        const panel=new THREE.Group();panel.position.set(x,2.1,z);panel.rotation.y=a;
        const pk=new Kit(materials);pk.box('green',0,0,0,3.25,3.5,.36);for(const dx of [-1.4,1.4])pk.box('metal',dx,0,-.24,.1,3.5,.16);for(const yy of [-1.5,1.5])for(const xx of [-1.35,1.35])pk.cylinder('brass',xx,yy,-.22,.085,.07,Math.PI/2);panel.add(pk.group());root.add(panel);
        if(j===3){panel.position.x-=2.9;panel.position.z-=1.4;panel.rotation.y+=.35;}
      }
      const gantry=new Kit(materials);gantry.arc('darkMetal',4.15,5.9,.17,2.8,0,TAU,64);for(let i=0;i<32;i++){const a=i*TAU/32,b=(i+1)*TAU/32;railing(gantry,[Math.cos(a)*5.7,Math.sin(a)*5.7],[Math.cos(b)*5.7,Math.sin(b)*5.7],2.97);}const gg=gantry.group();gg.position.z=center;root.add(gg);
      for(const x of [-8.5,8.5])for(const yy of [1,2,3,4.5])pipe(k,x,13,yy,20,.22);
      k.box('yellow',0,H-.6,14,18,.65,.55);for(const x of [-7,7])k.box('darkMetal',x,2.7,14,.35,5.4,.35);k.cylinder('metal',0,4.65,14,.035,1.7);k.torus('rust',0,3.8,14,.28,.07);
      desk(k,-5,4);desk(k,5,4);label('GENERATOR HALL',0,4.7,1,6,.65);
      solids.push({x:0,z:center,w:7.8,d:7.8,y0:0,y1:4.5});
      
      
      },
    airlock(){
      for(const z of [9,18]){box('pale',-6,2.5,z,8,5,.4);box('pale',6,2.5,z,8,5,.4);k.box('pale',0,4.6,z,4,.8,.4);const door=box('darkMetal',0,2.1,z,3.95,4.2,.32);void door;k.torus('metal',0,2.1,z-.2,.7,.09);}
      for(const x of [-7,7]){box('metal',x,.6,4,3.4,1.2,.7);for(const dx of [-1,0,1]){k.bevel('linen',x+dx,1.25,4,.65,.16,.6);}}
      label('DECONTAMINATION · SUITS',0,4.1,1,6,.6);label('OUTER DOOR · SEALED',0,3.5,8.8,3,.5);
      
    },
  };
  function serverRack(x,z){box('darkMetal',x,1.5,z,1.65,3,1.1);for(let y=.3;y<2.9;y+=.24){k.box('metal',x,y,z-.58,1.45,.17,.08);for(let j=0;j<4;j++)k.box(j===0?'indicator':'brass',x-.56+j*.14,y,z-.63,.045,.03,.01);}}
  (furnishings[type]||(ROOMS72[type]&&(()=>ROOMS72[type](k,root,{box,solids,label,rng})))||furnishings.residential)();
  
  for(const x of (type==='vault'?[]:[-W+.18,W-.18])){k.box('green',x,.75,D/2,.09,1.5,D-.3);k.box('darkMetal',x,.08,D/2,.12,.16,D-.3);k.box('metal',x,1.51,D/2,.1,.05,D-.3);}
  for(const z of [4.5,11.5,18.5])for(const x of [-W+.22,W-.22]){k.cylinder('metal',x,2.3,z,.035,4.6);k.bevel('green',x<0?x+.08:x-.08,1.6,z,.19,.36,.25);}
  for(const x of [-7,-3.5,3.5,7]){k.box('metal',x,H-.13,D/2,.055,.05,D-.4);}
  for(const x of [-1.96,1.96]){k.bevel('metal',x,1.62,.05,.15,3.26,.27);for(const y of [.3,1.4,2.8])k.cylinder('brass',x,y,-.12,.035,.06,Math.PI/2);}
  dressRoom(k,root,type,level,wing);root.userData.spots=k.spots||[];root.add(k.group());
  if(livestock)for(const a of livestock)root.add(a.group);
  root.userData={...root.userData,solids,interactions,animated,type,livestock};
  return root;
}

const PASSAGE = Object.freeze({inner:52,outer:55.2,height:3.7});
const hasRearPassage = (level,type) => level !== 1 && type !== 'cafeteria';
function buildPassages(m,level,types){
  const root=new THREE.Group(),k=new Kit(m),{inner:R,outer:O,height:H}=PASSAGE;
  const openings=types.flatMap((type,w)=>hasRearPassage(level,type)?[[w*TAU/6,1.55/R]]:[]);
  k.arc('floor',R,O,.3,-.3);k.arc('darkConcrete',R,O,.2,H);
  k.arc('darkConcrete',O,O+.18,H,0);
  for(let w=0;w<6;w++){
    const a=w*TAU/6,next=a+TAU/6,gap=hasRearPassage(level,types[w])?1.55/R:0;
    const nextGap=hasRearPassage(level,types[(w+1)%6])?1.55/R:0;
    k.arc('pale',R-.16,R,H,0,a+gap,next-nextGap-a-gap,24);
    if(gap){
      const connector=new Kit(m),ry=Math.PI/2-a;
      connector.box('floor',0,-.15,26,3.1,.3,4.4);
      for(const side of [-1,1])connector.box('pale',side*1.55,H/2,25.25,.16,H,2.5);
      connector.box('darkConcrete',0,H,25.25,3.2,.18,2.5);
      fixture(connector,0,3.3,25.3,1.6);
      const g=connector.group();g.position.set(Math.cos(a)*SILO.deckOuter,0,Math.sin(a)*SILO.deckOuter);g.rotation.y=ry;root.add(g);
      const mount=new Kit(m);mount.box('darkMetal',0,2.7,26.76,2.65,.46,.08);
      for(const x of [-1,1])mount.box('metal',x,3.2,26.76,.025,1,.025);g.add(mount.group());
      const signPoint=new THREE.Vector3(0,2.7,26.7).applyAxisAngle(new THREE.Vector3(0,1,0),ry).add(g.position);
      addSign(root,`GALLERY ${String.fromCharCode(65+w)} · ${String(level).padStart(2,'0')}`,signPoint.toArray(),2.45,.32,ry);
    }
  }
  for(let j=0;j<48;j++){
    const a=(j+.5)*TAU/48,r=(R+O)/2,ry=Math.PI/2-a;
    for(const rr of [R+.06,O-.06])k.box('concrete',Math.cos(a)*rr,H/2,Math.sin(a)*rr,.16,H,.15,ry);
    k.box('concrete',Math.cos(a)*r,H-.08,Math.sin(a)*r,.17,.25,O-R,ry);
    if(j%2===0)fixture(k,Math.cos(a)*r,H-.3,Math.sin(a)*r,1.2,false,j%8===0);
    if(j%4===0){
      const signPoint=[Math.cos(a)*(O-.14),1.9,Math.sin(a)*(O-.14)];
      addSign(root,`←  ${String(level).padStart(2,'0')}  →`,signPoint,1.7,.34,ry+Math.PI);
    }
  }
  for(const y of [2.8,3.12]){k.arc('rust',O-.42,O-.31,.095,y,0,TAU,144);}
  root.userData.interactions=[];
  root.add(k.group());root.userData.openings=openings;return root;
}
