from pathlib import Path
s=Path('dev9.mjs').read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
def span(a,b,v):
 i=s.index(a);j=s.index(b,i)
 rep(s[i:j],v)
street=Path('street.mjs').read_text().replace('export ','')
rooms=Path('rooms.mjs').read_text().replace('export ','')
helpers='const county9=(()=>{'+street+'\n'+rooms+'\nreturn {assist,canUseWindow,floorAccess,bedAt}})();'
span('function countyReady(G10)','function countyAction(G10',helpers+"""
function countyReady(G10){
 const c=G10.countyCab;
 return !!(c?.car&&c.car.id===G10.brothers.me.vehicle&&c.allowed&&c.aim9&&c.down>.78&&county9.canUseWindow(c.car,G10.combat.weapon(G10.brothers.active)));
}
function countyCombat(G10,dt){
 const c=G10.countyCab,B=G10.brothers;
 if(!c?.car||!B.me.vehicle)return G10.combat.update(dt,G10.controller.hitPressed,G10.controller.hitHeld);
 const state=G10.combat.s[B.active],fire=countyReady(G10)&&!G10.hud.wheelOpen;
 const lateral=-Math.sin(B.cam.yaw-c.car.heading);
 const clear=fire&&Math.abs(lateral)>.38;
 c.acting=fire;
 if(fire){state.posed=false;state.aimT=Math.max(state.aimT,.16);G10.controller.padAim=true}
 if(!clear)state.queued=false;
 if(c.press&&!clear){
   if(!c.aim9)G10.hud.toast('Choose a handgun, compact SMG or sawn-off',1.5);
   else if(fire)G10.hud.toast('Aim through a side window',1.2);
 }
 try{G10.combat.update(dt,clear&&(c.press||G10.controller.hitPressed),clear&&(c.held||c.pad||G10.input.held.has('hit')))}
 finally{c.press=false;c.acting=false}
}
""")
rep('if(e.countyCab)e.countyCab.pad=false;', 'if(e.countyCab){e.countyCab.pad=false;e.countyCab.aimPad=false;}')
rep('s.padBrake=r[Zb]&&!e.countyCab?.want||r[sh]','s.padBrake=r[Zb]&&(!r[fm]||y||!e.countyCab?.allowed)||r[sh]')
span('if(!y&&e.countyCab?.car)','let v=y&&e.traffic',"""if(!y&&e.countyCab?.allowed){
 const cab=e.countyCab;
 cab.aimPad=!!r[fm];cab.pad=cab.aimPad&&r[Zb];
 if(cab.aimPad&&l(Zb))cab.press=true;
 if(cab.aimPad&&l(ih))s.pressed.add("reload");
 if(cab.aimPad&&l(CM))countyAction(e,"door");
 if(cab.aimPad&&l(Gu))cab.manual9=!cab.manual9;
}""")
rep('l(CM)&&!v||l(Iu)&&r[Gu]', 'l(CM)&&!v&&!e.countyCab?.aimPad||l(Iu)&&r[Gu]')
rep('l(ih)&&s.pressed.add("nitro")','l(ih)&&!e.countyCab?.aimPad&&s.pressed.add("nitro")')
rep('if(k){e.preventDefault();e.stopImmediatePropagation();countyAction(G10,k)}','if(k){if(k==="window")c.manual9=!c.want;e.preventDefault();e.stopImmediatePropagation();countyAction(G10,k)}')
rep('addEventListener("keydown",cabinInput,true);', '''addEventListener("pointerdown",ev=>{if(c.allowed&&ev.pointerType==="mouse"&&ev.button===0&&G10.input.held.has("aim")&&!ev.target.closest?.("button,.panel,#map")){c.held=true;c.press=true;ev.stopImmediatePropagation()}},true);
addEventListener("pointerup",ev=>{if(ev.button===0||ev.button===2)c.held=false},true);
addEventListener("keydown",cabinInput,true);''')
rep('c.down=0;c.auto=0;if(car)','c.down=0;c.aim9=c.manual9=c.aimPad=false;c.auto=0;if(car)')
rep('c.slide=step(c.slide||0,c.want?1:0,1.12)','c.slide=step(c.slide||0,c.want?1:0,c.aim9?3.8:1.6)')
rep('if(i.qaDrive&&Object.assign(h,i.qaDrive(s)||{}),i.fuel&&','''const cab9=i.countyCab;
if(cab9?.car===s){
 const aim=cab9.allowed&&!i.hud.wheelOpen&&(cab9.aimPad||e.held.has("aim")||e.aimLatch);
 const ready=!!aim&&county9.canUseWindow(s,i.combat.weapon(this.active));
 if(ready&&!cab9.aim9){
   if(Math.abs(Math.sin(this.cam.yaw-s.heading))<.38)this.cam.yaw=s.heading-1.78;
   this.cam.pitch=.08;
 }
 cab9.aim9=ready;cab9.want=ready||!!cab9.manual9;
 if(ready){this.cam.lastUser=i.time;this.cam.pitch=Math.min(.44,this.cam.pitch);county9.assist(i,s,h,t)}
 else s.aimCruise=null;
}
if(i.qaDrive&&Object.assign(h,i.qaDrive(s)||{}),i.fuel&&''')
rep('let g=this.cam.car,x=Math.hypot(u.vx,u.vz)','let g=cab9?.aim9?0:this.cam.car,x=Math.hypot(u.vx,u.vz)')
rep('if(g!==3&&(s.seat=null),g===3)this.driverCam(s,t);','if(g!==3&&(s.seat=null),cab9?.aim9)this.followCam(t,s.x,m+.16,s.z,4.1,null,1,null,.25);else if(g===3)this.driverCam(s,t);')
rep('axis.value.set(b,W*.29,W*.58,waist)','const left=c.aim9&&Math.sin(G10.brothers.cam.yaw-v.heading)>0&&c.angle<.015;axis.value.set(b,W*(left?-.58:.29),W*(left?-.29:.58),waist)')
rep('!i.aimAssist){a.lock=null,a.hover=null','!i.aimAssist||c.vehicle){a.lock=null,a.hover=null')
rep('r=a.posed?a.muzzle.clone():new G(n.x+a.aimDir.x*.6','''car9=s.countyCab?.acting?s.countyCab.car:null,port9=car9?-Math.sign(Math.sin(i.cam.yaw-car9.heading))*(car9.def.W*.5+.045):0,r=car9?new G(car9.x-Math.sin(car9.heading)*port9,car9.y+Math.max(.88,car9.def.H*.755),car9.z+Math.cos(car9.heading)*port9):a.posed?a.muzzle.clone():new G(n.x+a.aimDir.x*.6''')
rep('l=!s.aimAssist&&t===i.active?this.camLine(n):null','l=(car9||!s.aimAssist)&&t===i.active?this.camLine(n):null')
rep('c.mesh.visible=c.angle>.015','c.mesh.visible=c.angle>.015')
rep('return{x:g,z:x,nx:b,nz:y,sill:t.floor0','return{opening:f,x:g,z:x,nx:b,nz:y,sill:t.floor0')
rep('s={x:M,z:v,inX:E,inZ:T,nx:k,nz:S,sill:g.bot','s={opening:g,x:M,z:v,inX:E,inZ:T,nx:k,nz:S,sill:g.bot')
rep('function Zgt(o14,t,e){','''function pane9(e){
 const o=e.opening;if(!o)return true;if(o.broken9)return false;
 o.broken9=true;o.removePane9?.();delete o.removePane9;return true
}
function Zgt(o14,t,e){''')
rep('c=(e.sill+e.top)/2;n&&(n.burst("glass",26','''c=(e.sill+e.top)/2,fresh9=pane9(e);
 if(fresh9&&n)for(let j=-2;j<=2;j++){let d=j*Math.min(.21,e.w*.18);n.burst("glass",4,r-e.nz*d,c+.18*Math.cos(j),l+e.nx*d,e.nx*3-e.nz*j,1.8-.22*Math.abs(j),e.nz*3+e.nx*j,1.15)}
 fresh9&&n&&(n.burst("glass",26''')
