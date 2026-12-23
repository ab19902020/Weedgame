// 1.8.87 sea life: smooth kelp, seagrass, a coral reef, dolphins, turtles and a distant whale
const mesh54=()=>({p:[],c:[],i:[]}),bake54=b=>{const g=new Zt;g.setAttribute('position',new Pt(b.p,3));g.setAttribute('color',new Pt(b.c,3));g.setIndex(b.i);g.computeVertexNormals();return g};
// a round tube through points [x,y,z,r]; col(t,a) gives the colour along it
function tb54(b,P,n,col){
 const o=b.p.length/3;for(let k=0;k<P.length;k++){const A=P[Math.max(0,k-1)],B=P[Math.min(P.length-1,k+1)],d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],L=Math.hypot(...d)||1;for(let q=0;q<3;q++)d[q]/=L;
  const u=Math.abs(d[1])<.9?[d[2],0,-d[0]]:[1,0,0],U=Math.hypot(...u)||1;u[0]/=U;u[1]/=U;u[2]/=U;const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
  for(let j=0;j<n;j++){const a=j/n*6.28319,C=Math.cos(a)*P[k][3],S=Math.sin(a)*P[k][3];b.p.push(P[k][0]+u[0]*C+v[0]*S,P[k][1]+u[1]*C+v[1]*S,P[k][2]+u[2]*C+v[2]*S);b.c.push(...col(k/(P.length-1),a))}}
 for(let k=0;k<P.length-1;k++)for(let j=0;j<n;j++){const a=o+k*n+j,q=o+k*n+(j+1)%n;b.i.push(a,q,a+n,q,q+n,a+n)}
}
function kelp54(){ // stipe with ruffled leaves up its length
 const b=mesh54();tb54(b,Array.from({length:7},(_,k)=>{const t=k/6;return[Math.sin(t*4)*.05*t,t,Math.cos(t*3)*.05*t,.016*(1-t*.6)]}),4,t=>[.2+t*.12,.17+t*.14,.05]);
 for(let k=0;k<20;k++){const t=.08+k/20*.9,a=k*2.4,C=Math.cos(a),S=Math.sin(a),L=.3+.17*Math.sin(Math.min(1,t*1.2)*3),x0=Math.sin(t*4)*.05*t,z0=Math.cos(t*3)*.05*t,o=b.p.length/3;
  for(let j=0;j<=4;j++){const u=j/4,w=.056*Math.sin(Math.pow(u*.93+.07,.7)*3.1),r=L*u,y=t+.12*u-.1*u*u,f=.012*Math.sin(j*2.1+k);b.p.push(x0+C*r-S*w,y+f,z0+S*r+C*w,x0+C*r+S*w,y-f,z0+S*r-C*w);const c=[.24+u*.26+t*.1,.23+u*.25+t*.1,.06+u*.05];b.c.push(...c,...c.map(v=>v*.82))}
  for(let j=0;j<4;j++){const q=o+j*2;b.i.push(q,q+1,q+2,q+1,q+3,q+2)}}
 return bake54(b)}
function grass54(){const b=mesh54();for(let k=0;k<13;k++){const a=k*2.4,r=.05+k%5*.045,C=Math.cos(a),S=Math.sin(a),h=.62+(k*7%5)*.12,l=.1+k%3*.07,o=b.p.length/3;
  for(let j=0;j<=4;j++){const u=j/4,w=.015*(1-u*u*.9),x=C*(r+l*u*u),z=S*(r+l*u*u);b.p.push(x-S*w,h*u,z+C*w,x+S*w,h*u,z-C*w);const c=[.1+u*.26,.26+u*.34,.07+u*.1];b.c.push(...c,...c)}for(let j=0;j<4;j++){const q=o+j*2;b.i.push(q,q+1,q+2,q+1,q+3,q+2)}}return bake54(b)}
