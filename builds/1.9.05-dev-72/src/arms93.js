// ---- his own arms, the same ones everywhere ----
// One pair of arms for the guns, the knives, the fists, the steering wheels and the handlebars, always in what he wears: the sleeve's picture is
// drawn from the same rules as the clothes on his body (top92 for the wardrobe's tops, preset93 for the ready-made outfits), with his own skin,
// gloves where the outfit has gloves, and his watch.
const A93={S:0,key:"",next:0,rigs:[],wait:null,tpl:null};
const P93=()=>P; // the zombie games have a world of their own, the wardrobe is always the game's
function armTpl93(){P.arms93=A93;A93.tick=tick93;return A93.wait||=new Promise((ok,no)=>new os().load("characters/fparms.glb",ok,void 0,no)).then(g=>{const e=g.scene;dress58(e,true);e.updateMatrixWorld(true);A93.tpl=e;e.traverse(m=>{if(m.isMesh){const k=m.userData.arm93=m.material.name==="Sleeve"?"sleeve":"skin";(A93.old||={})[k]=m.material;if(k==="skin")longer93(m,e)}});return e})}
// the hands stop at the wrist: a piece of forearm is grown from that edge, for when a sleeve is pushed back behind a watch
function longer93(m,e){const g=m.geometry,p=g.attributes.position,I=g.index.array,c=p.count,K=new Map,id=new Int32Array(c),E=new Map,at9=(b,s)=>e.getObjectByName(s+b).getWorldPosition(new G);
 for(let i=0;i<c;i++){const k=Math.round(p.getX(i)*2e4)+","+Math.round(p.getY(i)*2e4)+","+Math.round(p.getZ(i)*2e4);if(!K.has(k))K.set(k,i);id[i]=K.get(k)}
 for(let t=0;t<I.length;t+=3)for(let q=0;q<3;q++){const a=I[t+q],b=I[t+(q+1)%3],x=id[a],y=id[b],k=x<y?x*1e5+y:y*1e5+x;E.has(k)?E.set(k,null):E.set(k,[a,b])}
 const edge=[...E.values()].filter(Boolean);if(edge.length<16||edge.length>400)return;const src=[],add=[],idx=[],S={};
 for(const s of["L_","R_"]){const h=at9("Hand",s),D=at9("Forearm",s).sub(h).normalize(),C=new G,L=edge.filter(q=>p.getX(q[0])*h.x>0);for(const q of L)C.add(new G().fromBufferAttribute(p,q[0]));S[s]={D,C:C.divideScalar(L.length||1),b:m.skeleton.bones.findIndex(b=>b.name===s+"ForearmRoll"),x:h.x}}
 const ring=new Map,ext=i=>{let r=ring.get(i);if(r)return r;const s=p.getX(i)*S.L_.x>0?S.L_:S.R_,v=new G().fromBufferAttribute(p,i),o=v.clone().sub(s.C),along=o.dot(s.D);o.addScaledVector(s.D,-along);r=[i];for(const[d,k]of[[.028,1.04],[.08,1.11]]){r.push(c+src.length);src.push(i);add.push([s.C.x+s.D.x*(d+along*.4)+o.x*k,s.C.y+s.D.y*(d+along*.4)+o.y*k,s.C.z+s.D.z*(d+along*.4)+o.z*k,s.b,o.clone().normalize()])}ring.set(i,r);return r};
 for(const[a,b]of edge){const A=ext(a),B=ext(b);for(let k=0;k<2;k++)idx.push(B[k],A[k],A[k+1],B[k],A[k+1],B[k+1])}
 const G9=new Zt,n=c+src.length;for(const k in g.attributes){const a=g.attributes[k],z=a.itemSize,o=k==="skinIndex"?new Uint16Array(n*z):new Float32Array(n*z);for(let i=0;i<n;i++)for(let q=0;q<z;q++)o[i*z+q]=a.getComponent(i<c?i:src[i-c],q);
  for(let i=0;i<src.length;i++){const w=(c+i)*z,x=add[i];if(k==="position"){o[w]=x[0];o[w+1]=x[1];o[w+2]=x[2]}else if(k==="normal"){o[w]=x[4].x;o[w+1]=x[4].y;o[w+2]=x[4].z}else if(k==="skinIndex"){o[w]=x[3];o[w+1]=o[w+2]=o[w+3]=0}else if(k==="skinWeight"){o[w]=1;o[w+1]=o[w+2]=o[w+3]=0}}
  G9.setAttribute(k,new ee(o,z))}
 const J=new(n>65535?Uint32Array:Uint16Array)(I.length+idx.length);J.set(I);J.set(idx,I.length);G9.setIndex(new ee(J,1));G9.boundingSphere=g.boundingSphere;m.geometry=G9}