rep('o14.breakables?.sound?.("glass",r,l,1),o14.haptics','fresh9&&o14.breakables?.sound?.("glass",r,l,1),o14.haptics')
rep('h=r.floor0+(e.sill+e.top)*.5;n&&','h=r.floor0+(e.sill+e.top)*.5,fresh9=pane9(e);fresh9&&n&&')
rep('let v=-h+.06,E=s.shop?2895667:t.style.church?7035462:t.style.trap?14736591:16053490;','''let v=-h+.06,finish9=(t.site.id>>>0)%5,E=s.shop?[0x23323c,0x22443e,0x512b32,0x272629,0x363343][finish9]:t.style.church?7035462:t.style.trap?14736591:[0xf4f4f2,0xe7daca,0x424949,0xebeae1,0x7f9190][finish9];
 o14.box("plain",M,-b/2-.04,b/2+.04,v-.07,v+.105,s.bot-.045,s.bot+.015,s.shop?E:0xb7aa98);
 if(s.shop)o14.box("plain",M,-b/2,b/2,v-.055,v+.035,s.top-.095,s.top-.07,finish9%2?0xb39362:0x96a4a9);''')
rep('if(t.style.church?T("stained",16777215,1)','''const buf9=o14.buf(t.style.church?"stained":s.frosted?"frosted":"glass"),start9=buf9.p.length/3;
 if(s.broken9?null:t.style.church?T("stained",16777215,1)''')
