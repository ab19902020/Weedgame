// Street art where these cities really have it: Stokes Croft, Nelson Street and Bedminster in Bristol above all, then
// Shoreditch and Leake Street, the Northern Quarter and the Baltic Triangle, and a few underpasses at home. The walls come from the
// tile builder, which leaves them without windows (art76) and knows how high they really are. Every picture is made from the number of
// the place it stands on (art76.js, on its own thread), so there are thousands and no two are the same. A block of 64 metres shares one
// sheet and one draw; near blocks are painted sharp, far ones small, and what is far behind is thrown away.
const AZ58=[// centre, radius, how many of the side walls are painted, by thousand
 [-11900,-6230,520,820],[-12250,-5530,240,900],[-13100,-3780,620,560],[-11500,-6480,620,620],[-10500,-6580,520,520],[-12500,-5180,1000,260],[-13900,-4300,500,380],[-11300,-4050,600,420],
 [-893,-11228,560,620],[-3595,-8725,170,850],[-1700,-12300,500,300],
 [-1300,-15916,380,640],[-1900,-15300,420,220],[-11324,-9520,420,640],[-11900,-10500,300,200]];
const artAt58=(x,z)=>{let k=0;for(const a of AZ58)if((x-a[0])**2+(z-a[1])**2<a[2]*a[2]&&a[3]>k)k=a[3];return k};
const isle58=(x,z)=>{for(const r of ISL57)if(x>=r[1]*256&&x<(r[3]+1)*256&&z>=r[2]*256&&z<(r[4]+1)*256)return r[0];return''};
// what goes on one wall: L long, H high to the eaves, a gable g on top; u runs to the right seen from the street, y up from the ground
function plan76(L,H,g,h){const R=Rd(h),out=[];let n=0;const put=(k,u,y,w,hh,o,top=null)=>out.push({k,s:(h^Math.imul(++n,0x9e3779b1))>>>0,u,y,w,h:hh,o,top}),tag=(u,y,m)=>{for(let i=0;i<m;i++){const w=1+R()*.8;put('tag',u+i*w*1.05+w/2,y+R()*.35,w,w/2,.05)}},
 row=(a,b,top)=>{const wide=b-a;if(wide<2.6)return;const hh=Math.min(top-.35,2.35+R()*.95),w=hh*2.226,m=Math.floor(wide/(w*.95));if(!m){const w2=Math.min(wide-.2,hh*1.73);put(R()<.8?'throw':'roller',(a+b)/2,.25+R()*.2,w2,Math.min(hh,w2/1.73),.04);return}
  const gap=(wide-m*w)/(m+1);for(let i=0;i<m;i++){const u=a+gap*(i+1)+w*(i+.5);if(R()<.27){const w2=w*.62;put('throw',u-w*.18,.2+R()*.3,w2,w2/1.73,.04);tag(u+w*.2,.5,1)}else put('piece',u,.12+R()*.12,w,hh,.04)}
  if(top>hh+1.9&&R()<.4){if(R()<.35){const w2=Math.min(wide*.7,5.5);put('roller',(a+b)/2,hh+.4,w2,w2/3.4,.045)}else tag(a+wide*.3*R(),hh+.55,2)}};
 const full=H+g*.92-.3,w0=L-.3,Q=w0/(full-.3),roll=(h>>>12)%100;
 if(H>5&&L>=4.6&&full>6&&roll<46){// the whole end wall, up into the gable
  if(Q>.5&&Q<1.7){const y=.3,at=x=>H+g*(1-2*Math.abs(x)/L)-.28;put('mural',0,y,w0,full-y,.04,g>.8?at(w0/2)-y:null);return out}
  if(Q>=1.7&&Q<4.4&&R()<.45){put('mural',0,.3,w0,Math.min(H-.6,w0/1.75),.04);return out}
  const hh=Math.min(H-.75,9.5),w=Math.min(hh*.76,L-.5),s=R()<.5?-1:1,u=L-w<3.4?0:s*(L/2-w/2-.35);put('mural',u,.4,w,hh,.04);if(L-w>=3.4)s<0?row(u+w/2+.2,L/2-.15,H):row(-L/2+.15,u-w/2-.2,H);return out}
 if(L>9&&H>3.4&&roll%4===0){const hh=Math.min(H-.6,4.4),w=Math.min(L-.5,hh*4);put('mural',(R()-.5)*(L-.5-w),.3,w,hh,.04);return out}
 const c=Math.min(L-.3,4+R()*4.5);put('tags',(R()-.5)*(L-.3-c),.1,c,Math.min(1.55,H-.2),.022);
 if(roll%5===4&&H>2.6){const w=Math.min(L-.4,2.8+R()*3.6);put('posters',(R()-.5)*(L-.4-w),.55,w,1.15,.035);if(L>9)row(-L/2+.2,-L/2+Math.min(L*.45,7),H);return out}
 if(roll%7===3&&H>2.4){const s=1.5+R()*.6;put('sten',(R()-.5)*(L-2.4),.12,s,s,.045);return out}
 row(-L/2+.12,L/2-.12,H);return out}