const CORAL54={
 staghorn(){const b=mesh54(),R=zm(311),grow=(x,y,z,a,e,L,r,d)=>{const n=[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)],P=[0,1,2].map(k=>[x+n[0]*L*k/2,y+n[1]*L*k/2,z+n[2]*L*k/2,r*(1-k*.2)]);if(!d)P.push([x+n[0]*L*1.12,y+n[1]*L*1.12,z+n[2]*L*1.12,r*.18]);const base=.62+.12*(2-d);tb54(b,d?P:[P[0],P[2],P[3]],d>1?5:4,t=>{const k=base+t*.14,w=d?0:Math.max(0,t-.55)*.9;return[k+w,k+w,k+w]});if(d){const m=2+(R()<.5?1:0);for(let q=0;q<m;q++)grow(P[2][0],P[2][1],P[2][2],a+(q-(m-1)/2)*1.5+R()*.6,Math.min(1.45,.55+R()*.7),L*(.66+R()*.2),r*.72,d-1)}};for(let k=0;k<4;k++)grow(Math.cos(k*1.57)*.05,-.2,Math.sin(k*1.57)*.05,k*1.57,.85+R()*.35,.36,.055,2);return bake54(b)},
 brain(){const g=new Be(.5,20,9,0,6.28319,0,2.3),t=g.attributes.position,c=[];for(let k=0;k<t.count;k++){const x=t.getX(k),y=t.getY(k),z=t.getZ(k),q=Math.sin(x*21+Math.sin(z*17)*1.7)*Math.sin(z*19+Math.sin(x*15+y*9)*1.7),r=1+q*.045;t.setXYZ(k,x*r*1.08,y*r*.8,z*r*1.08);const v=.72+q*.3;c.push(v,v,v)}g.setAttribute('color',new Pt(c,3));g.deleteAttribute('uv');g.computeVertexNormals();return g},
 table(){const b=mesh54();tb54(b,[[0,-.45,0,.16],[.01,.12,0,.07],[0,.3,.01,.11]],7,()=>[.6,.6,.6]);for(const[y,r,ox]of[[.31,.62,0],[.2,.36,.3]]){const o=b.p.length/3,n=22;b.p.push(ox,y-.03,0);b.c.push(.62,.62,.62);b.p.push(ox,y+.035,0);b.c.push(.82,.82,.82);for(let k=0;k<n;k++){const a=k/n*6.28319,q=r*(.86+.14*Math.sin(k*2.7)*Math.cos(k*1.3));b.p.push(ox+Math.cos(a)*q,y+.05+.02*Math.sin(k*3),Math.sin(a)*q);const v=.95;b.c.push(v,v,v)}b.c[o*3+3]=b.c[o*3+4]=b.c[o*3+5]=.42;for(let k=0;k<n;k++){const a=o+2+k,q=o+2+(k+1)%n;b.i.push(o+1,q,a,o,a,q)}}return bake54(b)},
 fan(){const b=mesh54();const go=(x,y,a,L,r,d)=>{const X=x+Math.sin(a)*L,Y=y+Math.cos(a)*L;tb54(b,[[x,y,Math.sin(x*6)*.03,r],[X,Y,Math.sin(X*6)*.03,r*.7]],4,t=>[.72+.1*(4-d),.72+.1*(4-d),.72+.1*(4-d)]);if(d)for(const s of d>2?[-.62,0,.62]:[-.5,.5])go(X,Y,a+s*(.75+.25*Math.sin(X*9)),L*.78,r*.68,d-1)};go(0,-.12,0,.3,.034,4);return bake54(b)},
 sponge(){const b=mesh54();for(let k=0;k<6;k++){const a=k*1.05,r=k?.14:0,h=.38+(k*5%4)*.13,x=Math.cos(a)*r,z=Math.sin(a)*r,l=.1*Math.cos(a),m=.1*Math.sin(a);tb54(b,[[x*.7,-.4,z*.7,.06],[x+l*.4,h*.5,z+m*.4,.062],[x+l,h,z+m,.075],[x+l,h+.012,z+m,.055],[x+l,h-.13,z+m,.045]],8,t=>{const v=t>.7?.32:.78+t*.3;return[v,v,v]})}return bake54(b)}
};
const REEF54=[['staghorn',72,[[1,.55,.32],[.95,.74,.4],[.62,.55,.95],[.98,.48,.6],[.85,.9,.55]],.7,.7],['brain',60,[[.8,.62,.36],[.5,.7,.42],[.86,.5,.42],[.72,.68,.5]],.5,1.1],['table',34,[[.66,.54,.32],[.36,.56,.55],[.66,.4,.56]],.8,1.1],['fan',50,[[.86,.28,.5],[.6,.32,.82],[.95,.62,.24]],.65,.8],['sponge',44,[[.96,.72,.2],[.9,.4,.24],[.55,.4,.85],[.3,.65,.75]],.6,.7]];
class Reef54{
 constructor(u,grp){this.u=u;this.G=u.G;this.kinds=REEF54.map(([k,n,pal,a,b])=>{const m=Tet(new vt({vertexColors:true,roughness:.8,metalness:0,side:Ot}),.9),t=rd54();m.colorNode=m.colorNode.mul(t);m.emissiveNode=Te('color','vec3').mul(t).mul(X3().mul(.16).add(.02)).mul(Cs(yt(Z.uwTop.sub(de.y),0).mul(-.05)));
   const M=new we(CORAL54[k](),m,n);const c=new es(new Float32Array(n*3),3);M.geometry.setAttribute('tint54',c);M.count=0;M.frustumCulled=false;M.castShadow=M.receiveShadow=false;grp.add(M);return{M,c,n,pal,a,b,i:0}});
  this.big=[];const add=(g,kind,len,n)=>{const mat=yP({roughness:.55}),ph=Bt(0),b=ws,q=z(.5).sub(b.z).clamp(0,1.2);mat.positionNode=kind==='turtle'?H(b.x,b.y.add(kt(ph.sub(Rt(b.x).mul(3))).mul(V(.3,Rt(b.x))).mul(Rt(b.x).sub(.28)).mul(.9)),b.z):H(b.x,b.y.add(kt(ph.sub(q.mul(3))).mul(q.mul(q)).mul(kind==='whale'?.1:.13)),b.z);mat.colorNode=Te('color','vec3').mul(z(1).add(oM(de.xz,Z.t).mul(X3()).mul(K(.1,.8,Yn.y)).mul(Cs(yt(Z.uwTop.sub(de.y),0).mul(-.085))).mul(.9)));
   for(let i=0;i<n;i++){const m=new at(g,i?mat.clone():mat);const p=i?Bt(0):ph;if(i){m.material=new vt({vertexColors:true,roughness:.55,metalness:0});const B=ws,Q2=z(.5).sub(B.z).clamp(0,1.2);m.material.positionNode=kind==='turtle'?H(B.x,B.y.add(kt(p.sub(Rt(B.x).mul(3))).mul(V(.3,Rt(B.x))).mul(Rt(B.x).sub(.28)).mul(.9)),B.z):H(B.x,B.y.add(kt(p.sub(Q2.mul(3))).mul(Q2.mul(Q2)).mul(.13)),B.z);m.material.colorNode=mat.colorNode}
    m.scale.setScalar(len*(1-.1*i));m.visible=false;m.frustumCulled=true;m.castShadow=m.receiveShadow=false;grp.add(m);this.big.push({m,p,kind,len,i,a:i*.35+(kind==='turtle'?i*2.5+1:0),r:0,ok:false,y:null})}};
  add(ceta54(false),'dolphin',2.5,3);add(turtle54(),'turtle',1.05,2);add(ceta54(true),'whale',12,1)}
 begin(){for(const k of this.kinds)k.i=0}
 put(ki,x,y,z,k,yaw){const q=this.kinds[ki];if(!this.u.sea54||q.i>=q.n)return;const s=q.a+k*q.b;_1.set((k-.5)*.25,yaw,(.5-k)*.2);Ah.setFromEuler(_1);Nd.compose(Sg.set(x,y,z),Ah,kg.set(s,s*(.85+k*.35),s));q.M.setMatrixAt(q.i,Nd);const c=q.pal[Math.floor(k*997)%q.pal.length];q.c.array.set(c.map(v=>v*v*(.75+.35*(k*31%1))),q.i*3);q.i++}
 end(){for(const q of this.kinds){q.M.count=q.i;q.M.instanceMatrix.needsUpdate=true;q.c.needsUpdate=true}}
 update(t,cam,sea){const T=this.G.time;for(const b of this.big){if(!this.u.sea54){b.m.visible=false;b.y=null;continue}
   const R=b.kind==='whale'?34:b.kind==='turtle'?9:13,sp=b.kind==='whale'?1.5:b.kind==='turtle'?.75:3.3,need=b.kind==='whale'?12:b.kind==='turtle'?3.2:6;
   if(!b.c||b.c.distanceTo(cam)>R*2.2){b.c=(b.c||new G).copy(cam);b.y=null}b.c.lerp(cam,Math.min(1,t*.12));b.a+=sp/R*t;
   const r=R*(1+.22*Math.sin(b.a*1.7+b.i*1.9))+b.i*1.7,x=b.c.x+Math.cos(b.a-b.i*.14)*r,z=b.c.z+Math.sin(b.a-b.i*.14)*r,B=this.u.band(x,z,sea);
   if(!B||B[1]-B[0]<need-1.5){b.m.visible=false;b.y=null;continue}const want=b.kind==='whale'?B[0]+(B[1]-B[0])*.5:Math.max(B[0]+.6,Math.min(B[1]-.3,cam.y+(b.kind==='turtle'?-.4:.6)+Math.sin(T*.33+b.i*1.3)*1.4));b.y=b.y==null?want:b.y+(want-b.y)*Math.min(1,t*.7);
   const m=b.m,px=m.position.x,pz=m.position.z,py=m.position.y,was=m.visible;m.position.set(x,b.y,z);m.visible=true;const dx=-Math.sin(b.a-b.i*.14),dz=Math.cos(b.a-b.i*.14),vy=was&&t>0?Math.max(-.5,Math.min(.5,(b.y-py)/Math.max(t,.001)/sp)):0;b.v=(b.v||0)+(vy-(b.v||0))*.06;m.rotation.set(-b.v*.8,Math.atan2(dx,dz),b.kind==='turtle'?.12:.1,'YXZ');b.p.value+=t*(b.kind==='whale'?1.3:b.kind==='turtle'?2.4:6.2)}}
}
const rd54=()=>Te('tint54','vec3');
function ceta54(whale){ // nose at +z .5, flukes at -z .5
 const b=mesh54(),n=26,s=14,P=whale?[[0,.03,.03],[.05,.075,.07],[.18,.115,.1],[.38,.125,.11],[.6,.09,.075],[.82,.045,.03],[.95,.022,.016],[1,.012,.01]]:[[0,.012,.012],[.05,.022,.02],[.1,.03,.027],[.13,.062,.055],[.24,.092,.08],[.42,.105,.09],[.62,.08,.065],[.82,.042,.03],[.95,.02,.014],[1,.012,.01]];
 const at=f=>{for(let k=0;k<P.length-1;k++)if(f<=P[k+1][0]){const A=(f-P[k][0])/(P[k+1][0]-P[k][0]),g=A*A*(3-2*A);return[P[k][1]+(P[k+1][1]-P[k][1])*g,P[k][2]+(P[k+1][2]-P[k][2])*g]}return[.01,.01]};
 const top=whale?[.11,.17,.22]:[.2,.27,.33],mid=whale?[.2,.27,.32]:[.42,.5,.55],low=whale?[.5,.56,.58]:[.86,.88,.87];
 for(let k=0;k<=n;k++){const f=k/n,[h,w]=at(f);for(let j=0;j<=s;j++){const a=j/s*6.28319,c=Math.cos(a);b.p.push(Math.sin(a)*w,c*h+(whale?0:f<.13?-.012:0),.5-f);const u=c>.1?0:c<-.45?1:(.1-c)/.55,C=c>.35?top:[0,1,2].map(q=>mid[q]+(low[q]-mid[q])*u);let g=whale&&c<-.2&&f<.42&&Math.sin(a*46)>.2?.72:1;if(!whale&&f>.12&&f<.145&&Math.abs(c-.12)<.16)g=.2;if(whale&&f>.12&&f<.13&&Math.abs(c+.05)<.12)g=.2;b.c.push(C[0]*g,C[1]*g,C[2]*g)}}
 for(let k=0;k<n;k++)for(let j=0;j<s;j++){const a=k*(s+1)+j,q=a+s+1;b.i.push(a,a+1,q,q,a+1,q+1)}
 const fin=(L,c)=>{const o=b.p.length/3;for(const e of[0,1])for(const p of L){b.p.push(p[0],p[1]+(e?.004:-.004),p[2]);b.c.push(...c)}const m=L.length;for(let k=1;k<m-1;k++){b.i.push(o,o+k,o+k+1,o+m,o+m+k+1,o+m+k)}};
 for(const e of[1,-1]){fin([[0,0,-.44],[e*.06,.004,-.475],[e*(whale?.17:.15),.0,-.535],[e*.1,0,-.53],[0,0,-.505]],top);const y=whale?-.05:-.045,q=whale?.02:.015;fin([[e*.07,y,.27],[e*(whale?.2:.15),y-.05-q,.2],[e*(whale?.24:.17),y-.07-q,.13],[e*.08,y-.012,.19]],top)}
 fin(whale?[[0,.075,-.19],[0,.115,-.235],[0,.06,-.27]]:[[0,.098,.09],[0,.15,.03],[0,.185,-.02],[0,.14,-.015],[0,.09,-.03]],top);{const o=b.p.length/3-(whale?6:10),m=whale?3:5;for(let k=0;k<m;k++){b.p[(o+k)*3]=-.006;b.p[(o+m+k)*3]=.006}}
 return bake54(b)}
