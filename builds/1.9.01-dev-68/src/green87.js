/* (dev-68) leaves and flower heads are only worth drawing near by: they go into a mesh of their own, sorted into squares of 64 m,
 and what stays for all distances is the trough with a low green cushion in it. A bush that is driven over loses its leaves with it. */
let plant90=null,far90=false;const leafy90=t=>t!==mesh90?t:far90?null:plant90||t;
function pack90w(m){const n=m.p.length/9,K=new Map;if(!n)return null;for(let t=0;t<n;t++){const k=Math.min(3,Math.max(0,m.p[t*9]>>6))+Math.min(3,Math.max(0,m.p[t*9+2]>>6))*4;K.get(k)?.push(t)||K.set(k,[t])}
 const P=new Float32Array(n*9),N=new Float32Array(n*9),U=new Float32Array(n*6),X=new Float32Array(n*3),C=[];let o=0;for(const L of K.values()){let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];const s=o;for(const t of L){for(let i=0;i<9;i++){const v=P[o*9+i]=m.p[t*9+i];N[o*9+i]=m.n[t*9+i];if(v<a[i%3])a[i%3]=v;if(v>b[i%3])b[i%3]=v}for(let i=0;i<6;i++)U[o*6+i]=m.uv[t*6+i];for(let i=0;i<3;i++)X[o*3+i]=m.x[t*3+i];o++}C.push((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/2,s*3,L.length*3)}
 return{position:P,normal:N,uv:U,extra:X,count:n*3,cells:new Float32Array(C)}}
/* (dev-67) plants in the street: troughs with soil, leaves and flower heads, and round shrubs with leaves on them. Were plain blocks. */
function tri87(t,a,b,c,na,nb,nc,k){t.v(...a,...na,0,0,k);t.v(...b,...nb,1,0,k);t.v(...c,...nc,0,1,k)}
function rnd87(e,o){let s=Math.imul(Math.round(e*37)+1013,374761393)^Math.imul(Math.round(o*37)+77,668265263);return()=>{s=Math.imul(s^s>>>15,2246822519)+1640531527|0;const v=s^s>>>13;return(v>>>0)/4294967296}}
// a leaf: folded along its middle; p foot, (dx,dy,dz) to its tip, w half its width; seen from above and outside
function blade87(t,p,dx,dy,dz,w,k){const L=Math.hypot(dx,dz)||1,sx=-dz/L*w,sz=dx/L*w,m=[p[0]+dx*.45,p[1]+dy*.55+w*.25,p[2]+dz*.45],a=[m[0]+sx,m[1]-w*.3,m[2]+sz],b=[m[0]-sx,m[1]-w*.3,m[2]-sz],e=[p[0]+dx,p[1]+dy,p[2]+dz],nx=dx/L*.45,nz=dz/L*.45,n1=[nx+sx/w*.4,.8,nz+sz/w*.4],n2=[nx-sx/w*.4,.8,nz-sz/w*.4];
 tri87(t,p,a,e,n1,n1,n1,k);tri87(t,p,e,b,n2,n2,n2,k)}
