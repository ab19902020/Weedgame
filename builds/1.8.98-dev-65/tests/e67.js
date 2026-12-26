const A=AR,Q=A.CL||[['officer pistol R',1,-.1,-.5,.05,34],['officer pistol front',1,-.5,-.15,.05,34],['officer pistol L',1,-.1,.5,.05,34],['officer pistol above',1,.05,-.2,.5,34],['officer carbine R',0,-.05,-.5,.0,40],['officer carbine L',0,-.35,.6,-.05,46]];
for(const [n,i,dx,dz,dy,f] of Q){const a=A.P[i].arm66,g=a.g;await A.pic(n,[g.x+dx,g.y+dy,g.z+dz],[g.x-(a.long?.12:0),g.y,g.z],f)}
return A.err.slice(0,3).join('|')
