// ---- how people walk: planted feet, strides that fit the speed, steps when they turn, kerbs and slopes, a gait of their own ----
const LEG61=[[13,14,15,16],[17,18,19,20]],GT61={};let TRUNK61=null;
const rv61=(Q,b,x,y,z,o,i)=>{b*=4;const a=Q[b],c=Q[b+1],d=Q[b+2],w=Q[b+3],tx=2*(c*z-d*y),ty=2*(d*x-a*z),tz=2*(a*y-c*x);o[i]=x+w*tx+c*tz-d*ty;o[i+1]=y+w*ty+d*tx-a*tz;o[i+2]=z+w*tz+a*ty-c*tx};
// the leg's joints from the turns of the bones: hip, knee, ankle, toe
const legfk61=(Q,J,P8,L,o)=>{const[h,k,a,t]=L,V=legfk61.v||=new Float64Array(3);rv61(Q,0,J[h*3]-J[0],J[h*3+1]-J[1],J[h*3+2]-J[2],V,0);o[0]=J[0]+P8[0]+V[0];o[1]=P8[1]+V[1];o[2]=J[2]+P8[2]+V[2];
 for(const[i,p,c]of[[3,h,k],[6,k,a],[9,a,t]]){rv61(Q,p,J[c*3]-J[p*3],J[c*3+1]-J[p*3+1],J[c*3+2]-J[p*3+2],V,0);o[i]=o[i-3]+V[0];o[i+1]=o[i-2]+V[1];o[i+2]=o[i-1]+V[2]}};
// what a recorded walk really does: when each foot stands on the ground, how fast the ground goes by, how high the hips are
function table61(C,n){if(GT61[n])return GT61[n];const c=C.clip[n],J=C.people[0].J,Q=new Float32Array(84),P8=[0,0,0],N=c.k,o=new Float64Array(12),F=[[],[]];let py=0;
 for(let i=0;i<N;i++){C.frame(c,(i+.01)/c.fps,Q,P8);py+=P8[1]/N;for(let f=0;f<2;f++){legfk61(Q,J,P8,LEG61[f],o);const a=o[7]-J[46+f*12],t=o[10]-J[49+f*12];F[f].push({h:Math.min(a,t),ax:o[6],az:o[8],tx:o[9],tz:o[11],toe:t<a})}}
 const T=GT61[n]={py,c:[new Uint8Array(N),new Uint8Array(N)],s:[new Float32Array(N),new Float32Array(N)],zm:[0,0],xm:[0,0],fl:0},V=[];const at=(f,i)=>F[f][(i%N+N)%N];
 for(let f=0;f<2;f++){const lo=Math.min(...F[f].map(p=>p.h));for(let i=0;i<N;i++){const p=at(f,i),a=at(f,i-1),b=at(f,i+1),w=p.toe?"t":"a";p.lo=p.h-lo;p.vz=(b[w+"z"]-a[w+"z"])*c.fps/2;p.vx=(b[w+"x"]-a[w+"x"])*c.fps/2;if((c.loop||i>0&&i<N-1)&&p.lo<.014)V.push(-p.vz);T.zm[f]+=p.az/N;T.xm[f]+=p.ax/N}T.fl+=lo/2}
 V.sort((a,b)=>a-b);const tv=V.length?V[V.length>>1]:0;T.tv=tv;if(c.v>0&&tv>c.v*.55&&tv<c.v*1.8){c.v0=c.v;c.v=tv}const v=c.v||0;
 for(let f=0;f<2;f++){for(let i=0;i<N;i++){const p=F[f][i];T.c[f][i]=p.lo<(v?.034:.05)&&(v?Math.abs(p.vz+v)<v*.5+.12:Math.hypot(p.vz,p.vx)<.3)?1:0}for(let i=0;i<N;i++)if(!T.c[f][i]&&T.c[f][(i+N-1)%N]&&(T.c[f][(i+1)%N]||T.c[f][(i+2)%N]))T.c[f][i]=1;
  // how far through its swing a foot is
  const W=T.s[f];for(let i=0;i<N;i++)if(!T.c[f][i]&&T.c[f][(i+N-1)%N]){let l=0;while(l<N&&!T.c[f][(i+l)%N])l++;for(let j=0;j<l;j++)W[(i+j)%N]=(j+.5)/l}}
 return T}
