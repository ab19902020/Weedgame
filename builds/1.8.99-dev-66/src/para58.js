// The people you jump with and fight (dev-58): a paratrooper in full kit and a lad in a puffer jacket, three levels of
// detail each, coloured by team where the cloth takes it, and holding the very gun they shoot with.
const para58={tex:{},mats:new Map,
 map(f,c){return this.tex[f]||=(()=>{const t=new Va().load("characters/"+f+".webp");t.colorSpace=c?ie:Zn;t.anisotropy=4;return t})()},
 mat(kind,tint){const k=kind+":"+tint;let m=this.mats.get(k);if(m)return m;m=new vt({roughness:.9,metalness:0});m.name="para58";m.userData.countyFinish=true;const a=pe(this.map(kind+"_a",true),re()),n=pe(this.map(kind+"_n",false),re()),c=new Lt(tint),lum=Math.max(.02,c.r*.3+c.g*.59+c.b*.11),
   // soldiers keep their camouflage and lean towards the team's colour; jackets take it whole
   k9=kind==="lad"?[c.r*2.1,c.g*2.1,c.b*2.1]:[.55+.45*c.r/lum,.55+.45*c.g/lum,.55+.45*c.b/lum].map(v=>v*.92);
  m.colorNode=a.rgb.mul(Q(H(1,1,1),H(...k9),a.a.sub(.5).mul(2).clamp(0,1)));const x=n.xy.mul(2).sub(1);m.normalNode=ae.TSL.normalMap(H(n.x,n.y,z(1).sub($t(x,x)).max(.02).sqrt().mul(.5).add(.5)));m.roughnessNode=n.b;this.mats.set(k,m);return m},
 // dress a copy of the figure: one kind, three weights of it
 dress(root,kind,tint){const L=[],m=this.mat(kind,tint);root.traverse(o=>{if(!o.isSkinnedMesh)return;const k=o.name.replace(/\d$/,""),l=+o.name.slice(-1);if(k===kind)L[l]=o;else L.junk=(L.junk||[]).concat(o)});for(const o of L.junk||[])o.removeFromParent();L.forEach((o,i)=>{o.material=m;o.castShadow=true;o.receiveShadow=true;o.visible=i===0;o.frustumCulled=false});return L},
 lod(b,cam,p=b.root.position){const L=b.lod58;if(!L)return;const d=Math.hypot(p.x-cam.x,p.y-cam.y,p.z-cam.z),k=d<(b.near||9)?0:d<34?1:2;if(k!==b.lk58){b.lk58=k;L.forEach((o,i)=>o.visible=i===k)}
  const far=d>420;if(b.far58!==far){b.far58=far;b.root.visible=!far}},
 // the gun in the hands
 gun(b,key,G8){if(!b.rifle||b.gk58===key)return;b.gk58=key;const h=b.rifle,old=b.g58;if(old){old.removeFromParent();b.g58=null}const w=fc[key],show=v=>h.children.forEach(o=>{if(o!==b.g58)o.visible=v});show(true);if(!w||!w.file)return;
  G8.combat.model(key).then(t=>{if(!t||b.gk58!==key)return;const g=t.clone(true),s=w.scale||1,H8=1.35,gp=w.grip||[0,0,0];g.scale.setScalar(s/H8);g.position.set(-gp[0]*s/H8,(-.052-gp[1]*s)/H8,(-.052-gp[2]*s)/H8);g.quaternion.identity();g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.frustumCulled=false}});b.g58=g;show(false);h.add(g);const mz=w.muzzle||[0,0,.5];b.mz58=new G(g.position.x+mz[0]*s/H8,g.position.y+mz[1]*s/H8,g.position.z+mz[2]*s/H8)})},
 muzzle(b,o){if(!b.mz58||!b.rifle)return null;if(b.mw66&&P.time-b.mt66<.12)return o.copy(b.mw66);b.rifle.updateWorldMatrix(true,false);return o.copy(b.mz58).applyMatrix4(b.rifle.matrixWorld)}};