// a flower head: a low dome
function head87(t,x,y,z,r,k,a0){const N=6,q=[];for(let i=0;i<N;i++){const a=a0+i/N*6.2832;q.push([[x+Math.cos(a)*r,y-r*.45,z+Math.sin(a)*r],[Math.cos(a)*.8,.6,Math.sin(a)*.8]])}for(let i=0;i<N;i++){const[a,na]=q[i],[b,nb]=q[(i+1)%N];tri87(t,[x,y+r*.35,z],b,a,[0,1,0],nb,na,k)}}
// e,n,o where; s which way along; a how long; r colour of the flowers; box: 0 growing in a bed, else the trough's material+1
function To(t,e,n,o,s,a,r,box=0){const R=rnd87(e,o),c=Math.cos(s),S=Math.sin(s),P=(x,y,z)=>[e+c*x-S*z,n+y,o+S*x+c*z],h=a/2;let top=.1;
 if(box){const k=box-1,d=.15,H=.36,B=-.3,T=[[-h,-d],[h,-d],[h,d],[-h,d]];top=H-.035;
  for(let i=0;i<4;i++){const[x,z]=T[i],[X,Z]=T[(i+1)%4],nx=i===1?1:i===3?-1:0,nz=i===0?-1:i===2?1:0,N=[c*nx-S*nz,.1,S*nx+c*nz],g=.86,L=nx?2*d:a;
   It(t,P(x*g,B,z*g),P(X*g,B,Z*g),P(X,H,Z),P(x,H,z),N,[[0,0],[L,0],[L,H],[0,H]],[k]);
   // the rim, and the inside of it
   const i1=.88,iz=.78;It(t,P(x,H,z),P(X,H,Z),P(X*i1,H,Z*iz),P(x*i1,H,z*iz),[0,1,0],[[0,0],[L,0],[L,.05],[0,.05]],[k]);
   It(t,P(x*i1,H,z*iz),P(X*i1,H,Z*iz),P(X*i1,H-.06,Z*iz),P(x*i1,H-.06,z*iz),[-N[0],0,-N[2]],null,[k])}
  It(t,P(-h*.9,top,-d*.8),P(h*.9,top,-d*.8),P(h*.9,top,d*.8),P(-h*.9,top,d*.8),[0,1,0],null,[15])}
 const T9=leafy90(t);if(T9!==t){const u=h*.84,w=.085,y=top+.1,Q=[[-u,-w],[u,-w],[u,w],[-u,w]];for(let i=0;i<4;i++){const[x,z]=Q[i],[X,Z]=Q[(i+1)%4],nx=i===1?1:i===3?-1:0,nz=i===0?-1:i===2?1:0;It(t,P(x,top-.01,z),P(X,top-.01,Z),P(X*.93,y,Z*.5),P(x*.93,y,z*.5),[c*nx-S*nz,.4,S*nx+c*nz],null,[i%2?18:22])}It(t,P(-u*.93,y,-w*.5),P(u*.93,y,-w*.5),P(u*.93,y,w*.5),P(-u*.93,y,w*.5),[0,1,0],null,[r]);if(!T9)return;t=T9}
 const M=Math.max(3,Math.round(a/.17)),k2=r===19?20:r===20?21:19;
 for(let i=0;i<M;i++){const x=((i+.5)/M-.5)*a*.84+(R()-.5)*.05,z=(R()-.5)*.09,tall=.1+R()*.09,p=P(x,top,z),a0=R()*6.28,k=R()<.5?18:22;
  for(let j=0;j<6;j++){const w=a0+j*1.047+R()*.5,l=.08+R()*.06,u=j%2?tall*.9:tall*.45;blade87(t,[p[0]+Math.cos(w)*.015,p[1]+u*.35,p[2]+Math.sin(w)*.015],Math.cos(w)*l,u*.65,Math.sin(w)*l,.03+R()*.014,j%3?k:k===18?22:18)}
  for(let j=0;j<3;j++){const w=a0+2.1*j+R(),l=.03+R()*.05;head87(t,p[0]+Math.cos(w)*l,p[1]+tall+.015+R()*.045,p[2]+Math.sin(w)*l,.026+R()*.016,i%4===2&&j===1?k2:r,a0)}}}
function hs(t,e,n,o,s,a,r){const T9=leafy90(t);if(T9!==t){ // for all distances: a plain bush of 35 triangles, just inside the leafy one
  const N=7,W=[[.68,-.05,-.1],[.93,.36,.3],[.58,.8,.8]],V=(j,i)=>{const g=i/N*6.2832+r,f=s*W[j][0]*(.9+.12*Math.sin(i*2.3+r*5));return[e+Math.cos(g)*f,n+a*W[j][1],o+Math.sin(g)*f]},M=(j,i)=>{const g=i/N*6.2832+r,u=W[j][2];return[Math.cos(g)*(1-u*.6),u,Math.sin(g)*(1-u*.6)]};
  for(let i=0;i<N;i++){const h=(i+1)%N;for(let j=0;j<2;j++){tri87(t,V(j,i),V(j+1,h),V(j,h),M(j,i),M(j+1,h),M(j,h),18);tri87(t,V(j,i),V(j+1,i),V(j+1,h),M(j,i),M(j+1,i),M(j+1,h),18)}tri87(t,V(2,i),[e,n+a*.94,o],V(2,h),M(2,i),[0,1,0],M(2,h),18)}
  if(!T9)return;t=T9}const R=rnd87(e+r,o-r),N=9,rows=[[.7,-.05,-.1],[.98,.26,.1],[.9,.62,.5],[.52,.88,.85]],pt=[],nm=[];
 for(const[w,y,u]of rows){const p=[],q=[];for(let i=0;i<N;i++){const g=i/N*6.2832+r,f=s*w*(.86+R()*.26);p.push([e+Math.cos(g)*f,n+a*(y+(y>0?(R()-.5)*.09:0)),o+Math.sin(g)*f]);q.push([Math.cos(g)*(1-u*.6),u,Math.sin(g)*(1-u*.6)])}pt.push(p);nm.push(q)}
 for(let j=0;j<3;j++)for(let i=0;i<N;i++){const h=(i+1)%N;tri87(t,pt[j][i],pt[j+1][h],pt[j][h],nm[j][i],nm[j+1][h],nm[j][h],18);tri87(t,pt[j][i],pt[j+1][i],pt[j+1][h],nm[j][i],nm[j+1][i],nm[j+1][h],18)}
 for(let i=0;i<N;i++){const h=(i+1)%N;tri87(t,pt[3][i],[e,n+a,o],pt[3][h],nm[3][i],[0,1,0],nm[3][h],18)}
 // shoots standing out of it, so its edge is not a clean line
 for(let i=0;i<22;i++){const g=i*2.4+r,j=1+i%3,p=pt[j][Math.floor(((g-r)%6.2832+6.2832)%6.2832/6.2832*N)%N],u=nm[j][0][1],l=s*(.2+R()*.16);blade87(t,[p[0]*.96+e*.04,p[1]-.01,p[2]*.96+o*.04],Math.cos(g)*l*(1-u*.5),l*(.35+u*.7),Math.sin(g)*l*(1-u*.5),l*.3,i%2?22:18)}}
