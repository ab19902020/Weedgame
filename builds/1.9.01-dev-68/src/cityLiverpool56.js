// Liverpool's landmarks, each built on its real footprint (metres; y=0 is the building's ground floor).
const LM56={};
const ST56={port:'#cdc7b6',gran:'#bdb8ab',sand:'#a06352',buff:'#bfae8c',brick:'#8c4a38',dkbrick:'#6f3b30',copper:'#7fa595',slate:'#555b62',lead:'#80868a',bronze:'#4d4030',steel:'#b9c0c4',iron:'#2c3034',cream:'#dcd4c0',roof:'#74767a'};
function bird56(k,u,v,y,s,face=1){const c='#5f8f7c',q=(a,Y,b)=>k.P(u+a*s,y+Y*s,v+b*s*face);
 k.turn(u,v,[[.05*s,y],[.5*s,y+.25*s],[.62*s,y+.9*s],[.42*s,y+1.5*s],[.2*s,y+2*s],[.24*s,y+2.25*s],[.05*s,y+2.5*s]],8,{col:c});
 k.tri(q(-.06,2.3,.1),q(.06,2.3,.1),q(0,2.2,.75),[0,0],[.1,0],[0,.2],c,'plain');
 for(const d of[-1,1]){const A=q(.35*d,.75,0),B=q(.5*d,1.5,0),C=q(1.5*d,2.75,-.25),D=q(1.25*d,1.35,-.3),E=q(.7*d,.55,-.3);k.quad(A,D,C,B,0,0,.6,.6,c,'plain');k.tri(A,E,D,[0,0],[.3,0],[.3,.3],c,'plain')}
 k.tri(q(-.3,.3,-.3),q(.3,.3,-.3),q(0,.15,-1.2),[0,0],[.3,0],[.1,.4],c,'plain')}
function turret56(k,u,v,r,y0,y1,o,dcol,sp=1.1,n=8){k.turn(u,v,[[r,y0],[r,y1]],n,o);k.turn(u,v,[[r*1.16,y1-.1],[r*1.16,y1+.6],[r*.98,y1+.6]],n,{col:o.col});k.dome(u,v,r*.96,y1+.6,r*sp,n,{col:dcol},5);k.turn(u,v,[[r*.16,y1+r*sp],[r*.16,y1+r*sp+r*.5],[.03,y1+r*sp+r*1.15]],6,{col:dcol})}
function pinn56(k,u,v,w,y0,y1,col){k.box(u,v,w,w,y0,y0+(y1-y0)*.45,{col,open:1});k.box(u,v,w*1.25,w*1.25,y0+(y1-y0)*.43,y0+(y1-y0)*.48,{col});k.box(u,v,w,w,y0+(y1-y0)*.48,y1,{col},.04,.04)}
// the ring drawn in towards its middle and up: roofs that slope in from the walls, shallow domes
function skirt56(k,a,y0,b,y1,col,lay='slate'){for(let i=0;i<a.length;i++){const j=(i+1)%a.length,L=Math.hypot(a[j][0]-a[i][0],a[j][1]-a[i][1])/2,h=Math.hypot(y1-y0,b[i][0]-a[i][0],b[i][1]-a[i][1])/2;k.quad([a[i][0],y0,a[i][1]],[a[j][0],y0,a[j][1]],[b[j][0],y1,b[j][1]],[b[i][0],y1,b[i][1]],0,0,L,h,col,lay)}}
// is (x,z) inside the ring; the ring's outermost v (its front) for |u - u0| < h; a corner piece kept inside the real outline
const in56=(r,x,z)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const p=r[i],q=r[j];if((p[1]>z)!==(q[1]>z)&&x<(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0])c=!c}return c};
function front56(k,r,h,u0=0){let b=-1e9;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/1.5));for(let j=0;j<n;j++){const x=p[0]+(q[0]-p[0])*j/n-k.cx,z=p[1]+(q[1]-p[1])*j/n-k.cz;if(Math.abs(x*k.ca+z*k.sa-u0)<h)b=Math.max(b,z*k.ca-x*k.sa)}}return b}
function tuck56(k,r,u,v,ins){const[x,z]=k.at(u,v),m=mid56(r);let b=1e9,X=x,Z=z;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1))),a=p[0]+dx*t,c=p[1]+dz*t,d=Math.hypot(a-x,c-z);if(d<b){b=d;X=a;Z=c}}if(b>=ins&&in56(r,x,z))return[u,v];const l=Math.hypot(m[0]-X,m[1]-Z)||1,a=X+(m[0]-X)*ins/l-k.cx,c=Z+(m[1]-Z)*ins/l-k.cz;return[a*k.ca+c*k.sa,c*k.ca-a*k.sa]}
// the longest run of u over which the strip v0..v1 lies inside the ring
function run56(k,r,L,v0,v1){let b=[0,0],s=null;for(let u=-L/2;u<=L/2+1;u+=1.5){let ok=u<=L/2;for(let i=0;i<=6&&ok;i++){const[x,z]=k.at(u,v0+(v1-v0)*i/6);ok=in56(r,x,z)}if(ok)s??=u;else if(s!==null){if(u-1.5-s>b[1]-b[0])b=[s,u-1.5];s=null}}return b}
const mid56=r=>{let A=0,x=0,z=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],c=p[0]*q[1]-q[0]*p[1];A+=c;x+=(p[0]+q[0])*c;z+=(p[1]+q[1])*c}return Math.abs(A)<1e-6?r[0]:[x/3/A,z/3/A]};
const scale56=(r,s,c=mid56(r))=>r.map(p=>[c[0]+(p[0]-c[0])*s,c[1]+(p[1]-c[1])*s]);
function shell56(k,r,y,h,n,col,lay,e=1){let a=r,y0=y;for(let i=1;i<=n;i++){const t=i/n*Math.PI/2,b=scale56(r,Math.max(.02,Math.pow(Math.cos(t),e))),y1=y+h*Math.sin(t);skirt56(k,a,y0,b,y1,col,lay);a=b;y0=y1}}
// walls whose top follows fn(x,z)
function slope56(k,r,y0,fn,o,step=7){for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/step));for(let j=0;j<n;j++){const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],q=[a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n],h0=fn(p[0],p[1]),h1=fn(q[0],q[1]),f=o.flo||3.6,w=L/n/(o.bay||3.6);
 const A=[p[0],y0,p[1]],B=[q[0],y0,q[1]],C=[q[0],h1,q[1]],D=[p[0],h0,p[1]],u=j*w;k.tri(A,B,C,[u,0],[u+w,0],[u+w,(h1-y0)/f],o.col,o.sty||'plain');k.tri(A,C,D,[u,0],[u+w,(h1-y0)/f],[u,(h0-y0)/f],o.col,o.sty||'plain')}}}
function base56(k,o,h,col,lay='ashlar'){k.walls(o.r,o.lo,h,{sty:lay,col});k.band(o.r,h-.25,.3,.28,col)}

