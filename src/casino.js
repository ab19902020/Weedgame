import * as THREE from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import { People } from './characters.js';
import { cash } from './food.js';

// Kiln & Crown. (v1.6.3) A building you walk into like any other: the gaming floor (assets/casino/hall.glb, its
// layout in floor.json) stands inside the frontage in the world, and in there you're yourself, as in a shop or a
// bank: your camera, first or third person as you had it, your controls, your guns. A seat at a table or a machine
// opens its game (the card and wheel screens of kiln-crown.html, in a frame over the game), played with your own cash.
//
// Centre and orientation of the named footprint in the shipped -31_-5 tile.
// Local +Z faces the long entrance frontage; the door is outside its collision ring.
const angle=Math.atan2(53,33.7), cx=-7845.9, cz=-1027.575;
export const CASINO={name:'Kiln & Crown Casino',x:cx+23*Math.sin(angle),z:cz+23*Math.cos(angle)};
// the hall's frame: +x along the frontage, +z out of the front door (three's rotation.y = angle)
const AX=[Math.cos(angle),-Math.sin(angle)], AY=[Math.sin(angle),Math.cos(angle)];
const W=62.2, D=41.7, HX=30.4, HZ=20.35;   // (the frontage's footprint; the floor you can walk)
const NAME={roulette:'Roulette',blackjack:'Blackjack',baccarat:'Baccarat',poker:'Three card poker',draw:'Video poker',prism:'Prism slots',corsair:'Corsair slots',lunar:'Lunar slots',orchard:'Orchard slots'};
const TABLES=new Set(['roulette','blackjack','baccarat','poker']);
// the floor's own lighting is baked into it (its vertex colours): drawn as it is, unlit, as the stand-alone floor drew it
const GLOW={goldlight:1.9,downlight:2.6,tealglow:.9,redglow:1.8,mirrorglow:.32,diffuser:1.6,amber:.95,daylight:1.3,bulb:2.4,prism:1,corsair:1,lunar:1,orchard:1,draw:1};
const K=1.5;
export const toHall=(x,z)=>{const dx=x-cx,dz=z-cz;return [dx*AX[0]+dz*AX[1],dx*AY[0]+dz*AY[1]];};
export const fromHall=(hx,hz)=>[cx+hx*AX[0]+hz*AY[0],cz+hx*AX[1]+hz*AY[1]];
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