// a pair for one user of them; both pairs share pictures and materials
async function armPair93(){const e=im(await armTpl93());mats93();e.traverse(m=>{if(!m.isMesh)return;m.material=m.userData.arm93==="sleeve"?A93.sleeve:A93.skin;m.frustumCulled=false;m.castShadow=false});const r={root:e,shape:null,meshes:[]};e.traverse(m=>{if(m.isMesh)r.meshes.push([m,m.geometry])});e.updateMatrixWorld(true);A93.rigs.push(r);e.userData.rig93=r;tick93(true);return e}
// after a user has cut its mesh to size, that is the shape to start from
function base93(e){const r=e.userData.rig93;if(r){r.meshes.length=0;e.traverse(m=>{if(m.isMesh)r.meshes.push([m,m.geometry])});r.shape=null;tick93(true)}}
const px93=t=>{const i=t.image,c=document.createElement("canvas");c.width=i.width;c.height=i.height;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(i,0,0);return{w:i.width,h:i.height,d:x.getImageData(0,0,i.width,i.height).data}};
const lin93=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
function mats93(){if(A93.sleeve)return;let sk,sl;A93.tpl.traverse(m=>{if(m.isMesh)m.userData.arm93==="sleeve"?sl=m:sk=m});const low=P93().quality==="low"||P93().quality==="potato",S=A93.S=low?512:1024;A93.sl=sl;
 const tex=(c,srgb)=>{const t=new ae.DataTexture(c,S,S,ae.RGBAFormat,ae.UnsignedByteType);t.wrapS=t.wrapT=Ss;t.magFilter=ae.LinearFilter;t.minFilter=sn;t.generateMipmaps=true;t.anisotropy=low?2:8;if(srgb)t.colorSpace=ie;t.needsUpdate=true;return t};
 A93.C=new Uint8Array(S*S*4).fill(255);A93.N=new Uint8Array(S*S*4);for(let i=0;i<S*S*4;i+=4){A93.N[i]=A93.N[i+1]=128;A93.N[i+2]=255;A93.N[i+3]=190}A93.ct=tex(A93.C,true);A93.nt=tex(A93.N,false);
 const m=A93.sleeve=new vt({map:A93.ct,normalMap:A93.nt,metalness:0});m.name="Sleeve93";m.normalScale.set(1,-1);m.roughnessNode=pe(A93.nt,re()).a;m.side=Ot;
 const o=A93.old.skin,a=px93(o.map),q=[0,0,0];let n=0;for(let i=0;i<a.d.length;i+=52){const r=a.d[i],g=a.d[i+1],b=a.d[i+2];if(r<60)continue;q[0]+=lin93(r);q[1]+=lin93(g);q[2]+=lin93(b);n++}A93.mean=q.map(v=>v/n);
 A93.tone=Bt(new G(1,1,1));A93.glove=Bt(new De(.03,.03,.04,0));const s=A93.skin=new vt({map:o.map,normalMap:o.normalMap,metalness:0});s.name="Skin93";s.normalScale.copy(o.normalScale);
 const c=pe(o.map,re()).rgb,px=Rt(Qs.x),lum=c.dot(H(.3,.6,.1)).div(z(A93.mean[0]*.3+A93.mean[1]*.6+A93.mean[2]*.1)),strap=K(.708,.7105,px).mul(z(1).sub(K(.727,.7295,px))),weave=kt(Qs.x.mul(2600)).mul(kt(Qs.z.mul(2600))).mul(.1).add(1),W=A93.glove.w;
 const glove=A93.glove.xyz.mul(lum.sub(1).mul(.55).add(1).max(.35)).mul(weave).mul(z(1).sub(strap.mul(.45)));s.colorNode=ke(Q(c.mul(A93.tone),glove,W),1);
 s.roughnessNode=o.roughnessMap?Q(pe(o.roughnessMap,re()).g,z(.78),W):Q(z(.55),z(.78),W)}