// everyone's own way of walking
const style61=s=>({wide:(s.f?.72:s.heavy?1.22:1)*(.88+s.R(61)*.24),sway:.75+s.R(62)*.6+(s.f?.2:0),bob:.8+s.R(63)*.4,arm:(s.old?-.12:0)+(s.R(64)-.4)*.32,pitch:(s.old?.05:0)+(s.R(65)-.45)*.05,out:(s.heavy?.12:s.f?-.02:.04)+(s.R(66)-.5)*.14,fat:s.heavy?.09:0,limp:s.R(67)<.12?.5+s.R(68)*.5:0,step:.27+s.R(69)*.1});
const foot61=()=>({ox:0,oz:0,tw:0,px:null,pz:0,qx:0,qz:0,gy:null,g:null,st:0,sx:0,sz:0,sw:0,on:false}),O61=[new Float64Array(12),new Float64Array(12)],TG61=[new Float64Array(3),new Float64Array(3)],E61=[0,0,0,1];
function gait61(C,e,s,dt,n,c,T=table61(C,n)){const Q=C.Q,P8=C.P,J=s.p.J,k=s.h1,S=s.g61||=Object.assign(style61(s),{f:[foot61(),foot61()],a:0,v0:s.v,pd:0,rd:0,ln:0,ld:0}),yaw=s.yaw??e.heading,Y=Math.PI/2-yaw,cy=Math.cos(Y),sy=Math.sin(Y),moving=c.v>0&&s.v>.05,run=c.v>1.9,fr=c.loop?((Math.floor(s.t*c.fps)%c.k)+c.k)%c.k:Math.min(c.k-1,Math.max(0,Math.floor(s.t*c.fps))),amp=moving?s.amp61||1:1;
 const dY=S.y==null?0:Math.atan2(Math.sin(Y-S.y),Math.cos(Y-S.y));if(S.fr!==C.f-1&&S.fr!==C.f||S.x!=null&&Math.hypot(e.x-S.x,e.z-S.z)>.6)for(const F of S.f){F.px=null;F.ox=F.oz=F.tw=F.st=0;F.gy=F.g=null}S.fr=C.f;S.y=Y;S.x=e.x;S.z=e.z;
 for(let f=0;f<2;f++)legfk61(Q,J,P8,LEG61[f],O61[f]);
 // stride, width and height of the steps
 const ey=e.y||0;P8[1]+=(P8[1]-T.py)*(S.bob*Math.min(1,amp)-1)*(moving?1:0)-T.fl+(moving&&amp<1?(1-amp)*.014:0);P8[0]*=moving?S.sway:1;
 const phase=moving?Math.max(-1,Math.min(1,(O61[0][8]-O61[1][8])/.62)):0,W8=e.arm66?way66(S,e,cy,sy,s,dt,moving):null,rt=!!W8&&(Math.abs(W8[0])>.004||Math.abs(W8[1])>.004),pc=rt?Math.cos(W8[0]):1,ps=rt?Math.sin(W8[0]):0,wc=rt?Math.cos(W8[0]+W8[1]):1,ws=rt?Math.sin(W8[0]+W8[1]):0,X0=J[0]+P8[0],Z0=J[2]+P8[2];if(rt)turn58(Q,LOW66,ax58(0,1,0,W8[0]));
 for(let f=0;f<2;f++){const o=O61[f],F=S.f[f],G9=TG61[f],side=f?-1:1,rest=J[46+f*12],toeR=J[49+f*12];let tx=o[9]-o[6],tz=o[11]-o[8],ax=o[6],ay=o[7]-T.fl,az=o[8],lift=0;
  if(moving){az=T.zm[f]+(az-T.zm[f])*amp;const m=T.xm[f];ax=m*S.wide+(ax-m);ay=rest+(ay-rest)*(ay>rest?.35+.65*Math.min(1.05,amp):1);if(S.limp&&f===(s.h&1))az-=Math.max(0,az-T.zm[f])*.16*S.limp}
  if(rt){const m=T.zm[f],q=az-m,x=ax-X0,z=m-Z0;ax=X0+x*pc+z*ps+q*ws;az=Z0+z*pc-x*ps+q*wc;const u=tx*pc+tz*ps;tz=tz*pc-tx*ps;tx=u;for(let i=0;i<12;i+=3){const x=o[i]-X0,z=o[i+2]-Z0;o[i]=X0+x*pc+z*ps;o[i+2]=Z0+z*pc-x*ps}}
  // where heel and toe are in the world, and how far they moved since the last frame
  const wx=e.x+(ax*cy+az*sy)*k,wz=e.z+(az*cy-ax*sy)*k,bx=ax+tx,bz=az+tz,vx=e.x+(bx*cy+bz*sy)*k,vz=e.z+(bz*cy-bx*sy)*k,hh=ay-rest,ht=o[10]-T.fl-toeR,down=Math.min(hh,ht)<.05;let on=down&&!F.st&&(T.c?!!T.c[f][fr]:F.px!=null&&Math.min(Math.hypot(wx-F.px,wz-F.pz),Math.hypot(vx-F.qx,vz-F.qz))/Math.max(dt,.004)<(moving?s.v*.55+.2:.6));
  if(F.px!=null){const w=Math.max(0,Math.min(1,.5+(hh-ht)*28));if(on){F.ox-=(wx-F.px)*(1-w)+(vx-F.qx)*w;F.oz-=(wz-F.pz)*(1-w)+(vz-F.qz)*w;F.tw-=dY}
   else if(!F.st){const d=Math.exp(-dt*(run?16:moving?10.5:7));F.ox*=d;F.oz*=d;F.tw*=d}}
  F.px=wx;F.pz=wz;F.qx=vx;F.qz=vz;
  // standing still: a foot left behind takes a step
  if(!moving){const M=S.f[1-f];if(!F.st&&!M.st&&s.k>=.6&&(Math.hypot(F.ox,F.oz)>.075||Math.abs(F.tw)>.42)&&Math.hypot(F.ox,F.oz)+Math.abs(F.tw)*.2>=Math.hypot(M.ox,M.oz)+Math.abs(M.tw)*.2){F.st=1e-3;F.sx=F.ox;F.sz=F.oz;F.sw=F.tw}}
  if(F.st){F.st=Math.min(1,F.st+dt/S.step);const u=smooth61(F.st),r=Math.hypot(F.sx,F.sz)+Math.abs(F.sw)*.1;F.ox=F.sx*(1-u);F.oz=F.sz*(1-u);F.tw=F.sw*(1-u);lift=Math.sin(Math.PI*F.st)*Math.min(.075,.025+r*.22);on=false;if(F.st>=1)F.st=0}
  if(!F.st){const h=Math.min(hh,ht),w=moving&&!on?(run?.05:.034)*Math.min(1,.4+amp*.6)*(T.s?Math.sin(Math.PI*T.s[f][fr]):.5):0;if(h<w)lift+=w-h}F.li=(F.li||0)+(lift-(F.li||0))*(F.st?1:1-Math.exp(-dt*30));lift=F.li;
  const m=moving?.14:.3,l=Math.hypot(F.ox,F.oz);if(l>m){F.ox*=m/l;F.oz*=m/l}const tl=moving?.6:.95;F.tw=Math.max(-tl,Math.min(tl,F.tw));F.on=on;
  // the ground under this foot: kerbs, steps, slopes
  const X=wx+F.ox,W=wz+F.oz;if(e.inside!=null||s.dist61>500)F.g=ey;else if(F.g==null||(C.f+s.row+f*2)%(on?12:4)===0){const y=P.tiles?.ground?.(X,W,ey+.42);F.g=y==null||Math.abs(y-ey)>.34?ey:y}
  if(F.gy==null||Math.abs(F.gy-ey)>.6)F.gy=F.g;F.gy+=(F.g-F.gy)*(1-Math.exp(-dt*(on?9:17)));const dy=(F.gy-ey)/k;F.dy=dy;
  G9[0]=ax+(F.ox*cy-F.oz*sy)/k;G9[2]=az+(F.ox*sy+F.oz*cy)/k;G9[1]=ay+dy+lift}
 // the body: over the lower foot, leaning into a start, back from a stop, and into a bend
 const low=Math.min(S.f[0].dy,S.f[1].dy);S.pd+=(Math.max(-.3,Math.min(.2,low))-S.pd)*(1-Math.exp(-dt*11));P8[1]+=S.pd;
 const acc=dt>0?Math.max(-5,Math.min(5,(s.v-S.v0)/dt)):0;S.v0=s.v;S.a+=(acc-S.a)*(1-Math.exp(-dt*6));const lean=Math.max(-.15,Math.min(.15,s.v*(s.yr||0)*.042));S.ln+=(lean-S.ln)*(1-Math.exp(-dt*7));
 const pit=Math.max(-.08,Math.min(.12,S.a*.03))+(moving?S.pitch:S.pitch*.6);
 if(Math.abs(S.ln)>.002){turn58(Q,TRUNK61||=[0,...UP58,13,14,17,18],ax58(0,0,1,S.ln));P8[0]-=Math.sin(S.ln)*.8}
 if(Math.abs(pit)>.002){turn58(Q,UP58,ax58(1,0,0,pit));turn58(Q,HD58,ax58(1,0,0,-pit*.7));P8[2]+=pit*.12}
 S.ld+=(Math.max(-.75,Math.min(.75,(s.turn61||0)*.6))-S.ld)*(1-Math.exp(-dt*9));if(Math.abs(S.ld)>.01){turn58(Q,CH58,ax58(0,1,0,-S.ld*.28));turn58(Q,HD58,ax58(0,1,0,-S.ld*.5))}
 if(moving&&!run&&!s.prop&&!/pocket|phone|fold|stick|drunk/.test(n)){const g=S.arm*phase*Math.min(1.1,amp);turn58(Q,LA58,ax58(1,0,0,g));turn58(Q,RA58,ax58(1,0,0,-g))}
 if(S.fat&&!s.prop){turn58(Q,LA58,ax58(0,0,1,S.fat));turn58(Q,RA58,ax58(0,0,1,-S.fat))}
 if(e.arm66&&e.arm66.lw>.002){const l=e.arm66.lw;P8[1]-=LOWER66*l;P8[2]-=.09*l;P8[0]*=1-l*.5}
 // hips low enough for both feet to reach, then the knees
 const V=legfk61.v,H=[0,0,0,0,0,0];let need=0;for(let f=0;f<2;f++){const h=LEG61[f][0],G9=TG61[f];rv61(Q,0,J[h*3]-J[0],J[h*3+1]-J[1],J[h*3+2]-J[2],V,0);H[f*3]=J[0]+P8[0]+V[0];H[f*3+1]=P8[1]+V[1];H[f*3+2]=J[2]+P8[2]+V[2];const L=legl61(J,LEG61[f])*.9985,r=Math.hypot(G9[0]-H[f*3],G9[2]-H[f*3+2]),top=G9[1]+Math.sqrt(Math.max(.05,L*L-r*r));need=Math.max(need,H[f*3+1]-top)}
 S.rd=Math.max(Math.min(.2,need),S.rd*Math.exp(-dt*9));P8[1]-=S.rd;for(let f=0;f<2;f++){H[f*3+1]-=S.rd;knee61(Q,J,LEG61[f],O61[f],H,f*3,TG61[f]);const F=S.f[f],y=F.tw+(moving?S.out*(f?-1:1)*.6:0);if(Math.abs(y)>.003)turn58(Q,f?RT61F:LT61F,ax58(0,1,0,y))}}
