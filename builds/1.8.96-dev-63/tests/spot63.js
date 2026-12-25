// SPOT(name regex, near x,z, radius, opts) -> best standing spots with a wall at the back
window.SP63={go:async(x,z)=>{const g=GC,m=g.brothers.me;m.vehicle=null;g.teleport(x,z,0);const T=performance.now();let q=0;while(performance.now()-T<14000){for(let i=0;i<2;i++)MY(1/30,false);await PF.wait(15);if(!g._needGround&&!g.tiles.pending.size){if(++q>6)break}else q=0}return g.tiles.pending.size},
find(re,x0,z0,R,o={}){const g=GC,n=g.net,T=g.tiles,out=[];const st=n.pts.length>=(n.pstart[n.nEdges-1]+n.pcount[n.nEdges-1])*3?3:2;
 const segs=[];for(let e=0;e<n.nEdges;e++){if(n.dead?.[e])continue;const a=n.pstart[e],c=n.pcount[e];for(let i=0;i<c-1;i++){const p=(a+i)*st,q=p+st,X=n.pts[p],Z=n.pts[p+st-1],U=n.pts[q],W=n.pts[q+st-1];if(Math.min(Math.abs(X-x0),Math.abs(U-x0))>R+60||Math.min(Math.abs(Z-z0),Math.abs(W-z0))>R+60)continue;segs.push([e,X,Z,U,W,n.width[e]||3,/foot|path|steps|pedes|cycle/.test(n.clsName(e))])}}
 const inside=(x,z)=>!!T.insideBuilding(x,z);
 const wall=(x,z,r,y)=>{let b=null;T.buildingsNear(x,z,r,(P,s,c,top,base)=>{if(top<=-9e3)return;for(let i=0,j=c-1;i<c;j=i++){if(c===2&&i===0)continue;const ax=P[(s+j)*2],az=P[(s+j)*2+1],bx=P[(s+i)*2],bz=P[(s+i)*2+1],dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1e-6,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/L)),px=ax+dx*t,pz=az+dz*t,d=Math.hypot(x-px,z-pz);if(!b||d<b.d)b={d,px,pz,h:top-y,L:Math.sqrt(L),t}}});return b};
 const free=(x,z,r,y)=>{if(inside(x,z))return false;const w=wall(x,z,r+1,y);if(w&&w.d<r)return false;const a=[];g.breakables?.gather(x,z,y,r+.6,a);if(a.length)return false;const wl=T.waterLevel?.(x,z);if(wl!=null&&wl>y-.05)return false;return true};
 for(const s of segs){const e=s[0],nm=n.names[n.name[e]]||'';if(!re.test(nm)||(o.cls&&!o.cls.test(n.clsName(e))))continue;const L=Math.hypot(s[3]-s[1],s[4]-s[2]);if(L<1)continue;const ux=(s[3]-s[1])/L,uz=(s[4]-s[2])/L;for(let t=1;t<L;t+=2){const cx=s[1]+ux*t,cz=s[2]+uz*t;if(Math.hypot(cx-x0,cz-z0)>R)continue;for(const sd of[1,-1])for(let off=s[5]/2+(o.in??.4);off<(o.off||12);off+=.35){const x=cx-uz*off*sd,z=cz+ux*off*sd;if(inside(x,z))break;const y=T.ground(x,z);if(y==null)continue;const w=wall(x,z,1.4,y);if(!w||w.d<.5||w.d>.78||w.h<2.4||w.L<2.5||w.t<.12||w.t>.88)continue;
  const ox=(x-w.px)/w.d,oz=(z-w.pz)/w.d,tx=-oz,tz=ox;let ok=true;for(const q of[-1,1]){const yy=T.ground(x+tx*q*.8,z+tz*q*.8);if(yy==null||Math.abs(yy-y)>.1)ok=false}
  // the way to the street
  for(let k=.2;k<1&&ok;k+=.2)if(inside(x+(cx-x)*k,z+(cz-z)*k))ok=false;
  for(let k=.6;k<=2.4&&ok;k+=.6)if(!free(x+ox*k,z+oz*k,.35,y))ok=false;
  if(!ok)continue;let rd=99;for(const v of segs){const dx=v[3]-v[1],dz=v[4]-v[2],q=Math.max(0,Math.min(1,((x-v[1])*dx+(z-v[2])*dz)/(dx*dx+dz*dz||1e-6))),d=Math.hypot(x-v[1]-dx*q,z-v[2]-dz*q)-v[5]/2;if(v[6]?d<-.2:d<rd)rd=v[6]?Math.min(rd,d+1):d}
  if(rd<(o.rd??.5))continue;
  let side=0;for(const q of[1,-1]){const bx=x+tx*q*1.5,bz=z+tz*q*1.5,yy=T.ground(bx,bz),wb=yy!=null&&wall(bx,bz,1.6,yy);if(yy!=null&&Math.abs(yy-y)<.1&&free(bx,bz,.42,y)&&wb&&wb.d<1){side=q;break}}
  if(!side)continue;let door=99;for(const q of g.interiors.sites||[])door=Math.min(door,Math.hypot(q.dx-x,q.dz-z));if(door<3.6)continue;
  let enc=0;for(let a=0;a<16;a++){for(let k=1.5;k<14;k+=1)if(inside(x+Math.cos(a*Math.PI/8)*k,z+Math.sin(a*Math.PI/8)*k)){enc++;break}}
  const lc=T.landcover(x,z);out.push({x:+x.toFixed(2),z:+z.toFixed(2),y:+y.toFixed(2),h:+Math.atan2(oz,ox).toFixed(3),side,rd:+rd.toFixed(1),enc,door:+door.toFixed(0),wh:+w.h.toFixed(1),lc,st:nm+'|'+n.clsName(e),sc:enc*(o.enc??1)+Math.min(3,rd)+(lc===10||lc===7||lc===11?-6:0)})}}}
 out.sort((a,b)=>b.sc-a.sc);const r=[];for(const p of out){if(r.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>9))r.push(p);if(r.length>=(o.n||5))break}return[out.length,r]}};return 'ok'
