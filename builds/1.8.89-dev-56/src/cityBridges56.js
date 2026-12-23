// The three great bridges that join the islands: a cable-stayed one from the county to Liverpool, a steel arch from
// Liverpool to Manchester, a suspension bridge from Manchester back to the county. Real roads in the network (traffic,
// police, routes and the map use them); each is one mesh, seen whole from far off.
const BR56=[
 {id:'mersey',name:'Mersey Bridge',style:'cable',a:{x:-7078,z:-5874,road:/^Kidmore End Road$/},b:['liverpool','mersey'],crest:46},
 {id:'lancs',name:'East Lancs Bridge',style:'arch',a:['liverpool','lancs'],b:['manchester','lancs'],crest:37},
 {id:'cheshire',name:'Cheshire Bridge',style:'hang',a:{x:-680,z:-5880,road:/^New Bath Road$/},b:['manchester','cheshire'],crest:44}];
// the road ends there: node, position, height, the way out over the water, the road's width
function bridgeEnd56(net,man,e){
 if(Array.isArray(e)){const c=man.cities?.find(q=>q.key===e[0]),l=c?.landings?.[e[1]];if(!l)return null;const[d,n]=l,dead=net.dead[d];if(dead)return null;return{n,x:net.nodes[n*3],y:net.nodes[n*3+1],z:net.nodes[n*3+2],dx:l[4][0],dz:l[4][1],w:net.width[d]}}
 let b=null;for(const[n,i]of net.coastExits||[]){const x=net.nodes[n*3],z=net.nodes[n*3+2],d=Math.hypot(x-e.x,z-e.z);if(d>60||b&&b.d<d)continue;const q=net.outD.get(n).find(v=>!net.dead[v>>1]&&e.road.test(net.names[net.name[v>>1]]));if(q===undefined)continue;const ux=net.pts[i]-x,uz=net.pts[i+2]-z,L=Math.hypot(ux,uz)||1;b={d,n,x,y:net.nodes[n*3+1],z,dx:ux/L,dz:uz/L,w:net.width[q>>1]}}
 return b}
function bridges56(net,I,man){
 const out=I.bridges56=[];if(!man.cities?.length)return out;const add=[];
 for(const B of BR56){const a=bridgeEnd56(net,man,B.a),b=bridgeEnd56(net,man,B.b);if(!a||!b){console.warn('bridge: no road end for',B.id);continue}
  const D=Math.hypot(b.x-a.x,b.z-a.z),t=Math.min(1500,D*.42),N=Math.max(40,Math.round(D/16)),raw=[];
  for(let i=0;i<=N*4;i++){const s=i/N/4,s2=s*s,s3=s2*s,h=[2*s3-3*s2+1,s3-2*s2+s,-2*s3+3*s2,s3-s2];raw.push([h[0]*a.x+h[1]*a.dx*t+h[2]*b.x-h[3]*b.dx*t,h[0]*a.z+h[1]*a.dz*t+h[2]*b.z-h[3]*b.dz*t])}
  // even spacing along it
  const cum=[0];for(let i=1;i<raw.length;i++)cum.push(cum[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));const L=cum.at(-1),n=Math.round(L/16),p=[];for(let i=0,j=0;i<=n;i++){const s=L*i/n;while(j<cum.length-2&&cum[j+1]<s)j++;const f=(s-cum[j])/(cum[j+1]-cum[j]||1);p.push([raw[j][0]+(raw[j+1][0]-raw[j][0])*f,0,raw[j][1]+(raw[j+1][1]-raw[j][1])*f])}
  // the ground under it (the county's shore), and its own line: up (or down) from each end to the crest at an easy grade
  const st=L/n,G=.046,g=p.map(q=>I.sampleCoast(q[0],q[2]).y),land=p.map((q,i)=>!I.isSea(q[0],q[2])&&g[i]>I.seaY+.4),pro=(y0,s)=>{const d=B.crest-y0,e=Math.abs(d)+.01;return y0+Math.sign(d)*Math.min(e,G*Math.max(0,s-14))};
  let h=p.map((q,i)=>{const s=i*st,u=pro(a.y,s),v=pro(b.y,L-s),f=Math.max(0,Math.min(1,(s/L-.35)/.3));return u+(v-u)*f});
  for(let k=0;k<3;k++){const o=h.slice();for(let i=1;i<n;i++){const w=Math.min(5,i,n-i);let v=0;for(let j=-w;j<=w;j++)v+=o[i+j];h[i]=v/(2*w+1)}}
  for(let i=2;i<n-1;i++)if(land[i]&&h[i]<g[i]+.35)h[i]=g[i]+.35;
  for(let k=0;k<4;k++)for(let i=1;i<n;i++)h[i]=Math.max(land[i]?g[i]+.3:0,(h[i-1]+2*h[i]+h[i+1])/4);
  h[0]=a.y;h[n]=b.y;p.forEach((q,i)=>q[1]=h[i]);
  add.push({from:a.n,n:b.n,p,width:14.6,name:B.name,walk:false});out.push({...B,p,g,land,L,st,w0:Math.min(14.6,Math.max(6,a.w)),w1:Math.min(14.6,Math.max(6,b.w)),e:net.nEdges+add.length-1})}
 if(!add.length)return out;kUt(net,add,true);const cls=net.classes.indexOf('primary');for(const b of out){const e=b.e;net.cls[e]=cls;net.flags[e]=16|4;net.lanesF[e]=net.lanesB[e]=2;net.speed[e]=97;net.connector[e]=0;net.pav[e]=0;net.osm&&(net.osm[e]=0)}net.reindex();net.lookups();return out}
