const R=GC.racing,out=[];for(const V of R.all().filter(v=>v.id?.startsWith?.('st-'))){const n=V.n,bad=[],h=i=>{const a=(i+n)%n,b=(a+1)%n;return Math.atan2(V.Z[b]-V.Z[a],V.X[b]-V.X[a])};
 for(let i=0;i<(V.loop?n:n-8);i++){let d=h(i+7)-h(i);d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>2.35&&(!bad.length||i-bad[bad.length-1][0]>10))bad.push([i,(d*57.3)|0,V.X[i]|0,V.Z[i]|0])}
 let ov=0;for(let i=0;i<n;i+=3)for(let k=i+20;k<n;k+=3){if(V.loop&&i+n-k<20)continue;if(Math.hypot(V.X[i]-V.X[k],V.Z[i]-V.Z[k])<3&&Math.abs((V.Y?.[i]||0)-(V.Y?.[k]||0))<2)ov++}
 out.push(V.id+' uturns '+JSON.stringify(bad)+' overlap '+ov)}return out
