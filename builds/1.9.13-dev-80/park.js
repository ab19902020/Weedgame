const Bay80=(()=>{
const clamp=x=>Math.max(0,Math.min(1,x)), pi=Math.PI;
const layouts={
  street:{height:1.6,radius:2.9,features:[
    [-13,-5,4,2,.65,1.9],[0,-5,4,2,.65,1.9],[13,-5,4,2,.65,1.9],
    [-11,0,4,2,.82,0],[11,0,4,2,.82,0],[0,5,8,2,.44,5]],
    rails:[[-6,6,0,.56],[-5,5,5,.93]]},
  flow:{height:2.5,radius:3.6,features:[
    [-12,0,4,8,1.15,0],[0,0,5,8,1.4,1.3],[12,0,4,8,1.15,0]],
    rails:[[-5,5,0,1.92]]},
  plaza:{height:1.95,radius:3.2,features:[
    [0,0,8,3,1.05,4],[-10,5,6,2,.5,3],[10,-5,6,2,.5,3]],
    rails:[[-4,4,-2,1.44],[-4,4,2,1.44],[-6,6,-6,.45],[-6,6,6,.45]]}
};
function height(p,x,z){
  const t=clamp((Math.abs(x)-21)/p.radius);
  let y=p.height*(1-Math.sqrt(Math.max(0,1-t*t)));
  for(const [cx,cz,w,d,h,flat] of p.features){
    const u=clamp((w-Math.abs(x-cx))/(w-flat)),v=clamp((d-Math.abs(z-cz))/.72);
    y=Math.max(y,h*u*v);
  }
  return y*clamp((9-Math.abs(z))/1.0)*clamp((26-Math.abs(x))/(26-21-p.radius));
}
// One indexed riding surface with the exact collision profile. No mesh per tile.
function buildPark(T,layout){
  const p=layouts[layout],group=new T.Group(),verts=[],indices=[],colors=[];
  for(let j=0;j<=72;j++)for(let i=0;i<=208;i++){
    const x=i/4-26,z=j/4-9,y=height(p,x,z);
    verts.push(x,y+.008,z);
    const stripe=Math.abs(z)===8.5||Math.abs(x)===21;
    colors.push(...(stripe?[.94,.51,.07]:y>.01?[.39,.47,.51]:[.28,.33,.36]));
    const a=i+209*j;
    if(i&&j)indices.push(a-210,a-1,a,a-210,a,a-209);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  const floor=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.85}));
  floor.receiveShadow=true;group.add(floor);
  const steel=new T.MeshStandardMaterial({color:0x506575,metalness:.65,roughness:.36});
  const pipe=(x,y,z,len,angle)=>{
    const m=new T.Mesh(new T.CylinderGeometry(.048,.048,len,10),steel);
    m.position.set(x,y,z);m.rotation.z=angle;m.castShadow=true;group.add(m);
  };
  for(const [a,b,z,h] of p.rails){
    pipe((a+b)/2,h,z,b-a,pi/2);
    for(let x=a+.35;x<b;x+=2.6){
      const base=height(p,x,z);if(h>base)pipe(x,(base+h)/2,z,h-base,0);
    }
  }
  for(const sign of [-1,1]){
    const coping=new T.Mesh(new T.CylinderGeometry(.064,.064,18,12),steel);
    coping.rotation.x=pi/2;coping.position.set(sign*(21+p.radius),p.height,-0);group.add(coping);
  }
  return group;
}
const labels={street:'Freight Yard',flow:'Twin Tide',plaza:'Civic Plaza'};
function select(g,layout){
 const p=g.skatepark;
 if(p.layout80===layout)return;
 if(g.skate92){g.skate92.stop(false);g.skate92.S=null}
 if(p.built)p.unbuild();
 p.y=null;p.layout80=layout;p.P={...U8,name:labels[layout]||U8.name};
 p.lines=layout?lines(p,layouts[layout]):p.grindLines();
}
function lines(p,c){
 const all=c.rails.map(([a,b,z,y])=>[a,z,b,z,y,'rail']);
 for(const sign of [-1,1]){
   const x=sign*(21+c.radius);
   all.push([x,-7.75,x,7.75,c.height,'coping']);
 }
 return all.map(([x,z,u,v,y,kind])=>{
   const [x0,z0]=p.world(x,z),[x1,z1]=p.world(u,v);
   const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz);
   return {x0,z0,x1,z1,dx,dz,len,ux:dx/len,uz:dz/len,y0:y,y1:y,kind};
 });
}
function add(p,group){
 const model=buildPark({Group:Gt,BufferGeometry:Zt,Float32BufferAttribute:Pt,Mesh:at,MeshStandardMaterial:vt,CylinderGeometry:Xt},p.layout80);
 model.position.set(p.P.x,p.y,p.P.z);group.add(model,p.signMesh());
}
const moves={
 'Kickflip':[1,0,0,165],'Heelflip':[-1,0,0,210],'Shove-it':[0,1,0,130],
 '360 shove-it':[0,2,0,240],'Varial flip':[1,1,0,365],'Hardflip':[1,-1,0,395],
 'Tre flip':[1,2,0,465],'Laser flip':[-1,-2,0,530],'Double kickflip':[2,0,0,490],
 'Impossible':[0,0,1,445],'Front shove':[0,-1,0,215]
};
function flick(k,axis,run,flip,shove){
 const last=k.trick;
 if(!(flip||shove)||last&&(last.combo84||k.vy<-.6||last.t>.28))return;
 const both=flip&&shove||last&&last.wasFlip!==!!flip;
 if(last&&!both)return;
 const side=axis.x<-.48?-1:axis.x>.48?1:0;
 const name=both?(run?(side<0?'Laser flip':'Tre flip'):(side<0?'Hardflip':'Varial flip')):
   flip?(side<0?'Double kickflip':side>0?'Impossible':run?'Heelflip':'Kickflip'):
   side<0?'Front shove':run?'360 shove-it':'Shove-it';
 const [roll,yaw,pitch,pts]=moves[name];
 const dur=.34+.07*Math.abs(roll)+.045*Math.abs(yaw)+.12*pitch;
 k.trick={kind:name,pts,t:last?.t||0,dur:Math.max(dur,(last?.t||0)+.26),roll,yaw,pitch,wasFlip:!!flip,combo84:!!both};
}
function deck(k,f){
 const q=k.trick;
 k.flip=q.roll*2*pi*f;k.shove=q.yaw*pi*f;k.end80=q.pitch*2*pi*f;
 k.lift80=Math.sin(pi*f);
}
// Add to the live board clips after the mixer has sampled Calvin's skeleton.
function rig(g,model,actor){
 const b=g.boards,k=b?.k;
 if(b?.mode!=='skate'||!k||actor.id!=='brother'+g.brothers.active||!model.body)return false;
 if(model.bay80?.root!==model.body){
   const node=name=>model.body.getObjectByName(name);
   model.bay80={root:model.body,spine:node('Spine02'),neck:node('Neck'),
     legs:['Left','Right'].map(n=>[node(n+'UpLeg'),node(n+'Leg'),node(n+'Foot')]),
     arms:['L','R'].map(n=>[node(n+'_Upperarm'),node(n+'_Forearm')])};
 }
 const r=model.bay80,air=k.air,catching=air?k.lift80||0:0;
 const balance=k.grind?k.grind.balance||0:0,lean=clamp(.5+(k.turn||0)*.16)-.5;
 const load=(k.land75||0)*.15+catching*.27+(k.coil80||0)*.12;
 const twist=air?(k.trick?.yaw||0)*catching*.14:0;
 r.spine?.rotateX(load*.55);r.spine?.rotateZ(lean*.26+balance*.26);
 r.spine?.rotateY(twist);r.neck?.rotateY(-twist*.55);
 for(let i=0;i<2;i++){
   const sign=i?1:-1,[hip,knee,foot]=r.legs[i],[arm,elbow]=r.arms[i];
   const bend=load+catching*(sign*(k.trick?.roll||0)*.045);
   hip?.rotateX(-bend);knee?.rotateX(2*bend);foot?.rotateX(-bend);
   foot?.rotateZ(sign*catching*.12);
   arm?.rotateZ(sign*((k.grind?.4:.06)+catching*.26)+balance*.26+lean*.29);
   elbow?.rotateX(-catching*.22);
 }
 return true;
}
return {rig,select,flick,deck,add,layouts,height,labels,lines};
})();
