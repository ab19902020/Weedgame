const U=__ev('Uu'),net=GC.net,out=[];
for(const [k,loop,wp] of T){const r=U(net,wp,{loop:!!loop,laps:2,name:k,id:k});if(r.error){out.push(k+' '+r.error);continue}const L=r.venue.line,n=L.length,h=i=>{const a=L[(i+n)%n],b=L[(i+1+n)%n];return Math.atan2(b[1]-a[1],b[0]-a[0])},bad=[];
 const st=Math.hypot(L[1][0]-L[0][0],L[1][1]-L[0][1])||4,w=Math.max(2,Math.round(27/st));for(let i=0;i<(loop?n:n-w);i++){let d=h(i+w)-h(i);d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>2.35&&(!bad.length||i-bad[bad.length-1][0]>w))bad.push([i,(d*57.3)|0,L[i][0]|0,L[i][1]|0])}
 out.push(k+' '+Math.round(r.venue.length)+' m loop '+r.venue.loop+' hw '+Math.min(...L.map(p=>p[3])).toFixed(1)+' uturn '+JSON.stringify(bad)+' '+r.venue.roads.slice(0,7).join(', '))}
return out
