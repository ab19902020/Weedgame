// 1.8.87 room light. Every interior vertex stores how much of its room's windows and lamps it can see,
// so one house is right by day, at dusk and at night without rebuilding or lighting it per frame.
const day54=Bt(1),amb54=Bt(.66),lamp54=Bt(.16),sunOn54=Bt(1);
function lit54(m,map){
 const l=Te('lit54','vec4'),tone=Bt(m.color),up=yt(Ie(qe.sub(de)).y,0),fres=Le(z(1).sub(up),4).mul(l.w).mul(.42);
 const light=H(1.02,.995,.955).mul(amb54).mul(z(1).sub(l.z)).add(H(.95,1,1.05).mul(l.x.mul(2).mul(day54))).add(H(1.1,.95,.74).mul(l.y.mul(2).mul(lamp54))).add(l.z);
 const base=map?pe(map,re()).rgb.mul(tone):tone;
 m.colorNode=Q(base.mul(light),H(.93,.95,.98).mul(light),fres);return m
}
function skyIn54(n){ // n: 0 night .. 1 day
 const c=Math.min(1,Z.cover?.value??0),d=Math.max(0,Math.min(1,n));day54.value=d*(1-.3*c);amb54.value=.28+.39*d*(1-.1*c);lamp54.value=.95-.77*d*(1-.45*c);
 const y=Z.sunTrue?.value.y??0;sunOn54.value=Math.max(0,Math.min(1,(y-.03)*9))*Math.max(0,1-c*1.25)
}
const STRIP54=new Set(['warehouse','office','shop','unit','food','stock','mall','church']);
function roomLit54(plan,lv,r){
 if(r.lit54)return r.lit54;const wins=[];
 for(const w of lv.walls){if(!w.outer||w.rooms[0]!==r&&(!r.group||w.rooms[0].group!==r.group))continue;const s=w.sides[0];
  for(const o of w.open){if(o.kind!=='window'&&o.kind!=='shopfront'||o.cover)continue;const m=(o.a+o.b)/2,top=o.top,bot=o.bot;
   wins.push({x:w.o==='h'?m:w.c,y:w.o==='h'?w.c:m,h:lv.h+(top+bot)/2,nx:w.o==='h'?0:s,ny:w.o==='h'?s:0,area:(o.b-o.a)*(top-bot)*(o.frosted?.6:1)})}}
 const strip=STRIP54.has(r.kind)||plan.style.bank||plan.style.church||plan.style.pub||r.grow,spots=!strip&&spots54(r,lv.ceil);
 const lamp=strip||plan.style.trap&&false?null:spots?{x:(r.x0+r.x1)/2,y:(r.y0+r.y1)/2,h:lv.h+lv.ceil+.5,k:2.3,soft:.16}:{x:(r.x0+r.x1)/2,y:(r.y0+r.y1)/2,h:lv.h+lv.ceil-.66,k:1.85,soft:.42};
 return r.lit54={wins,lamp,steady:strip?.84:0}
}
function seen54(L,n,p,out){
 if(!L){out[0]=0;out[1]=0;out[2]=1;return out}
 let E=0;for(const w of L.wins){const dx=w.x-p[0],dy=w.h-p[1],dz=w.y-p[2],d2=dx*dx+dy*dy+dz*dz+.05,d=Math.sqrt(d2),
   a=Math.max(0,(n[0]*dx+n[1]*dy+n[2]*dz)/d*.9+.1),b=Math.max(0,-(w.nx*dx+w.ny*dz)/d);E+=a*b*w.area/(Math.PI*d2+w.area)}
 E*=9;out[0]=Math.min(1.9,E/(1+.42*E))*(L.steady?.35:1);
 if(L.lamp){const q=L.lamp,dx=q.x-p[0],dy=q.h-p[1],dz=q.y-p[2],d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)||1,a=Math.max(0,(n[0]*dx+n[1]*dy+n[2]*dz)/d);out[1]=Math.min(1.5,(.3+.7*a)*q.k/(1+d2*q.soft))}
 else out[1]=0;
 out[2]=L.steady;return out
}
// Sunlight through the glass: patches on the floor and walls that follow the real sun, and the
// window's own soft reflection in hard floors. Two small meshes for a whole house.
let sunMat54,glossMat54;
function sunMats54(){
 if(sunMat54)return[sunMat54,glossMat54];
 const w=Te('w54','vec4'),q=Te('q54','vec4'),t=Te('t54','vec4'),c=Te('c54','vec4'),ax=Te('ax54','vec4');
 const loc=v=>H(v.x.mul(ax.x).add(v.z.mul(ax.y)),v.y,v.x.mul(ax.z).add(v.z.mul(ax.w)));
 const along=v=>Q(v.x,v.z,q.x),out=v=>Q(v.z,v.x,q.x).mul(q.z);
 const S=loc(Z.sunTrue);
 const edge=(v,a,b,s)=>K(a.sub(s),a.add(s),v).mul(z(1).sub(K(b.sub(s),b.add(s),v)));
 {
  const cr=Te('position','vec3'),A=Q(w.x.sub(.05),w.y.add(.05),cr.x),Y=Q(w.z.sub(.05),w.w.add(.05),cr.y),N=q.y.mul(q.z);
  const W=Q(H(A,Y,N),H(N,Y,A),q.x); // corner of the glass, N already carries its sign
  const so=out(S),lit=V(.03,so).mul(V(.03,S.y));
  const tf=W.y.sub(t.y).div(yt(S.y,.03)),tz=W.z.sub(t.y).div(ge(Rt(S.z).lessThan(.02),z(.02),S.z)),tx=W.x.sub(t.y).div(ge(Rt(S.x).lessThan(.02),z(.02),S.x));
  const d=ge(t.x.lessThan(.5),tf,ge(t.x.lessThan(1.5),tz,tx)),good=lit.mul(V(.0,d)).mul(ge(t.x.lessThan(.5),z(1),V(.03,ge(t.x.lessThan(1.5),S.z,S.x).mul(t.z))));
  const m=sunMat54=new Qt({transparent:true,depthWrite:false,side:Ot});
  const P=W.sub(S.mul(Ve(yt(d,0),30)));m.positionNode=ge(good.greaterThan(.5),P,W);
  const p=ws,so2=yt(out(S),.03),g=q.y.sub(out(p).mul(1)).div(so2),h=p.add(S.mul(g)),i=p.add(S.mul(yt(g.sub(z(.24).div(so2)),0)));
  const s=z(.012).add(Ve(g,9).mul(.011)),bar=z(1).sub(edge(along(h),w.x.add(w.y).mul(.5).sub(.026),w.x.add(w.y).mul(.5).add(.026),s.mul(.7)).mul(V(1,w.y.sub(w.x))).mul(.8)),
   tr=z(1).sub(edge(h.y,Q(w.z,w.w,.72).sub(.024),Q(w.z,w.w,.72).add(.024),s.mul(.7)).mul(.8));
  const win=edge(along(h),w.x.add(.05),w.y.sub(.05),s).mul(edge(h.y,w.z.add(.05),w.w.sub(.05),s)).mul(edge(along(i),w.x,w.y,s)).mul(edge(i.y,w.z,w.w,s)).mul(bar).mul(tr);
  const u=ge(t.x.lessThan(.5),p.x,ge(t.x.lessThan(1.5),p.x,p.z)),v=ge(t.x.lessThan(.5),p.z,p.y),box=V(c.x,u).mul(V(u,c.y)).mul(V(c.z,v)).mul(V(v,c.w));
  const ndl=ge(t.x.lessThan(.5),S.y,Rt(ge(t.x.lessThan(1.5),S.z,S.x)));
  const e=win.mul(box).mul(V(.03,out(S))).mul(sunOn54).mul(z(.3).add(ndl.mul(.9)));
  m.colorNode=ke(H(1.12,.94,.68).mul(e),1);m.blending=Vh;m.blendSrc=208;m.blendDst=201;m.maskNode=e.greaterThan(.004)
 }
 {
  const m=glossMat54=new Qt({transparent:true,depthWrite:false,blending:ts});
  const V3=de.sub(qe),d=loc(V3),r=H(d.x,d.y.negate(),d.z),ro=yt(out(r),.0001),g=q.y.sub(out(ws)).div(ro),h=ws.add(r.mul(g)),L=fe(d),dist=g.mul(L);
  const s=z(.03).add(Ve(dist,8).mul(.035)),k=edge(along(h),w.x,w.y,s).mul(edge(h.y,w.z,w.w,s.mul(2.2))),f=z(.05).add(Le(z(1).sub(Rt(d.y).div(L)),4).mul(.85));
  const e=k.mul(f).mul(V(.0002,out(r))).mul(day54).mul(t.w);
  m.colorNode=ke(H(.86,.95,1.05).mul(e),1);m.maskNode=e.greaterThan(.004)
 }
 return[sunMat54,glossMat54]
}
function sunRoom54(plan,root){
 const site=plan.site;if(!site?.ax||plan.style.church)return;
 const mk=()=>({p:[],w:[],q:[],t:[],c:[]}),sun=mk(),gl=mk();let n=0;
 const put=(b,pts,w,q,t,c)=>{for(const i of[0,1,2,0,2,3]){b.p.push(...pts[i]);b.w.push(...w);b.q.push(...q);b.t.push(...t);b.c.push(...c)}};
 const unit=[[0,0,0],[1,0,0],[1,1,0],[0,1,0]];
 for(const lv of plan.levels)for(const wall of lv.walls){if(!wall.outer)continue;const r=wall.rooms[0],hor=wall.o==='h',s=-wall.sides[0]; // s: which way is outside
  for(const o of wall.open){if(o.kind!=='window'&&o.kind!=='shopfront'||o.cover||o.frosted||++n>40)continue;
   const w=[o.a,o.b,lv.h+o.bot,lv.h+o.top],q=[hor?0:1,wall.c*s+.24,s,0];
   const rooms=r.group?lv.rooms.filter(x=>x.group===r.group):[r],y0=lv.h+.016,y1=lv.h+lv.ceil;
   for(const x of rooms){const hard=/wood|tile|marble/.test(x.floor?.[0]);
    put(sun,unit,w,q,[0,y0,1,0],[x.x0,x.x1,x.y0,x.y1]);
    if(hard&&(hor?Math.abs((s>0?x.y1:x.y0)-wall.c)<3:Math.abs((s>0?x.x1:x.x0)-wall.c)<3)){
     const m=(o.a+o.b)/2,hw=(o.b-o.a)/2+1.5,far=wall.c-s*5.2;let X=hor?[m-hw,m+hw]:[Math.min(wall.c,far),Math.max(wall.c,far)],Y=hor?[Math.min(wall.c,far),Math.max(wall.c,far)]:[m-hw,m+hw];
     X=[Math.max(x.x0,X[0]),Math.min(x.x1,X[1])];Y=[Math.max(x.y0,Y[0]),Math.min(x.y1,Y[1])];
     if(X[1]>X[0]&&Y[1]>Y[0]){const y=lv.h+.014;put(gl,[[X[0],y,Y[0]],[X[0],y,Y[1]],[X[1],y,Y[1]],[X[1],y,Y[0]]],w,q,[0,y,1,x.floor[0]==='wood'?.62:1],[0,0,0,0])}}}
   for(const k of lv.walls){if(k===wall)continue;k.rooms.forEach((x,i)=>{if(!rooms.includes(x))return;const sd=k.sides[i],K=k.c+sd*((k.outer?0:.05)+.007),t=[k.o==='h'?1:2,K,sd,0];
    let A=k.a;for(const g of[...k.open,{a:k.b,b:k.b}]){if(g.a-A>.25)put(sun,unit,w,q,t,[A,g.a,y0,y1]);A=g.b}})}
  }}
 const[ms,mg]=sunMats54(),ax=[site.ax[0],site.ax[1],site.ay[0],site.ay[1]];
 for(const[b,m,o]of[[sun,ms,3],[gl,mg,2]]){if(!b.p.length)continue;const g=new Zt,c=b.p.length/3,A=new Float32Array(c*4);for(let i=0;i<c;i++)A.set(ax,i*4);
  g.setAttribute('position',new Pt(b.p,3));for(const[k,v]of[['w54',b.w],['q54',b.q],['t54',b.t],['c54',b.c],['ax54',A]])g.setAttribute(k,new Pt(v,4));
  const e=new at(g,m);e.frustumCulled=false;e.castShadow=e.receiveShadow=false;e.renderOrder=o;e.name=o===3?'sun54':'gloss54';root.add(e)}
}
