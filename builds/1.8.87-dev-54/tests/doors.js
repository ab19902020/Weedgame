// for every building near the player that can be entered: where the wall's own door is, where the game hangs the entrance, and how many doors show
window.doorCensus=async()=>{
 const xtt=__ev('xtt'),I=GC.interiors||__ev('P').interiors,out={sites:0,ok:0,off:[],none:[],multi:[],byKind:{}},T=GC.tiles.tiles
 // wall doors from the building mesh (part code 22)
 for(const t of T.values()){const g=t.buildingGeo;if(!g||!t.col?.meta||t.lod)continue
  const P=g.attributes.position.array,B=g.attributes.bA.array,idx=g.index?.array,D=[]
  const seen=new Set();for(let k=0;k<(idx?idx.length:P.length/3);k+=3){const v=idx?idx[k]:k;const pc=Math.round(B[v*4+3])%32;if(pc!==22&&pc!==24)continue;let x=0,y=0,z=0;for(let j=0;j<3;j++){const w=idx?idx[k+j]:k+j;x+=P[w*3];y+=P[w*3+1];z+=P[w*3+2]}const key=Math.round(x)+','+Math.round(z);if(!seen.has(key)){seen.add(key);D.push([x/3+t.data.ox,z/3+t.data.oz,y/3])}}
  // merge the two triangles of a leaf
  const doors=[];for(const d of D){const q=doors.find(e=>Math.hypot(e[0]-d[0],e[1]-d[1])<1.3);q||doors.push(d)}
  const {col,P:pts,meta}=t.col
  for(let n=0;n<col.length/4&&n*9<meta.length;n++){const m=meta[n*9]|0,d=m&31;if(!(meta[n*9+8]>2))continue
   const s=xtt(t.key,n,pts,col[n*4],col[n*4+1],col[n*4+2],col[n*4+3],meta,d===1||d===2?I.auto?.neighbours?.(t,n)??0:0);if(!s)continue
   s.street='';s.district='';const byId=I.byId,keep=I.sites.length;I._registerSite(s);const r=I.sites.length>keep;if(r){I.sites.pop();byId.delete(s.id)}
   out.sites++;const K=out.byKind[s.kind]??={n:0,off:0,none:0};K.n++
   const near=doors.filter(e=>{let b=1e9;for(let i=0;i<col[n*4+1];i++){const a=(col[n*4]+i)*2,c=(col[n*4]+(i+1)%col[n*4+1])*2,ax=pts[a],az=pts[a+1],dx=pts[c]-ax,dz=pts[c+1]-az,u=Math.max(0,Math.min(1,((e[0]-ax)*dx+(e[1]-az)*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(ax+dx*u-e[0],az+dz*u-e[1]))}return b<.3&&Math.abs(e[2]-col[n*4+3])<4})
   if(!near.length){K.none++;out.none.push([s.kind,Math.round(s.dx),Math.round(s.dz)]);continue}
   const e=Math.min(...near.map(q=>Math.hypot(q[0]-s.wx,q[1]-s.wz)));if(near.length>1)out.multi.push([s.kind,near.length,Math.round(s.dx),Math.round(s.dz)])
   if(e>.75){K.off++;out.off.push([s.kind,+e.toFixed(2),Math.round(s.dx),Math.round(s.dz)])}else out.ok++
  }}
 out.hand=I.sites.filter(s=>!s.auto).length
 return out}