export class Casino {
  constructor(G){
    this.G=G; this.group=null; this.hall=null; this.layout=null; this.loading=null; this.frame=null; this.ifr=null; this.wheels=[]; this.guests=null;
    this.enterButton=document.createElement('button');
    Object.assign(this.enterButton.style,{position:'fixed',bottom:'22%',left:'50%',transform:'translateX(-50%)',zIndex:50,
      background:'linear-gradient(rgba(34,22,28,.92),rgba(18,11,15,.92))',border:'1px solid #e6c07c',color:'#f7ecd6',borderRadius:'14px',padding:'10px 18px 10px 14px',
      font:'600 14px Inter,system-ui,sans-serif',boxShadow:'0 10px 30px rgba(0,0,0,.45),0 0 18px rgba(230,192,124,.25)',backdropFilter:'blur(8px)',cursor:'pointer'});
    this.enterButton.innerHTML='<span style="display:flex;align-items:center;gap:12px"><span style="width:28px;height:22px;background:linear-gradient(160deg,#fff1c9,#e6c07c 40%,#8e6230);clip-path:polygon(0 100%,0 22%,24% 58%,50% 0,76% 58%,100% 22%,100% 100%)"></span>'+
      '<span style="display:grid;text-align:left;line-height:1.2"><b style="font:700 16px Caladea,Georgia,serif;letter-spacing:.08em">Enter Kiln &amp; Crown</b><small style="font-size:11px;color:#d9bb8a;letter-spacing:.06em">Casino · roulette, cards and slots</small></span></span>';
    this.enterButton.setAttribute('aria-label','Enter Kiln & Crown');this.enterButton.hidden=true;
    this.enterButton.onclick=()=>this.enter();document.body.append(this.enterButton);
    // the game screens' frame: done at a table (what's left of your cash), or it asks to be closed
    window.addEventListener('message',e=>{
      if(!this.ifr||e.source!==this.ifr.contentWindow||e.origin!==location.origin)return;
      const m=e.data;
      if(m&&typeof m==='object'&&'kilnDone' in m)this.stand(m.kilnDone);
      else if(m==='kiln-exit')this.stand(null);
    });
    // the site the indoor code (interiors.js) knows it by: its footprint, and the pavement outside the door
    const o=fromHall(-W/2,-D/2);
    this.site={id:'casino',kind:'casino',title:CASINO.name,o,ax:AX,ay:AY,W,D,dx:CASINO.x,dz:CASINO.z,seed:7};
  }
  frontage(lm){
    const group=this.group=new THREE.Group();group.position.set(cx,lm.base,cz);group.rotation.y=angle;
    const shell=new THREE.Mesh(new THREE.BoxGeometry(62.2,7.45,41.7),new THREE.MeshStandardMaterial({color:0x45333b}));
    shell.position.y=3.7;group.add(shell);
    new GLTFLoader().load('assets/casino/frontage.glb',g=>{
      group.remove(shell);shell.geometry.dispose();shell.material.dispose();group.add(g.scene);this.front=g.scene;
    },undefined,e=>console.warn('Casino frontage',e));
    return group;
  }
  get floor0(){return this.group?this.group.position.y:0;}
  // ---------------------------------------------------------------- the gaming floor, loaded the first time you go in
  load(){
    if(this.loading)return this.loading;
    const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
    return this.loading=Promise.all([L.loadAsync('assets/casino/hall.glb'),fetch('assets/casino/floor.json').then(r=>r.json())]).then(([g,layout])=>{
      this.layout=layout;const root=g.scene,swap=new Map();
      root.traverse(o=>{
        if(o.name.startsWith('kiln_wheel_'))this.wheels.push(o);
        if(!o.isMesh)return;
        const m=o.material,name=m.name.replace(/\.\d+$/,'');let n=swap.get(m);
        if(!n){
          if(GLOW[name]!==undefined){const e=m.emissive.clone(),mx=Math.max(e.r,e.g,e.b)||1;e.multiplyScalar(GLOW[name]/mx);
            n=new THREE.MeshBasicNodeMaterial({name,map:m.emissiveMap||m.map||null,color:m.emissiveMap||m.map?new THREE.Color(1,1,1).multiplyScalar(GLOW[name]):e});}
          else if(name==='glass'||name==='crystal')n=new THREE.MeshBasicNodeMaterial({name,color:m.color.clone().multiplyScalar(name==='glass'?1.1:1.5),transparent:true,depthWrite:false,opacity:name==='glass'?.22:.6,side:THREE.DoubleSide});
          else{n=new THREE.MeshBasicNodeMaterial({name,map:m.map||null,color:m.map?new THREE.Color(K,K,K):m.color.clone().multiplyScalar(K),vertexColors:!!o.geometry.attributes.color});if(name==='leaf')n.side=THREE.DoubleSide;}
          swap.set(m,n);
        }
        o.material=n;o.castShadow=o.receiveShadow=false;
        o.matrixAutoUpdate=o.name.startsWith('kiln_wheel_');o.updateMatrix();
      });
      const box=new THREE.Box3().setFromObject(root);this.ceil=Math.min(7,box.max.y)-0.45;
      root.visible=false;this.hall=root;this.group.add(root);
    });
  }
  // ---------------------------------------------------------------- in and out
  approach(){
    const G=this.G,p=G.brothers.me;
    const near=!p.vehicle && !p.inside && !G.drone?.active && Math.hypot(p.x-CASINO.x,p.z-CASINO.z)<3.8;
    this.enterButton.hidden=!near||!!G.interiors?.fade?.dir;
    if(near && G.input.pressed.has('use')){G.input.consume('use');this.enter();return true;}
    return false;
  }
  enter(){
    const G=this.G,B=G.brothers,me=B.me,I=G.interiors;
    if(me.inside||!this.group||I?.fade?.dir)return;
    this.enterButton.hidden=true;
    G.audio?.play?.('Car_Door_Close',CASINO.x,me.y,CASINO.z,0.25);
    G.hud?.toast?.('Opening the doors…',1.2);
    this.load().then(()=>I.fadeOut(()=>{
      this.hall.visible=true;if(this.front)this.front.visible=false;
      me.inside='casino';
      const [x,z]=fromHall(0,17.6);me.x=x;me.z=z;me.y=this.floor0;me.heading=Math.atan2(-AY[1],-AY[0]);
      B.vel.x=B.vel.z=0;B.cam.yaw=me.heading+Math.PI;B.cam.pitch=0.15;
      G.hud?.toast?.(CASINO.name);
      this.preloadGames();
    })).catch(e=>{console.warn('Casino floor',e);G.hud?.toast?.('The casino’s closed');});
  }
  leaveHall(){
    const G=this.G,B=G.brothers,me=B.me;
    G.interiors.fadeOut(()=>{
      me.inside=null;this.hall.visible=false;if(this.front)this.front.visible=true;
      const [x,z]=fromHall(0,23.2);me.x=x;me.z=z;me.y=G.tiles.ground(x,z,this.floor0+1)??this.floor0;me.heading=Math.atan2(AY[1],AY[0]);
      B.vel.x=B.vel.z=0;B.cam.yaw=me.heading+Math.PI;B.cam.pitch=0.28;
      G.audio?.play?.('Car_Door_Close',CASINO.x,me.y,CASINO.z,0.25);
      this.ifr?.remove();this.ifr=null;this.frame=null;
    });
  }
  // ---------------------------------------------------------------- what interiors.at() hands the walking code
  at(bro){return bro?.inside==='casino'&&this.hall?.visible?this:null;}
  // (a save made in here, loaded before the floor is: out on the pavement by the door)
  eject(bro){bro.inside=null;const [x,z]=fromHall(0,23.2);bro.x=x;bro.z=z;bro.y=this.G.tiles.ground(x,z,this.floor0+1)??this.floor0;}
  get plan(){
    const C=this;
    return this._plan||=({W,D,exit:{x:W/2,y:D/2+19.9},items:[],games:[],seats:[],levels:[{h:0,get ceil(){return C.ceil;},rooms:[]}],levelAt:()=>0,
      // walls only: the fraction of the way from (lx,ly) to (tx,ty) (site frame) before it leaves the hall
      ray(lx,ly,tx,ty){let f=1;const x0=W/2-HX-0.25,x1=W/2+HX+0.25,y0=D/2-HZ-0.25,y1=D/2+HZ+0.25,dx=tx-lx,dy=ty-ly;
        if(dx>1e-6&&tx>x1)f=Math.min(f,(x1-lx)/dx);if(dx<-1e-6&&tx<x0)f=Math.min(f,(x0-lx)/dx);
        if(dy>1e-6&&ty>y1)f=Math.min(f,(y1-ly)/dy);if(dy<-1e-6&&ty<y0)f=Math.min(f,(y0-ly)/dy);return Math.max(0,f);}});
  }
  // a circle of radius r at (x, z): kept on the floor and out of the tables, machines and bars
  collide(x,z,r){
    let [hx,hz]=toHall(x,z);
    hx=Math.max(-HX+r,Math.min(HX-r,hx));hz=Math.max(-HZ+r,Math.min(HZ-r,hz));
    for(const [a,b,hw,hd] of this.layout.obstacles){
      const qx=Math.max(a-hw,Math.min(a+hw,hx)),qz=Math.max(b-hd,Math.min(b+hd,hz)),ex=hx-qx,ez=hz-qz,d=Math.hypot(ex,ez);
      if(d>=r)continue;
      if(d>1e-4){hx=qx+ex/d*r;hz=qz+ez/d*r;}
      else{const px=hw+r-Math.abs(hx-a),pz=hd+r-Math.abs(hz-b);if(px<pz)hx+=Math.sign(hx-a||1)*px;else hz+=Math.sign(hz-b||1)*pz;}
    }
    return fromHall(hx,hz);
  }
  floorAt(){return this.floor0;}
  blocked(hx,hz,y){
    if(Math.abs(hx)>HX-0.25||Math.abs(hz)>HZ-0.25)return true;
    if(y-this.floor0>2.4)return false;
    return this.layout.obstacles.some(([a,b,hw,hd])=>Math.abs(hx-a)<hw+.15&&Math.abs(hz-b)<hd+.15);
  }
  // third person in here: the camera you had outside (its distance, over the shoulder when aiming), drawn in short of
  // the walls and the machines and kept under the ceiling
  camera(c,dt,tx,ty,tz,dist,shoulder){
    const G=this.G,want=dist??4.2,top=this.floor0+this.ceil,flo=this.floor0+0.35;
    c.dist+=(want-c.dist)*Math.min(1,dt*(shoulder>0.05?8:3));
    c.pitch=Math.max(-0.35,Math.min(1.0,c.pitch));
    if(shoulder){tx+=Math.sin(c.yaw)*shoulder;tz+=-Math.cos(c.yaw)*shoulder;}
    const cp=Math.cos(c.pitch),sp=Math.sin(c.pitch),ex=Math.cos(c.yaw)*cp,ez=Math.sin(c.yaw)*cp;
    let d=c.dist;
    for(let s=0.3;s<=c.dist;s+=0.15){const [hx,hz]=toHall(tx+ex*s,tz+ez*s),y=Math.min(top,ty+sp*s);if(this.blocked(hx,hz,y)){d=Math.max(0.3,s-0.3);break;}}
    const x=tx+ex*d,z=tz+ez*d,y=Math.max(flo,Math.min(top,ty+sp*d));
    c.x=x;c.y=y;c.z=z;G.camera.position.set(x,y,z);G.camera.lookAt(tx,Math.min(ty,top-0.05),tz);
  }
  // ---------------------------------------------------------------- the people: a dealer at each table, players at the machines
  people(){
    if(this.guests)return this.guests;
    if(!this.layout)return [];
    const R=mulberry(11),out=[],f0=this.floor0,head=(x,z)=>Math.atan2(x*AX[1]+z*AY[1],x*AX[0]+z*AY[0]);
    for(const st of this.layout.stations){
      if(!TABLES.has(st.kind))continue;
      const ob=this.layout.obstacles.reduce((b,o)=>!b||Math.hypot(o[0]-st.x,o[1]-st.z)<Math.hypot(b[0]-st.x,b[1]-st.z)?o:b,null);
      const [x,z]=fromHall(st.x,ob[1]-ob[3]-0.45),look={...People.randomLook(R,{work:true}),top:'#151015',hood:false,cap:false,bag:false,umbrella:0,hiVis:false};
      out.push({id:'casino-dealer-'+out.length,x,y:f0,z,heading:head(0,1),base:head(0,1),look,visible:true,speed:0,t:R()*9,phase:0,pose:'idle',staff:true});
    }
    const slots=this.layout.stations.filter(s=>!TABLES.has(s.kind)),n=Math.min(slots.length,14);
    for(let i=0;i<n;i++){
      const st=slots.splice(Math.floor(R()*slots.length),1)[0],[x,z]=fromHall(st.x,st.z+0.15),look=People.randomLook(R);look.umbrella=0;
      out.push({id:'casino-player-'+i,x,y:f0,z,heading:head(0,-1),base:head(0,-1),look,visible:true,speed:0,t:R()*9,phase:0,pose:R()<0.3?'phone':'idle'});
    }
    return(this.guests=out);
  }
  // ---------------------------------------------------------------- per frame inside (interiors.js): the wheels turn; what's in reach
  update(dt){for(const w of this.wheels){w.rotation.y+=dt*0.5;w.updateMatrix();}for(const a of this.guests||[])a.t+=dt;}
  prompt(me){
    if(this.frame)return null;
    const [hx,hz]=toHall(me.x,me.z);
    if(hz>18.6&&Math.abs(hx)<2.6)return{text:'Leave',act:'casinoLeave',site:this.site};
    let best=null,bd=1.15;
    for(const s of this.layout.stations){const d=Math.hypot(s.x-hx,s.z-hz);if(d<bd){bd=d;best=s;}}
    return best?{text:(TABLES.has(best.kind)?'Sit: ':'Play: ')+NAME[best.kind],act:'casino',site:this.site,st:best}:null;
  }
  // ---------------------------------------------------------------- a seat: its game over the top, your cash on the table
  preloadGames(){
    if(this.ifr)return;
    const f=this.ifr=document.createElement('iframe');f.title=CASINO.name;f.src='kiln-crown.html?embed=table';f.allow='gamepad';
    Object.assign(f.style,{position:'fixed',inset:0,width:'100%',height:'100%',border:0,zIndex:2147483646,background:'#211923',visibility:'hidden',pointerEvents:'none'});
    document.body.append(f);
  }
  play(st){
    const G=this.G,me=G.brothers.me;
    if(G.combat?.holstered===false)G.combat.holster?.();
    this.preloadGames();
    const f=this.ifr;this.frame=f;this.seat=st;
    Object.assign(f.style,{visibility:'visible',pointerEvents:'auto'});f.focus();
    const msg={kilnPlay:{kind:st.kind,x:st.x,z:st.z,cash:Math.floor(cash(me))}};
    const send=()=>f.contentWindow?.postMessage(msg,location.origin);
    if(f.contentDocument?.readyState==='complete')send();else f.addEventListener('load',send,{once:true});
  }
  // up from the seat: what you've won or lost is in your pocket
  stand(left){
    const G=this.G,me=G.brothers.me;
    if(left!=null&&Number.isFinite(left)){const before=Math.floor(cash(me)),d=left-before;me.cash=Math.round((cash(me)+d)*100)/100;if(d)G.hud?.toast?.(d>0?`Up £${d.toLocaleString('en-GB')} at the ${NAME[this.seat?.kind]||'table'}`:`Down £${(-d).toLocaleString('en-GB')}`,2.5);}
    if(this.ifr)Object.assign(this.ifr.style,{visibility:'hidden',pointerEvents:'none'});
    this.frame=null;G.input.consume('use');G.renderer.domElement.focus?.();
    const C=G.controller,p=C?.pad?.();if(C)C.previous=p?p.buttons.map(b=>b.pressed):[];
  }
  // (old name: the stand-alone floor's Leave)
  leave(){this.stand(null);}
}