LM56.liver=(k,o)=>{const F=o.frame(-1,0),c=ST56.gran,{L,W}=F,r=o.r;k.fl=.32;base56(k,o,1.2,'#a29d90');
 k.walls(r,1.2,11.6,{sty:'arch',col:c,bay:5.4,flo:5.2});k.band(r,11.6,1,.9,c);k.walls(r,12.6,33,{sty:'triple',col:c,bay:4.7,flo:4.1});k.band(r,33,1.7,1.7,c);k.cap(r,34.7,ST56.roof);
 k.box(0,0,L-7,W-7,34.7,41.5,{sty:'sash',col:c,bay:4,flo:3.4,top:ST56.roof});k.box(0,0,L-5.6,W-5.6,41.5,42.5,{col:c,top:ST56.roof});k.box(0,0,L-22,W-24,42.5,48,{sty:'sash',col:c,bay:4,flo:4,top:ST56.roof});k.box(0,0,L-20.6,W-22.6,48,48.8,{col:c,top:ST56.roof});
 for(const i of[-1,1])for(const j of[-1,1])turret56(k,i*(L/2-5.5),j*(W/2-5.5),3.6,34.7,45.5,{sty:'arch',col:c,nb:6,nf:2},ST56.copper,1.2);
 for(const s of[1,-1]){const v=s*(W/2-9.2);k.box(0,v,15.6,15.6,33,60.5,{sty:'triple',col:c,bay:5.2,flo:4.6});
  for(const i of[-1,1])for(const j of[-1,1])k.box(i*7.4,v+j*7.4,2.2,2.2,33,63,{col:c});
  k.box(0,v,17,17,60.5,61.8,{col:c});for(const f of s>0?['v','u','U']:['V','u','U']){const e=7.9,p={v:[0,v+e],V:[0,v-e],u:[e,v],U:[-e,v]}[f];k.box(p[0],p[1],f==='u'||f==='U'?.5:9,f==='u'||f==='U'?9:.5,51.4,60.4,{col:c});k.clock(p[0]+(f==='u'?.3:f==='U'?-.3:0),p[1]+(f==='v'?.3:f==='V'?-.3:0),55.9,8,f,c)}
  for(const i of[-1,1])for(const j of[-1,1])turret56(k,i*6.3,v+j*6.3,1.5,61.8,66.5,{col:c},c,1.3,6);
  k.turn(0,v,[[6,61.8],[6,72]],8,{sty:'arch',col:c,nb:8,nf:1});k.turn(0,v,[[6.8,72],[6.8,73],[5.6,73]],8,{col:c});for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;k.col(Math.cos(a)*6.5,v+Math.sin(a)*6.5,.5,61.8,72,c,6)}
  k.turn(0,v,[[4.9,73],[4.9,78.5]],8,{sty:'arch',col:c,nb:8,nf:1});k.turn(0,v,[[5.5,78.5],[5.5,79.2]],8,{col:c});k.dome(0,v,4.9,79.2,5,12,{col:ST56.copper});k.turn(0,v,[[1.3,84],[1.3,86.4],[1.7,86.4],[.4,87.4]],8,{col:c});bird56(k,0,v,87.2,3.4,s)}
};
LM56.cunard=(k,o)=>{const c=ST56.port,r=o.r;k.fl=.3;o.frame(-1,0);base56(k,o,1.6,'#b7b1a1');k.walls(r,1.6,10.6,{sty:'arch',col:c,bay:5,flo:9});k.band(r,10.6,1,.8,c);k.walls(r,11.6,28.2,{sty:'sash',col:c,bay:5,flo:4.15});k.band(r,19.6,.5,.4,c);k.band(r,28.2,1.9,2.1,c);k.walls(r,30.1,34.4,{sty:'sash',col:c,bay:5,flo:4.3});k.band(r,34.4,1.1,.7,c);k.cap(r,35,ST56.roof);
 const F=o.frame(-1,0);k.box(0,0,F.L-16,F.W-26,35,38.5,{sty:'plain',col:'#a7a294',top:ST56.roof});k.portico(0,F.W/2,9,1.6,1.2,9.6,4,c,.8)};
LM56.portofliv=(k,o)=>{const F=o.frame(-1,0),{L,W}=F,c=ST56.port,r=o.r;k.fl=.32;base56(k,o,1.4,'#b7b1a1');k.walls(r,1.4,9.6,{sty:'arch',col:c,bay:4.8,flo:8.2});k.band(r,9.6,.9,.7,c);k.walls(r,10.5,24.6,{sty:'sash',col:c,bay:4.4,flo:4.7});k.band(r,24.6,1.4,1.4,c);k.walls(r,26,29.2,{sty:'sash',col:c,bay:4.4,flo:3.2});k.band(r,29.2,.7,.5,c);k.cap(r,29.6,ST56.roof);
 for(const i of[-1,1])for(const j of[-1,1]){const u=i*(L/2-6.4),v=j*(W/2-6.4);k.turn(u,v,[[5.4,0],[5.4,34]],8,{sty:'sash',col:c,nb:8,nf:8});turret56(k,u,v,4.7,34,39.5,{sty:'arch',col:c,nb:8,nf:1},ST56.copper,1.15)}
 k.box(0,0,27,27,29.6,33.5,{col:c,top:ST56.roof});k.turn(0,0,[[10.6,33.5],[10.6,45]],24,{sty:'arch',col:c,nb:16,nf:1});for(let i=0;i<16;i++){const a=i*Math.PI/8;k.col(Math.cos(a)*12.1,Math.sin(a)*12.1,.62,34.4,44,c,6)}k.turn(0,0,[[13.1,44],[13.1,45.4],[11,45.4],[11,47],[10.6,47]],24,{col:c});k.dome(0,0,10.7,47,12.4,24,{col:ST56.copper},8);k.turn(0,0,[[2.4,59],[2.4,63]],8,{sty:'arch',col:c,nb:8,nf:1});k.dome(0,0,2.5,63,2.4,8,{col:ST56.copper},4);k.turn(0,0,[[.2,65.2],[.05,69]],5,{col:c});
 k.pediment(0,W/2-1,20,3,29.2,4.4,c);k.portico(0,W/2,13,2.2,1.2,9,4,c,1)};
LM56.anglican=(k,o)=>{const F=o.frame(-1,0),{L}=F,c=ST56.sand,w=Math.min(F.W,62);k.fl=.42;const n=o.lo;
 k.box(0,0,L*.985,29,n,20,{sty:'lancet',col:c,bay:9,flo:16,top:ST56.lead});k.box(0,0,L*.97,17.5,20,34,{sty:'lancet',col:c,bay:9,flo:13});k.gable(0,0,L*.97,18.6,34,7.6,ST56.copper,'seam',c);
 for(const s of[-1,1])for(let i=0;i<9;i++){const u=-L*.46+i*L*.115;if(Math.abs(u)<40)continue;k.box(u,s*14.8,2.4,3,n,25,{col:c});k.box(u,s*14.8,2,2.4,25,29,{col:c},.05,.05)}
 for(const s of[-1,1]){k.box(s*28,0,17,w*.92,n,33.5,{sty:'lancet',col:c,bay:8.5,flo:28});k.gable(s*28,0,.1,.1,33,.1,c);const R=k.ca,S=k.sa,cx=k.cx,cz=k.cz;const[x,z]=k.at(s*28,0);k.set(x,z,Math.atan2(S,R)+Math.PI/2);k.gable(0,0,w*.92,18,33.5,7,ST56.copper,'seam',c);k.set(cx,cz,Math.atan2(S,R));
  k.box(s*(L/2-3),0,9,24,n,30,{sty:'lancet',col:c,bay:12,flo:26,top:ST56.lead});for(const j of[-1,1]){k.box(s*(L/2-2),j*12.6,5,5,n,34,{col:c});pinn56(k,s*(L/2-2),j*12.6,2.6,34,44,c)}}
 k.box(0,0,36,34,n,44,{sty:'ashlar',col:c});for(const j of[-1,1]){k.box(0,j*17.2,22,2,n,30,{sty:'lancet',col:c,bay:11,flo:28});k.box(0,j*18.4,12,1.6,n,16,{sty:'lancet',col:c,bay:12,flo:15})}
 k.box(0,0,32,32,44,48,{col:c});k.box(0,0,28,28,48,83,{sty:'lancet',col:c,bay:9.3,flo:33},26,26);k.box(0,0,28.6,28.6,82,83.6,{col:c});
 for(const i of[-1,1])for(const j of[-1,1]){k.turn(i*13.2,j*13.2,[[4.3,44],[3.9,83],[3.6,95]],8,{sty:'ashlar',col:c});k.turn(i*13.2,j*13.2,[[4.1,95],[4.1,96.2],[2.9,96.2],[.1,103.5]],8,{col:c})}
 k.turn(0,0,[[13.2,83.6],[12.4,95.5]],8,{sty:'lancet',col:c,nb:8,nf:1},Math.PI/8,Math.PI*2+Math.PI/8);k.turn(0,0,[[13,95.5],[13,97],[11.6,97],[.1,97.4]],8,{col:c},Math.PI/8,Math.PI*2+Math.PI/8);for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;pinn56(k,Math.cos(a)*12.2,Math.sin(a)*12.2,1.5,96.5,101.5,c)}};