// the carriageway: tarmac, edge lines, lane dashes, the double white line, pools of lamp light after dark
let rm56=null;function roadMat56(){if(rm56)return rm56;const m=rm56=new ze({roughness:.93,metalness:0}),uv=re(),u=uv.x,v=uv.y,hw=Te('hw','float'),p=de,aa=ka(u).max(.004),ln=(c,w)=>z(1).sub(K(z(w).sub(aa),z(w).add(aa),Rt(Rt(u).sub(c)))),dash=(L,on)=>V(Dt(v.div(L)),on),wide=K(4.4,5.4,hw);
 const gr=Dt(kt($t(le(p.xz.mul(9)),It(12.9898,78.233))).mul(43758.5453)),big=kt(p.x.mul(.07).add(kt(p.z.mul(.11)).mul(1.7))).mul(.5).add(.5),near=z(1).sub(K(20,90,fe(p.xz.sub(qe.xz)))),trk=Cs(Rt(Rt(Rt(u).sub(hw.mul(.5))).sub(hw.mul(.27))).mul(-2.2)).mul(.1);
 let c=H(.085,.088,.094).mul(big.mul(.1).add(.95)).mul(gr.sub(.5).mul(.22).mul(near).add(1)).mul(z(1).sub(trk));const joint=z(1).sub(K(.09,.16,Rt(Dt(v.div(64)).sub(.5)).mul(64)));c=Q(c,H(.045,.046,.05),joint.mul(.8));
 const wl=ln(hw.sub(.42),.075).add(ln(z(.11),.055)).add(ln(hw.mul(.5),.055).mul(dash(9,.33)).mul(wide)).min(1),wet=Z.wet;c=Q(c,H(.72,.72,.69),wl.mul(.86));m.colorNode=c.mul(z(1).sub(wet.mul(.38)));m.roughnessNode=z(.93).sub(wet.mul(.55));
 const s=Dt(v.div(48)).sub(.5).mul(48),pool=Cs(s.mul(s).mul(-.006)).mul(.75).add(.12);m.emissiveNode=c.mul(H(1,.8,.52)).mul(pool).mul(Z.night).mul(1.5);return haze56(m)}