rep('T("glass",16777215),s.cover==="boards"','T("glass",16777215),!s.cover&&!s.broken9&&(buf9.panes9||=[]).push([s,start9,buf9.p.length/3]),s.cover==="boards"')
rep('i.computeBoundingSphere();let n=new at(i,t[e]||t.plain);','''i.computeBoundingSphere();
 for(const [o,start,end] of s.panes9||[]){
 const remove=()=>{const p=i.attributes.position;for(let j=start+1;j<end;j++)p.setXYZ(j,p.getX(start),p.getY(start),p.getZ(start));p.needsUpdate=true};
 if(o.broken9)remove();else{Object.defineProperty(o,'removePane9',{value:remove,configurable:true});i.addEventListener('dispose',()=>{if(o.removePane9===remove)delete o.removePane9})}
 }let n=new at(i,t[e]||t.plain);''')
rep('e.cols.push([...r[l],...r[(l+1)%4]])','e.cols.push([...r[l],...r[(l+1)%4],["bed1","bed2","mattress"].includes(t.type)])')
rep('collide(t,e,s,i){let n=this.levelAt(i+.3)','collide(t,e,s,i,onBed9=false){let n=this.levelAt(i+.3)')
rep('for(let[l,c,h,d]of a){let u=h-l,f=d-c','for(let[l,c,h,d,bed9]of a){if(bed9&&onBed9)continue;let u=h-l,f=d-c')
rep('e.collide=(l,c,h,d)=>{let[u,f]=r.toLocal(t,l,c),[p,m]=t.plan.collide(u,f,h,d-i)','e.collide=(l,c,h,d,bed9=false)=>{let[u,f]=r.toLocal(t,l,c),[p,m]=t.plan.collide(u,f,h,d-i,bed9)')
rep('[O,Y]=h?h.collide(O,Y,.3,i.y)','''const bedPlan9=h?.plan?.items&&h.plan.levelAt&&h.site.kind!=="casino"&&h.site.kind!=="estate";
 const hop9=bedPlan9&&(n.jumpTime>.12&&n.jumpTime<.56||n.bedStep9);
 [O,Y]=h?h.collide(O,Y,.3,i.y,hop9)''')