LM56.metcath=(k,o)=>{const c='#dedcd4',a='#c9ced1';o.frame(-.35,1);k.fl=.25;k.walls(o.r,o.lo,.4,{sty:'ashlar',col:'#a9a69c'});k.cap(o.r,.45,'#b5b1a6','panel');
 const q=o.parts.filter(p=>p.y1>=45&&p.y1<62).sort((x,y)=>x.area-y.area)[0],m=q?mid56(q.r):mid56(o.r);const A=Math.atan2(k.sa,k.ca);k.set(m[0],m[1],A);
 k.turn(0,0,[[34,.4],[34,11]],32,{sty:'ashlar',col:c});k.turn(0,0,[[34,11],[34,14.5]],32,{sty:'stain',nb:32,nf:1});k.turn(0,0,[[35.5,14.5],[35.5,15.6],[34,15.6],[12.2,51],[11.4,53]],32,{sty:'seam',col:a});
 for(let i=0;i<16;i++){const t=(i+.5)*Math.PI/8,x=Math.cos(t),y=Math.sin(t);k.box(x*37,y*37,7.5,7,.4,i%2?17:12.5,{col:c,sty:'plain'},7.5,4.5,t);k.bar(k.P(x*50,.4,y*50),k.P(x*33.5,19,y*33.5),1.5,c,1.3);k.bar(k.P(x*34.2,16.6,y*34.2),k.P(x*11.4,55,y*11.4),1.1,c,.9)}
 k.turn(0,0,[[11.2,53],[10.6,76]],16,{sty:'stain',nb:16,nf:6});for(let i=0;i<16;i++){const t=i*Math.PI/8,x=Math.cos(t),y=Math.sin(t);k.bar(k.P(x*11.5,52,y*11.5),k.P(x*10.9,79,y*10.9),.8,c);k.bar(k.P(x*10.9,76,y*10.9),k.P(x*11.8,88,y*11.8),.55,a,.1);k.bar(k.P(x*10.9,79,y*10.9),k.P(Math.cos(t+.39)*11.3,83,Math.sin(t+.39)*11.3),.22,a)}
 k.turn(0,0,[[11,76],[11,77],[.1,79]],16,{col:a});
 // the campanile wedge and the entrance steps, towards Hope Street
 k.box(0,46,24,5,.4,25.5,{col:c,sty:'ashlar'},17,3.4);const fv=y=>48.5-.032*y,cut=(u,w,y0,y1,out,col)=>k.box(u,fv((y0+y1)/2)-.5+out/2,w,1+out,y0,y1,{col,sty:'plain',under:true});
 // four bells in their openings, three crosses in relief, the bronze doors under a hood
 for(let i=0;i<4;i++){const u=-5.1+i*3.4;cut(u,2.5,20.2,24.4,.12,'#23262b');k.turn(u,fv(22)+.12,[[.95,20.9],[.7,21.5],[.5,22.7],[.1,23.1]],10,{col:'#7d6236'});k.bar(k.P(u-1.1,23.3,fv(23)+.2),k.P(u+1.1,23.3,fv(23)+.2),.16,'#4b4f55')}
 for(const[u,h,w,y]of[[0,10.4,5.6,8.4],[-6.1,7,3.6,8.8],[6.1,7,3.6,8.8]]){cut(u,.9,y,y+h,.5,'#c6c2b6');cut(u,w,y+h*.6,y+h*.6+.9,.46,'#c6c2b6')}
 cut(0,6.4,.4,6.1,.3,'#5b4a33');for(const u of[-1.6,1.6]){cut(u,2.7,.7,5.7,.42,'#7c6340');for(const y of[1.5,2.9,4.3])cut(u,2,y,y+.9,.5,'#93774b')}k.box(0,49.6,8.4,3.2,6.3,6.9,{col:c,under:true});
 k.box(0,51,26,5,o.lo,.62,{col:'#b8b4a8',sty:'panel'});{const[fx,fz]=k.at(0,53.2);o.flight={x:fx,z:fz,c:k.ca,s:k.sa,w:27,L:40,col:'#b8b4a8'}}};
LM56.georges=(k,o)=>{const F=o.frame(1,0),{L,W}=F,c='#c2b18f',r=o.r;k.fl=.4;base56(k,o,2.4,'#a89878');k.walls(r,2.4,19.4,{sty:'ashlar',col:c});k.band(r,19.4,2,1.2,c);k.cap(r,21.4,ST56.lead);
 k.box(0,0,L*.62,W*.5,21.4,29,{sty:'plain',col:c});k.box(0,0,L*.63,W*.53,28.4,29.2,{col:c});k.gable(0,0,L*.62,W*.5,29.2,4.6,ST56.lead,'seam',c);k.box(0,0,L*.86,W*.72,21.4,23.6,{col:c,top:ST56.lead});
 k.box(0,W/2+2.6,L*.56,6.4,o.lo,2.4,{col:'#a89878'});k.colonnade(-L*.27,W/2+3.6,L*.27,W/2+3.6,16,.82,2.4,17.4,c);k.box(0,W/2+2.6,L*.565,5.6,17.4,20.6,{col:c,under:true,top:ST56.lead});for(let i=0;i<4;i++)k.box(0,W/2+6.6+i*.9,L*.58,1,o.lo,1.9-i*.5,{col:'#b3a483'});
 for(const s of[-1,1])for(let i=0;i<6;i++)k.box(s*(L*.3+i*L*.032),W/2+.35,1.3,.9,2.4,19.4,{col:c});for(let i=0;i<14;i++)k.box(-L*.42+i*L*.065,-W/2-.3,1.3,.8,2.4,19.4,{col:c});
 // the south portico
 const A=Math.atan2(k.sa,k.ca),s=k.at(1,0)[1]-k.at(0,0)[1]>0?1:-1,[x,z]=k.at(s*L/2,0);k.set(x,z,A-s*Math.PI/2);k.portico(0,-.6,Math.min(30,W*.8),8,2.4,17.4,8,c,5.2);for(let i=0;i<7;i++)k.box(0,9+i*1.1,Math.min(38,W),1.2,o.lo,2-i*.55,{col:'#b3a483'});
 k.set(F.cx,F.cz,A);const[nx,nz]=k.at(-s*L/2,0);k.set(nx,nz,A);k.turn(0,0,[[13,2],[13,18]],18,{sty:'ashlar',col:c});k.turn(0,0,[[14.4,18],[14.4,20],[.1,24]],18,{col:c});for(let i=0;i<9;i++){const t=(s>0?Math.PI:0)-Math.PI/2+(i+.5)*Math.PI/9;k.col(Math.cos(t)*14,Math.sin(t)*14,.7,2,18,c)}};
LM56.limestreet=(k,o)=>{const F=o.frame(0,1),{L,W}=F,r=o.r;k.fl=.12;k.walls(r,o.lo,7.4,{sty:'arch',col:'#b9a98d',bay:6.4,flo:7.4});k.band(r,7.4,.8,.4,'#b9a98d');k.cap(r,8,'#85898c');
 const a=W*.47,b=W*.42;for(const[v,w,h]of[[-W/2+a/2+2,a,16],[W/2-b/2-3,b,14.5]]){const[a0,a1]=run56(k,r,L*.97,v-w*.47,v+w*.47),l=a1-a0,c=(a0+a1)/2;if(l<30)continue;k.barrel(c,v,l,w,8,h,16,'#dfe8ea','glassroof','curtain','#e9efef');for(const s of[-1,1])k.box(c+s*(l/2-1),v,2,w*.94,7,11,{sty:'ashlar',col:'#b9a98d'});for(let i=0;i<=8;i++){const u=c+(i/8-.5)*l;for(let j=0;j<10;j++){const t0=Math.PI*j/10,t1=Math.PI*(j+1)/10,P=t=>k.P(u,8+Math.sin(t)*(h+.12),v-Math.cos(t)*(w/2+.12));k.bar(P(t0),P(t1),.55,'#e6eaea')}}}};
