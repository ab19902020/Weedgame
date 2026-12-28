// ---- the look: one kind of surface for everything, light from the building, a torch, the nearest lamps for the shine ----
const{Fn:F7,vec2:v2,vec3:v3,vec4:v4,float:f1,uniform:un,texture:tx7,attribute:at7,varyingProperty:vp,positionLocal:pL,normalLocal:nL,positionWorld:pW,cameraPosition:cP,modelWorldMatrix:mW,mix:mx7,smoothstep:ss7,dot:dt7,normalize:nz7,length:ln7,cross:cr7,select:sl7,max:mx,abs:ab7,floor:fl7,fract:fr7,sin:sn7,uv:uv7}=T7;
class Look7{
 constructor(q="medium"){this.low=q==="low";this.high=q==="high";const v=(x=0,y=0,z=0)=>un(new THREE.Vector3(x,y,z));
  // pw lamps on, al alarm light, sc light of the outside picture, t time, hz haze, gain for the place it is drawn in, fp fd fc torch, mp mc muzzle
  this.U={pw:un(1),al:v(),sc:v(.6,.7,.8),t:un(0),hc:v(.03,.027,.022),hz:un(.006),gain:un(1),fp:v(),fd:v(0,0,-1),fc:v(),mp:v(),mc:v(),lp:[v(),v(),v()],lc:[v(),v(),v()],amb:un(0),con:un(0)};this.junk=[];this.sheets=[]}
 async load(){if(this.T)return this;const get=async f=>{const r=await fetch("interiors/silo72_"+f+".webp"),b=await createImageBitmap(await r.blob()),n=this.low?256:512,c=document.createElement("canvas");c.width=n;c.height=n*6;const x=c.getContext("2d",{willReadFrequently:true});x.imageSmoothingQuality="high";x.drawImage(b,0,0,n,n*6);b.close?.();const t=new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0,0,n,n*6).data.buffer),n,n,6);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.colorSpace=f==="a"?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=this.low?2:this.high?8:4;t.needsUpdate=true;c.width=c.height=1;this.junk.push(t);return t};
  const[a,n]=await Promise.all([get("a"),get("n")]);this.T={a,n};return this}
 // light that moves: torch, muzzle, and the shine of the three nearest lamps; bk = the light worked out beforehand
 moving(p,N,n,r,bk){const U=this.U,V=nz7(cP.sub(p)).toVar(),a2=r.mul(r).toVar(),a4=a2.mul(a2).toVar(),df=v3(0,0,0).toVar(),sp=v3(0,0,0).toVar(),re=f1(0).toVar();const shine=L=>{const h=nz7(L.add(V)),nh=dt7(n,h).max(0),lh=dt7(L,h).max(.12),d=nh.mul(nh).mul(a4.sub(1)).add(1.0004);return a4.div(d.mul(d).mul(lh.mul(lh)).mul(r.mul(4).add(2))).min(22)};
  {const T=U.fp.sub(p),d=ln7(T),L=T.div(d.max(.01)),c=dt7(L.negate(),U.fd),k=ss7(.80,.965,c).mul(.8).add(ss7(.965,.995,c).mul(.55)).mul(ss7(.70,.80,c).mul(.25).add(.75)).div(d.mul(d).mul(.15).add(2.1)),nl=dt7(n,L).max(0);df.addAssign(U.fc.mul(k.mul(nl)));sp.addAssign(U.fc.mul(k.mul(nl).mul(shine(L))))}
  {const T=U.mp.sub(p),d=ln7(T),L=T.div(d.max(.01)),k=f1(1).div(d.mul(d).mul(.5).add(.35)),nl=dt7(n,L).mul(.8).add(.2).max(0);df.addAssign(U.mc.mul(k.mul(nl)))}
  const lum=dt7(bk,v3(.3,.5,.2)),open=ss7(.01,.22,lum);
  for(let i=0;i<(this.low?1:3);i++){const T=U.lp[i].sub(p),d2=dt7(T,T).add(.05),L=T.mul(d2.inverseSqrt()),nl=dt7(n,L).max(0),g=f1(1).div(d2.mul(.7).add(.8));sp.addAssign(U.lc[i].mul(U.pw).mul(open).mul(nl.mul(shine(L)).mul(g)));re.addAssign(nl.sub(dt7(N,L).max(0)).mul(g))}
  return{df,sp,re,V}}
 haze(c,p){const d=ln7(cP.sub(p)).sub(2).max(0);return mx7(this.U.hc,c,d.mul(this.U.hz).negate().exp())}
 stuff(o={}){const t=new Qt,U=this.U,T=this.T,vN=vp("vec3",o.id+"N"),vU=vp("vec2",o.id+"U"),vC=vp("vec3",o.id+"C"),vL=vp("vec4",o.id+"L"),vK=vp("vec4",o.id+"K");t.fog=false;if(o.glass){t.transparent=true;t.depthWrite=false}t.side=o.side??Bo;
  t.positionNode=F7(()=>{vN.assign(mW.mul(v4(nL,0)).xyz);vU.assign(uv7());const c=at7("gc","vec4").rgb;vC.assign(c.mul(c).mul(4));const l=at7("gl","vec4");vL.assign(l.mul(l).mul(v4(LMAX,LMAX,LMAX,1)));vK.assign(at7("gk","vec4").mul(255));return pL})();
  t.fragmentNode=F7(()=>{const N=nz7(vN).toVar(),kind=fl7(vK.w.add(.5).div(50)),seed=fr7(vK.w.add(.5).div(50)),layer=fl7(vK.x.add(.5)),R0=vK.y.div(255),me=vK.z.div(255),p=pW;
   let A,n,r,wear=f1(1);
   if(o.map){const s=tx7(o.map,vU);A=s.rgb.mul(vC);n=N;r=f1(.45)}else{const s=tx7(T.a,vU).depth(layer).rgb.toVar(),m=tx7(T.n,vU).depth(layer).toVar();
    // big slow stains, so that no wall looks like the next
    const big=tx7(T.a,p.xz.add(p.yy.mul(v2(.83,.57))).mul(.071)).depth(f1(0)).g,st=big.sub(.33).mul(1.5).clamp(-.42,.32);
    const paint=layer.equal(1),chip=ss7(.95,1.5,s.r.div(s.g.max(.02))),pn=s.g.div(.062).clamp(.45,1.6);
    A=sl7(paint,mx7(vC.mul(pn.mul(.45).add(.55)),v3(.20,.105,.045),chip.mul(f1(1).sub(me.mul(.35))).mul(.8)),s.mul(vC)).mul(st.add(1)).toVar();
    const up=cr7(sl7(ab7(N.y).lessThan(.9),v3(0,1,0),v3(0,0,1)),N).normalize(),bt=cr7(N,up),k=m.xy.mul(2).sub(1).mul(this.low?.6:1);n=nz7(N.add(up.mul(k.x)).add(bt.mul(k.y))).toVar();r=R0.mul(m.z.mul(.5).add(.62)).clamp(.1,1).toVar()}
   const b0=vL.rgb.max(0),bk=b0.mul(U.pw).add(dt7(b0,v3(.3,.5,.2)).mul(U.al)).add(U.sc.mul(vL.w.max(0))).add(U.amb).toVar(),lb=dt7(bk,v3(.3,.5,.2)).toVar();bk.mulAssign(mx7(f1(1),lb.div(lb.add(.11)).mul(1.36),U.con));const q=this.moving(p,N,n,r,bk);
   const rel=o.map?f1(1):q.re.mul(1.25).add(1).clamp(.45,1.7),F0=mx7(v3(.045,.045,.045),A,me),fr=f1(1).sub(dt7(n,q.V).clamp(0,1)).max(1e-4).pow(5),env=bk.mul(F0.add(fr.mul(f1(1).sub(r)).mul(.5))).mul(f1(1.15).sub(r.mul(.7)));
   let c=A.mul(f1(1).sub(me.mul(.78))).mul(bk.mul(rel).add(q.df)).add(q.sp.mul(F0)).add(env);
   if(o.map)c=c.add(A.mul(U.pw.mul(.05).add(.012)));
   // lamps and dials
   const fk=sl7(seed.greaterThan(.93),ss7(-.2,.25,sn7(U.t.mul(23)).add(sn7(U.t.mul(7.3))).add(sn7(U.t.mul(3.1)))),f1(1)),rim=dt7(N,q.V).max(0).mul(.35).add(.72);
   c=sl7(kind.equal(1),vC.mul(rim).mul(U.pw.mul(fk)).mul(1.25).add(.01),sl7(kind.equal(2),vC,sl7(kind.equal(3),v3(.012,.018,.016).add(bk.mul(fr.mul(.55).add(.05))),c)));
   c=c.max(0).min(40).mul(U.gain);if(o.glass){const a=fr.mul(.6).add(.13);return v4(this.haze(bk.mul(fr.mul(.9).add(.05)).add(q.sp.mul(.05)).mul(U.gain),p),a)}return v4(this.haze(c,p),1)})();this.junk.push(t);return t}
 get solid(){return this._s||=this.stuff({id:"s7"})}get pane(){return this._g||=this.stuff({id:"g7",glass:true})}
 // the great screen: what the camera above the ground sees, with years of dust on its glass
 screen(map,big){const U=this.U,t=new Qt,vU=vp("vec2","scU7");t.fog=false;t.positionNode=F7(()=>{vU.assign(uv7());return pL})();
  t.fragmentNode=F7(()=>{const u=vU,s=tx7(map,v2(u.x,u.y.oneMinus())).rgb,d=u.sub(.5).mul(v2(.65,1)),e=ss7(.10,.62,ln7(d)),g=tx7(this.T.a,u.mul(v2(2.1,.6)).add(.31)).depth(f1(0)).g,g2=tx7(this.T.a,u.mul(v2(6.3,1.7))).depth(f1(3)).g,dirt=g.sub(.2).max(0).mul(.30).add(g2.sub(.25).max(0).mul(.16)).add(e.mul(.22)).clamp(0,.6);let c=mx7(s,v3(.20,.21,.17).mul(dt7(s,v3(.3,.5,.2)).mul(1.1).add(.03)),dirt).mul(f1(1).sub(e.mul(.35)));
   c=c.mul(sn7(u.y.mul(big?900:420)).mul(.035).add(.965)).mul(ss7(.0,.012,fr7(u.x.mul(big?10:3)).sub(.5).abs().sub(.0)).mul(0).add(1));return v4(this.haze(c.mul(U.pw.mul(.85).add(.15)).mul(1.15).mul(U.gain),pW),1)})();this.junk.push(t);return t}
 sheet(){// a drawn page for the signs of one place; pages are used again
  let s=this.sheets.find(s=>!s.busy);if(!s){const c=document.createElement("canvas");c.width=1024;c.height=512;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=this.low?2:4;s={c,x:c.getContext("2d"),t,m:this.stuff({id:"p"+this.sheets.length+"7",map:t})};this.sheets.push(s);this.junk.push(t)}s.busy=true;return s}
 dispose(){for(const j of this.junk)j.dispose?.();this.junk.length=0}}