rep('let ot=h?h.floorAt(O,Y,i.y):','''let raised9=0;
 if(hop9){let [bx,by]=s.interiors.toLocal(h.site,O,Y),bh=i.y-h.floor0;
 raised9=county9.bedAt(h.plan,bx,by,bh,.04);n.bedStep9=!!county9.bedAt(h.plan,bx,by,bh,.315)}else n.bedStep9=false;
 let ot=h?h.floorAt(O,Y,i.y)+raised9:''')
rep('crateSpot(t){let e=t.site,s=t.plan,i=this.G.interiors','crateSpot(t){let e=t.site,s=t.plan,access9=county9.floorAccess(s),i=this.G.interiors')
rep('Math.hypot(R-_,B-S)>.01||M.push([_,S])','Math.hypot(R-_,B-S)>.01||!access9?.has(_,S,x.lv)||M.push([_,S])')
rep('[A,g]=i.toWorld(e,p,m);return{x:A,z:g,y:t.floor0,h:n,room:"hall"}','[A,g]=i.toWorld(e,...(access9?.fallback()||[p,s.exit?.y??.75]));return{x:A,z:g,y:t.floor0,h:n,room:"hall"}')
rep('i=new at(this._lidGeo||=new St(.66,.03,.36),e.glow);i.position.y=.48','i=new at(this._lidGeo||=new St(.17,.014,.035),e.glow);i.position.set(0,.495,.15)')
rep('t.userData.beacon=a,t}syncCrates','''t.userData.beacon=a,this.detail9(t),t}
 detail9(g){const THREE=this.G.THREE;
 '''+Path('case.js').read_text().replace('new THREE.BufferGeometry()','new Zt()').replace('new THREE.Float32BufferAttribute','new Pt').replace('new THREE.BoxGeometry','new St').replace('new THREE.MeshStandardMaterial','new vt').replace('new THREE.Mesh(','new at(')+'''}syncCrates''')
rep('if(!s?.built)return;for(let r of s.built.values()){let l=r.site;if(this.crates.has','''if(!s?.built)return;
 for(const [id,c] of this.crates)if(s.built.get(id)!==c.b){e.scene.remove(c.m);this.crates.delete(id)}
 let budget9=1;
 for(let r of s.built.values()){let l=r.site;if(this.crates.has''')
rep('let c=this.crateSpot(r),h=this.crateMesh();','if(!budget9--)break;let c=this.crateSpot(r),h=this.crateMesh();')
rep('let s=this.crates.get(t.site.id);return!s||','''let s=this.crates.get(t.site.id);
 if(s&&Math.hypot(e.x-s.p.x,e.z-s.p.z)<=1.5){
 const I=this.G.interiors,[x,y]=I.toLocal(t.site,e.x,e.z),[cx,cy]=I.toLocal(t.site,s.p.x,s.p.z);
 if(t.plan.ray(x,y,cx,cy,e.y-t.floor0+.6)<1)return null}
 return!s||''')
rep('u=bAt(e.sp.where,Math.random,d),f=this.st;if(!u.length)','''u=bAt(e.sp.where,Math.random,d),f=this.st;
 if(!s.royale?.active&&!s.shipment?.active&&(this.searched(n.site).length===1||Math.random()<.19)){
 const pick=Math.random();
 if(pick<.28&&!(i.houseVest>0)){i.houseVest=45;u.push({equipped:'a protective vest'})}
 else if(pick<.52&&s.combat){
 const key=Math.random()<.68?'pistol':'uzi';
 s.combat.select(key);const state=s.combat.s[s.brothers.active],weapon=s.combat.weapon(s.brothers.active);
 if(weapon?.key===key){state.mag[key]=weapon.mag;u.push({equipped:weapon.name+' with a fresh magazine'})}
 }else{const [key,name,value]=[['signet','Signet ring',110],['chain','Silver chain',155],['bracelet','Gold bracelet',215]][Math.floor(Math.random()*3)];u.push({key,name,value})}}
 if(!u.length)''')
