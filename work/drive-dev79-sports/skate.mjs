// Park-local metres. +X down the course, +Y up, +Z across.
// Host supplies normalized steering, pop (hold/release), flip direction, grind and manual.
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const pi=Math.PI;
export const tricks={
  ollie:[0,0,90],kickflip:[1,0,240],heelflip:[-1,0,240],doubleFlip:[2,0,520],
  shoveIt:[0,1,175],frontShove:[0,-1,175],varial:[1,1,335],
  hardflip:[1,-1,380],treFlip:[1,2,470],laser:[-1,-2,530],impossible:[0,0,450,1]
};
export function select(flick,modifier=false){
  return (modifier?{left:'hardflip',right:'varial',up:'treFlip',down:'laser',tap:'doubleFlip'}:
    {left:'kickflip',right:'heelflip',up:'shoveIt',down:'frontShove',tap:'impossible'})[flick]||'ollie';
}
export const layouts={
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
export function height(p,x,z){
  const t=clamp((Math.abs(x)-21)/p.radius);
  let y=p.height*(1-Math.sqrt(Math.max(0,1-t*t)));
  for(const [cx,cz,w,d,h,flat] of p.features){
    const u=clamp((w-Math.abs(x-cx))/(w-flat)),v=clamp((d-Math.abs(z-cz))/.72);
    y=Math.max(y,h*u*v);
  }
  return y;
}
// One indexed riding surface with the exact collision profile. No mesh per tile.
export function buildPark(T,layout){
  const p=layouts[layout],group=new T.Group(),verts=[],indices=[],colors=[];
  for(let j=0;j<=72;j++)for(let i=0;i<=208;i++){
    const x=i/4-26,z=j/4-9,y=height(p,x,z);
    verts.push(x,y,z);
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
      const base=height(p,x,z);pipe(x,(base+h)/2,z,h-base,0);
    }
  }
  for(const sign of [-1,1]){
    const coping=new T.Mesh(new T.CylinderGeometry(.064,.064,18,12),steel);
    coping.rotation.x=pi/2;coping.position.set(sign*(21+p.radius),p.height,-0);group.add(coping);
  }
  return group;
}
export class Rider {
  constructor(layout='street'){
    this.park=layouts[layout];this.x=-18;this.y=0;this.z=0;this.speed=0;this.heading=0;
    this.mode='ride';this.charge=0;this.score=0;this.chain=0;this.balance=0;
    this.vy=0;this.lean=0;this.compression=0;this.time=0;this.progress=0;
    this.trick='ollie';this.spin=0;this.cool=0;this.mult=0;
  }
  step(dt,input={}){
    let time=clamp(dt,0,.1);
    while(time>1e-8){const d=Math.min(1/120,time);this.tick(d,input);time-=d}
  }
  tick(dt,u){
    const steer=clamp(u.steer||0,-1,1),p=this.park;
    this.time+=dt;this.cool-=dt;
    this.lean+=(steer-this.lean)*(1-Math.exp(-10*dt));
    this.compression=Math.max(0,this.compression-3.8*dt);
    if(this.mode==='bail'){if(this.cool<=0)this.mode='ride';return}
    if(this.mode!=='air'){
      if(u.pop)this.charge=clamp(this.charge+dt*2.35);
      if(!u.pop&&this.charge>0){
        this.vy=3.45+2.35*this.charge+Math.max(0,this.pitch||0)*this.speed*.35;
        this.dismount=false;this.mode='air';this.trick=select(u.flick,u.mod);
        this.airStart=this.time;this.progress=0;this.charge=0;this.spin=0;
        this.cool=.14;
      }
    }
    if(this.mode==='grind'){
      const [a,b,z,h]=this.rail;
      this.speed=Math.max(0,this.speed-1.35*dt);
      this.balance+=(this.balance*1.35+Math.sin(this.time*4)*.68+steer*1.7)*dt;
      this.chain+=dt*(85+this.speed*8);
      if(Math.abs(this.balance)>1)return this.bail();
      if(!u.grind||this.x<a||this.x>b||this.speed<1){
        this.dismount=true;this.mode='air';this.trick='ollie';this.progress=1;this.airStart=this.time;this.cool=.15;
      }else{this.y=h;this.z=z;this.x+=Math.cos(this.heading)*this.speed*dt;return}
    }
    const dx=Math.cos(this.heading),dz=Math.sin(this.heading);
    if(this.mode==='ride'){
      this.pitch=Math.atan2(height(p,this.x+dx*.18,this.z+dz*.18)-height(p,this.x-dx*.18,this.z-dz*.18),.36);
      this.heading+=this.lean*dt*(u.slide?3.6:2.35)/(1+this.speed*.044);
      this.speed=clamp(this.speed+dt*((u.push?5.8:0)-(u.brake?10:.65)-(u.slide?3:0)-9.81*Math.sin(this.pitch)),0,16);
      if(this.speed<.1&&this.pitch>.15)this.heading+=pi;
    }else{
      this.spin+=dt*steer*6.1;
      this.vy-=12*dt;this.y+=this.vy*dt;
      const [roll,yaw,,flip]=tricks[this.trick];
      this.progress=clamp(this.progress+dt/(.33+.17*Math.abs(roll)+.085*Math.abs(yaw)+.19*(flip||0)));
      this.heading+=dt*steer*.35;
    }
    this.x+=dx*this.speed*dt*Math.cos(this.mode==='ride'?this.pitch:0);
    this.z+=dz*this.speed*dt;
    if(Math.abs(this.z)>8.85){this.heading=-this.heading;this.z=clamp(this.z,-8.85,8.85);this.speed*=.8}
    if(Math.abs(this.x)>21+p.radius-.04){
      this.x=Math.sign(this.x)*(21+p.radius-.05);this.heading=pi-this.heading;
      if(this.mode==='ride'&&this.speed>5){
        this.mode='air';this.vy=this.speed*.72;this.speed*=.18;
        this.trick=select(u.flick,u.mod);this.progress=0;this.spin=0;this.airStart=this.time;
      }
    }
    const ground=height(p,this.x,this.z);
    if(this.mode==='air'){
      if(this.vy<=0&&u.grind&&this.cool<=0&&this.progress>.88){
        for(const line of p.rails){
          const [a,b,z,h]=line;
          if(this.x>=a&&this.x<=b&&Math.abs(this.z-z)<.52&&Math.abs(this.y-h)<.16&&Math.abs(dx)>.74){
            this.dismount=false;this.mode='grind';this.heading=dx>0?0:pi;this.balance=0;this.rail=line;
            this.y=h;this.z=z;this.vy=0;this.mult++;this.chain+=tricks[this.trick][2];this.spin=0;
            return;
          }
        }
      }
      if(this.y<ground-.03||this.y<=ground&&this.vy<=0){
        this.y=ground;
        const turns=Math.round(this.spin/pi);
        if(this.progress<.84||Math.abs(this.spin-turns*pi)>.94)return this.bail();
        this.mode='ride';this.vy=0;this.compression=1;
        if(!this.dismount){this.chain+=tricks[this.trick][2]+Math.abs(turns)*140;this.mult++}this.dismount=false;
        this.spin=0;this.progress=0;
      }
    }else this.y=ground;
    if(this.mode==='ride'){
      if(u.manual&&this.speed>1){
        this.balance+=(1.3*this.balance+Math.sin(this.time*5)*.75+(u.trim||0)*1.9)*dt;
        if(Math.abs(this.balance)>1)return this.bail();
        this.chain+=dt*60;
      }else if(!this.charge){
        this.score+=Math.round(this.chain*Math.max(1,this.mult));
        this.chain=0;this.mult=0;this.balance=0;
      }
    }
  }
  bail(){
    this.dismount=false;this.mode='bail';this.cool=.75;this.speed=this.vy=this.chain=this.mult=this.balance=this.spin=this.progress=this.charge=0;
    this.y=height(this.park,this.x,this.z);
  }
}

