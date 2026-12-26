// the big roads of each city: name, class, length, a point on it
const g=GC,n=g.net,B={london:[-9000,-13500,6500,-5500],manchester:[-7000,-18500,3500,-12000],liverpool:[-13500,-15500,-7500,-8000],bristol:[-16500,-9000,-8500,-1500],berks:[-9000,-3500,9000,4500]},out={};
for(const [c,b] of Object.entries(B)){const M=new Map();for(let e=0;e<n.pstart.length;e++){if(n.dead?.[e]||!(n.flags[e]&16)||!(/primary|secondary|trunk|tertiary/.test(n.clsName(e))))continue;const a=(n.pstart[e]+(n.pcount[e]>>1))*3,x=n.pts[a],z=n.pts[a+2];if(x<b[0]||x>b[2]||z<b[1]||z>b[3])continue;const nm=n.roadName(e);if(!nm)continue;let q=M.get(nm);q||M.set(nm,q={L:0,P:[],w:0});q.L+=n.len[e];q.w=Math.max(q.w,n.width[e]||0);q.P.push([Math.round(x),Math.round(z)])}
out[c]=[...M].sort((a,b)=>b[1].L-a[1].L).slice(0,26).map(([k,q])=>{const P=q.P.sort((a,b)=>a[0]+a[1]*.6-b[0]-b[1]*.6);return `${k} ${Math.round(q.L)} w${q.w.toFixed(0)} ${P[0]} | ${P[P.length>>1]} | ${P[P.length-1]}`})}
return out