// where every spot of the sleeve's picture sits on the arm: millimetres along it (as on his body, 200 shoulder to 700 cuff) and the angle round it, 0 = the back of the hand's side
function where93(){if(A93.L)return;const S=A93.S,g=A93.sl.geometry,p=g.attributes.position,u=g.attributes.uv,I=g.index.array,L=A93.L=new Float32Array(S*S),T=A93.T=new Float32Array(S*S),B=40,lo=Array.from({length:B},()=>[9,9,9,-9,-9,-9]);
 for(let i=0;i<p.count;i++){if(p.getX(i)<0)continue;const b=lo[Math.min(B-1,u.getY(i)*B|0)],q=[p.getX(i),p.getY(i),p.getZ(i)];for(let k=0;k<3;k++){b[k]=Math.min(b[k],q[k]);b[k+3]=Math.max(b[k+3],q[k])}}
 const mid=(v,k)=>{const f=Math.max(0,Math.min(B-1.001,v*B-.5)),i=f|0,t=f-i,m=b=>(b[k]+b[k+3])/2;return m(lo[i])*(1-t)+m(lo[i+1])*t};L.fill(-1);
 for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(p.getX(a)<0)continue;const x0=u.getX(a)*S-.5,y0=u.getY(a)*S-.5,x1=u.getX(b)*S-.5,y1=u.getY(b)*S-.5,x2=u.getX(c)*S-.5,y2=u.getY(c)*S-.5,d=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(d)<1e-5)continue;
  for(let j=Math.max(0,Math.floor(Math.min(y0,y1,y2)));j<=Math.min(S-1,Math.ceil(Math.max(y0,y1,y2)));j++)for(let i=Math.max(0,Math.floor(Math.min(x0,x1,x2)));i<=Math.min(S-1,Math.ceil(Math.max(x0,x1,x2)));i++){const w=((y1-y2)*(i-x2)+(x2-x1)*(j-y2))/d,v=((y2-y0)*(i-x2)+(x0-x2)*(j-y2))/d,q=1-w-v;if(w<-.02||v<-.02||q<-.02)continue;const y=p.getY(a)*w+p.getY(b)*v+p.getY(c)*q,zz=p.getZ(a)*w+p.getZ(b)*v+p.getZ(c)*q,V9=(j+.5)/S,k=j*S+i;L[k]=along93(V9);T[k]=Math.atan2(zz-mid(V9,2),y-mid(V9,1))}}
 // spots beside the cut of the picture carry on from their neighbour
 for(let j=0;j<S;j++)for(let r=0;r<2;r++){let last=-1;for(let q=0;q<S*2;q++){const i=r?S-1-q%S:q%S,k=j*S+i;if(L[k]>=0)last=k;else if(last>=0){L[k]=L[last];T[k]=T[last]}}}
 for(let k=0;k<S*S;k++)if(L[k]<0){L[k]=along93((k/S|0)/S);T[k]=(k%S/S-.25)*6.28}
 // what the old picture knows: how deep the folds are, where the piping runs, and its folds as slopes
 const o=A93.old.sleeve,c=px93(o.map),n=px93(o.normalMap),F=A93.F=new Uint8Array(S*S),R=A93.R=new Uint8Array(S*S),M=A93.M=new Int8Array(S*S*2),at=(q,i,j,k)=>{const x=Math.min(q.w-1,(i+.5)/S*q.w|0),y=Math.min(q.h-1,(j+.5)/S*q.h|0);return q.d[(y*q.w+x)*4+k]},row=new Float32Array(S);
 for(let j=0;j<S;j++){let s=0,m=0;for(let i=0;i<S;i++){const r=at(c,i,j,0),g=at(c,i,j,1),b=at(c,i,j,2),l=r*.3+g*.59+b*.11,white=Math.max(0,Math.min(1,(g/(r+1)-.55)*4))*Math.max(0,Math.min(1,(l-70)/50)),k=j*S+i;R[k]=white*255;row[i]=l;if(white<.05){s+=l;m++}M[k*2]=at(n,i,j,0)-128;M[k*2+1]=at(n,i,j,1)-128}s/=m||1;let last=1;for(let i=0;i<S;i++){const k=j*S+i;if(R[k]<12)last=row[i]/s;F[k]=Math.max(60,Math.min(190,128*last))}}
 A93.tpl.traverse(q=>{if(q.isMesh)q.material=q.userData.arm93==="sleeve"?A93.sleeve:A93.skin});for(const k of["map","normalMap","roughnessMap"])o[k]?.dispose?.()}