LM56.beacon=(k,o)=>{const c='#c9c8c2',m=mid56(o.r);o.frame(0,1);k.set(m[0],m[1],0);k.fl=.1;k.turn(0,0,[[5.6,o.lo],[4.6,30],[4.1,100],[4.8,104]],16,{sty:'plain',col:c});k.turn(0,0,[[4.8,103],[9.2,108.5],[9.9,109.5]],24,{col:'#d6d5cf'});k.turn(0,0,[[9.9,109.5],[10.8,114]],24,{sty:'curtain',nb:24,nf:1,col:'#cfd8dc'});k.turn(0,0,[[11,114],[11,117.4]],24,{sty:'plain',col:'#e9e7df'});k.turn(0,0,[[10.7,117.4],[10,120.5]],24,{sty:'curtain',nb:24,nf:1,col:'#cfd8dc'});k.turn(0,0,[[10.4,120.5],[10.4,121.6],[4,122.6],[2.4,125],[.1,125.2]],24,{col:'#d6d5cf'});
 k.turn(0,0,[[1.1,125],[.9,133],[.25,133.2],[.12,148]],8,{col:'#c7463a'});for(let i=0;i<6;i++){const t=i*Math.PI/3;k.bar(k.P(Math.cos(t)*4,122,Math.sin(t)*4),k.P(Math.cos(t)*4.2,128.5,Math.sin(t)*4.2),.18,'#dddddd')}
 k.box(0,0,17,14,o.lo,6,{sty:'shop',col:'#bcb8ae',bay:4,flo:6})};
LM56.museum=(k,o)=>{const F=o.frame(-1,0),{L}=F,c='#e4e0d4',ia=[k.ca,k.sa],h=(x,z)=>{const u=((x-F.cx)*ia[0]+(z-F.cz)*ia[1])/(L/2);return 11.5+14.5*Math.pow(Math.min(1,Math.abs(u)),1.7)};k.fl=.2;slope56(k,o.r,o.lo,h,{sty:'panel',col:c,bay:7,flo:7},8);k.cap(o.r,h,'#cfcbbf','panel');
 for(const s of[-1,1]){const e=o.r.map(p=>[p,((p[0]-F.cx)*ia[0]+(p[1]-F.cz)*ia[1])*s]).sort((a,b)=>b[1]-a[1]);const p=e[0][0],q=e.find(v=>Math.hypot(v[0][0]-p[0],v[0][1]-p[1])>15)?.[0];if(!q)continue;const d=[ia[0]*s*.22,ia[1]*s*.22],L2=Math.hypot(q[0]-p[0],q[1]-p[1]),A=t=>[p[0]+(q[0]-p[0])*t+d[0],p[1]+(q[1]-p[1])*t+d[1]];k.wall(A(.1),A(.9),4,h(...p)-2.4,{sty:'curtain',col:'#dfe6e6',bay:L2*.8/7,flo:3.6})}
 k.box(0,F.W/2-6,20,14,o.lo,2.6,{col:'#cbc7bb'})};
LM56.ltownhall=(k,o)=>{const F=o.frame(0,1),{L,W}=F,c='#bfb49b',r=o.r;k.fl=.45;base56(k,o,1,'#a89d86');k.walls(r,1,7.2,{sty:'arch',col:c,bay:4.2,flo:6.2});k.band(r,7.2,.7,.4,c);k.walls(r,7.9,15.4,{sty:'sash',col:c,bay:4.2,flo:7.5});k.band(r,15.4,1.4,1.1,c);k.walls(r,16.8,18,{col:c});k.cap(r,17.4,ST56.lead);
 const v=front56(k,r,7);k.box(0,v-1.4,17,5,o.lo,7,{sty:'arch',col:c,bay:5.6,flo:7});k.colonnade(-7.6,v+.35,7.6,v+.35,4,.62,7,15.4,c);k.box(0,v-1.2,17.6,5,15.4,17.6,{col:c,under:true,top:ST56.lead});
 k.box(0,-W*.06,15,15,17.4,20,{col:c});k.turn(0,-W*.06,[[6.6,20],[6.6,27.5]],16,{sty:'arch',col:c,nb:12,nf:1});for(let i=0;i<12;i++){const t=(i+.5)*Math.PI/6;k.col(Math.cos(t)*7.4,-W*.06+Math.sin(t)*7.4,.42,20,27,c,6)}k.turn(0,-W*.06,[[8.1,27],[8.1,28.3],[6.8,28.3]],16,{col:c});k.dome(0,-W*.06,6.8,28.3,6.6,20,{col:'#7c8a86'},7);k.turn(0,-W*.06,[[1.2,34.7],[1.2,36.2],[.7,36.2]],8,{col:c});figure56(k,0,-W*.06,36.2,1.5,'#8a7a52')};
LM56.arena=(k,o)=>{const F=o.frame(-1,0),c='#7d8a92',s=scale56(o.r,.99);k.fl=.12;k.walls(o.r,o.lo,5,{sty:'curtain',col:'#cfd8dc',bay:4,flo:5});k.walls(s,5,15,{sty:'seam',col:c});k.band(s,15,.6,.5,'#d9dee0');shell56(k,s,15.6,8.4,7,'#a4aeb4','seam',.8)};
LM56.wheel=(k,o)=>{const F=o.frame(1,0),c='#eef0f1',R=27,H=31.5;k.fl=.2;k.box(0,0,F.L,F.W*.9,o.lo,.5,{col:'#b9b6ad'});for(const s of[-1,1])for(const j of[-1,1])k.bar(k.P(j*13,.4,s*7.5),k.P(0,H,s*1.6),1.1,c,.7);
 const w=new CityGeo56;w.fl=.5;w.set(0,0,Math.atan2(k.sa,k.ca));const n=42,P=(i,r,v)=>{const t=i*2*Math.PI/n;return w.P(Math.cos(t)*r,Math.sin(t)*r,v)};for(let i=0;i<n;i++){for(const v of[-1.3,1.3]){w.bar(P(i,R,v),P(i+1,R,v),.34,c);w.bar(P(i,R-1.6,v),P(i+1,R-1.6,v),.2,c)}w.bar(P(i,R,-1.3),P(i,R,1.3),.18,c);if(i%2)w.bar(P(i,R,1.3),P(i,1,1.2),.09,c);else w.bar(P(i,R,-1.3),P(i,1,-1.2),.09,c);const q=P(i,R+1.5,0);w.bar([q[0],q[1]-1.1,q[2]],[q[0],q[1]+1.1,q[2]],2.1,'#4d6c80')}w.turn(0,0,[[1.2,-1.2],[1.2,1.2]],8,{col:c});
 const m=w.mesh(),[x,z]=k.at(0,0);m.position.set(x,H,z);const ax=w.at(0,1);m.userData.spin=new G(ax[0],0,ax[1]);return m};