function turtle54(){
 const b=mesh54(),n=18,m=7,o=0;for(let k=0;k<=m;k++)for(let j=0;j<=n;j++){const u=k/m*3.14159,a=j/n*6.28319,r=Math.sin(u),x=Math.cos(a)*r*.3,zz=Math.sin(a)*r*.37*(1+.08*Math.sin(a)),y=Math.cos(u)*(u<1.57?.16:.055);b.p.push(x,y,zz);const pat=Math.sin(a*6)*Math.sin(u*7)>.25?.6:1;b.c.push(...(u<1.7?[.36*pat,.3*pat,.15*pat]:[.78,.72,.5]))}
 for(let k=0;k<m;k++)for(let j=0;j<n;j++){const a=o+k*(n+1)+j,q=a+n+1;b.i.push(a,a+1,q,q,a+1,q+1)}
 tb54(b,[[0,.01,.34,.05],[0,.03,.43,.062],[0,.03,.5,.055],[0,.02,.55,.012]],8,()=>[.42,.42,.26]);
 const fin=L=>{const q=b.p.length/3;for(const e of[0,1])for(const p of L){b.p.push(p[0],p[1]+(e?.008:-.008),p[2]);b.c.push(.4,.4,.24)}for(let k=1;k<L.length-1;k++)b.i.push(q,q+k,q+k+1,q+L.length,q+L.length+k+1,q+L.length+k)};
 for(const e of[1,-1]){fin([[e*.24,0,.26],[e*.46,0,.24],[e*.66,-.01,.08],[e*.7,-.01,-.02],[e*.5,0,.09],[e*.27,0,.14]]);fin([[e*.18,0,-.26],[e*.31,0,-.36],[e*.33,0,-.43],[e*.2,0,-.4],[e*.12,0,-.33]])}return bake54(b)}
// water colour by view direction: bright above, blue-black below. Shared by the backdrop and the fog so they always meet.
function uwGrad54(y){return Q(H(1,1,1),H(.3,.32,.5),K(.04,-.72,y)).mul(Q(H(1,1,1),H(1.9,1.35,1.18),K(-.06,.62,y)))}
// one shared normal per corner, so boulders look worn instead of faceted
function smooth54(g){const p=g.attributes.position,n=g.attributes.normal,M=new Map,k=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*500)).join();for(let i=0;i<p.count;i++){const q=k(i),a=M.get(q)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);M.set(q,a)}for(let i=0;i<p.count;i++){const a=M.get(k(i)),L=Math.hypot(...a)||1;n.setXYZ(i,a[0]/L,a[1]/L,a[2]/L)}n.needsUpdate=true;return g}