const along93=v=>v<.78?200+v/.78*464:664+(v-.78)/.22*40;
// the ready-made outfits. c = cloth, p = the piping along the sleeve (none: null), q = cuff, k = bands [from, to, colour] in millimetres along the arm, r = roughness
const PRE93={
 track:{c:[66,23,31],p:[226,218,212],q:[56,18,27],r:.62},
 regent:{c:[29,42,68],p:[52,70,126],q:[12,18,30],r:.84,pin:[48,64,94]},
 mx:{c:[208,42,20],p:null,q:[17,21,30],r:.62,k:[[302,336,[232,226,214]],[358,386,[232,226,214]],[448,572,[29,28,33]]],glove:[.034,.03,.042]},
 dark:{c:[23,28,38],p:[50,55,72],q:[17,21,31],r:.5,ring:76,glove:[.018,.021,.034]},
 woodley:{c:[204,182,145],p:[248,244,232],q:[17,22,34],r:.52,k:[[640,652,[198,156,62]],[656,662,[198,156,62]]],leather:1},
 ridge:{c:[160,122,74],p:[240,210,120],q:[17,21,32],r:.84,k:[[357,420,[52,40,26]]]},
 county:{c:[212,214,212],p:[246,248,250],q:[200,202,199],r:.6,under:[[70,140,206],[20,44,92]]},
 west:{c:[47,82,119],p:[92,142,206],q:[18,24,38],r:.86,denim:1},
 bomber:{c:[42,46,34],p:null,q:[24,26,22],r:.42,puffy:1}};
function preset93(d,ax,an,x,y,z9,o){let c=d.c,m=1,s=0;const cuff=ax>664;
 if(cuff){c=d.q;m*=.8+.26*Math.abs(Math.sin(an*22))}else{
  if(d.k)for(const[a,b,k]of d.k)if(ax>a&&ax<b){c=k;m*=1-.3*ln92(Math.min(ax-a,b-ax)-1.2,1.5)}
  if(d.pin){const q=((an*50)%9+9)%9;if(q<1.1&&(ax*.7|0)%3)c=d.pin}
  if(d.ring){const q=((ax+7*Math.sin(an)-232)%d.ring+d.ring)%d.ring;m*=1-.62*Math.max(ln92(q,4),ln92(q-d.ring,4));m*=1-.18*ln92(q-9,1.4)}
  if(d.under){const w=Math.abs(Math.abs(an)-3.14159);if(w<.34)c=d.under[1];else if(w<.62)c=d.under[0]}
  if(d.leather)m*=1+(ns92(x/5,y/5,z9/5)-.5)*.09;if(d.denim)m*=1+.09*(((ax*1.4+an*46)%4+4)%4<2?1:-1)*.6+(ns92(x*.9,y*.3,z9*.9)-.5)*.14;
  if(!d.denim&&!d.leather)m*=1+(ns92(x*.9,y*.9,z9*.9)-.5)*.07}
 o[0]=c;o[1]=m;o[2]=s}
