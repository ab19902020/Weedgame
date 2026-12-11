// Connect the real road graph to the fictional coast. One road profile drives routing,
// terrain earthworks and the drawn asphalt; generated routes never extend into water.
const TILE=256, DRIVE=16, FORBIDDEN=1|2|4|8, GRADE=.14, ROAD=6.4, PAVE=1.4;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const mapped=(I,x,z)=>I.hasLand(Math.floor(x/TILE),Math.floor(z/TILE));
function atSite(s,x,z,pad=5){const dx=x-s.cx,dz=z-s.cz;return Math.abs(dx*s.ax[0]+dz*s.ax[1])<s.W/2+pad&&Math.abs(dx*s.ay[0]+dz*s.ay[1])<s.D/2+pad;}
export function gradeProfile(points,startY,endY,maxGrade=GRADE,maxEarth=8){
 const n=points.length,arc=[0];for(let i=1;i<n;i++)arc.push(arc[i-1]+dist(points[i-1],points[i]));
 const L=arc[n-1];if(!L||Math.abs(startY-endY)>L*maxGrade)return null;
 const h=points.map((p,i)=>clamp(p[1],Math.max(startY-arc[i]*maxGrade,endY-(L-arc[i])*maxGrade),Math.min(startY+arc[i]*maxGrade,endY+(L-arc[i])*maxGrade)));
 h[0]=startY;h[n-1]=endY;
 for(let k=0;k<6;k++){for(let i=1;i<n-1;i++){const d=(arc[i]-arc[i-1])*maxGrade;h[i]=clamp((h[i-1]+2*h[i]+h[i+1])*.25,h[i-1]-d,h[i-1]+d);}for(let i=n-2;i>0;i--){const d=(arc[i+1]-arc[i])*maxGrade;h[i]=clamp(h[i],h[i+1]-d,h[i+1]+d);}}
 for(let i=0;i<n;i++)if(Math.abs(h[i]-points[i][1])>maxEarth||(i&&Math.abs(h[i]-h[i-1])>(arc[i]-arc[i-1])*maxGrade+.001))return null;
 return points.map((p,i)=>[p[0],h[i],p[2]]);
}
function sampleCurve(a,g,side){
 const dx=g[0]-a.p[0],dz=g[2]-a.p[2],L=Math.hypot(dx,dz);if(L<9)return null;
 const nx=-dz/L,nz=dx/L,lead=Math.min(42,L*.27);
 const c1=[a.p[0]+a.dx*lead,a.p[2]+a.dz*lead],c2=[a.p[0]+dx*.68+nx*side,a.p[2]+dz*.68+nz*side];
 const n=Math.ceil((L+Math.abs(side)*1.4)/4),p=[];
 for(let i=0;i<=n;i++){const t=i/n,u=1-t;p.push([u*u*u*a.p[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*g[0],0,u*u*u*a.p[2]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*g[2]]);}
 return p;
}
function validateCurve(I,sites,roads,a,goal,side,walk=false,planned=null){
 let p=planned||sampleCurve(a,goal,side);if(!p)return null;
 if(a.approach)p=a.approach.concat(p);
 let left=false,arc=0,earth=0;const half=walk?1:ROAD/2+PAVE;
 for(let i=0;i<p.length;i++){
  const q=p[i];if(i)arc+=dist(p[i-1],q);
  if(mapped(I,q[0],q[2])){if(left||(a.approach?i>=a.approach.length:arc>64)||a.generated)return null;if(!a.approach)q[1]=a.p[1];continue;}
  left=true;const s=I.sampleCoast(q[0],q[2]);
  if(s.y<I.seaY+1.1||s.riverCh>.12||s.lc===4||!I.isCoastTile(Math.floor(q[0]/TILE)+'_'+Math.floor(q[2]/TILE)))return null;
  if(sites.some(s=>atSite(s,q[0],q[2],half+3)))return null;
  if(arc>24&&roads.nearest(q[0],q[2],half+2))return null;
  const prev=p[Math.max(0,i-1)],next=p[Math.min(p.length-1,i+1)],dx=next[0]-prev[0],dz=next[2]-prev[2],len=Math.hypot(dx,dz)||1;
  if(i>0&&i<p.length-1){
   const d1=[q[0]-prev[0],q[2]-prev[2]],d2=[next[0]-q[0],next[2]-q[2]];
   const cos=(d1[0]*d2[0]+d1[1]*d2[1])/(Math.hypot(...d1)*Math.hypot(...d2)||1);
   if(cos<.82)return null;
  }
  for(const sign of [-1,1]){
   const x=q[0]-dz/len*half*sign,z=q[2]+dx/len*half*sign;
   if(!mapped(I,x,z)){const k=I.sampleCoast(x,z);if(k.y<I.seaY+.8||k.riverCh>.16||Math.abs(k.y-s.y)>4)return null;}
  }
  q[1]=s.y;
 }
 if(!left)return null;
 const graded=gradeProfile(p,a.approach?.[0][1]??a.p[1],goal[1],walk?.25:GRADE,walk?6:9);if(!graded)return null;
 for(let i=0;i<p.length;i++)earth+=Math.abs(p[i][1]-graded[i][1]);
 return {p:graded,cost:arc+earth*.9};
}
// Follow the coastal shelf around headlands where one cubic cannot stay on land.
function shelfRoute(I,sites,roads,a,g){
 const step=24, span=dist(a.p,g);
 if(span>3200)return null;
 const samples=new Map();
 function sample(x,z){
  const key=x+','+z;
  if(samples.has(key))return samples.get(key);
  let h=null;
  if(!mapped(I,x,z)&&I.isCoastTile(Math.floor(x/TILE)+'_'+Math.floor(z/TILE))&&
    !sites.some(s=>atSite(s,x,z,9))&&(!roads.clear(x,z,5)||Math.hypot(x-a.p[0],z-a.p[2])<23)){
   const q=I.sampleCoast(x,z);
   if(q.y>I.seaY+1.6&&q.riverCh<.10&&q.lc!==4)h=q.y;
  }
  samples.set(key,h);return h;
 }
 let start=null;
 for(let d=12;d<=60;d+=4){
  const x=a.p[0]+a.dx*d,z=a.p[2]+a.dz*d,h=sample(x,z);
  if(h!==null){start=[x,h,z];break;}
 }
 if(!start)return null;
 const open=[],best=new Map();
 function push(n){
  const key=n.x+','+n.z;
  if(n.cost>=(best.get(key)??Infinity))return;
  best.set(key,n.cost);let i=open.length;open.push(n);
  while(i){const j=(i-1)>>1;if(open[j].rank<=n.rank)break;open[i]=open[j];i=j;}
  open[i]=n;
 }
 function pop(){
  const first=open[0],last=open.pop();
  if(open.length){let i=0;
   while(i*2+1<open.length){let j=i*2+1;if(j+1<open.length&&open[j+1].rank<open[j].rank)j++;
    if(last.rank<=open[j].rank)break;open[i]=open[j];i=j;}
   open[i]=last;
  }return first;
 }
 push({x:0,z:0,p:start,prev:null,cost:0,rank:dist(start,g)});
 for(let count=0;open.length&&count<12000;count++){
  const n=pop();if(n.cost>best.get(n.x+','+n.z))continue;
  if(dist(n.p,g)<step*1.5){
   const guide=[g];for(let q=n;q;q=q.prev)guide.unshift(q.p);guide.unshift(a.p);
   const line=[a.p.slice()];
   function segment(end){const from=line.at(-1),m=Math.ceil(dist(from,end)/3);
    for(let j=1;j<=m;j++)line.push([from[0]+(end[0]-from[0])*j/m,0,from[2]+(end[2]-from[2])*j/m]);}
   for(let j=1;j<guide.length-1;j++){
    const prev=guide[j-1],mid=guide[j],next=guide[j+1];
    const enter=mid.map((v,k)=>v*.62+prev[k]*.38),leave=mid.map((v,k)=>v*.62+next[k]*.38);
    segment(enter);
    const steps=Math.max(2,Math.ceil((dist(enter,mid)+dist(mid,leave))/3));
    for(let k=1;k<=steps;k++){const t=k/steps,u=1-t;line.push([u*u*enter[0]+2*u*t*mid[0]+t*t*leave[0],0,u*u*enter[2]+2*u*t*mid[2]+t*t*leave[2]]);}
   }
   segment(g);
   const route=validateCurve(I,sites,roads,a,g,0,false,line);
   if(route)return route;
  }
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   if(!dx&&!dz)continue;
   const ix=n.x+dx,iz=n.z+dz,x=start[0]+ix*step,z=start[2]+iz*step;
   const h=sample(x,z);if(h===null)continue;
   const len=step*Math.hypot(dx,dz),rise=Math.abs(h-n.p[1]);
   if(rise>len*.19||sample((x+n.p[0])/2,(z+n.p[2])/2)===null)continue;
   const p=[x,h,z],cost=n.cost+len+rise*4;
   if(cost+dist(p,g)>span*2.6+220)continue;
   push({x:ix,z:iz,p,prev:n,cost,rank:cost+dist(p,g)});
  }
 }
 return null;
}
export class CoastRoadIndex{
 constructor(){this.segments=[];this.cells=new Map();this.tiles=new Map();this.paths=[];this.report=[];this.turns=[];this.turnCells=new Map();}
 add(p,width,walk=false){
  this.paths.push({p,width,walk});
  const side=walk?0:PAVE;
  const normals=p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],d=dist(a,b)||1;return [-(b[2]-a[2])/d,(b[0]-a[0])/d];});
  const arc=[0];for(let i=1;i<p.length;i++)arc.push(arc[i-1]+dist(p[i-1],p[i]));
  for(let i=0;i<p.length-1;i++){
   const a=p[i],b=p[i+1],seg={a,b,na:normals[i],nb:normals[i+1],width,side,walk,s0:arc[i],s1:arc[i+1],total:arc.at(-1)};
   const id=this.segments.length;this.segments.push(seg);const r=width/2+side+14;
   for(let x=Math.floor((Math.min(a[0],b[0])-r)/32);x<=Math.floor((Math.max(a[0],b[0])+r)/32);x++)for(let z=Math.floor((Math.min(a[2],b[2])-r)/32);z<=Math.floor((Math.max(a[2],b[2])+r)/32);z++){const k=x+','+z;if(!this.cells.has(k))this.cells.set(k,[]);this.cells.get(k).push(id);}
   // Only one tile owns each strip segment. Neighbouring collision queries include it.
   const k=Math.floor((a[0]+b[0])/2/TILE)+'_'+Math.floor((a[2]+b[2])/2/TILE);
   if(!this.tiles.has(k))this.tiles.set(k,[]);this.tiles.get(k).push(seg);
  }
 }
 nearest(x,z,max=20){
  const ids=this.cells.get(Math.floor(x/32)+','+Math.floor(z/32));if(!ids)return null;let best=null,bd=max*max;
  for(const id of ids){const s=this.segments[id],a=s.a,b=s.b,dx=b[0]-a[0],dz=b[2]-a[2],f=clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1),0,1),d=(x-a[0]-f*dx)**2+(z-a[2]-f*dz)**2;if(d<bd){bd=d;best={d:Math.sqrt(d),y:a[1]+(b[1]-a[1])*f,s};}}
  return best;
 }
 addTurn(p,dx,dz,r=6.5){
  const turn={p,dx,dz,r};this.turns.push(turn);
  for(let x=Math.floor((p[0]-r-12)/32);x<=Math.floor((p[0]+r+12)/32);x++)for(let z=Math.floor((p[2]-r-12)/32);z<=Math.floor((p[2]+r+12)/32);z++){const k=x+','+z;if(!this.turnCells.has(k))this.turnCells.set(k,[]);this.turnCells.get(k).push(turn);}
 }
 turnAt(x,z){let best=null,bd=Infinity;for(const t of this.turnCells.get(Math.floor(x/32)+','+Math.floor(z/32))||[]){const d=Math.hypot(x-t.p[0],z-t.p[2]);if(d<bd){bd=d;best={t,d};}}return best;}
 grade(x,z,y){const q=this.nearest(x,z);if(q){const h=q.s.width/2+q.s.side+1,t=clamp((q.d-h)/12,0,1);y=q.y+(y-q.y)*t*t*(3-2*t);}const u=this.turnAt(x,z);if(u){const t=clamp((u.d-u.t.r-1)/10,0,1);y=u.t.p[1]+(y-u.t.p[1])*t*t*(3-2*t);}return y;}
 clear(x,z,r=0){const q=this.nearest(x,z,20),u=this.turnAt(x,z);return !!(q&&q.d<q.s.width/2+q.s.side+r||u&&u.d<u.t.r+r);}
}
// Only splice genuine dead-end road nodes (not arbitrary mid-edge points or motorways).
function townRoads(net,reverse,origin){
 const reached=new Uint8Array(net.nNodes),queue=[origin];
 reached[origin]=1;
 for(let i=0;i<queue.length;i++){
  for(const h of (reverse?net.inD:net.outD).get(queue[i])){
   const n=reverse?net.startNode(h):net.endNode(h);
   if(!reached[n]){reached[n]=1;queue.push(n);}
  }
 }
 return reached;
}
function entries(net,I){
 const out=[],P=net.pts;
 const road=net.nearest(0,0,1500,e=>!net.dead[e]&&(net.flags[e]&DRIVE)&&net.classes[net.cls[e]]==='primary');
 const fromTown=road&&townRoads(net,false,net.ea[road.e]);
 const toTown=road&&townRoads(net,true,net.ea[road.e]);
 for(let n=0;n<net.nNodes;n++){
  if(road&&(!fromTown[n]||!toTown[n]))continue;
  const h=net.outD.get(n);if(h.length!==1)continue;const e=h[0]>>1;
  if(net.dead[e]||!(net.flags[e]&DRIVE)||(net.flags[e]&FORBIDDEN)||/motorway|trunk|_link$/.test(net.classes[net.cls[e]]))continue;
  const s=net.pstart[e],c=net.pcount[e];if(c<2)continue;
  const rev=(h[0]&1)!==0,j=(s+(rev?c-1:0))*3,k=(s+(rev?c-2:1))*3;
  const p=[P[j],P[j+1],P[j+2]],dx=p[0]-P[k],dz=p[2]-P[k+2],l=Math.hypot(dx,dz)||1;
  const cut=net.coastExits?.get(n);
  if(cut!==undefined){
   const ex=P[cut]-p[0],ez=P[cut+2]-p[2],length=Math.hypot(ex,ez);
   const approach=[p];
   for(let d=2;d<=length;d+=2){
    const f=d/length,x=p[0]+f*ex,z=p[2]+f*ez;
    const q=[x,p[1]+f*(P[cut+1]-p[1]),z];
    if(!mapped(I,x,z)){
     out.push({n,p:q,dx:ex/length,dz:ez/length,approach,generated:false});
     break;
    }
    approach.push(q);
   }
   if(out.at(-1)?.n===n)continue;
  }
  if(/^(primary|secondary)$/.test(net.classes[net.cls[e]]))continue;
  let edge=false;for(let d=8;d<=64;d+=8)if(!mapped(I,p[0]+dx/l*d,p[2]+dz/l*d)){edge=true;break;}
  if(edge)out.push({n,p,dx:dx/l,dz:dz/l,generated:false});
 }
 return out;
}
function append(net,links){
 if(!links.length)return;
 const old=net.nEdges,oldP=net.pts.length/3,addP=links.reduce((n,l)=>n+l.p.length,0);
 const grow=(k,n)=>{const a=net[k];if(!ArrayBuffer.isView(a))return;const b=new a.constructor(a.length+n);b.set(a);net[k]=b;};
 for(const k of ['ea','eb','cls','flags','lanesF','lanesB','width','speed','layer','pav','name','ref','pstart','pcount','len','ctrlA','ctrlB','sigA','sigB','grpA','grpB','cutA','cutB','osm','osmway','dead','connector','shoulder','strip','psv'])grow(k,links.length);
 grow('nodes',links.length*3);grow('pts',addP*3);grow('cum',addP);grow('rise',addP);grow('ground',addP);
 if(!net.connector)net.connector=new Uint8Array(old+links.length);
 let pi=oldP;const cls=net.classes.indexOf('residential'),foot=net.classes.indexOf('footway');
 for(let i=0;i<links.length;i++){
  const l=links[i],e=old+i,n=l.n,p=l.p,last=p.at(-1),name=net.names.length;net.names.push(l.name);
  net.ea[e]=l.from;net.eb[e]=n;net.cls[e]=l.walk?foot:Math.max(0,cls);net.flags[e]=l.walk?0:DRIVE;net.lanesF[e]=l.walk?0:1;net.lanesB[e]=l.walk?0:1;net.width[e]=l.width;net.speed[e]=l.walk?5:32;net.pav[e]=1;net.name[e]=name;net.ref[e]=0;net.pstart[e]=pi;net.pcount[e]=p.length;net.connector[e]=1;
  net.nodes.set(last,n*3);
  for(const q of p){net.pts.set(q,pi*3);if(net.ground)net.ground[pi]=q[1];pi++;}
 }
 net.nEdges=old+links.length;net.reindex();net.lookups();
}
function turningRadius(I,sites,p,beach){
 for(const radius of beach?[8,6.5]:[6.5]){
  let clear=true;
  for(let k=0;k<16;k++){
   const a=k*Math.PI/8,x=p[0]+Math.cos(a)*(radius+1),z=p[2]+Math.sin(a)*(radius+1);
   if(mapped(I,x,z)||sites.some(s=>atSite(s,x,z,1))){clear=false;break;}
   const q=I.sampleCoast(x,z);
   if(q.y<I.seaY+1.4||q.riverCh>.12||Math.abs(q.y-p[1])>2.4){clear=false;break;}
  }
  if(clear)return radius;
 }
 return 0;
}
export function connectCoast(net,I,sites,beaches){
 const roads=new CoastRoadIndex(),nodes=entries(net,I),links=[];
 const add=(a,p,name,walk=false)=>{
  const n=net.nNodes+links.length,width=walk?2.1:ROAD;
  links.push({from:a.n,n,p,width,name,walk});roads.add(p,width,walk);
  const q=p.at(-1),prev=p.at(-2),l=dist(q,prev)||1;
  const b={n,p:q,dx:(q[0]-prev[0])/l,dz:(q[2]-prev[2])/l,generated:true};
  if(!walk)nodes.push(b);return b;
 };
 const goals=sites.map(s=>({id:s.id,name:s.street,site:s,x:s.cx-s.ay[0]*(s.D/2+15),z:s.cz-s.ay[1]*(s.D/2+15)})).concat(beaches.map(b=>({...b,beach:true})));
 const pending=goals.slice();
 for(let gi=0;gi<pending.length;gi++){
  const goal=pending[gi];
  const bound=I.sampleBoundary(goal.x,goal.z),opts=[];
  const setbacks=goal.beach?[34,62,96,135,180,230]:[0,12,24];
  const offsets=gi<goals.length?[0]:goal.beach?[0,-32,32,-64,64]:[0,-12,12];
  for(const offset of offsets)for(const back of setbacks){
   const x=goal.x-bound.nx*back-bound.nz*offset,z=goal.z-bound.nz*back+bound.nx*offset;if(mapped(I,x,z))continue;
   const s=I.sampleCoast(x,z);if(s.y<I.seaY+2||s.lc===4||s.riverCh>.1)continue;
   const g=[x,s.y,z];
   opts.push({g,turnRadius:turningRadius(I,sites,g,goal.beach)});
  }
  let best=null;
  for(const {g,turnRadius} of opts){
   const cand=nodes.filter(a=>dist(a.p,g)<(gi<goals.length?1350:3000)&&dist(a.p,g)>12).sort((a,b)=>dist(a.p,g)-dist(b.p,g)).slice(0,28);
   for(const a of cand){
    if(gi<goals.length&&!a.generated&&((g[0]-a.p[0])*a.dx+(g[2]-a.p[2])*a.dz)<-12)continue;
    for(const side of [0,25,-25,45,-45,95,-95,155,-155,230,-230]){
     const q=validateCurve(I,sites,roads,a,g,side);if(!q)continue;const cost=q.cost+Math.hypot(g[0]-goal.x,g[2]-goal.z)*2.5;
     if(!best||(turnRadius>0&&!best.turnRadius)||((turnRadius>0)===!!best.turnRadius&&cost<best.cost))best={...q,a,cost,turnRadius};
     if(side===0)break;
    }
   }
  }
  if(!best&&gi>=goals.length){
   for(const {g,turnRadius} of opts){
    const candidates=nodes.filter(a=>dist(a.p,g)<3200).sort((a,b)=>dist(a.p,g)-dist(b.p,g)).slice(0,3);
    for(const a of candidates){const route=shelfRoute(I,sites,roads,a,g);if(route){best={...route,a,turnRadius};break;}}
    if(best)break;
   }
  }
  if(!best&&gi<goals.length){pending.push(goal);continue;}
  if(!best){
   const nearest=nodes.slice().sort((a,b)=>dist(a.p,[goal.x,0,goal.z])-dist(b.p,[goal.x,0,goal.z])).slice(0,3);
   roads.report.push({id:goal.id,name:goal.name,connected:false,reason:'no safe road corridor',
    approaches:nearest.map(a=>[...a.p,a.dx,a.dz].map(v=>Math.round(v*100)/100))});
   continue;
  }
  const b=add(best.a,best.p,goal.name);
  let access=false;
  if(goal.beach){
   const q=I.sampleCoast(goal.x,goal.z),g=[goal.x,q.y,goal.z];
   // Pedestrians can leave either pavement. A vehicle's final heading need not
   // point down the beach path, particularly where the road follows a cliff.
   const L=dist(b.p,g)||1,dx=(g[0]-b.p[0])/L,dz=(g[2]-b.p[2])/L;
   for(const heading of [[dx,dz],[-dz,dx],[dz,-dx],[b.dx,b.dz]]){
    const start={...b,dx:heading[0],dz:heading[1]};
    for(const side of [0,30,-30,65,-65,110,-110,165,-165]){
     const path=validateCurve(I,sites,roads,start,g,side,true);
     if(path){add(b,path.p,goal.name+' beach access',true);access=true;break;}
    }
    if(access)break;
   }
  }
  // A road ending at the seafront has a proper turning head, only when its whole footprint is dry and clear.
  const turnOK=best.turnRadius>0;
  if(turnOK)roads.addTurn(b.p,b.dx,b.dz,best.turnRadius);
  roads.report.push({id:goal.id,name:goal.name,connected:true,turnaround:turnOK,walkAccess:goal.beach?access:null,node:b.n,length:Math.round(best.p.slice(1).reduce((l,p,i)=>l+dist(best.p[i],p),0))});
 }
 append(net,links);I.coastRoads=roads;net.coastAccess=roads.report;return roads;
}
function mesh(){return {position:[],normal:[],uv:[],extra:[]};}
function quad(o,a,b,c,d,type){
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;
 for(const p of (ny>=0?[a,b,c,a,c,d]:[a,c,b,a,d,c])){o.position.push(...p);o.normal.push(nx/l*Math.sign(ny||1),Math.abs(ny)/l,nz/l*Math.sign(ny||1));o.uv.push(p[0]*.2,p[2]*.2);o.extra.push(type);}
}
function merge(old,o){if(!o.position.length)return old;const out={count:(old?.count||0)+o.position.length/3};for(const k of ['position','normal','uv','extra']){const a=old?.[k]||[],b=new Float32Array(a.length+o[k].length);b.set(a);b.set(o[k],a.length);out[k]=b;}return out;}
export function dressCoastTile(d,roads){
 if(!roads?.tiles.has(d.key)&&!roads?.cells.has(Math.floor(d.ox/32)+','+Math.floor(d.oz/32))){
  let hit=false;for(let i=0;i<8&&!hit;i++)for(let j=0;j<8;j++)if(roads?.cells.has((d.ox/32+i)+','+(d.oz/32+j))||roads?.turnCells.has((d.ox/32+i)+','+(d.oz/32+j))){hit=true;break;}if(!hit)return d;
 }
 const H=d.heights,T=d.terrain,ox=d.ox,oz=d.oz;
 for(let j=0;j<65;j++)for(let i=0;i<65;i++){const k=j*65+i;H[k]=roads.grade(ox+i*4,oz+j*4,H[k]);}
 for(let i=0;i<T.position.length;i+=3){
  const x=T.position[i],z=T.position[i+2],ix=Math.round(x/4),iz=Math.round(z/4);if(ix<0||iz<0||ix>64||iz>64)continue;
  const k=iz*65+ix;T.position[i+1]=H[k];const a=Math.max(0,ix-1),b=Math.min(64,ix+1),c=Math.max(0,iz-1),e=Math.min(64,iz+1),dx=(H[iz*65+b]-H[iz*65+a])/((b-a)*4),dz=(H[e*65+ix]-H[c*65+ix])/((e-c)*4),l=Math.hypot(dx,1,dz);T.normal.set([-dx/l,1/l,-dz/l],i);
 }
 for(let j=0;j<128;j++)for(let i=0;i<128;i++){const q=roads.nearest(ox+i*2+1,oz+j*2+1,9);const u=roads.turnAt(ox+i*2+1,oz+j*2+1);if(u&&u.d<u.t.r)d.lc[j*128+i]=1;else if(q&&q.d<q.s.width/2+q.s.side)d.lc[j*128+i]=q.s.walk?10:q.d<q.s.width/2?1:2;}
 if(d.trees){
  const hGraded=(x,z)=>{const gx=Math.max(0,Math.min(63.999,x/4)),gz=Math.max(0,Math.min(63.999,z/4)),i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j,a=H[j*65+i],b=H[j*65+i+1],c=H[(j+1)*65+i],e=H[(j+1)*65+i+1];return u>=v?a+u*(b-a)+v*(e-b):a+v*(c-a)+u*(e-c);};
  const out=[];
  for(let i=0;i<d.trees.length;i+=4){
   const tx=d.trees[i],tz=d.trees[i+2];
   if(roads.clear(ox+tx,oz+tz,3.8))continue;
   out.push(tx,hGraded(tx,tz),tz,d.trees[i+3]);
  }
  d.trees=new Float32Array(out);
 }
 const ground=mesh(),mark=mesh();
 for(const s of roads.tiles.get(d.key)||[]){
  const pt=(p,n,w,lift)=>[p[0]+n[0]*w-ox,p[1]+lift,p[2]+n[1]*w-oz],strip=(o,w1,w2,lift,type)=>quad(o,pt(s.a,s.na,w1,lift),pt(s.b,s.nb,w1,lift),pt(s.b,s.nb,w2,lift),pt(s.a,s.na,w2,lift),type);
  const h=s.width/2;strip(ground,-h,h,.075,s.walk?3:0);
  if(!s.walk){
   strip(ground,-h-PAVE,-h,.16,1);strip(ground,h,h+PAVE,.16,1);
   if(!d.lod){
    // UK broken white centre line (3 m paint, 6 m gap), no paint across turning heads.
    const limit=Math.min(s.s1,s.total-9),start=Math.max(6,s.s0),L=s.s1-s.s0;
    const at=(q,w)=>{const t=(q-s.s0)/Math.max(.001,L),p=s.a.map((v,i)=>v+(s.b[i]-v)*t),n=s.na.map((v,i)=>v+(s.nb[i]-v)*t);return pt(p,n,w,.089);};
    for(let q=Math.floor(start/9)*9;q<limit;q+=9){const a=Math.max(start,q),b=Math.min(limit,q+3);if(b-a>.08)quad(mark,at(a,-.06),at(b,-.06),at(b,.06),at(a,.06),0);}
   }
  }
 }
 // Turnaround geometry shares the graded level; never block a junction with a ring of kerbs.
 for(const t of roads.turns){
  if(Math.floor(t.p[0]/256)+'_'+Math.floor(t.p[2]/256)!==d.key)continue;
  const at=(a,r,y)=>[t.p[0]-ox+Math.cos(a)*r,t.p[1]+y,t.p[2]-oz+Math.sin(a)*r];
  for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12,centre=at(0,0,.08),p=at(a,t.r,.08),q=at(b,t.r,.08);
   // Slightly above asphalt where the road meets the turning head.
   quad(ground,centre,p,q,centre,0);
  }
 }
 d.ground=merge(d.ground,ground);if(!d.lod)d.markings=merge(d.markings,mark);return d;
}