// Share the existing plinth material. Separate legs, jacket, lapels and
// gesturing arms give groups distinct silhouettes without new draw calls.
function figure56(k,u,v,y,s,c,pose=0){
 const P=(x,h,z)=>k.P(u+x*s,y+h*s,v+z*s)
 const rod=(a,b,r,t=r)=>k.bar(P(...a),P(...b),r*s,c,t*s)
 const lathe=(x,z,profile,aspect=1)=>k.turn(u+x*s,v+z*s,profile.map(([r,h])=>[r*s,y+h*s]),9,{col:c},0,Math.PI*2,aspect)
 const stride=[.08,.17,-.12,.04][pose%4]
 for(const d of [-1,1]){
  const toe=d*stride
  rod([.115*d,.91,0],[.14*d,.49,toe*.7+.05],.21,.15)
  rod([.14*d,.5,toe*.7+.05],[.15*d,.075,toe],.155,.105)
  k.box(u+.15*d*s,v+(toe+.075)*s,.15*s,.31*s,y,y+.115*s,{col:c})
  const elbow=[.316*d,1.17,-toe*.6],hand=d>0&&pose===1?[.49,1.68,.23]:pose===2||d<0?[d*.065,1.08,.215]:[.29,.89,.1-toe]
  rod([d*.205,1.43,0],elbow,.155,.132);rod(elbow,hand,.135,.09)
  lathe(hand[0],hand[2],[[.045,hand[1]-.08],[.068,hand[1]],[.04,hand[1]+.08]],.78)
  rod([d*.15,1.5,.108],[0,1.19,.156],.042,.018)
 }
 lathe(0,0,[[.02,.815],[.268,.82],[.206,1.1],[.267,1.415],[.192,1.49],[.078,1.54],[.08,1.61]],.69)
 lathe(0,.025,[[.055,1.55],[.105,1.6],[.126,1.72],[.107,1.81],[.04,1.846],[0,1.85]],1.1)
 rod([0,1.714,.136],[0,1.666,.181],.028,.036)
 lathe(0,-.005,[[.134,1.748],[.121,1.81],[.064,1.855],[0,1.862]],1.05)
}

// Albert Dock: five brick floors over a colonnade of cast-iron columns
LM56.dockwh=(k,o)=>{const c='#8f5040',r=o.r,H=21,inn=k.off(r,-2.6);k.fl=.3;k.walls(inn,o.lo,5.2,{sty:'shop',col:'#7b4637',bay:4.6,flo:5.2});k.walls(r,o.lo,.3,{sty:'ashlar',col:'#a49c8c'});k.cap(r,.32,'#aaa294','panel');
 for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<5)continue;const n=Math.round(L/4.6);for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,u=(x-k.cx)*k.ca+(z-k.cz)*k.sa,v=-(x-k.cx)*k.sa+(z-k.cz)*k.ca;k.col(u,v,.62,.3,5.2,'#b4442e',8)}}
 facade67(k,r,5.2,H,9.2,'#793732','mill');k.cap(r,5.2,'#6d3b2e','brick');k.walls(r,5.2,H,{sty:'mill',col:c,bay:4.6,flo:3.95,side:'brick'});k.band(r,H,.7,.35,'#b1a591');const q=k.off(r,-5.5);skirt56(k,r,H+.6,q,H+3.4,'#5b6066');k.cap(q,H+3.4,'#5b6066','slate')};
LM56.tobacco=(k,o)=>{const F=o.frame(0,1),{L,W}=F,c='#94503c',r=o.r;k.fl=.3;base56(k,o,1.2,'#8d8576');k.walls(r,1.2,5.6,{sty:'mill',col:'#7c4636',bay:4,flo:4.4});k.band(r,5.6,.5,.25,'#4f5a6b');k.walls(r,6.1,35.4,{sty:'mill',col:c,bay:3.6,flo:2.3});k.band(r,35.4,.8,.5,'#4f5a6b');k.walls(r,36.2,38.4,{sty:'brick',col:c});k.cap(r,38,ST56.roof);for(let i=0;i<7;i++){const u=-L*.43+i*L*.143;for(const s of[-1,1])k.box(u,s*(W/2+.1),7,1,1,40.5,{sty:'mill',col:c,bay:3.5,flo:2.3,top:ST56.roof})}for(let i=0;i<4;i++)k.box(-L*.36+i*L*.24,0,9,9,38,42,{sty:'brick',col:c,top:ST56.roof})};
LM56.titanic=(k,o)=>{const c='#8c4c3a',r=o.r;o.frame(0,1);k.fl=.3;base56(k,o,1,'#8d8576');k.walls(r,1,6.2,{sty:'mill',col:'#7a4334',bay:4.4,flo:5.2});k.walls(r,6.2,25,{sty:'mill',col:c,bay:4.4,flo:3.75});k.band(r,25,.8,.45,'#a59a86');const q=k.off(r,-4.5);skirt56(k,r,25.8,q,29.4,'#5b6066');k.cap(q,29.4,'#5b6066','slate')};
LM56.stlukes=(k,o)=>{const F=o.frame(-1,0),{L,W}=F,c='#a49a84';k.fl=.5;const t=F.W>F.L?0:1,nu=-1;k.walls(o.r,o.lo,.8,{sty:'ashlar',col:c});
 // open to the sky since 1941: walls, window tracery and tower only
 const s=k.at(1,0)[0]<k.at(0,0)[0]?1:-1;for(const v of[-1,1]){k.box(0,v*(W/2-1.6),L*.8,1.1,o.lo,13.5,{sty:'lancet',col:c,bay:6,flo:12.5});for(let i=0;i<7;i++){const u=-L*.4+i*L*.133;k.box(u,v*(W/2-.5),1.2,1.5,o.lo,14.5,{col:c});pinn56(k,u,v*(W/2-.5),.9,14.5,18.5,c)}}
 k.box(-s*L*.4,0,1.1,W-3,o.lo,16,{sty:'lancet',col:c,bay:8,flo:15});k.box(s*(L/2-5),0,9,9,o.lo,34,{sty:'lancet',col:c,bay:9,flo:11});k.box(s*(L/2-5),0,9.8,9.8,34,35,{col:c});for(const i of[-1,1])for(const j of[-1,1])pinn56(k,s*(L/2-5)+i*4.3,j*4.3,1.5,34,41,c)};
LM56.stnicholas=(k,o)=>{const F=o.frame(0,1),{L,W}=F,c='#b8ad95',s=k.at(1,0)[0]<k.at(0,0)[0]?1:-1;k.fl=.5;k.walls(o.r,o.lo,8,{sty:'lancet',col:c,bay:4.6,flo:8});k.band(o.r,8,.8,.3,c);k.cap(o.r,8.4,ST56.lead);k.box(-s*3,0,L*.72,W*.42,8,12.5,{sty:'sash',col:c,bay:4,flo:4.5});k.gable(-s*3,0,L*.72,W*.45,12.5,3.4,ST56.slate,'slate',c);
 const u=s*(L/2-5);k.box(u,0,9,9,o.lo,29,{sty:'lancet',col:c,bay:4.5,flo:9.5});k.box(u,0,9.8,9.8,29,30,{col:c});k.clock(u+s*4.6,0,24,2.8,s>0?'u':'U',c);for(const i of[-1,1])for(const j of[-1,1]){pinn56(k,u+i*4.2,j*4.2,1.4,30,37,c);k.bar(k.P(u+i*4,31,j*4),k.P(u+i*1.6,40,j*1.6),.6,c)}
 k.turn(u,0,[[2.7,37],[2.7,45]],8,{sty:'lancet',col:c,nb:8,nf:1});k.turn(u,0,[[3.1,45],[3.1,45.7],[2.3,45.7],[.05,59]],8,{col:c});k.bar(k.P(u,58.5,0),k.P(u,61.5,0),.18,'#b99a3e');k.bar(k.P(u-1.2,60.6,0),k.P(u+1.2,60.6,0),.3,'#b99a3e')};
LM56.wbrown=(k,o)=>{const F=o.frame(0,1),{L,W}=F,c='#bcad8d',r=o.r;k.fl=.4;base56(k,o,2,'#a4967a');k.walls(r,2,8.4,{sty:'arch',col:c,bay:5,flo:6.4});k.band(r,8.4,.6,.35,c);k.walls(r,9,16,{sty:'sash',col:c,bay:5,flo:7});k.band(r,16,1.6,1.2,c);k.walls(r,17.6,19,{col:c});k.cap(r,18.2,ST56.lead);for(let i=0;i<4;i++)k.box(-L*.3+i*L*.2,-W*.1,L*.13,W*.4,18.2,21,{sty:'glassroof',col:'#cfd8da'},L*.1,W*.32);
 // the front line of William Brown Street: the portico stands where the wall really is
 let v=-1e9;for(const p of r){const u=(p[0]-F.cx)*k.ca+(p[1]-F.cz)*k.sa,q=-(p[0]-F.cx)*k.sa+(p[1]-F.cz)*k.ca;if(Math.abs(u)<L*.2)v=Math.max(v,q)}if(v<-1e8)v=W/2;k.portico(0,v-.4,Math.min(24,L*.42),5.5,2,15.6,6,c,4.2);for(let i=0;i<5;i++)k.box(0,v+6.4+i*.9,Math.min(28,L*.5),1,o.lo,1.6-i*.45,{col:'#b0a284'})};