// how rough each kind of top is, and whether the ribbed cuff belongs to it
const TOP93={puffer:[.36,0],tech:[.86,0],tech2:[.86,0],hoodie:[.95,1],camo:[.62,0],stone:[.86,0],track:[.6,1],varsity:[.52,1],suit:[.84,0],kit:[.62,0]};
// draw the sleeve: first every other spot, so that it is there at once, then the rest; in small bites, nothing stops meanwhile
async function bake93(key){const run=A93.run=(A93.run||0)+1;where93();const S=A93.S,{L,T,F,R,M,C,N}=A93,own=key[1]===":",top=own?RM45.tops[key.slice(2)]||RM45.tops.puffer_blk:null,pre=own?null:PRE93[key]||PRE93.track,pat=top?.pat,rough=own?TOP93[pat]?.[0]??.8:pre.r,ribs=own?TOP93[pat]?.[1]:1,pipe=own?null:pre.p,o=[null,1,0,0],mean=(own?top.pat==="varsity"||top.pat==="tech2"?top.c2:top.c:pre.c);let clock=performance.now();
 const piped=!!pipe,shine=pat==="puffer"||pat==="kit"?1:.5,H9=new Float32Array(S*S),leather=pat==="varsity"||pre?.leather,fuzz=pat==="hoodie"||pat==="tech"||pat==="tech2";
 for(let pass=0;pass<2;pass++){
  for(let j=0;j<S;j++){if(performance.now()-clock>6){await pause92();if(A93.run!==run)return;clock=performance.now()}const step=pass?1:2;if(!pass&&j&1)continue;for(let i=0;i<S;i+=step){if(pass&&!(j&1)&&!(i&1))continue;const k=j*S+i,ax=L[k],an=T[k],r9=ax<450?58-(ax-200)*.056:44-(ax-450)*.022,yy=Math.cos(an)*r9,zz=Math.sin(an)*r9,x=pat==="stone"?-ax:ax,y=1405+yy,z9=-47+zz;let fd=F[k]/128,h=0;o[2]=0;o[3]=0;
   if(own)top92(top,x,y,z9,0,o);else preset93(pre,ax,an,x,y,z9,o);let c=o[0];
   if(piped&&R[k]>20&&ax<664&&!(pre.k&&o[0]!==pre.c)){const w=R[k]/255;c=mx92(c,pipe,w)}
   if(pat==="puffer"||pre?.puffy){const q=pat==="puffer"?(ax-196)/66:(ax-196)/58,f=q-Math.floor(q),e=Math.min(f,1-f);fd=1+(fd-1)*.25;h=-2.2*Math.exp(-((e/.045)**2))+(ns92(ax/13,an*3.4,Math.floor(q)*7.3)-.5)*2.6*Math.exp(-e*5);if(pre?.puffy)c=ax>664?pre.q:c,o[1]*=1-.35*Math.exp(-((e/.03)**2))}
   else if(pre?.ring){const q=((ax+7*Math.sin(an)-232)%pre.ring+pre.ring)%pre.ring,e=Math.min(q,pre.ring-q);h=-1.6*Math.exp(-((e/4)**2))}
   if(leather)h+=(ns92(ax/2.2,an*20,3)-.5)*.35;else if(fuzz)h+=(ns92(ax/1.1,an*42,5)-.5)*.22;else if(pat!=="puffer")h+=.08*Math.sin(ax*4.2)*Math.sin(an*190);
   const lum=(c[0]*.3+c[1]*.6+c[2]*.1)/255,deep=.55+.4*Math.min(1,lum*1.6);fd=1+(fd-1)*deep;const m=o[1]*fd*(1+(((k*2654435761>>>0)>>>24)/255-.5)*.04),a=(m>1?(m-1)*22:0)*shine+o[2],b=k*4;
   C[b]=Math.min(255,c[0]*m+a);C[b+1]=Math.min(255,c[1]*m+a);C[b+2]=Math.min(255,c[2]*m+a*1.06);H9[k]=h;if(!pass){for(const q of[k+1,k+S,k+S+1]){const b2=q*4;if(q<S*S){C[b2]=C[b];C[b2+1]=C[b+1];C[b2+2]=C[b+2];H9[q]=h}}}}}
  // the folds: the old ones (without the ridge of the piping and the ribs where this top has none) and the new ones from the heights
  const mmU=250/S,mmV=660/S,up=1/mmU,vp=1/mmV,soft=pat==="puffer"?.35:pre?.puffy?.45:pat==="suit"?.8:1,a0=Math.round(.228*S),a1=Math.round(.284*S);
  for(let j=0;j<S;j++){if(performance.now()-clock>6){await pause92();if(A93.run!==run)return;clock=performance.now()}const cuff=j>S*.755,jn=Math.min(S-1,j+1);for(let i=0;i<S;i++){const k=j*S+i;let nx=M[k*2],ny=M[k*2+1];if(!piped&&!cuff&&i>=a0&&i<=a1){const t=(i-a0)/(a1-a0),p0=(j*S+a0)*2,p1=(j*S+a1)*2;nx=M[p0]*(1-t)+M[p1]*t;ny=M[p0+1]*(1-t)+M[p1+1]*t}if(cuff&&!ribs){nx*=.15;ny*=.4}
    const e=(i+1)%S,gu=(H9[j*S+e]-H9[k])*up,gv=(H9[jn*S+i]-H9[k])*vp;nx=nx*soft-Math.max(-1.3,Math.min(1.3,gu))*110;ny=ny*soft+Math.max(-1.3,Math.min(1.3,gv))*110;const b=k*4,l=Math.hypot(nx,ny),q=l>104?104/l:1;nx*=q;ny*=q;N[b]=128+nx;N[b+1]=128+ny;N[b+2]=128+Math.sqrt(Math.max(1,127*127-nx*nx-ny*ny));N[b+3]=255*Math.min(1,rough+(cuff&&ribs?.12:0)+(pat==="puffer"?.1*Math.min(1,-H9[k]*.5):0))}}
  if(A93.run!==run)return;A93.ct.needsUpdate=true;A93.nt.needsUpdate=true;A93.done=pass+1}
 A93.baked=key}
