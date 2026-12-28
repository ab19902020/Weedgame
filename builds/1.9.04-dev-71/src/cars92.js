// ---- (dev-69) every car: real panes of glass, light copies of its own shape for the distance, and modelled bodies in place of the ones built by code ----
let lod92P=null;const lod92=()=>lod92P||=Promise.all([fetch("vehicles/carlod92.json").then(r=>r.json()),fetch("vehicles/carlod92.bin").then(r=>r.arrayBuffer())]).then(([J,B])=>({J,B})).catch(e=>(console.warn("carlod92",e),null));
const ix92=(B,[o,n,w])=>w===4?new Uint32Array(B,o,n):new Uint16Array(B,o,n);
// the same corners, fewer faces
const sub92=(v,ix)=>{const g=new Zt;for(const k of["position","normal","uv","part"])v.attributes[k]&&g.setAttribute(k,v.attributes[k]);g.setIndex(new ee(ix,1));return g};
// which modelled car stands in for which built one: [model, body, own rims, own change of shape]
const BODY92={hatch2:[["hatch",[.7,31,0,0]]],sedan:[["saloon",[.72,29,0,0]]],wagon:[["estate",[.72,32,0,0]]],suv2:[["suv",[.72,33,0,0]]],coupe2:[["hothatch",[.78,38,0,1]]],sport2:[["sports",[.8,35,0,1]]],minivan:[["van",[.66,31,0,0],"van"]],mercedeseqc:[["evsuv",[.78,30,0,0]]],volvos60:[["evsaloon",[.79,37,0,0]]],audittrs:[["coupe",[.8,39,0,1]]],police:[["police_std",null]],ambulance:[["ambulance_std",null]]};
// the edge of the wing over the front and the rear wheels (metres from the middle): the tyres end just inside it
const EDGE92={compact:[.667,.664],coupe2:[.812,.82],hatch2:[.81,.81],minivan:[.826,.83],offroad:[.88,.88],pickup:[.89,.895],sedan:[.827,.831],sport2:[.8,.8],suv2:[.873,.897],wagon:[.834,.834],bmwx3:[.942,.948],bmwm3:[.894,.911],volvos60:[.912,.908],mercedeseqc:[.941,.955],porsche911:[.911,.951],audittrs:[.88,.891],maseratigt:[.934,.955],jaguargt2:[.955,.97],gclass:[.925,.928],f40:[.934,.969],lambo:[.97,.975],renegade:[.897,.892],bentley:[.949,.947],audir8:[.909,.93],vwt1:[.82,.81],hyperw16:[.94,.975],lux_saloon:[.98,.985],lux_tourer:[.975,.99],orange_super:[1,1.01],police:[.94,.943],policevan:[1.02,1.01],ambulance:[1.12,1.15]};
const WARP92={van(p,b,a){// a panel van out of a people carrier: the windows end behind the front doors, above them a high roof
 const y=p[1],k=1.1;return[p[0]*a.L/b.L,y<1.62?y*k:1.62*k+(y-1.62)*(a.H-1.62*k)/(b.H-1.62),p[2]*a.W/b.W*(y>1.62?1+.05*Math.min(1,(y-1.62)/.1):1)]}};
