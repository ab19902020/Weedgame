// Sweep distinct road sectors using only the last confirmed direction of travel.
function sector81(w,unit,first){
 const j=Math.max(0,w.units.indexOf(unit))
 const old=w.lastMotion81,dir=old?old.h:0
 const sweep=unit.law.sweep81=(first?0:(unit.law.sweep81||0)+1)
 if(first&&!j)return [dir,0]
 const angle=dir+[0,.06,-.62,.62,-1.37,1.37,Math.PI,-2.3,2.3][j%9]+sweep*1.94
 const ring=[.25,.73,.51,.51,.66,.66,.33,.84,.84][j%9]
 return [angle,w.searchR()*(first?ring:.22+.68*((j*3+sweep)%9)/8)]
}
function wave81(W,T){
 if(W.level!==5||W.phase!=="active"||!W.seen||!T.car||T.sp<6||W.contained)return
 const c=Math.cos(T.h),s=Math.sin(T.h)
 let rear=0,lanes=0
 for(const u of W.units){
  const l=u.law
  if(!l||l.fixed||u.dead)continue
  if(l.mode==="road"){
   l.role=(rear++%3===0)?"converge":"intercept"
   continue
  }
  if(l.mode!=="drive"||l.role!=="second")continue
  const dx=u.x-T.x,dz=u.z-T.z,f=dx*c+dz*s,b=dz*c-dx*s
  // Use units already level with the suspect to close lanes, never send the entire group across.
  if(!W.push61&&lanes<1&&W.straight>1&&T.sp<33&&f> -16&&f<5&&Math.abs(b)>1.3&&Math.abs(b)<6&&Math.cos(u.heading-T.h)>.83){
   l.role=b>0?"right":"left";lanes++;continue
  }
  l.gap61=rear*4.8;l.off=(rear++%2?1:-1)*(W.bend61>.25?.45:1.65)
 }
}