// the outline of the sleeve and the hands: down jackets in rolls, hoodies a little loose, slimmer arms for a woman, a sleeve pushed back from a watch
function shape93(m,g,kind,k){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=p.count,A=new Float32Array(c*3),sl=m.userData.arm93==="sleeve",[fat,slim,watch]=k,M=new Map,key=i=>Math.round(p.getX(i)*2e4)+","+Math.round(p.getY(i)*2e4)+","+Math.round(p.getZ(i)*2e4),id=new Int32Array(c);let w=0;const B=[];
 for(let i=0;i<c;i++){const q=key(i);let a=M.get(q);if(a===void 0){M.set(q,a=w++);B.push(0,0,0)}id[i]=a;B[a*3]+=n.getX(i);B[a*3+1]+=n.getY(i);B[a*3+2]+=n.getZ(i)}
 const ctr=A93.ctr||=(()=>{const q=A93.tpl,o=[];q.traverse(b=>{if(/^[LR]_(Upperarm|Forearm|Hand)$/.test(b.name))o.push([b.name,b.getWorldPosition(new G)])});return Object.fromEntries(o)})(),axis=(x,y,z9)=>{const s=ctr.L_Hand.x*x>0?"L":"R",a=ctr[s+"_Upperarm"],e=ctr[s+"_Forearm"],h=ctr[s+"_Hand"],P0=new G(x,y,z9),near=(a,b)=>{const d=b.clone().sub(a),t=Math.max(0,Math.min(1,P0.clone().sub(a).dot(d)/d.lengthSq()));return a.clone().addScaledVector(d,t)},q=near(a,e),r=near(e,h);return P0.distanceToSquared(q)<P0.distanceToSquared(r)?q:r},dir={L:ctr.L_Hand.clone().sub(ctr.L_Forearm).normalize(),R:ctr.R_Hand.clone().sub(ctr.R_Forearm).normalize()};
 for(let i=0;i<c;i++){let x=p.getX(i),y=p.getY(i),z9=p.getZ(i);const a=id[i]*3,l=Math.hypot(B[a],B[a+1],B[a+2])||1,v=u.getY(i),left=ctr.L_Hand.x*x>0;let d=0;
  if(sl){const ax=along93(v),end=hs92(1,.93,v);if(fat==="puffer"||fat==="bomber"){const q=(ax-196)/(fat==="puffer"?66:58),f=Math.pow(Math.max(0,Math.sin((q-Math.floor(q))*3.14159)),.55);d=(fat==="puffer"?.004+.0135*f:.002+.006*f)*(1-hs92(.80,.9,v)*.85)}else if(fat==="hoodie")d=.0045*(1-hs92(.74,.80,v));else if(fat==="kit"||fat==="suit")d=.0012;d*=.3+.7*end}
  x+=B[a]/l*d;y+=B[a+1]/l*d;z9+=B[a+2]/l*d;
  if(slim&&(sl||Math.abs(x)<.74)){const q=axis(x,y,z9),f=sl?.9:.9+.1*hs92(.69,.74,Math.abs(x));x=q.x+(x-q.x)*f;y=q.y+(y-q.y)*f;z9=q.z+(z9-q.z)*f}
  if(sl&&watch&&left){const D=dir.L,f=-.046*hs92(.5,1,v);x+=D.x*f;y+=D.y*f;z9+=D.z*f;const s=1+.05*hs92(.7,1,v),q=axis(x,y,z9);x=q.x+(x-q.x)*s;y=q.y+(y-q.y)*s;z9=q.z+(z9-q.z)*s}
  A[i*3]=x;A[i*3+1]=y;A[i*3+2]=z9}
 const G8=new Zt;for(const a in g.attributes)G8.setAttribute(a,g.attributes[a]);G8.setIndex(g.index);G8.setAttribute("position",new ee(A,3));
 // light follows the new outline: the change of the surface is put on the old normals
 const nn=new Float32Array(c*3),I=g.index.array,f0=new Float32Array(w*3),f1=new Float32Array(w*3),e1=new G,e2=new G,Pp=(q,i)=>new G(q[i*3],q[i*3+1],q[i*3+2]),old=new Float32Array(c*3);for(let i=0;i<c;i++){old[i*3]=p.getX(i);old[i*3+1]=p.getY(i);old[i*3+2]=p.getZ(i)}
 for(let t=0;t<I.length;t+=3)for(const[q,f]of[[old,f0],[A,f1]]){const a=Pp(q,I[t]);e1.copy(Pp(q,I[t+1])).sub(a);e2.copy(Pp(q,I[t+2])).sub(a);e1.cross(e2);for(let r=0;r<3;r++){const b=id[I[t+r]]*3;f[b]+=e1.x;f[b+1]+=e1.y;f[b+2]+=e1.z}}
 for(let i=0;i<c;i++){const b=id[i]*3;e1.set(f0[b],f0[b+1],f0[b+2]).normalize();e2.set(f1[b],f1[b+1],f1[b+2]).normalize();const v=new G(n.getX(i)+e2.x-e1.x,n.getY(i)+e2.y-e1.y,n.getZ(i)+e2.z-e1.z).normalize();nn[i*3]=v.x;nn[i*3+1]=v.y;nn[i*3+2]=v.z}
 G8.setAttribute("normal",new ee(nn,3));G8.boundingSphere=g.boundingSphere;return G8}