class Cars92{
 constructor(R){this.R=R;this.P={};
  // a wheel for the distance
  const o=(s,i)=>new Ut(s,i),t=[o(0,-.31),o(.58,-.41),o(.79,-.505),o(.945,-.47),o(1,-.22),o(1,.22),o(.945,.47),o(.79,.505),o(.58,.41),o(0,.31)],g=new yl(t,14);g.rotateX(Math.PI/2);g.deleteAttribute("uv");g.computeVertexNormals();
  this.iW=new es(new Float32Array(1200*4),4);this.iW.setUsage(ve);g.setAttribute("iWheel",this.iW);const m=this.wm=new we(g,R.wheels.material,1200);m.instanceMatrix.setUsage(ve);m.frustumCulled=false;m.count=0;m.visible=false;R.wheels.parent.add(m);this.n=0}
 // the panes of one model
 pane(name,v,ix,def,map){if(!ix.length)return;const old=this.P[name];if(old)old.m.parent?.remove(old.m);
  const to=new Map,L=[],J=new Uint16Array(ix.length);for(let i=0;i<ix.length;i++){let k=to.get(ix[i]);if(k===undefined){to.set(ix[i],k=L.length);L.push(ix[i])}J[i]=k}
  const n=L.length,A=(k,s)=>{const a=v.attributes[k].array,o=new Float32Array(n*s);for(let i=0;i<n;i++)for(let c=0;c<s;c++)o[i*s+c]=a[L[i]*s+c];if(name==="renegade"&&k==="position"){const b=v.attributes.normal.array;for(let i=0;i<n;i++)for(let c=0;c<3;c++)o[i*3+c]-=b[L[i]*3+c]*.014}return new ee(o,s)},g=new Zt;g.setAttribute("position",A("position",3));g.setAttribute("normal",A("normal",3));if(map)g.setAttribute("uv",A("uv",2));g.setIndex(new ee(J,1));
  const N=28,iS=new es(new Float32Array(N*4),4),iD=new es(new Float32Array(N*4),4);iS.setUsage(ve);iD.setUsage(ve);g.setAttribute("iState",iS);g.setAttribute("iDmg",iD);
  const m=new we(g,this.mat(map),N);m.instanceMatrix.setUsage(ve);m.frustumCulled=false;m.count=0;m.visible=false;m.castShadow=false;m.receiveShadow=false;m.renderOrder=3;this.R.scene.add(M0(m));this.P[name]={m,iS,iD,n:0,N,W:def.W/8,H:def.H,F:def.L/2}}
 mat(map){const q9=map||this;if(q9.mat92)return q9.mat92;const t=q9.mat92=new vt({color:0,roughness:.05,metalness:1});t.transparent=true;t.depthWrite=false;t.forceSinglePass=true;dents92(t);
  const V8=Ie(qe.sub(de)),nv=$t(Ie(Yn),V8).abs().clamp(0,1),f=Le(z(1).sub(nv),z(2.6)),p=Qs,st=Te("iState","vec4"),H9=st.y,bit=k=>V(.5,Dt(le(st.x.div(k)).mul(.5)));
  // a little green in the glass, darker behind the front seats and along the top of the screen, dust along the bottom
  const back=z(1).sub(K(-.35,.05,p.x)),top=K(H9.mul(.86),H9.mul(.95),p.y),dust=z(1).sub(K(H9.mul(.62),H9.mul(.76),p.y)).mul(kt(p.x.mul(7).add(p.z.mul(5))).mul(.5).add(.5));
  t.colorNode=H(.30,.345,.345).mul(z(1).sub(dust.mul(.25)));t.roughnessNode=dust.mul(.10).add(.04);t.opacityNode=z(.42).add(back.mul(.26)).add(top.mul(.18)).add(dust.mul(.06)).add(f.mul(.50)).clamp(0,.97);
  t.emissiveNode=Ji(de).mul(H(.05,.055,.055));
  // panes that were shot out are gone: 1 back, 2 front, 3 and 4 the sides
  const n8=i1,gone=bit(2).mul(V(n8.x,-.45)).add(bit(4).mul(V(.45,n8.x))).add(bit(8).mul(V(n8.z,-.55))).add(bit(16).mul(V(.55,n8.z)));
  const on=countyMask().and(gone.lessThan(.5));t.maskNode=map?on.and(pe(map,re()).r.greaterThan(.35)):on;return t}
 start(){this.n=0;for(const k in this.P)this.P[k].n=0}
 add(name,M,B){const q=this.P[name];if(!q||q.n>=q.N)return;const i=q.n++;q.m.setMatrixAt(i,M);const a=q.iS.array,d=q.iD.array,g=B.dmg;a[i*4]=(B.glass71||0)+q.W;a[i*4+1]=q.H;a[i*4+2]=q.F;a[i*4+3]=B.heading;d[i*4]=g?g[0]:0;d[i*4+1]=g?g[1]:0;d[i*4+2]=g?g[2]:0;d[i*4+3]=g?g[3]:0}
 end(){for(const k in this.P){const q=this.P[k];q.m.count=q.n;q.m.visible=q.n>0;if(q.n)for(const a of[q.m.instanceMatrix,q.iS,q.iD]){a.clearUpdateRanges();a.addUpdateRange(0,q.n*a.itemSize);a.needsUpdate=true}}
  const m=this.wm;m.count=this.n;m.visible=this.n>0;if(this.n)for(const a of[m.instanceMatrix,this.iW]){a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true}}
 // the drawn copies of one model
 build(name,def,v,mat,L9,B,map){const R=this.R,ol=[R.meshes[name],R.far[name],R.low92?.[name]];
  R.meshes[name]=R.make(def,v,R.shadowsOn,mat);R.far[name]=R.make(def,sub92(v,ix92(B,L9.a)),false,mat);(R.near90||={})[name]=1;(R.low92||={})[name]=R.make(def,sub92(v,ix92(B,L9.b)),false,mat);this.pane(name,v,ix92(B,L9.g),def,map);for(const m of ol)m&&m.parent?.remove(m)}
 // a built car gets the body of a modelled one, in its own size
 stand([A,rim,way],src,b,v,L9,B,M,map){const a=Os[A];if(!a||a.set92)return;const sx=a.L/b.L,sy=a.H/b.H,sz=a.W/b.W,w=way&&WARP92[way],p=v.attributes.position.array,n8=v.attributes.normal.array,n=p.length/3,P8=new Float32Array(n*3),N8=new Float32Array(n*3);
  for(let i=0;i<n;i++){const j=i*3;if(w){const q=w([p[j],p[j+1],p[j+2]],b,a);P8[j]=q[0];P8[j+1]=q[1];P8[j+2]=q[2]}else{P8[j]=p[j]*sx;P8[j+1]=p[j+1]*sy;P8[j+2]=p[j+2]*sz}const x=n8[j]/sx,y=n8[j+1]/sy,z8=n8[j+2]/sz,l=Math.hypot(x,y,z8)||1;N8[j]=x/l;N8[j+1]=y/l;N8[j+2]=z8/l}
  const g=new Zt;g.setAttribute("position",new ee(P8,3));g.setAttribute("normal",new ee(N8,3));g.setAttribute("uv",v.attributes.uv);g.setAttribute("part",v.attributes.part);g.setIndex(L9.f?new ee(ix92(B,L9.f),1):v.index);let G9=ix92(B,L9.g);
  if(way==="van"){// no side windows behind the front doors: painted steel with a pressed line
   const T=v.attributes.part.array.slice(),U=v.attributes.uv.array.slice(),keep=[];let bu=null;for(let i=0;i<n&&!bu;i++)if(T[i]===0&&Math.abs(p[i*3+2])>.8&&p[i*3+1]>.75&&p[i*3+1]<.95&&Math.abs(p[i*3])<.6&&Math.abs(n8[i*3+2])>.9)bu=[U[i*2],U[i*2+1]];
   for(let i=0;i<n;i++)if(T[i]===1&&p[i*3]<.21&&p[i*3]>-1.95&&Math.abs(p[i*3+2])>.58){T[i]=0;if(bu){U[i*2]=bu[0];U[i*2+1]=bu[1]}}
   for(let i=0;i<G9.length;i+=3)if(T[G9[i]]===1&&T[G9[i+1]]===1&&T[G9[i+2]]===1)keep.push(G9[i],G9[i+1],G9[i+2]);g.setAttribute("uv",new ee(U,2));g.setAttribute("part",new ee(T,1));G9=new Uint16Array(keep)}
  const sc=q=>Array.isArray(q)?q.length>8?[q[0]*sx,q[1]*sy,q[2]*sz,q[3]*sx,q[4]*sx,q[5]*sy,q[6]*sy,q[7]*sz,q[8]*sz,...(q[9]?[q[9].map(c=>[c[0]*sx,c[1]*sy,c[2]*sz])]:[])]:[q[0]*sx,q[1]*sy,q[2]*sz,...q.slice(3)]:q;
  const k8=KF[src];if(k8){const o={...k8};for(const k of["h","t","i","s","r"])if(Array.isArray(o[k]))o[k]=o[k].map(sc);KF[A]=o}
  const wr=way?b.wr*1.12:b.wr*(sx+sy)/2;Object.assign(a,{wb:b.wb*sx,wr,...(way==="van"?{cabH:1.86}:{}),wx:(b.wx||0)*sx,track:b.track?b.track*sz:a.track,set92:src,tyre:b.tyre});delete ra[A];delete a.outlets60;if(rim)_stkRim[A]=rim;delete Rpt[A];CZ.delete(A);FJ.delete(A);DG.delete(A);for(const k of[...NJ.keys()])k.startsWith(A+"|")&&NJ.delete(k);this.R.cockpit?.layouts?.clear?.();
  const lm=apt(P8,g.attributes.part.array,a.L,a.W);if(lm)a.lamps=lm;a.kitFit=i9(P8,a,g.index?.array);
  if(EDGE92[src])a.edge92=EDGE92[src].map(k=>k*sz);
  this.build(A,a,g,M,{a:L9.a,b:L9.b,g:[0,0,2]},B,null);this.pane(A,g,G9,a,map);Ba.loaded.add(A)}
}
// the dents of a body, for its glass: the same push in the same place
const dents92=r=>{const c=Te("iDmg","vec4"),st=Te("iState","vec4"),hd=st.w,p=Qs,F=st.z,N=Dt(st.x).mul(4),H9=st.y,f=K(F.sub(1.15),F.sub(.02),p.x),b=z(1).sub(K(F.negate().add(.02),F.negate().add(1.15),p.x)),l=z(1).sub(K(N.negate().add(.04),N.negate().add(.45),p.z)),q=K(N.sub(.45),N.sub(.04),p.z),low=z(1).sub(K(H9.mul(.62),H9.mul(.98),p.y)),
 w1=kt(p.y.mul(9).add(p.z.mul(5.3))).mul(kt(p.z.mul(7.1).add(p.x.mul(4)).add(1.7))),w2=kt(p.x.mul(17).add(p.y.mul(21))).mul(kt(p.z.mul(19).sub(p.y.mul(8)))),n=w1.mul(.42).add(w2.mul(.16)).add(1),
 co=c.w.sub(c.z).mul(p.z.div(N)).clamp(-1,1).mul(.45).add(1),A=c.x.mul(f),B=c.y.mul(b),x=B.mul(b).mul(.38).sub(A.mul(f).mul(.44)).mul(n).mul(co),side=c.z.mul(l).mul(l).sub(c.w.mul(q).mul(q)).mul(low).mul(.17).mul(n),
 y=A.mul(z(1).sub(f)).mul(4).mul(.1).add(B.mul(z(1).sub(b)).mul(4).mul(.07)).mul(K(H9.mul(.35),H9.mul(.55),p.y)).add(w2.mul(A.add(B)).mul(.05)),C=Je(hd),S=kt(hd);r.positionNode=ws.add(H(x.mul(C).sub(side.mul(S)),y,x.mul(S).add(side.mul(C))))};