// Solve two segments in a vertical plane. Bone axes point down with flexion around local Z.
export function solveLeg(forward,down,upper,lower){
  const d=clamp(Math.hypot(forward,down),Math.abs(upper-lower)+1e-5,upper+lower-1e-5);
  const hip=Math.atan2(forward,down)+Math.acos(clamp((upper*upper+d*d-lower*lower)/(2*upper*d),-1,1));
  const knee=-Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1));
  return {hip,knee,ankle:-hip-knee};
}
// Bind neutral pivot groups layered over the host skeleton. Deck pivot is independent of rider.
export function animate(s,rig,u={}){
  const air=s.mode==='air',grind=s.mode==='grind',bail=s.mode==='bail';
  const t=air?s.progress:0,phase=t*t*(3-2*t),lift=Math.sin(pi*t);
  const [roll,yaw,,flip=0]=tricks[s.trick];
  const push=u.push&&!air&&!grind&&!bail?Math.max(0,Math.sin(9*s.time)):0;
  const dip=.17*s.charge+.14*s.compression+.12*lift+(bail?.24:0);
  const pitch=air?.19*Math.sin(2*pi*t):grind?0:u.manual?.17:0;
  rig.root.position.set(s.x,s.y,s.z);
  rig.root.rotation.set(0,-s.heading,s.mode==='ride'?s.pitch||0:0,'YXZ');
  rig.deck.rotation.set(roll*2*pi*phase,-s.spin+yaw*pi*phase,pitch+flip*2*pi*phase,'YXZ');
  rig.pelvis.position.y=rig.height-dip;
  rig.pelvis.rotation.y=-s.spin;
  rig.spine.rotation.x=s.lean*.18+s.balance*.29;
  rig.spine.rotation.z=-.13-dip-(bail?.7:0);
  for(const [i,leg] of rig.legs.entries()){
    const sign=i?-1:1;
    const target=sign*(.22-.10*lift)-push*i*.23;
    const down=rig.height-dip-.08-lift*.16-target*Math.sin(pitch)+push*i*.075;
    const a=solveLeg(target,down,leg.upperLength,leg.lowerLength);
    leg.upper.rotation.z=a.hip;leg.lower.rotation.z=a.knee;leg.foot.rotation.z=a.ankle+pitch;
    rig.arms[i].rotation.x=sign*(.36+lift*.72+(grind?.79:0)+Math.abs(s.lean)*.38)+s.balance*.43;
    rig.arms[i].rotation.z=-.24+sign*(s.spin*.15+push*.41);
  }
}