// the watch as seen from close by: links, bezel, dial with the game's own time
function watch93(gold){const g=new Gt,M9=(c,m,r)=>new vt({color:c,metalness:m,roughness:r}),metal=M9(gold?0xd2a04a:0xb9c4cf,.86,.27),dark=M9(gold?0xb07f30:0x7d8893,.86,.38),face=M9(0x0a2036,.1,.35),ink=M9(0xf3ead0,.1,.5),add=(geo,mat,x,y,z9,par=g)=>{const m=new at(geo,mat);m.position.set(x,y,z9);par.add(m);return m},ry=.0315,rz=.0262;
 for(let i=0;i<22;i++){const a=(i+.5)/22*6.2832,c=Math.cos(a),s=Math.sin(a);if(c>.8)continue;for(const[x,w,mt]of[[0,.0072,dark],[-.0064,.005,metal],[.0064,.005,metal]]){const m=add(new St(w,.0082,.0026),mt,x,s*ry,c*rz);m.rotation.x=-Math.atan2(s/ry,c/rz)}}
 const top=new Gt;top.position.z=rz-.001;g.add(top);const cyl=(r1,r2,h,z9,mt)=>{const m=add(new Xt(r1,r2,h,40),mt,0,0,z9,top);m.rotation.x=Math.PI/2;return m};cyl(.0186,.0196,.0072,.0036,metal);cyl(.0168,.0186,.0016,.008,metal);cyl(.0152,.0152,.0006,.0083,face);
 for(let i=0;i<12;i++){const a=i/12*6.2832,m=add(new St(i%3?.0009:.0015,i%3?.0026:.0036,.0005),ink,Math.sin(a)*.0124,Math.cos(a)*.0124,.0088,top);m.rotation.z=-a}
 const hand=(w,l,z9)=>{const q=new Gt;q.position.z=z9;top.add(q);add(new St(w,l,.0005),ink,0,l*.42,0,q);return q};g.userData.h=hand(.0017,.0078,.0092);g.userData.m=hand(.0012,.0115,.0097);cyl(.0011,.0011,.0014,.0096,metal);const cr=add(new Xt(.0022,.0022,.003,12),metal,.0202,0,.0036,top);cr.rotation.z=Math.PI/2;
 // one piece for each metal; only the two hands stay loose
 const by=new Map,loose=new Set;for(const k of["h","m"])g.userData[k].traverse(m=>loose.add(m));g.updateMatrixWorld(true);const gone=[];g.traverse(m=>{if(!m.isMesh||loose.has(m))return;gone.push(m);(by.get(m.material)||by.set(m.material,[]).get(m.material)).push(m.geometry.clone().applyMatrix4(m.matrixWorld))});for(const m of gone){m.removeFromParent();m.geometry.dispose()}for(const[mt,L]of by){g.add(new at(Bi(L),mt));for(const q of L)q.dispose()}
 g.traverse(m=>{m.frustumCulled=false;if(m.isMesh)m.castShadow=false});return g}
