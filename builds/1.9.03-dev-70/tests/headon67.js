// metres of each street route where the race runs both ways within 16 m of itself
const R=GC.racing,out=[];for(const V of R.all().filter(v=>v.id?.startsWith?.('st-'))){const n=V.n,h=i=>{const a=(i+n)%n,b=(a+1)%n;return Math.atan2(V.Z[b]-V.Z[a],V.X[b]-V.X[a])};let m=0,at=[];
 for(let i=0;i<n-1;i+=2){let hit=0;for(let k=0;k<n-1;k+=2){if(Math.abs(i-k)<12)continue;if(V.loop&&n-Math.abs(i-k)<12)continue;if(Math.hypot(V.X[i]-V.X[k],V.Z[i]-V.Z[k])<16&&Math.cos(h(i)-h(k))<-.6&&Math.abs(V.Y[i]-V.Y[k])<3){hit=1;break}}if(hit){m+=2;at.push(i)}}
 const seg=[];for(const i of at){const l=seg[seg.length-1];l&&i-l[1]<=6?l[1]=i:seg.push([i,i])}out.push(V.id+' '+Math.round(m*V.total/n)+' m of '+(V.total|0)+' '+JSON.stringify(seg.filter(s=>s[1]-s[0]>4)).slice(0,160))}return out