LM56.venttower=(k,o)=>{const F=o.frame(-1,0),c=ST56.port;k.fl=.45;k.walls(o.r,o.lo,18,{sty:'ashlar',col:c});k.band(o.r,17,1.2,.5,c);k.cap(o.r,18,ST56.roof);let t=null;for(const p of o.parts){if(p.y1<20)continue;k.walls(p.r,17,p.y1,{sty:'ashlar',col:c});k.band(p.r,p.y1-1.4,1.4,.35,c);k.cap(p.r,p.y1,ST56.roof);if(!t||p.y1>t.y1)t=p}
 if(t){for(let i=0;i<t.r.length;i++){const a=t.r[i],b=t.r[(i+1)%t.r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<4)continue;const n=Math.floor(L/2.4);for(let j=1;j<n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;k.bar([x,30,z],[x,t.y1-4,z],.7,c)}}}};
// football stands: raked seats facing the pitch, back wall, cantilevered roof
const STAND56={w188699284:[40,'#b3202a','#7b2f2b','brick'],w188699281:[31,'#b3202a','#8d9499','panel'],w188699283:[27,'#b3202a','#8c4a38','brick'],w188699282:[23,'#b3202a','#8d9499','panel'],
 w351220227:[42,'#c02530','#9aa1a6','curtain'],w351220232:[22,'#c02530','#8c4a38','brick'],w351220231:[36,'#c02530','#5f7f92','curtain'],w351220229:[36,'#c02530','#9aa1a6','panel']};
