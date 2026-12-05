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
    Object.assign(this.enterButton.style,{position:'fixed',bottom:'24%',left:'50%',transform:'translateX(-50%)',zIndex:50,background:'#332431',border:'1px solid #d5ae78',color:'#fff0d3',borderRadius:'8px',padding:'12px 18px'});
    this.enterButton.textContent='Enter Kiln & Crown';this.enterButton.hidden=true;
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
    const f=this.frame=document.createElement('iframe');f.title=CASINO.name;f.src='kiln-crown.html';f.allow='gamepad';
    Object.assign(f.style,{position:'fixed',inset:0,width:'100%',height:'100%',border:0,zIndex:2147483646,background:'#211923'});
    document.body.append(f);f.focus();
  }
  leave(){this.frame?.remove();this.frame=null;this.G.input.consume('use');this.G.renderer.domElement.focus?.();}
}
