// The cities' own buildings and street scene: built a piece at a time as the player comes near, dropped when far away.
const FIN56=[null,'#96503c','#6f3d32','#d6cfc0','#a9a294','#c2a878','#c0b498','#a5a39c','#9aa4aa'];
function volume56(k,v,fin,b0){
 const H=v.y1-v.y0,r=v.ring;if(H<.4||r.length<3)return;const m=(v.mat||'').toLowerCase(),A=Math.abs(area56(r));let f=fin&31,c=v.colour||'',sty;
 if(/glass/.test(m))sty='curtain';else if(/brick/.test(m))f=f===2?2:1;else if(/stone|limestone|marble/.test(m))f=6;else if(/concrete/.test(m))f=7;else if(/metal|steel|alum|copper|cladding|panel/.test(m))f=8;
 let col=c&&/^[a-z#][a-z0-9#]*$/i.test(c)?c:FIN56[f]||'#b9b5ab';{const q=cbCol56(col),l=(q[0]+q[1]+q[2])/3;if(c&&(l<.05||l>.75)){const t=l<.05?.05/Math.max(.004,l):.75/l;col=q.map(x=>Math.min(.8,Math.max(.03,x*t)))}}
 sty||=A<45||H<2.6?'plain':f===8?(H>14?'fins':'seam'):f===7?'ribbon':f===0?(H>18?'grid':'curtain'):f===1||f===2?(H>22?'grid':'sash'):H>40?'grid':'sash';
 const rh=Math.min(v.rh||0,H*.95),pit=/^(pyr|hip|gab|dome|onion|round|cone|skill|mans)/.test(v.roof)||0,h=pit?(rh||Math.min(H*.5,Math.sqrt(A)*.4)):0,y=v.y1-h;
 if(y>v.y0+.3){k.walls(r,v.y0,y,{sty,col,bay:sty==='grid'?6.4:sty==='curtain'?3.4:3.8,flo:sty==='grid'?3.1:3.6,side:'plain'});if(!pit){k.cap(r,y-(H>6?.5:0),v.rcolour&&/^[a-z#][a-z0-9#]*$/i.test(v.rcolour)?v.rcolour:'#77797b');if(H>6&&A>60)k.band(r,y-.6,.6,.18,col)}}
 if(v.y0>b0+1.5)k.cap(r,v.y0,col);
 if(!pit)return;const rc=v.rcolour&&/^[a-z#][a-z0-9#]*$/i.test(v.rcolour)?v.rcolour:'#5b6066';
 if(/^(dome|onion|round)/.test(v.roof)&&A<2500)shell56(k,r,y,h,6,rc,'seam');else if(/^gab/.test(v.roof)&&r.length<7){const F=frame56(k,r,0,1);k.gable(0,0,F.L,F.W,y,h,rc,'slate',col)}else skirt56(k,r,y,scale56(r,/^(pyr|cone)/.test(v.roof)?.02:.35),v.y1,rc,'slate'),/^(pyr|cone)/.test(v.roof)||k.cap(scale56(r,.35),v.y1,rc,'slate')}
const area56=r=>{let A=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];A+=p[0]*q[1]-q[0]*p[1]}return A/2};
// the frame along the building's longest side whose front looks nearest to (fx,fz)
function frame56(k,r,fx,fz){let b=null;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<1)continue;const a=Math.atan2(q[1]-p[1],q[0]-p[0]),c=Math.cos(a),s=Math.sin(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[x,z]of r){const u=x*c+z*s,v=-x*s+z*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!b||A<b.A*.995)b={A,a,u0,u1,v0,v1}}
 if(!b)b={a:0,u0:-1,u1:1,v0:-1,v1:1};let best=0,bd=-1e9;for(let n=0;n<4;n++){const a=b.a+n*Math.PI/2,d=-Math.sin(a)*fx+Math.cos(a)*fz;if(d>bd){bd=d;best=n}}const c=Math.cos(b.a),s=Math.sin(b.a),um=(b.u0+b.u1)/2,vm=(b.v0+b.v1)/2,cx=um*c-vm*s,cz=um*s+vm*c,L=b.u1-b.u0,W=b.v1-b.v0;k.set(cx,cz,b.a+best*Math.PI/2);const F={cx,cz,L:best%2?W:L,W:best%2?L:W};
 // the outline's extent along u at depth v
 F.span=v=>{let a=1e9,e=-1e9;for(let i=0;i<r.length;i++){const P=r[i],Q=r[(i+1)%r.length],f=p=>[(p[0]-cx)*k.ca+(p[1]-cz)*k.sa,-(p[0]-cx)*k.sa+(p[1]-cz)*k.ca],A=f(P),B=f(Q);if((A[1]-v)*(B[1]-v)>0)continue;const d=B[1]-A[1],t=Math.abs(d)<1e-6?0:(v-A[1])/d,u=A[0]+(B[0]-A[0])*t;a=Math.min(a,u);e=Math.max(e,u);if(Math.abs(d)<1e-6){a=Math.min(a,B[0]);e=Math.max(e,B[0])}}return e-a>1?[a,e]:null};return F}
class CityWorld56{
 constructor(P){this.G=P;this.list=P.island?.cities||[];this.state=new Map;this.walls=new Map;this.decks=new Map;this.group=new Gt;P.scene.add(this.group);this.t=0;
  P.tiles.listeners.push((e,t)=>{e==='load'?this.quay(t):e==='unload'&&this.unquay(t)});
  // the quays' stone edges are ground to stand on
  const d=P.net.decks.bind(P.net);P.net.decks=(x,z,o)=>{o=d(x,z,o);if(z<-9000){const l=this.decks.get((x>>5)*65536+(z>>5));if(l)for(const q of l){const u=(x-q[0])*q[4]+(z-q[1])*q[5];if(u<-.3||u>q[6]+.3)continue;const v=(x-q[0])*q[2]+(z-q[1])*q[3];if(v>-q[9]&&v<.9)o.push(q[7]+(q[8]-q[7])*Math.max(0,Math.min(1,u/q[6])))}}return o}}
 async load(c){const s={g:new Gt,todo:[],spin:[],items:[]};this.state.set(c.key,s);this.group.add(s.g);let p;try{p=await(await fetch(`world/city/${c.key}/places.json`)).json()}catch{return}
  if(this.state.get(c.key)!==s)return;s.p=p;const grp={};for(const l of p.landmarks)if(l.id==='stand'||l.id==='bowl')(grp[l.id]||=[]).push(l);
  const f=this.G.focus,near=(x,z)=>Math.hypot(x-f.x,z-f.z);
  for(const l of p.landmarks){const[x,z]=mid56(l.ring);s.todo.push([near(x,z),()=>this.landmark(l,grp[l.id],x,z)])}
  const cells=new Map;for(const v of p.vols){const[x,z]=v[3][0].ring[0],k=Math.floor(x/384)+'_'+Math.floor(z/384);cells.get(k)?.push(v)||cells.set(k,[v])}
  for(const[k,l]of cells){const[i,j]=k.split('_').map(Number),x=i*384+192,z=j*384+192;s.todo.push([near(x,z)+60,()=>this.volumes(l,x,z)])}
  s.things=p.things.map(t=>({t,x:t[2],z:t[3],m:null}));s.todo.sort((a,b)=>b[0]-a[0])}
 landmark(l,grp,x,z){const b=LM56[l.id];if(!b)return null;const loc=r=>r.map(p=>[p[0]-x,p[1]-z]),k=new CityGeo56,r=loc(l.ring),o={r,cx:0,cz:0,oid:l.oid,wall:l.wall,area:Math.abs(area56(l.ring)),lo:Math.min(-1,l.low-l.base-1.2),parts:(l.parts||[]).map(p=>({...p,r:loc(p.ring),area:Math.abs(area56(p.ring))})),frame:(fx,fz)=>frame56(k,r,fx,fz),frameOf:(q,fx,fz)=>frame56(k,q,fx,fz)};
  if(grp){let g=grp;if(l.id==='stand')g=grp.filter(q=>Math.hypot(q.ring[0][0]-x,q.ring[0][1]-z)<320);let a=0,c=0,e=0;const R=g.flatMap(q=>q.ring);const h=hull56(R),m=mid56(h);o.group=[m[0]-x,m[1]-z];const[mx,mz]=mid56(l.ring);o.cx=mx-x;o.cz=mz-z;o.nth=g.indexOf(l);o.rings=g.map(q=>loc(q.ring))
   if(l.id==='stand'&&o.nth===0){const q=new CityGeo56,w=g.map(v=>mid56(v.ring)),i=w.reduce((b,v,n)=>Math.hypot(v[0]-m[0],v[1]-m[1])<Math.hypot(w[b][0]-m[0],w[b][1]-m[1])?n:b,0),y=Math.max(...g.map(v=>v.base))-l.base;frame56(q,loc(g[i].ring),m[0]-w[i][0],m[1]-w[i][1]);q.set(o.group[0],o.group[1],Math.atan2(q.sa,q.ca));pitch56(q,Math.max(.12,y+.12));o.pitch=q}}
  const ex=b(k,o);if(!k.p.length)return null;const g=new Gt;g.position.set(x,l.base,z);const m=k.mesh();m.receiveShadow=true;g.add(m);if(ex){ex.receiveShadow=true;g.add(ex)}if(o.pitch)g.add(o.pitch.mesh());g.userData={x,z,r:m.geometry.boundingSphere.radius,id:l.id,spin:ex?.userData.spin?ex:null};return g}
 volumes(l,x,z){const k=new CityGeo56;k.fl=.05;for(const[b,f,,V]of l)for(const v of V){const e={...v,ring:v.ring.map(p=>[p[0]-x,p[1]-z]),y0:v.y0+b,y1:v.y1+b};volume56(k,e,f,b)}if(!k.p.length)return null;const m=k.mesh(),g=new Gt;m.receiveShadow=true;g.position.set(x,0,z);g.add(m);g.userData={x,z,r:m.geometry.boundingSphere.radius,vol:1};return g}
 thing(q){const[n,kind,x,z,h]=q.t,y=this.G.tiles.terrain(x,z);if(y==null)return;const k=new CityGeo56;let ok=0;try{ok=thing56(k,n||'',kind||'',0,0,h)}catch(e){console.warn('thing',n,e)}q.m=false;if(!ok||!k.p.length)return;const m=k.mesh();m.position.set(x,y,z);m.receiveShadow=true;this.group.add(m);q.m=m}
 quay(t){const c=this.G.island?.cityAt?.(t.data.ox+128,t.data.oz+128);if(!c||this.walls.has(t))return;const p=this.state.get(c.key)?.p;if(!p){this.late=true;return}const ox=t.data.ox,oz=t.data.oz,T=(x,z)=>this.G.tiles.terrain(x,z),k=new CityGeo56,D=[],N=this.G.net,ends=Object.values(c.landings||{}).map(l=>l[2]);k.fl=.12;let any=0;
  for(const[kind,line,lv]of p.walls){const wl=kind==='river'?this.G.island.seaY:lv,cn=kind==='canal',bk=cn||kind==='bank';for(let i=0;i<line.length-1;i++){const a=line[i],b=line[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)continue;const n=Math.max(1,Math.ceil(L/14));for(let j=0;j<n;j++){const p0=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],p1=[a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n],mx=(p0[0]+p1[0])/2,mz=(p0[1]+p1[1])/2;if(mx<ox||mx>=ox+256||mz<oz||mz>=oz+256)continue;
    let nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L;const hA=T(mx+nx*5,mz+nz*5),hB=T(mx-nx*5,mz-nz*5);if(hA==null&&hB==null)continue;if(bk){nx=-nx;nz=-nz}else if((hA??99)>(hB??99)){nx=-nx;nz=-nz}
    // a road or a path over the edge (a bridge, a quay road, the landing of the Mersey crossing) keeps it open
    const rd=N.nearest(mx,mz,16,e=>!!(N.flags[e]&16)),open=rd&&rd.d<N.width[rd.e]/2+2.5||ends.some(q=>Math.hypot(q[0]-mx,q[1]-mz)<19);
    // (n points over the water); the quay's height a few metres back from the edge
    let B=cn?3.2:5.5;if(!cn)for(const d of[5.5,8,11,14]){B=d;const u=T(mx-nx*d,mz-nz*d),v=T(mx-nx*(d+3),mz-nz*(d+3));if(u==null||v==null||v-u<.8)break}const Y=q=>Math.max(wl+(cn?.45:.9),T(q[0]-nx*B,q[1]-nz*B)??Math.max(hA??0,hB??0)),y0=Y(p0),y1=Y(p1),BK=B+.5,sty=cn?(j+i)%7<5?'brick':'ashlar':'ashlar',wc=cn?(i%3?'#7a4a3c':'#6b5a4c'):'#8d8370';if(Math.min(y0,y1)>wl+(bk?14:60)||Math.max(y0,y1)<wl+.4)continue;const l=L/n,o=(q,d,y)=>[q[0]+nx*d-ox,y,q[1]+nz*d-oz],f=.05;any=1;
    k.quad(o(p0,.8,wl-4),o(p1,.8,wl-4),o(p1,.8,y1+f),o(p0,.8,y0+f),0,(wl-4)/2.4,l/2.4,(y0+f)/2.4,wc,sty);if(open)continue;k.quad(o(p0,-.5,y0+f),o(p1,-.5,y1+f),o(p1,.9,y1+f),o(p0,.9,y0+f),0,0,l/2.4,.55,'#b3aa98','ashlar');k.quad(o(p0,.9,y0+f),o(p1,.9,y1+f),o(p1,.9,y1-.3),o(p0,.9,y0-.3),0,0,l/2.4,.14,'#b3aa98','ashlar');k.quad(o(p0,-BK,y0+.02),o(p1,-BK,y1+.02),o(p1,-.5,y1+f),o(p0,-.5,y0+f),0,0,l/3,BK/3,'#8f887b','panel');
    const q=[p0[0],p0[1],nx,nz,(b[0]-a[0])/L,(b[1]-a[1])/L,l,y0+f,y1+f,BK];D.push(q);
    // iron bollards and a chain rail
    if(l>6&&j%2===0&&!bk){const B=o([mx,mz],-1.5,0);k.set(B[0],B[2],0);const y=(y0+y1)/2+f;k.turn(0,0,[[.34,y],[.24,y+.12],[.22,y+.45],[.36,y+.55],[.3,y+.72],[.03,y+.76]],8,{col:'#23272b'})}
    if(kind==='river'||kind==='bank'){const m=Math.max(1,Math.round(l/2.6));for(let s=0;s<m;s++){const u=s/m,v=(s+1)/m,A=o([p0[0]+(p1[0]-p0[0])*u,p0[1]+(p1[1]-p0[1])*u],.35,0),C=o([p0[0]+(p1[0]-p0[0])*v,p0[1]+(p1[1]-p0[1])*v],.35,0),ya=y0+(y1-y0)*u+f,yb=y0+(y1-y0)*v+f;k.bar([A[0],ya,A[2]],[A[0],ya+1.08,A[2]],.11,'#2a3036');for(const h of[.55,1.05])k.bar([A[0],ya+h,A[2]],[C[0],yb+h,C[2]],.05,'#2a3036')}}
  }}}
  if(!any){this.walls.set(t,null);return}const m=k.mesh();m.position.set(ox,0,oz);m.receiveShadow=true;this.group.add(m);this.walls.set(t,{m,D});for(const q of D){const S=new Set;for(let u=0;u<=q[6]+4;u+=4)for(const v of[-q[9],-q[9]/2,-2,1])S.add(((q[0]+q[4]*u+q[2]*v)>>5)*65536+((q[1]+q[5]*u+q[3]*v)>>5));for(const s of S){const l=this.decks.get(s);l?l.push(q):this.decks.set(s,[q])}}}
 unquay(t){const w=this.walls.get(t);this.walls.delete(t);if(!w)return;this.group.remove(w.m);w.m.geometry.dispose();const S=new Set(w.D);for(const[k,l]of this.decks){const r=l.filter(q=>!S.has(q));r.length?r.length!==l.length&&this.decks.set(k,r):this.decks.delete(k)}}
 drop(key){const s=this.state.get(key);this.state.delete(key);if(!s)return;this.group.remove(s.g);s.g.traverse(o=>o.geometry?.dispose());for(const q of s.things||[])if(q.m){this.group.remove(q.m);q.m.geometry.dispose()}}
 update(dt){if(!this.list.length)return;const P=this.G,f=P.camera.position;for(const s of this.state.values()){if(s.todo.length&&s.p&&!(P.frame%2)){const[,b]=s.todo.pop();let g=null;try{g=b()}catch(e){console.error('city piece',e)}if(g){s.g.add(g);s.items.push(g)}}for(const g of s.items)g.userData.spin&&g.userData.spin.rotateOnAxis(g.userData.spin.userData.spin,dt*.045)}
  if((this.t-=dt)>0)return;this.t=.4;
  for(const c of this.list){const d=Math.max(c.box[0]-f.x,f.x-c.box[2],c.box[1]-f.z,f.z-c.box[3],0),on=this.state.has(c.key);if(!on&&d<3600)this.load(c);else if(on&&d>5200)this.drop(c.key)}
  if(this.late&&[...this.state.values()].some(s=>s.p)){this.late=false;for(const t of P.tiles.tiles.values())this.walls.has(t)||this.quay(t)}
  const sh=P.renderer.shadowMap.enabled&&P.budget?.shadow?.buildings!==false;
  for(const s of this.state.values()){for(const g of s.items){const u=g.userData,d=Math.hypot(u.x-f.x,u.z-f.z)-u.r;g.visible=u.vol?d<1400:d<6000;const cs=sh&&d<130;for(const m of g.children)m.castShadow=cs}
   for(const q of s.things||[]){const d=Math.hypot(q.x-f.x,q.z-f.z);if(q.m===null&&d<420)this.thing(q);if(q.m){q.m.visible=d<460;q.m.castShadow=sh&&d<70}}}}
}