rep('for(let m of u){if(m.cash){i.cash=', 'for(let m of u){if(m.equipped){p.push(m.equipped);continue}if(m.cash){i.cash=')
rep('t=n.royale.absorb(t)}a.hp=Math.max','t=n.royale.absorb(t)}else if(!n.shipment?.active&&a.houseVest>0&&t>0){const absorbed=Math.min(a.houseVest,t*.7);a.houseVest-=absorbed;t-=absorbed;if(a.houseVest<=0)n.hud?.toast?.("Vest worn out",1.6)}a.hp=Math.max')
s=s.replace('1.8.41','1.8.42')
Path('extracted/assets/www/app.js').write_text(s)
rep('function vK(o14,t,e=null){',Path('cabin.js').read_text()+'\nfunction vK(o14,t,e=null){')
rep('T=d!=="van"&&M-v>.8,k=Math.min(wK','plan9=rearPlan9(o14,d,s,M,v),T=plan9.row,k=Math.min(wK')
rep('roofEnd:v,rear:T,axF:c','roofEnd:plan9.end,rear:T,plan9,axF:c')
rep('ot(x,.25,false),ot(-x,.25,false),m&&ot(0,d-.08,true);','ot(x,.25,false),ot(-x,.25,false),trim9Cabin(y,o14,t);')
rep('C.lock=.48,s.x=t.x+a*C.x+l*C.z','if(b&&i.input?.padLookBack){C.yaw=Math.PI;C.z=0;C.x+=.05;C.dip=C.ahead*.235}C.lock=.48,s.x=t.x+a*C.x+l*C.z')
rep('Cn=Wi=>v(Wi)>1.6*g&&!i.some','Cn=Wi=>v(Wi)>(o14.mx||o14.kart?1.6*g:2.31)&&((o14.mx||o14.kart)||[4,8,12].every(k=>(o14.HW[wn(o14,t.i+k)]||b)>3.35))&&!i.some')
rep('Math.abs((Rn.x-e.x)*h+(Rn.z-e.z)*d)<9*g','Math.abs((Rn.x-e.x)*h+(Rn.z-e.z)*d)<(9+Math.min(8,Math.abs((Rn.sp??Rn.v??u)-u)*.95))*g')
rep('C&&!(t.passT>0)&&!t.defT','C&&!R&&C.a< -6*g&&!(t.passT>0)&&!t.defT')
rep('mt=_?3.2:1.85;t.lat=', 'mt=_?3.2:t.passT>0?1.94+.7*M:1.85;t.lat=')
rep('if(!_&&k>=1e9&&t.off<18','if(!_&&!R&&!(t.passT>0)&&k>=1e9&&t.off<18')
rep('is=ce?Se:Math.sqrt(l.mu*(t.grip||1.02)),cs=', 'grip9=o14.mx||o14.kart||o14.gp?1:la(s.surf??1,.56,1),is=(ce?Se:Math.sqrt(l.mu*(t.grip||1.02)))*Math.sqrt(grip9),cs=')
rep('*(t.passT>0&&(R||k<1e9)?1+.12*M:1);t.sg=', '*grip9*(t.passT>0&&(R||k<1e9)?1+.055*M:1);t.sg=')
rep('let ya=t.brkF>.03?t.brkF:0;', 'let ya=t.brkF>.03?t.brkF:0;if(ya>.04)hi=0;')
rep('m.VMAX[wn(m,p.i+10)]>Math.abs(p.v.sp)*1.12&&this.nitro(p)','m.VMAX[wn(m,p.i+10)]>Math.abs(p.v.sp)*1.12&&p.brkF<.08&&Math.abs(p.steerF||0)<.38&&(p.v.ph?.surf??1)>.68&&[4,8,14,20].every(k=>m.VMAX[wn(m,p.i+k)]>Math.abs(p.v.sp)+3)&&this.nitro(p)')
Path('extracted/assets/www/app.js').write_text(s)