const LT61F=[15,16],RT61F=[19,20];
const legl61=(J,L)=>{const d=(a,b)=>Math.hypot(J[a*3]-J[b*3],J[a*3+1]-J[b*3+1],J[a*3+2]-J[b*3+2]);return d(L[0],L[1])+d(L[1],L[2])};
// bends one leg so that its ankle is at T; o are the joints as recorded (they say which way the knee points)
function knee61(Q,J,L,o,H,i,T){const[h,n,a]=L,D=(p,q)=>Math.hypot(J[p*3]-J[q*3],J[p*3+1]-J[q*3+1],J[p*3+2]-J[q*3+2]),A=D(h,n),B=D(n,a);let ux=T[0]-H[i],uy=T[1]-H[i+1],uz=T[2]-H[i+2],d=Math.sqrt(ux*ux+uy*uy+uz*uz)||1;ux/=d;uy/=d;uz/=d;d=Math.max(Math.abs(A-B)+.02,Math.min(A+B-.0004,d));
 let px=o[3]-o[0],py=o[4]-o[1],pz=o[5]-o[2];const rx=o[6]-o[0],ry=o[7]-o[1],rz=o[8]-o[2],rl=rx*rx+ry*ry+rz*rz||1,m=(px*rx+py*ry+pz*rz)/rl;px-=rx*m;py-=ry*m;pz-=rz*m;pz+=.012;let q=px*ux+py*uy+pz*uz;px-=ux*q;py-=uy*q;pz-=uz*q;q=1/(Math.sqrt(px*px+py*py+pz*pz)||1);px*=q;py*=q;pz*=q;
 const c=Math.max(-1,Math.min(1,(A*A+d*d-B*B)/(2*A*d))),sn=Math.sqrt(1-c*c),kx=ux*A*c+px*A*sn,ky=uy*A*c+py*A*sn,kz=uz*A*c+pz*A*sn,V=knee61.v||=new Float64Array(3);
 rv61(Q,h,J[n*3]-J[h*3],J[n*3+1]-J[h*3+1],J[n*3+2]-J[h*3+2],V,0);zarc58(V[0],V[1],V[2],kx,ky,kz,E61);zmul58(Q,h*4,E61,0,Q,h*4);
 rv61(Q,n,J[a*3]-J[n*3],J[a*3+1]-J[n*3+1],J[a*3+2]-J[n*3+2],V,0);zarc58(V[0],V[1],V[2],ux*d-kx,uy*d-ky,uz*d-kz,E61);zmul58(Q,n*4,E61,0,Q,n*4)}