class Bridges56{
 constructor(P){this.G=P;this.L=P.island?.bridges56||[];this.grid=new Map;this.group=new Gt;P.scene.add(this.group);this.todo=this.L.slice();if(!this.L.length)return;const T=P.tiles,near=T.buildingsNear.bind(T);
  // the parapets stop a car
  for(const b of this.L)this.rails(b);T.buildingsNear=(x,z,r,f)=>{let stop=false;near(x,z,r,(...a)=>{const q=f(...a);if(q===false)stop=true;return q});if(stop||z>-5700)return;for(let i=Math.floor((x-r)/64);i<=Math.floor((x+r)/64);i++)for(let j=Math.floor((z-r)/64);j<=Math.floor((z+r)/64);j++){const l=this.grid.get(i*65536+j);if(l)for(const q of l)if(f(q.pts,0,4,q.top,q.base,void 0,void 0,void 0,q)===false)return}};
  T.on56=(x,z)=>T.tileAt(x,z)||z<-5700&&P.net.decks(x,z,this._d||=[]).length>0}
 half(b,s){const k=(d,w)=>{const t=Math.max(0,Math.min(1,(d-12)/60)),e=t*t*(3-2*t);return w/2+(7.3-w/2)*e};return Math.min(k(s,b.w0),k(b.L-s,b.w1))}
 // the place s metres along, u metres to the side
 at(b,s,u=0){const n=b.p.length-1,f=Math.max(0,Math.min(n-1e-4,s/b.st)),i=Math.floor(f),t=f-i,a=b.p[i],c=b.p[i+1];const A=b.p[Math.max(0,i-1)],D=b.p[Math.min(n,i+2)],nx=(p,q)=>{const x=-(q[2]-p[2]),z=q[0]-p[0],l=Math.hypot(x,z)||1;return[x/l,z/l]},n0=nx(A,c),n1=nx(a,D),X=n0[0]+(n1[0]-n0[0])*t,Z=n0[1]+(n1[1]-n0[1])*t;return[a[0]+(c[0]-a[0])*t+X*u,a[1]+(c[1]-a[1])*t,a[2]+(c[2]-a[2])*t+Z*u]}
 rails(b){for(let s=9;s<b.L-9;s+=b.st){const e=Math.min(b.L-9,s+b.st);for(const k of[-1,1]){const w0=this.half(b,s)*k,w1=this.half(b,e)*k,A=this.at(b,s,w0),B=this.at(b,e,w1),C=this.at(b,e,w1+k*.5),D=this.at(b,s,w0+k*.5),q={pts:[A[0],A[2],B[0],B[2],C[0],C[2],D[0],D[2]],top:Math.max(A[1],B[1])+1.15,base:Math.min(A[1],B[1])-1.2},S=new Set;for(let i=0;i<8;i+=2)S.add(Math.floor(q.pts[i]/64)*65536+Math.floor(q.pts[i+1]/64));for(const v of S){const l=this.grid.get(v);l?l.push(q):this.grid.set(v,[q])}}}}
 build(b){const k=new CityGeo56,n=b.p.length-1,mid=b.p[n>>1],O=[mid[0],0,mid[2]],P=(s,u,y)=>{const q=this.at(b,s,u);return[q[0]-O[0],q[1]+y,q[2]-O[2]]},half=s=>this.half(b,s),yAt=s=>this.at(b,s)[1],sea=12,ST={cable:['#e4e2da','#eef0ee','#c9cdd0'],arch:['#6f9a8d','#7faa9c','#b9c0bd'],hang:['#a2452f','#b5543a','#c7c1b4']}[b.style],con='#aaa79e',step=b.st;
  // the road itself
  const pos=[],uv=[],hw=[],ix=[];for(let i=0;i<=n;i++){const s=i*step,w=half(s);for(const u of[-w,0,w]){pos.push(...P(s,u,.05));uv.push(u,s);hw.push(w)}if(i){const o=i*3-3;for(const q of[0,1])ix.push(o+q,o+q+1,o+q+3,o+q+1,o+q+4,o+q+3)}}
  const g=new Zt;g.setAttribute('position',new Pt(pos,3));g.setAttribute('uv',new Pt(uv,2));g.setAttribute('hw',new Pt(hw,1));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.setIndex(ix);g.computeVertexNormals()}const road=new at(g,roadMat56());road.receiveShadow=true;
  // parapets, rails, the box girder under the deck, the earth bank where it leaves the land
  k.fl=.1;for(let i=0;i<n;i++){const s=i*step,e=s+step,w=half(s),v=half(e),h0=yAt(s)-(b.land[i]?b.g[i]:sea),h1=yAt(e)-(b.land[i+1]?b.g[i+1]:sea),low=Math.min(h0,h1)<4.5&&b.land[i];
   for(const j of[-1,1]){const a=(u,y)=>P(s,j*(w+u),y),c=(u,y)=>P(e,j*(v+u),y);if(i>0&&i<n-1){k.quad(a(0,0),c(0,0),c(0,.62),a(0,.62),0,0,step/2.4,.3,con,'panel');k.quad(a(0,.62),c(0,.62),c(.42,.62),a(.42,.62),0,0,step/2.4,.2,con,'plain');for(const y of[.86,1.12])k.bar(a(.2,y),c(.2,y),.075,ST[2]);k.bar(a(.2,.6),a(.2,1.14),.09,ST[2]);const M=P(s+step/2,j*((w+v)/2+.2),.6);k.bar(M,[M[0],M[1]+.54,M[2]],.09,ST[2])}
    const dn=i>0&&i<n-1?.62:.02;k.quad(a(.42,dn),c(.42,dn),c(.42,-1.15),a(.42,-1.15),0,0,step/2.4,.7,ST[0],'panel');
    if(low)k.quad(a(.42,-1.15),c(.42,-1.15),c(.42+Math.max(0,h1)*.2,-h1-2),a(.42+Math.max(0,h0)*.2,-h0-2),0,0,step/2.4,1.6,'#8d8370','ashlar');else k.quad(a(.42,-1.15),c(.42,-1.15),P(e,j*v*.45,-2.7),P(s,j*w*.45,-2.7),0,0,step/2.4,1.4,ST[2],'panel')}
   if(!low)k.quad(P(s,-w*.45,-2.7),P(e,-v*.45,-2.7),P(e,v*.45,-2.7),P(s,w*.45,-2.7),0,0,step/2.4,2.6,ST[2],'panel')}
  // lamps, alternate sides
  for(let s=36,j=1;s<b.L-20;s+=24,j=-j){const w=half(s)+.2,a=P(s,j*w,.6),t=P(s,j*w,9.2),o=P(s,j*(w-2.4),9.6);k.fl=.1;k.bar(a,t,.2,'#6d757b',.13);k.bar(t,o,.1,'#6d757b');k.fl=9;const q=P(s,j*(w-3.1),9.62);k.bar(o,q,.22,'#fff1d2')}
  k.fl=.1;const sp={cable:[430,190,14],arch:[340,0,0],hang:[680,250,20]}[b.style],C=b.cs=this.centre(b,sp[0]+2*sp[1]),T=[C-sp[0]/2,C+sp[0]/2],inMain=s=>s>C-sp[0]/2-sp[1]*.0-6&&s<C+sp[0]/2+6,foot=s=>{const i=Math.round(s/step);return b.land[i]?b.g[i]-1:-6};
  // piers, in pairs
  for(let s=64;s<b.L-40;s+=64){if(inMain(s)||T.some(t=>Math.abs(t-s)<40))continue;const y=yAt(s)-2.7,f=foot(s);if(y-f<3.5)continue;const c=P(s,0,0),d=P(s+1,0,0),a=Math.atan2(d[2]-c[2],d[0]-c[0]);k.set(c[0],c[2],a);for(const j of[-1,1])k.turn(0,j*3.1,[[1.25,f],[1.05,y-1.4]],10,{sty:'plain',col:con,nb:10,nf:1});k.box(0,0,2.6,10.4,y-1.6,y+.1,{sty:'panel',col:con,under:true},2.6,8.4);if(f<0)k.box(0,0,5,11,-2,sea+1.3,{sty:'panel',col:'#8e8b83'},4.4,10.4)}
  const side=7.3+1.9,leg=(s,j,y0,y1,w0,w1,t0,t1,col,lay='panel')=>{const c=P(s,0,0),d=P(s+1,0,0);k.set(c[0],c[2],Math.atan2(d[2]-c[2],d[0]-c[0]));k.box(0,j,w0,t0,y0,y1,{sty:lay,col},w1,t1)};
  if(b.style==='cable')for(const t of T){const y=yAt(t),top=y+118;k.fl=.55;leg(t,0,-4,sea+2.4,17,31,17,31,'#8e8b83');for(const j of[-1,1]){const lo=P(t,j*(side+4),0),up=P(t,j*side,0),hi=P(t,j*1.3,0);k.bar([lo[0],sea,lo[2]],[up[0],y+2,up[2]],5.2,ST[0],4.4);k.bar([up[0],y+1.6,up[2]],[hi[0],y+82,hi[2]],4.4,ST[0],3.2)}k.fl=.8;leg(t,0,y+80,top,4.4,5.6,3.2,3.8,ST[1]);k.fl=.3;leg(t,0,y-5.6,y-2.9,4,27,4,27,ST[0]);k.fl=10;leg(t,0,top,top+1.2,.9,.9,.5,.5,'#ff3a24');
    k.fl=.35;for(const d of[-1,1])for(let i=1;i<=14;i++){const s=t+d*i*14,q=top-4-(14-i)*2.35;for(const j of[-1,1]){const h=P(t,j*1.1,0),e=P(s,j*(half(s)+.5),.1);k.bar([h[0],q,h[2]],e,.2,'#f4f5f2')}}}
  else if(b.style==='arch'){const S=sp[0],F=x=>1-4*x*x,m=22;for(const j of[-1,1]){const lo=[],hi=[];for(let i=0;i<=m;i++){const x=i/m-.5,s=C+x*S,y=yAt(C),u=j*side;const A=P(s,u,0),e=Math.abs(x)*2;A[1]=y-20+Math.max(0,F(x))*70;const B=[A[0],A[1]+7+7*e*e,A[2]];lo.push(A);hi.push(B)}k.fl=.5;for(let i=0;i<m;i++){k.bar(lo[i],lo[i+1],1.5,ST[0]);k.bar(hi[i],hi[i+1],1.5,ST[0]);k.bar(i%2?lo[i]:hi[i],i%2?hi[i+1]:lo[i+1],.7,ST[1])}for(let i=0;i<=m;i++){k.bar(lo[i],hi[i],.7,ST[1]);const s=C+(i/m-.5)*S,d=P(s,j*(half(s)+.5),0);if(lo[i][1]>d[1]+3)k.bar(lo[i],d,.24,ST[1])}b['r'+j]=[lo,hi]}
   const[la,ha]=b['r-1'],[lb,hb]=b.r1;for(let i=0;i<=m;i++){if(ha[i][1]<yAt(C)+9)continue;k.bar(ha[i],hb[i],.8,ST[1]);if(i<m&&ha[i+1][1]>yAt(C)+9)k.bar(ha[i],hb[i+1],.5,ST[1])}
   for(const t of T){k.fl=.4;leg(t,0,-4,yAt(C)-16,15,29,11,27,'#b9b3a4','ashlar');for(const j of[-1,1])leg(t,j*(side+.2),yAt(C)-17,yAt(t)+16,7,5,5.4,4,'#c4beb0','ashlar')}}
  else{const top=t=>yAt(t)+96,Y=t=>yAt(t);for(const t of T){k.fl=.3;leg(t,0,-4,sea+2.6,16,30,16,30,'#8e8b83');k.fl=.55;for(const j of[-1,1]){leg(t,j*side,sea+2,Y(t)+30,5.6,4.6,4.9,4.1,ST[0]);leg(t,j*side,Y(t)+30,top(t),4.9,4.1,3.8,3.3,ST[0])}for(const h of[-4.6,34,64,92])leg(t,0,Y(t)+h,Y(t)+h+(h<0?1.8:4),3.2,2*side,3.2,2*side,ST[1]);k.fl=10;for(const j of[-1,1])leg(t,j*side,top(t),top(t)+1,.8,.8,.5,.5,'#ff3a24')}
   k.fl=.45;for(const j of[-1,1]){const cab=[];for(let s=C-sp[0]/2-sp[1];s<=C+sp[0]/2+sp[1]+.1;s+=20){const q=P(s,j*side,0);let y;if(s<T[0]){const f=(s-(T[0]-sp[1]))/sp[1];y=yAt(s)+(top(T[0])-yAt(T[0]))*f*f*.55+(top(T[0])-yAt(T[0]))*f*.45}else if(s>T[1]){const f=((T[1]+sp[1])-s)/sp[1];y=yAt(s)+(top(T[1])-yAt(T[1]))*(f*f*.55+f*.45)}else{const f=(s-C)/(sp[0]/2);y=yAt(C)+5+(top(T[0])-yAt(C)-5)*f*f}cab.push([[q[0],y,q[2]],s])}
    for(let i=0;i<cab.length-1;i++)k.bar(cab[i][0],cab[i+1][0],.62,ST[1]);for(const[q,s]of cab){const d=P(s,j*(half(s)+.5),.1);if(q[1]>d[1]+2&&!T.some(t=>Math.abs(t-s)<6))k.bar(q,d,.15,ST[1])}
    for(const s of[C-sp[0]/2-sp[1],C+sp[0]/2+sp[1]]){const f=foot(s);leg(s,j*side,f<0?-4:f,yAt(s)+1,14,12,5,4,con)}}}
  const m=k.mesh();m.receiveShadow=true;const G=new Gt;G.position.set(...O);G.add(road,m);G.userData.b=b;return G}
 // the middle of the crossing: where the main span is best over water
 centre(b,len){let a=1e9,z=-1e9;b.land.forEach((l,i)=>{if(!l&&i>2&&i<b.land.length-3){a=Math.min(a,i*b.st);z=Math.max(z,i*b.st)}});return z-a>len?(a+z)/2:b.L/2}
 update(){if(this.todo.length&&this.G.frame>30&&!(this.G.frame%9)){const b=this.todo.shift();try{const g=this.build(b);this.group.add(g)}catch(e){console.error('bridge',b.id,e)}}}
}
