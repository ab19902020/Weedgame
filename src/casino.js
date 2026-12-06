import * as THREE from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Centre and orientation of the named footprint in the shipped -31_-5 tile.
// Local +Z faces the long entrance frontage; the door is outside its collision ring.
const angle=Math.atan2(53,33.7), cx=-7845.9, cz=-1027.575;
export const CASINO={name:'Kiln & Crown Casino',x:cx+23*Math.sin(angle),z:cz+23*Math.cos(angle)};
export class Casino {
  constructor(G){
    this.G=G;
    this.enterButton=document.createElement('button');
    Object.assign(this.enterButton.style,{position:'fixed',bottom:'22%',left:'50%',transform:'translateX(-50%)',zIndex:50,
      background:'linear-gradient(rgba(34,22,28,.92),rgba(18,11,15,.92))',border:'1px solid #e6c07c',color:'#f7ecd6',borderRadius:'14px',padding:'10px 18px 10px 14px',
      font:'600 14px Inter,system-ui,sans-serif',boxShadow:'0 10px 30px rgba(0,0,0,.45),0 0 18px rgba(230,192,124,.25)',backdropFilter:'blur(8px)',cursor:'pointer'});
    this.enterButton.innerHTML='<span style="display:flex;align-items:center;gap:12px"><span style="width:28px;height:22px;background:linear-gradient(160deg,#fff1c9,#e6c07c 40%,#8e6230);clip-path:polygon(0 100%,0 22%,24% 58%,50% 0,76% 58%,100% 22%,100% 100%)"></span>'+
      '<span style="display:grid;text-align:left;line-height:1.2"><b style="font:700 16px Caladea,Georgia,serif;letter-spacing:.08em">Enter Kiln &amp; Crown</b><small style="font-size:11px;color:#d9bb8a;letter-spacing:.06em">Casino · roulette, cards and slots</small></span></span>';
    this.enterButton.setAttribute('aria-label','Enter Kiln & Crown');this.enterButton.hidden=true;
    this.enterButton.onclick=()=>this.enter();document.body.append(this.enterButton);
    window.addEventListener('message',e=>{if(this.frame&&e.source===this.frame.contentWindow&&e.origin===location.origin&&e.data==='kiln-exit')this.leave();});
  }
  frontage(lm){
    const group=new THREE.Group();group.position.set(cx,lm.base,cz);group.rotation.y=angle;
    const shell=new THREE.Mesh(new THREE.BoxGeometry(62.2,7.45,41.7),new THREE.MeshStandardMaterial({color:0x45333b}));
    shell.position.y=3.7;group.add(shell);
    new GLTFLoader().load('assets/casino/frontage.glb',g=>{
      group.remove(shell);shell.geometry.dispose();shell.material.dispose();group.add(g.scene);
    },undefined,e=>console.warn('Casino frontage',e));
    return group;
  }
  approach(){
    const G=this.G,p=G.brothers.me;
    const near=!p.vehicle && !G.interiors?.at?.(p) && !G.drone?.active && Math.hypot(p.x-CASINO.x,p.z-CASINO.z)<3.8;
    this.enterButton.hidden=!near;
    if(near && G.input.pressed.has('use')){G.input.consume('use');this.enter();return true;}
    return false;
  }
  enter(){
    if(this.frame)return;
    this.enterButton.hidden=true;
    const f=this.frame=document.createElement('iframe');f.title=CASINO.name;f.src='kiln-crown.html?view='+(this.G.brothers?.firstPerson?'fp':'tp');f.allow='gamepad';
    Object.assign(f.style,{position:'fixed',inset:0,width:'100%',height:'100%',border:0,zIndex:2147483646,background:'#211923'});
    document.body.append(f);f.focus();
  }
  // (v1.5.8: the button that left, still held, isn't a fresh press out here: the pause menu doesn't open on it)
  leave(){this.frame?.remove();this.frame=null;this.G.input.consume('use');this.G.renderer.domElement.focus?.();
    const C=this.G.controller,p=C?.pad?.();if(C)C.previous=p?p.buttons.map(b=>b.pressed):[];}
}