function hoard58(k,pts,y,words,cols,n){const out=[];const D=[0];for(let i=1;i<pts.length;i++)D.push(D[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const T=D.at(-1),m=n||Math.max(1,Math.round(T/11)),at=d=>{let i=1;while(i<pts.length-1&&D[i]<d)i++;const f=(d-D[i-1])/((D[i]-D[i-1])||1);return[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f]};for(let j=0;j<m;j++){const a=T*j/m,b=T*(j+1)/m,w=words[j%words.length],c=cols[j%cols.length],L=[at(a+.04)];for(let i=0;i<D.length;i++)if(D[i]>a+.3&&D[i]<b-.3)L.push(pts[i]);L.push(at(b-.04));out.push(strip58(k,L,y,y+1,sign58('ad'+w+c[0],11,1,text58(w,c[1],c[0],.66))))}for(const e of out)(k.ext||=[]).push(e)}
// steps between the blocks of seats, and the ways out
function aisle58(k,at,m,gate){for(let j=0;j<m;j++){const a=at(j/m),b=at((j+1)/m);if(!a||!b)return;const w=.6,[p,y,d]=a,[q,z,e]=b;k.quad(k.P(p[0]-d[0]*w,y+.12,p[1]-d[1]*w),k.P(p[0]+d[0]*w,y+.12,p[1]+d[1]*w),k.P(q[0]+e[0]*w,z+.12,q[1]+e[1]*w),k.P(q[0]-e[0]*w,z+.12,q[1]-e[1]*w),0,0,.4,3,'#cfcec8','plain')}
 if(gate){const a=at(.36),b=at(.5);if(!a||!b)return;const[p,y,d]=a,[q,z]=b,w=1.7,h=2.4,S=(s,Y,t)=>k.P(p[0]+(q[0]-p[0])*t+d[0]*w*s,Y,p[1]+(q[1]-p[1])*t+d[1]*w*s);k.quad(S(-1,y-.1,0),S(1,y-.1,0),S(1,y+h,0),S(-1,y+h,0),0,0,1,1,'#1a1e22','plain');k.quad(S(-1,y+h,0),S(1,y+h,0),S(1,y+h+.1,Math.min(1,h/Math.max(.5,z-y))),S(-1,y+h+.1,Math.min(1,h/Math.max(.5,z-y))),0,0,1,1,'#b4b5b1','plain');for(const s of[-1,1])k.tri(S(s,y-.1,0),S(s,y+h,0),S(s,y+h,Math.min(1,h/Math.max(.5,z-y))),[0,0],[0,1],[1,1],'#b4b5b1','plain')}}
LM56.stand=(k,o)=>{if(OT58[o.oid])return trafford58(k,o);const[H,seat,wc,ws]=STAND56[o.oid]||[28,'#b3202a','#8d9499','panel'],d=o.group?[o.group[0]-o.cx,o.group[1]-o.cz]:[0,1],F=o.frame(...d),{L,W}=F,ca=k.ca,sa=k.sa,V=(x,z)=>-(x-F.cx)*sa+(z-F.cz)*ca,top=H*.76,h=(x,z)=>{const t=Math.max(0,Math.min(1,(W/2-V(x,z))/W));return 1.6+(top-1.6)*Math.pow(t,1.12)};k.fl=.1;
 slope56(k,o.r,o.lo,h,{sty:ws==='curtain'?'curtain':ws,col:wc,bay:ws==='curtain'?4:2.4,flo:ws==='curtain'?4:2.4},9);
 // (seats in strips, so the rake curves)
 const n=8;for(let i=0;i<n;i++){const v0=W/2-W*i/n,v1=W/2-W*(i+1)/n,a=F.span(v0-.001),b=F.span(v1+.001);if(!a||!b)continue;const y0=h(...k.at(0,v0)),y1=h(...k.at(0,v1));k.fl=-.5;k.quad(k.P(a[0],y0+.05,v0),k.P(a[1],y0+.05,v0),k.P(b[1],y1+.05,v1),k.P(b[0],y1+.05,v1),a[0]/3,i*W/n/3,a[1]/3,(i+1)*W/n/3,seat,'seats')}k.fl=.1;
 {const f=F.span(W/2-.6)||[-L/2,L/2],n=Math.max(2,Math.round((f[1]-f[0])/12.5));for(let i=1;i<n;i++){const u=f[0]+(f[1]-f[0])*i/n;aisle58(k,t=>{const v=W/2-W*.94*t,s=F.span(v);return s&&u>s[0]+.7&&u<s[1]-.7?[[u,v],h(...k.at(u,v)),[1,0]]:null},8,i%2)}hoard58(k,[[f[0]+.4,W/2+.7],[f[1]-.4,W/2+.7]],.12,['LIVERPOOL FC','ANFIELD','THE REDS',"YOU'LL NEVER WALK ALONE"],[['#c8102e','#ffffff'],['#f4f4f2','#c8102e'],['#15181c','#f3d36b']]);
  // brick, doors and turnstiles at the foot of the wall
  k.fl=.2;for(let i=0;i<o.r.length;i++){const a=o.r[i],b=o.r[(i+1)%o.r.length],q=[(a[0]+b[0])/2,(a[1]+b[1])/2],D=Math.hypot(b[0]-a[0],b[1]-a[1]);if(D<1||V(...q)>W/2-7)continue;let nx=(b[1]-a[1])/D,nz=-(b[0]-a[0])/D;if(nx*(q[0]-F.cx)+nz*(q[1]-F.cz)<0){nx=-nx;nz=-nz}const e=.3,n=Math.max(1,Math.round(D/5.2)),A=(p,y)=>[p[0]+nx*e,y,p[1]+nz*e];k.quad(A(a,o.lo),A(b,o.lo),A(b,5),A(a,5),0,0,n,1,'#7d3b30','mill');k.quad(A(a,5),A(b,5),[b[0],5.35,b[1]],[a[0],5.35,a[1]],0,0,n,.1,'#d9d4c8','plain')}k.fl=.1}
 const e=F.span(-W*.2)||[-L/2,L/2],l=e[1]-e[0],m=(e[0]+e[1])/2;k.box(m,-W/2+1,l*.98,1.4,top-2,H-1,{sty:ws==='brick'?'panel':ws,col:ws==='brick'?'#8d9499':wc,bay:4,flo:4});k.box(m,-W*.05,l*.99,W*.9,H-1.6,H,{sty:'seam',col:'#d5dadc',under:true,top:'#aeb5b9',topLay:'seam'});k.box(m,W*.41,l*.99,1.6,H-3,H+.4,{sty:'panel',col:'#e8eaeb',under:true});
 // Service gantry below the leading roof edge.
 const edge=W*.41
 for(let j=0,n=Math.max(4,Math.ceil(l/5));j<n;j++){
  const x=m+l*.98*(j/n-.5),x1=x+l*.98/n
  k.bar(k.P(x,H-3,edge),k.P(x1,H-3,edge),.22,'#9ba4ac')
  k.bar(k.P(x,H-3,edge),k.P(x1,H-1.45,edge),.16,'#dce3e8')
  if(j%2===0)k.box((x+x1)/2,edge,2.8,.55,H-3.5,H-3,{col:'#ebf1ec',under:true})
 }
 if(o.name){const t=o.name.toUpperCase().replace(/^MAIN STAND$/,'LIVERPOOL FOOTBALL CLUB'),w=Math.min(l*.7,t.length*2.6),y=H-1.4-Math.min(3.4,H*.12),q=-W/2+.2;(k.ext||=[]).push(strip58(k,[[m+w/2,q],[m-w/2,q]],y,y+Math.min(3,H*.11),sign58('st'+t,w,Math.min(3,H*.11),text58(t,'#ffffff','#c8102e',.72),Math.min(24,1100/w))))}
 for(const s of[-1,1])k.box(m+s*l*.485,-W*.12,.8,W*.72,top*.8,H-1.4,{sty:'glassroof',col:'#cfd8dc'});const q=Math.max(4,Math.round(l/16));for(let i=0;i<=q;i++){const u=e[0]+l*(.02+.96*i/q);k.bar(k.P(u,H+.2,W*.4),k.P(u,H+4.6,-W*.28),.7,'#e4e7e8');k.bar(k.P(u,H+4.6,-W*.28),k.P(u,H-.6,-W/2+.5),.7,'#e4e7e8');k.bar(k.P(u,H,-W*.05),k.P(u,H+2.7,-W*.02),.4,'#e4e7e8')}k.bar(k.P(e[0],H+4.6,-W*.28),k.P(e[1],H+4.6,-W*.28),.6,'#e4e7e8')};
function pitch56(k,y){pitch58(k,y,m=>{(k.ext||=[]).push(m);return m})}
const hull56=P=>{const p=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const s=[];for(const v of q){while(s.length>1&&x(s.at(-2),s.at(-1),v)<=0)s.pop();s.push(v)}s.pop();return s};return[...h(p),...h([...p].reverse())]};
// a whole bowl, lofted from the outline of the ground to its pitch. prof(t): height of the back of the stands at angle t
function bowl56(k,out,o){const{n=56,pl=112,pw=75,top,roof,seat,open=.42,wall,rc,masts}=o,O=[],I=[];for(let i=0;i<n;i++){const t=(i+.5)*2*Math.PI/n,dx=Math.cos(t),dy=Math.sin(t);let R=0;for(let j=0;j<out.length;j++){const a=out[j],b=out[(j+1)%out.length],ex=b[0]-a[0],ey=b[1]-a[1],D=dx*ey-dy*ex;if(Math.abs(D)<1e-9)continue;const r=(a[0]*ey-a[1]*ex)/D,s=(a[0]*dy-a[1]*dx)/D;if(r>0&&s>=-1e-6&&s<=1+1e-6)R=Math.max(R,r)}O.push([dx*R,dy*R]);const q=Math.pow(Math.pow(Math.abs(dx)/(pl/2),6)+Math.pow(Math.abs(dy)/(pw/2),6),-1/6);I.push([dx*q,dy*q])}
 const Lp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],Q=(p,y)=>k.P(p[0],y,p[1]);
 for(let i=0;i<n;i++){const j=(i+1)%n,t0=(i+.5)*2*Math.PI/n,t1=t0+2*Math.PI/n,h0=top(t0),h1=top(t1),a=O[i],b=O[j],c=I[i],d=I[j],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  wall(k,Q,a,b,h0,h1,L,i);
  k.quad(Q(c,o.y0),Q(d,o.y0),Q(d,o.y0+1.5),Q(c,o.y0+1.5),0,0,2,.4,'#d9dcdd','plain');const m=6;for(let s=0;s<m;s++){const u0=s/m,u1=(s+1)/m,f=u=>Math.pow(u,1.15),H0=u=>o.y0+1.5+(h0*.86-1.5-o.y0)*f(u),H1=u=>o.y0+1.5+(h1*.86-1.5-o.y0)*f(u),e=.96,w=L/3;k.fl=-.5;k.quad(Q(Lp(c,a,u0*e),H0(u0)),Q(Lp(d,b,u0*e),H1(u0)),Q(Lp(d,b,u1*e),H1(u1)),Q(Lp(c,a,u1*e),H0(u1)),i*2,u0*12,i*2+w,u1*12,seat,'seats')}k.fl=.12;
  const z0=roof(t0,0),z1=roof(t1,0),z2=roof(t0,1),z3=roof(t1,1),g=4;for(let s=0;s<g;s++){const p=s/g,q=(s+1)/g,Y=(A,B,w)=>A+(B-A)*Math.sin(w*Math.PI/2);k.quad(Q(Lp(a,c,p*(1-open)),Y(z0,z2,p)),Q(Lp(b,d,p*(1-open)),Y(z1,z3,p)),Q(Lp(b,d,q*(1-open)),Y(z1,z3,q)),Q(Lp(a,c,q*(1-open)),Y(z0,z2,q)),i,p*6,i+1,q*6,rc,s>1&&o.clear?'glassroof':'seam')}
  // Close the four per cent between the last seat row and the external wall.
  const backA=Lp(c,a,.96),backB=Lp(d,b,.96)
  k.quad(Q(backA,h0*.86),Q(backB,h1*.86),Q(b,h1*.86),Q(a,h0*.86),0,0,L/3,1,'#889097','panel')
  k.quad(Q(backA,h0*.86),Q(backB,h1*.86),Q(b,z1),Q(a,z0),0,0,L/3,1,'#424c57','lattice')
  const lip=Lp(a,c,1-open),next=Lp(b,d,1-open)
  k.quad(Q(lip,z2-1.25),Q(next,z3-1.25),Q(next,z3),Q(lip,z2),0,0,L/3,1,'#38424b','lattice')
  k.bar(Q(lip,z2-1.26),Q(next,z3-1.26),.17,'#b8c8d0')
  if(i%2===0){
   const mid=Lp(a,lip,.5)
   k.bar(Q(a,z0),Q(mid,z0+(z2-z0)*Math.SQRT1_2),.27,'#e3ebed')
   k.bar(Q(mid,z0+(z2-z0)*Math.SQRT1_2),Q(lip,z2),.22,'#e3ebed')
  }
  k.bar(Q(Lp(a,c,1-open),z2),Q(Lp(b,d,1-open),z3),1,'#eef1f2');
  if(masts&&i%Math.round(n/masts)===0){const p=Lp(a,c,-.09),w=Lp(a,c,-.02);k.bar(Q(p,o.lo),Q(w,z0+20),1.5,'#e8ebec',.5);for(const f of[.45,.8])k.bar(Q(w,z0+20),Q(Lp(a,c,f*(1-open)),z0+(z2-z0)*Math.sin(f*Math.PI/2)),.22,'#e8ebec')}}
 for(let i=0;i<n;i+=2){const a=O[i],c=I[i],L=Math.hypot(a[0]-c[0],a[1]-c[1])||1,d=[-(a[1]-c[1])/L,(a[0]-c[0])/L],h0=top((i+.5)*2*Math.PI/n);aisle58(k,t=>[Lp(c,a,t*.94+.005),o.y0+1.5+(h0*.86-1.5-o.y0)*Math.pow(t*.94/.96+.005,1.15),d],6,i%4===0)}
 if(o.words)hoard58(k,[...I,I[0]].map(p=>[p[0]*.975,p[1]*.965]),o.y0+.12,o.words,o.cols);
 pitch56(k,o.y0+.1)}