function band93(r,kind){if(r.band===kind)return;r.band=kind;r.watch?.removeFromParent();r.watch=null;if(!kind)return;const T=A93.tpl,b=n=>T.getObjectByName(n),h=b("L_Hand").getWorldPosition(new G),f=b("L_Forearm").getWorldPosition(new G),X9=h.clone().sub(f).normalize(),bone=r.root.getObjectByName("L_ForearmRoll")||r.root.getObjectByName("L_Forearm"),src=b(bone.name),Zq=new G(0,1,0).addScaledVector(X9,-X9.y).normalize(),Yq=new G().crossVectors(Zq,X9),w=watch93(kind==="watch_gold"),at9=A93.wrist||=wrist93(h,X9);
 const m=new zt().makeBasis(X9,Yq,Zq);m.setPosition(at9);m.premultiply(src.matrixWorld.clone().invert());m.decompose(w.position,w.quaternion,w.scale);bone.add(w);r.watch=w}
// the middle of the wrist, just behind the hand
function wrist93(h,X9){let sk;A93.tpl.traverse(m=>{if(m.isMesh&&m.userData.arm93==="skin")sk=m});const p=sk.geometry.attributes.position,q=new G,lo=new G(9,9,9),hi=new G(-9,-9,-9),c=h.clone().addScaledVector(X9,-.026);for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);if(q.x*h.x<0)continue;if(Math.abs(q.clone().sub(c).dot(X9))<.008){lo.min(q);hi.max(q)}}return lo.x>5?c:lo.add(hi).multiplyScalar(.5)}
// is everything still as he is? Asked by whoever shows the arms, answered from memory most of the time
function tick93(now){const t=performance.now();if(!now&&t<A93.next)return;A93.next=t+240;const G0=P93(),O=G0.outfits;if(!A93.sleeve||!O)return;const wear=O.wear,fit=O.fit,key=wear==="custom"?"c:"+fit.top:wear;
 if(key!==A93.key){A93.key=key;bake93(key).catch(e=>console.warn("sleeve",e))}
 const own=wear==="custom"?RM45.tops[fit.top]?.pat:wear,hero=FC92.hero,gl=PRE93[wear]?.glove,t9=typeof skin92u!=="undefined"&&skin92u?.value?.w>.5?[skin92u.value.x,skin92u.value.y,skin92u.value.z]:SK92,gear=!gl&&/^watch_/.test(fit.gear)?fit.gear:"";
 A93.tone.value.set(...t9.map((v,i)=>v/A93.mean[i]));A93.glove.value.w=gl&&wear!=="custom"?1:0;if(gl)A93.glove.value.set(gl[0],gl[1],gl[2],1);
 const fat=own==="puffer"||own==="hoodie"||own==="kit"||own==="suit"?own:wear==="bomber"?"bomber":"",k=[fat,skin92u?.value?.w>.5&&hero?.p?.body==="f"?1:0,gear?1:0],id=k.join();
 for(const r of A93.rigs){if(r.shape!==id){r.shape=id;for(const[m,g]of r.meshes){const K9=g.userData.v93||=new Map;if(id===",0,0")m.geometry=g;else{if(!K9.has(id)){if(K9.size>3){const q=K9.keys().next().value;K9.delete(q)}K9.set(id,shape93(m,g,own,k))}m.geometry=K9.get(id)}}}band93(r,gear);if(r.watch){const c=(G0.world?.hours?.()??12)*60;r.watch.userData.h.rotation.z=-c/720*6.2832;r.watch.userData.m.rotation.z=-c/60*6.2832}}}