// --- the detailed characters (police, crews, close-up people): their own recorded pose is read into the common skeleton, walked as above, and given back ---
const CG61={Q:new Float32Array(84),P:[0,0,0],f:0},RG61={};
function riggait61(u,a,d,dt,clip){const M=a.rag61||a.rise61?null:rigmap61(u);if(!M||dt<=0)return false;const h=a.gait&&d.gaits?.[a.gait]?.[0]===clip,walk=clip===d.walk||clip===d.run||h,idle=clip===d.idle;
 if(!(walk||idle)||a.react||a.fight||a.dead||a.fall>.02||a.down>.02||a.act||a.vehicle||a.ridingId||a.mxBike||a.previewClip||a.kneel||a.gait==="crouch"||a.bank||a.tiltX||/seated|ride|hang|swim|jump/.test(a.pose||"")){u.g61=null;return false}
 const ch=M.ch||=rigchain61(u,M),W=M.W||=M.b.map(()=>new Vt),q=u.q61||={r:new Vt,p:new Vt,t:new Vt,d:new Vt,v:new G,w:new G},Q=CG61.Q,P8=CG61.P,J=M.J,sc=M.sc||=u.body.scale.x,k=u.body.scale.x/sc;
 q.d.copy(u.root.quaternion).multiply(u.body.quaternion);q.r.copy(u.root.quaternion).invert();
 for(let i=0;i<21;i++){const b=M.b[i];if(!b){for(let c=0;c<4;c++)Q[i*4+c]=Q[(i-1)*4+c];continue}const C8=ch[i];W[i].copy(C8.p<0?q.d:W[C8.p]);for(const x of C8.m)W[i].multiply(x.quaternion);W[i].multiply(b.quaternion);q.t.copy(M.q[i]).invert().premultiply(W[i]).premultiply(q.r);Q[i*4]=q.t.x;Q[i*4+1]=q.t.y;Q[i*4+2]=q.t.z;Q[i*4+3]=q.t.w}
 M.b[0].updateWorldMatrix(true,false);const E8=M.b[0].matrixWorld.elements;q.v.set(E8[12]-u.root.position.x,E8[13]-u.root.position.y,E8[14]-u.root.position.z).applyQuaternion(q.r).multiplyScalar(1/k);const hx=q.v.x,hy=q.v.y,hz=q.v.z;P8[0]=hx-J[0];P8[1]=hy;P8[2]=hz-J[2];
 let s=u.g61;if(!s||s.a!==a){const R=n=>((Math.imul(hash58(a.id)^n*0x9e3779b1,0x85ebca6b)>>>0)%1e4)/1e4;s=u.g61={a,R,h:hash58(a.id),p:{J},f:!!a.look?.female,v:0,k:1,row:hash58(a.id)%8,t:0,prop:a.armed||a.weaponOut||a.carrying?"x":null,c:clip}}
 s.p.J=J;s.h1=k;s.prop=a.armed||a.weaponOut||a.carrying||a.carried?"x":null;s.k=s.c===clip?Math.min(1,(s.k||0)+dt/.2):0;s.c=clip;const v=a.gaitSpeed??a.speedNow??0;s.v+=((v||0)-s.v)*Math.min(1,dt*9);const yaw=Math.PI/2-u.root.rotation.y,dy=s.yaw==null?0:Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw));s.yaw=yaw;s.yr=(s.yr||0)+(dy/dt-(s.yr||0))*Math.min(1,dt*13);s.turn61=Math.atan2(Math.sin((a.heading||0)-yaw),Math.cos((a.heading||0)-yaw));if(a.pose==="flee")s.turn61=0;s.dist61=0;s.amp61=walk?u.amp61||1:1;
 // what is usual for this walk: height of the hips, floor, middle of the stride
 const T=(RG61[(d.key||a.officer?"o":"")+u.role+clip])||(RG61[(d.key||a.officer?"o":"")+u.role+clip]={py:hy,fl:0,lo:.02,zm:[0,0],xm:[J[45],J[57]],n:0}),o=O61[0];let lo=9;for(let f=0;f<2;f++){legfk61(Q,J,P8,LEG61[f],o);lo=Math.min(lo,o[7]-J[46+f*12],o[10]-J[49+f*12]);const w=.02;T.zm[f]+=(o[8]-T.zm[f])*w;T.xm[f]+=(o[6]-T.xm[f])*w}T.py+=(hy-T.py)*.02;T.lo=Math.min(T.lo+dt*.004,lo);T.fl=Math.max(-.06,Math.min(.06,T.lo));
 CG61.f=++u.f61||(u.f61=1);gait61(CG61,a,s,dt,clip,{v:walk?1.4:0,loop:0,fps:30,k:1},T);if(a.arm66){hold66(Q,P8,J,a,yaw,k,dt,M);fing66(u,M,a)}
 // back to the model's own bones; what they were is kept for the next frame's animation
 const B=u.b61||=M.b.map(()=>new Vt);for(let i=0;i<21;i++){const b=M.b[i];if(!b)continue;B[i].copy(b.quaternion);const C8=ch[i];q.p.copy(C8.p<0?q.d:W[C8.p]);for(const x of C8.m)q.p.multiply(x.quaternion);W[i].set(Q[i*4],Q[i*4+1],Q[i*4+2],Q[i*4+3]).premultiply(u.root.quaternion).multiply(M.q[i]);b.quaternion.copy(q.p.invert().multiply(W[i]))}u.w61=true;
 q.v.set(J[0]+P8[0]-hx,P8[1]-hy,J[2]+P8[2]-hz).multiplyScalar(k).applyQuaternion(u.root.quaternion);u.root.position.add(q.v);u.plantX=u.plantZ=0;return true}
// from each bone up to the one before it on the common skeleton: the bones in between
function rigchain61(u,M){return M.b.map((b,i)=>{if(!b)return null;const m=[];let x=b.parent,p=-1;while(x&&x!==u.body&&(p=M.b.indexOf(x))<0){m.unshift(x);x=x.parent}return{p:x===u.body||!x?-1:p,m}})}
const unrig61=u=>{if(u.w61){const M=u.map61;if(M)M.b.forEach((b,i)=>b&&b.quaternion.copy(u.b61[i]));u.w61=false}};