LM56.dockstadium=(k,o)=>{const F=o.frame(1,0),out=hull56(o.r.map(p=>[(p[0]-F.cx)*k.ca+(p[1]-F.cz)*k.sa,-(p[0]-F.cx)*k.sa+(p[1]-F.cz)*k.ca]));k.fl=.3;const br='#8f4f3c';
 bowl56(k,out,{words:['EVERTON','THE TOFFEES','NIL SATIS NISI OPTIMUM','BRAMLEY-MOORE DOCK'],cols:[['#1f3f94','#ffffff'],['#f4f4f2','#1f3f94'],['#14181d','#ffffff']],n:64,y0:o.lo+2.45,lo:o.lo,pl:114,pw:77,seat:'#1f4c9a',open:.34,clear:1,rc:'#aab6bd',top:t=>30,roof:(t,e)=>e?43:24,wall(k,Q,a,b,h0,h1,L,i){k.quad(Q(a,o.lo),Q(b,o.lo),Q(b,17),Q(a,17),0,0,Math.max(1,Math.round(L/5)),3,br,i%2?'mill':'lattice');k.quad(Q(a,17),Q(b,17),Q(b,24),Q(a,24),i*2,0,i*2+Math.max(1,Math.round(L/4)),2,'#cfd9de','curtain');k.bar(Q(a,17.2),Q(b,17.2),.8,'#d8d2c4')}})};
// ---- statues, monuments, chimneys: what stands in the squares
function thing56(k,n,kind,x,z,h){
 k.set(x,z,0);k.fl=.25;const s=n.toLowerCase(),br=ST56.bronze;
 if(/lambanana/.test(s)){const c='#f0c41c';k.box(0,0,4,2,0,.6,{col:'#b7b2a6'});for(const i of[-1,1])for(const j of[-1,1])k.turn(i*.9,j*.45,[[.2,.5],[.26,1.7]],7,{col:c});k.turn(0,0,[[.05,1.2],[1.35,1.6],[1.5,2.2],[1.1,2.8],[.05,3.05]],12,{col:c},0,Math.PI*2,.62);
  for(let i=0;i<7;i++){const t=i/6,p=k.P(1.1+t*.9,2.3+t*2.6-t*t*.2,0),q=k.P(1.1+(t+.17)*.9,2.3+(t+.17)*2.6,0);if(i<6)k.bar(p,q,.8-t*.25,c,.75-t*.25);const a=k.P(-1.1-t*1.6,2.2+Math.sin(t*2.2)*2.3,0),b=k.P(-1.1-(t+.17)*1.6,2.2+Math.sin((t+.17)*2.2)*2.3,0);if(i<6)k.bar(a,b,.9-t*.7,c,.8-t*.7)}k.box(2.25,0,1,.5,4.6,5.1,{col:c});return 1}
 if(/beatles/.test(s)){k.box(0,0,5,3,0,.25,{col:'#8f8b82'});for(let i=0;i<4;i++)figure56(k,-1.7+i*1.15,(i%2)*.5-.2,.25,1.32,'#5a5348',i);return 1}
 if(/chinatown|chinese|paifang|arch/.test(s+kind)&&/china|chinese|paifang|imperial/.test(s+kind)){const c='#a8252a',g='#d7a32e',t='#2f7f5c';for(const[u,H]of[[-9.5,9],[-5,12],[5,12],[9.5,9]])k.box(u,0,1.1,1.1,0,H,{col:c});for(const[u,w,y]of[[0,12,11.2],[-7.4,6,8.4],[7.4,6,8.4]]){k.box(u,0,w,.9,y-1.6,y,{col:'#234f8c'});k.box(u,0,w,.95,y-1,y-.6,{col:g});k.box(u,0,w+1.6,3.4,y,y+.35,{col:g,under:true});k.box(u,0,w+1.8,3.6,y+.35,y+1.7,{sty:'slate',col:t},w*.8,.3);for(const d of[-1,1])k.bar(k.P(u+d*(w/2+.8),y+.4,0),k.P(u+d*(w/2+1.7),y+1.4,0),.28,g,.08)}k.box(0,0,5.4,2.4,13.2,13.6,{col:g});k.box(0,0,5.6,2.6,13.6,14.8,{sty:'slate',col:t},3.6,.3);return 1}
 if(/wellington/.test(s)&&/column|monument|wellington$/.test(s)){k.box(0,0,9,9,0,1.6,{col:'#a89d88'});k.box(0,0,5,5,1.6,7,{sty:'ashlar',col:'#b5aa93'});k.turn(0,0,[[2,7],[1.7,8],[1.55,32],[2.1,33.5]],14,{sty:'ashlar',col:'#b5aa93'});k.box(0,0,4.2,4.2,33.5,34.4,{col:'#b5aa93'});figure56(k,0,0,34.4,2.6,br);return 1}
 if(kind==='chimney'){const H=Math.min(90,+(''+h).replace(/[^0-9.]/g,'')||38);k.turn(0,0,[[2.6,-1],[1.5,H-2],[1.9,H-1.6],[1.9,H]],14,{sty:'brick',col:'#8a4937'});return 1}
 if(kind==='crane'){k.box(0,0,3,3,0,14,{sty:'lattice',col:'#3c6a8c'},2,2);k.bar(k.P(0,14,0),k.P(14,26,0),1,'#3c6a8c',.4);k.box(0,0,3.4,3,14,17,{col:'#c4c9cc'});return 1}
 if(kind==='obelisk'){k.box(0,0,3,3,0,2,{col:'#a49c8b'});k.box(0,0,1.7,1.7,2,13,{sty:'ashlar',col:'#b5aa93'},1,1);k.box(0,0,1,1,13,14.2,{col:'#b5aa93'},.03,.03);return 1}
 if(kind==='fountain'){k.turn(0,0,[[4.4,-.2],[4.4,.7],[4,.7],[4,.5]],20,{col:'#a9a292'});k.turn(0,0,[[4,.52],[.1,.52]],20,{col:'#7fb0c4'});k.turn(0,0,[[.7,.4],[.4,1.6],[1.7,2],[.3,2.1],[.25,3.1],[.8,3.4],[.1,3.6]],12,{col:'#8b9186'});return 1}
 if(/war memorial|cenotaph/.test(s)){k.box(0,0,9,3.4,0,.8,{col:'#b9b09c'});k.box(0,0,7,2,.8,3.4,{sty:'ashlar',col:'#c4bba6'});k.box(0,0,2,2,3.4,9.5,{sty:'ashlar',col:'#c4bba6'},1.6,1.6);return 1}
 if(/statue|bust|monument|sculpture/.test(kind)||/statue|monument|memorial to|king |queen |sir |captain/.test(s)){if(/plaque|bench|mural|garden|tree/.test(s))return 0;const big=/victoria|albert|monument/.test(s);k.box(0,0,big?4.4:2.6,big?4.4:2.6,-.85,.5,{col:'#a9a292'});k.box(0,0,big?2.2:1.25,big?2.2:1.25,.5,big?4.2:2.4,{sty:'ashlar',col:'#b7ae9a'},big?1.9:1.1,big?1.9:1.1);const top=big?4.2:2.4,w=big?2.3:1.44
 k.box(0,0,w,w,top-.17,top,{col:'#958c7d',under:true})
 k.box(0,w*.41,w*.57,.08,top*.42,top*.69,{col:'#544534'})
 figure56(k,0,0,big?4.2:2.4,big?1.9:1.35,br,s.length%4);return 1}
 return 0}