// headlamps that were plain white patches: a dark housing, two lenses in chrome rings and a daylight strip; and a grille of dark slats instead of white ones
const lamp92=(c,l,q)=>{const F=Qs,az=Rt(F.z),lens=V(1.5,l).mul(V(l,2.5)).mul(V(0,F.x));let o=c;
 if(q&&(q===KF.audittrs||q===KF.maseratigt||q===KF.jaguargt2)){const h=q.h[0],[,,,,,y0,y1,z0,z1,P]=h,n=P.length,at8=t=>{const x=Math.max(0,Math.min(n-1.001,t*(n-1))),i=Math.floor(x),f=x-i;return[P[i][1]+(P[i+1][1]-P[i][1])*f,P[i][2]+(P[i+1][2]-P[i][2])*f]},R=(y1-y0)*(q===KF.jaguargt2?.34:.29),flat=lens.mul(K(.16,.28,Ve(Ve(c.x,c.y),c.z)));
  const a=az.sub(z0).div(z1-z0),slat=kt(F.y.mul(420)).mul(.5).add(.5);let k=Q(H(.010,.011,.013),H(.055,.058,.064),slat.mul(.5)).toVar();
  for(const t of[.27,.68]){const[yc,zc]=at8(t),d=fe(It(az.sub(zc),F.y.sub(yc))),core=z(1).sub(K(R*.12,R*.62,d)),ring=K(R*.80,R*.90,d).mul(z(1).sub(K(R*1.06,R*1.16,d))),in8=z(1).sub(K(R*.80,R*.90,d)),hi=z(1).sub(K(R*.10,R*.26,fe(It(az.sub(zc-R*.32),F.y.sub(yc+R*.36)))));k=Q(k,Q(H(.020,.024,.032),H(.36,.40,.46),core),in8);k=Q(k,H(.52,.54,.57),ring);k=k.add(H(.75,.78,.82).mul(hi).mul(in8))}
  const lo=z(y0+(y1-y0)*.12).add(a.mul((y1-y0)*.16)),strip=z(1).sub(K((y1-y0)*.035,(y1-y0)*.06,Rt(F.y.sub(lo)))).mul(K(.04,.08,a)).mul(z(1).sub(K(.90,.95,a)));k=Q(k,H(.86,.88,.90),strip);o=Q(c,k,flat)}
 if(q&&q===KF.maseratigt){const g=z(1).sub(V(.5,l)).mul(V(1.95,F.x)).mul(V(az,.66)).mul(V(F.y,.66)).mul(V(.16,F.y));o=Q(o,o.mul(H(.115,.12,.13)),g)}
 return o};