const DEN76=[76,34,14],FAR76=[42,100,205];
class StreetArt58{
 constructor(G){this.G=G;this.g=new Gt;this.g.name='street art 58';G.scene.add(this.g);this.T=new Map;this.busy=null;this.t=0;this.id=0;this.up=0;this.dead=0;
  G.tiles?.listeners?.push((e,t)=>{if(e==='unload')this.drop(t.key)})}
 drop(k){const q=this.T.get(k);if(q){for(const c of q.C.values())this.free(c);this.T.delete(k)}}
 // the renderer may look at a thrown away sheet once more before it learns of the next one: leave it a single empty dot
 gone(t){if(t){t.dispose();t.onUpdate=null;t.image={data:new Uint8Array(4),width:1,height:1}}}
 free(c){if(c.m){this.g.remove(c.m);c.m.geometry.dispose();this.gone(c.m.material.map);c.m.material.dispose();c.m=null}c.lod=9}
 around(t){let n=0;const T=this.G.tiles.tiles;for(const q of T.values())if(q.lod===0&&Math.abs(q.data.ox-t.data.ox)<300&&Math.abs(q.data.oz-t.data.oz)<300)n++;return n+(this.G.tiles.razed?.get(t.col?.P)?.size||0)*64}
 // everything painted in one tile
 items(t){const T=this.G.tiles,D=t.data,out=[],rz=t.col&&T.razed?.get(t.col.P),hit=(x,z)=>T.insideBuilding(x,z),add=(cx,cz,nx,nz,y,L,H,g,h,far)=>{for(const s of plan76(L,H,g,h))out.push({...s,x:cx+nz*s.u,z:cz-nx*s.u,y0:y+s.y,nx,nz})},one=(k,h,x,z,y,w,hh,nx,nz,o=.05)=>out.push({k,s:h>>>0,x,z,y0:y,w,h:hh,o,nx,nz,top:null});
  const A=D.art76||[];for(let i=0;i+9<A.length;i+=10){const ax=A[i],az=A[i+1],bx=A[i+2],bz=A[i+3],x=(ax+bx)/2,z=(az+bz)/2;if(rz?.has(A[i+9]))continue;const nx=A[i+4],nz=A[i+5],L=Math.hypot(bx-ax,bz-az),at=(u,d)=>T.terrain(ax+(bx-ax)*u+nx*d,az+(bz-az)*u+nz*d);
   // nothing built against it, open ground in front
   if([.25,.5,.75].some(u=>hit(ax+(bx-ax)*u+nx*1.6,az+(bz-az)*u+nz*1.6)))continue;const g0=at(.1,.5),g1=at(.9,.5),g2=at(.5,.5);if(g0==null||g1==null)continue;const hi=Math.max(g0,g1,g2??-1e9,A[i+6]-1),H=A[i+7]-hi;if(H<2.6)continue;add(x,z,nx,nz,hi+.04,L,H,A[i+8],Htt(x,z))}
  // bridge ends and piers, at home as well
  const B=D.abuts||[];for(let i=0;i+6<B.length;i+=7){const x=B[i]+D.ox,z=B[i+1]+D.oz,h=Htt(x,z),home=PL(x,z);if(!artAt58(x,z)&&!home)continue;const L=Math.min(18,B[i+4]*1.8),H=B[i+6]-B[i+5]-.4;if(L<3||H<1.8||home===1&&!artAt58(x,z)&&h%100>=55)continue;add(x,z,B[i+2],B[i+3],B[i+5]+.05,L,H,0,h&~0xff000|0x32000)}
  const E=D.piers||[];for(let i=0;i+7<E.length;i+=8){const x=E[i]+D.ox,z=E[i+1]+D.oz,h=Htt(x,z);if(!PL(x,z)||h%100>=30)continue;const y=T.terrain(x,z);if(y==null)continue;const s=h&1?1:-1,nx=-E[i+3]*s,nz=E[i+2]*s,w=Math.min(1.5,E[i+4]*1.8);one(h&2?'sten':'tag',h,x+nx*E[i+5],z+nz*E[i+5],y+.4,w,h&2?w:w/2,nx,nz)}
  // a few quick names under the windows of shops' and works' other walls
  const C=t.col;if(C&&this.near(D.ox,D.oz))for(let f=0;f<C.col.length/4;f++){const s=C.col[f*4],n=C.col[f*4+1],top=C.col[f*4+2],base=C.col[f*4+3],P=C.P,m=f*9;if(!C.meta||n<3||top-base<4||rz?.has(s))continue;const cls=C.meta[m]%32,house=cls===1||cls===2;let a=0;for(let i=0,j=n-1;i<n;j=i++)a+=P[(s+j)*2]*P[(s+i)*2+1]-P[(s+i)*2]*P[(s+j)*2+1];const w=a>0?1:-1;
   for(let i=0,j=n-1;i<n;j=i++){const ax=P[(s+j)*2],az=P[(s+j)*2+1],ex=P[(s+i)*2]-ax,ez=P[(s+i)*2+1]-az,L=Math.hypot(ex,ez);if(L<3||L>60)continue;const x=ax+ex/2,z=az+ez/2,nx=w*ez/L,nz=-w*ex/L,k=artAt58(x,z),h=Htt(x+1,z);
    if(!k)continue;
    if(house||!(C.meta[m+8]>2.6)||h%1000>=k*.3||Math.hypot(C.meta[m+2]-x,C.meta[m+3]-z)<L/2+.4)continue;const R=Rd(h),u=.12+R()*.6,q=[ax+ex*u,az+ez*u],y=T.terrain(q[0]+nx*.6,q[1]+nz*.6);if(y==null||y>base+.4||hit(q[0]+nx*1.4,q[1]+nz*1.4))continue;for(let c=0;c<1+R()*2;c++){const W=1+R()*.6;one('tag',h+c*7919,q[0]+ex/L*c*W*1.05,q[1]+ez/L*c*W*1.05,y+.12+R()*.3,W,W/2,nx,nz)}}}
  // the exact spot goes into the number as well, so no two places in the whole world share one
  const mx=(h,v)=>{h=Math.imul(h^v,0x5bd1e995);return h^h>>>15};for(const s of out)s.s=mx(mx(mx(s.s,Math.round(s.x*50)),Math.round(s.z*50)),Math.round(s.y0*50))>>>0;
  return out}
 near(x,z){return AZ58.some(a=>x+256>a[0]-a[2]&&x<a[0]+a[2]&&z+256>a[1]-a[2]&&z<a[1]+a[2])}
 plan(t,n){let q=this.T.get(t.key);if(!q)this.T.set(t.key,q={C:new Map});q.n=n;const D=t.data,by=new Map;for(const s of this.items(t)){const k=Math.max(0,Math.min(3,Math.floor((s.x-D.ox)/64)))+Math.max(0,Math.min(3,Math.floor((s.z-D.oz)/64)))*4;(by.get(k)||by.set(k,[]).get(k)).push(s)}
  for(const[k,c]of q.C)if(!by.has(k)){this.free(c);q.C.delete(k)}for(const[k,L]of by){const sig=L.map(s=>s.s+','+s.y0.toFixed(2)+','+s.x.toFixed(1)).join();let c=q.C.get(k);if(c?.sig===sig)continue;if(c)this.free(c);let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const s of L){x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);z0=Math.min(z0,s.z);z1=Math.max(z1,s.z)}q.C.set(k,{sig,L,lod:9,x0,x1,z0,z1})}}
 // shelves: tall ones first
 pack(L,lod){const Q=this.G.quality?.name||this.G.quality,k=(Q==='low'?.62:Q==='medium'?.82:1);let den=DEN76[lod]*k;for(;;){const P=L.map((s,i)=>[i,Math.max(6,Math.round(Math.min(1100,s.w*den))),Math.max(6,Math.round(Math.min(1100,s.h*den)))]).sort((a,b)=>b[2]-a[2]),area=P.reduce((a,p)=>a+(p[1]+6)*(p[2]+6),0),W=Math.max(P.reduce((a,p)=>Math.max(a,p[1]+8),0),area<2e5?512:area<9e5?1024:2048),w=Math.ceil(W/64)*64;let x=3,y=3,row=0;const out=[];for(const[i,a,b]of P){if(x+a+3>w){x=3;y+=row+6;row=0}out[i]=[x,y,a,b];x+=a+6;row=Math.max(row,b)}const h=Math.ceil((y+row+3)/32)*32;if(w*h<=(lod?1.2e6:3.2e6)&&h<=2048)return{w,h,P:out};den*=.86}}
 mesh(c,p,tx){const P=[],N=[],U=[],I=[];c.L.forEach((s,i)=>{const[x,y,a,d]=p.P[i],b=P.length/3,X=s.x+s.nx*s.o,Z=s.z+s.nz*s.o,w=s.w/2,q=s.top!=null?[[-w,0],[w,0],[w,s.top],[0,s.h],[-w,s.top]]:[[-w,0],[w,0],[w,s.h],[-w,s.h]];for(const[u,v]of q){P.push(X+s.nz*u,s.y0+v,Z-s.nx*u);N.push(s.nx,0,s.nz);U.push((x+(u/s.w+.5)*a)/p.w,(y+(1-v/s.h)*d)/p.h)}for(let j=2;j<q.length;j++)I.push(b,b+j-1,b+j)});
  const g=new Zt;g.setAttribute('position',new Pt(P,3));g.setAttribute('normal',new Pt(N,3));g.setAttribute('uv',new Pt(U,2));g.setIndex(I);g.computeBoundingSphere();if(!c.m){const m=new vt({map:tx,transparent:true,alphaTest:.06,roughness:.9,metalness:0,depthWrite:false});m.polygonOffset=true;m.polygonOffsetFactor=-4;m.polygonOffsetUnits=-4;c.m=new at(g,m);c.m.renderOrder=3;c.m.receiveShadow=true;this.g.add(c.m)}else{c.m.geometry.dispose();c.m.geometry=g;const o=c.m.material.map;c.m.material.map=tx;this.gone(o)}}
 wet(c,lod){const p=this.pack(c.L,lod),id=++this.id;this.busy={id,c,lod,p,t:performance.now()};this.W.postMessage({id,W:p.w,H:p.h,L:c.L.map((s,i)=>[s.k,s.s,s.w,s.h,...p.P[i]])})}
 dry(e){const d=e.data;if(d.err){this.err=(this.err||[]).concat(d.err+' '+d.k+' '+d.s).slice(-9);return}const b=this.busy;if(!b||b.id!==d.id)return;this.busy=null;if(!b.c.want&&b.c.want!==0)return;const t=new zs(new Uint8Array(d.b),d.W,d.H);t.colorSpace=ie;t.generateMipmaps=true;t.minFilter=1008;t.magFilter=1006;t.anisotropy=4;t.needsUpdate=true;t.onUpdate=()=>{t.onUpdate=null;t.image.data=null};b.c.bytes=d.W*d.H*5.33;b.c.lod=b.lod;this.mesh(b.c,b.p,t);this.up++}
 update(dt){if((this.t-=dt)>0)return;this.t=.22;const G=this.G,f=G.focus||G.brothers?.me;if(!f||!G.tiles?.buildingsNear)return;if(!this.W){if(this.dead)return;try{this.W=new Worker('art76.js');this.W.onmessage=e=>this.dry(e);this.W.onerror=()=>{this.dead=1}}catch{this.dead=1;return}}
  // one tile planned at a time, again when a neighbour arrives or a wall comes down
  let todo=null,td=1e9;for(const t of G.tiles.tiles.values()){if(t.lod!==0||!t.data||!t.group){continue}const cx=t.data.ox+128,cz=t.data.oz+128,d=Math.hypot(cx-f.x,cz-f.z);if(d>420)continue;const n=this.around(t);if(this.T.get(t.key)?.n!==n&&d<td){td=d;todo=[t,n]}}if(todo)this.plan(...todo);
  let best=null,bd=1e9;for(const[k,q]of this.T){for(const c of q.C.values()){const d=Math.hypot(Math.max(c.x0-f.x,0,f.x-c.x1),Math.max(c.z0-f.z,0,f.z-c.z1)),slack=c.lod<9?(l)=>l>=c.lod?9:0:()=>0;let w=null;for(let l=0;l<3;l++)if(d<FAR76[l]+slack(l)){w=l;break}c.want=w;if(w==null){if(c.m)this.free(c)}else if(w!==c.lod){const s=d+(c.m?60:0);if(s<bd){bd=s;best=[c,w]}}}}
  if(this.busy&&performance.now()-this.busy.t>25e3)this.busy=null;if(best&&!this.busy)this.wet(...best)}
 stats(){let n=0,b=0,c=0;for(const q of this.T.values())for(const k of q.C.values()){if(k.m){n+=k.L.length;b+=k.bytes;c++}}return{pictures:n,sheets:c,MB:+(b/1048576).toFixed(1),err:this.err}}}
