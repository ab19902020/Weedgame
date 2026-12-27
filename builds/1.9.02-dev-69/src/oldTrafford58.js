// (dev-58) Old Trafford, one to one. Four stands on their mapped outlines round a 105 x 68 m pitch, in the ground's own frame:
// u east along the touchline, v south, heights in metres above the grass. North: three tiers under a 58.5 m cantilever; East and
// West: two tiers; the north corners filled in; South: one tier with the old tunnel and the dugouts; the players' tunnel in the
// south-west corner; the tinted glass front and the shop on the east side; the clock where the east and south stands meet.
const OT58={w351220227:'N',w351220229:'W',w351220231:'E',w351220232:'S'};
const OTF58={x:-5246.45,z:-13761.79,a:Math.atan2(-37.51,107.35),y:20.78,
 out:{N:[[-118.9,-45.5],[-118.2,-54.8],[-115.9,-63.9],[-113,-71.2],[-108.7,-71.9],[-89.8,-90.9],[-88.7,-94.9],[-81,-98.6],[-72.4,-100.7],[-59.5,-102.4],[58.7,-101.6],[69.2,-100.2],[78.2,-98.5],[85.7,-95.2],[87.3,-89.9],[105.5,-71.9],[110.6,-71.1],[114.1,-63.8],[116.2,-55],[117.1,-44.4]],
  E:[[117.1,-44.4],[117.1,-35.7],[123.4,-35.7],[123.4,-26.3],[125.6,-14.4],[126.4,-2.3],[125.5,9.8],[123.5,21.8],[123.5,32.3],[117.3,32.3],[117.2,41.3]],
  W:[[-118.9,-45.5],[-123.9,-45.5],[-123.8,-25.8],[-120.6,-25.8],[-120.5,-6.6],[-123.7,-6.5],[-123.7,2.8],[-120.4,2.8],[-120.3,22.2],[-123.5,22.3],[-123.4,41.5],[-118.7,41.5]],
  S:[[101.3,41.5],[99.9,46.7],[97.3,53.3],[93.9,59.6],[87.8,63.8],[82.5,68.6],[77,72.1],[70.6,75.2],[58.3,76.2],[59.5,86.7],[58.3,88.5],[-57.9,89.2],[-64.7,87.9],[-71.1,86],[-67.4,75.4],[-76.9,70.6],[-82.9,65.9],[-88.2,60],[-92.3,53.9],[-97.9,53],[-98.9,46.8],[-100.5,41.5]]}};
const FONT58={A:'0e11111f111111',B:'1e11111e11111e',C:'0e11101010110e',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',H:'1111111f111111',I:'0e04040404040e',M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',' ':'00000000000000'};
// every painted board is on one sheet, so all of them are one material
let sheet58;const boards58=new Map;function sign58(key,w,h,draw,px=24){if(boards58.has(key))return boards58.get(key);if(!sheet58){const c=document.createElement('canvas');c.width=2048;c.height=1024;const t=new Ae(c);t.colorSpace=ie;t.anisotropy=4;const m=new ze({side:Ot,roughness:.7,alphaTest:.35}),T=pe(t);m.colorNode=T;m.emissiveNode=T.rgb.mul(Z.night).mul(.9);haze56(m);sheet58={g:c.getContext('2d'),t,m,x:0,y:0,h:0}}
 const S=sheet58,W=Math.round(w*px),H2=Math.round(h*px);if(S.x+W>2048){S.x=0;S.y+=S.h+6;S.h=0}S.g.save();S.g.translate(S.x,S.y);S.g.beginPath();S.g.rect(0,0,W,H2);S.g.clip();draw(S.g,W,H2);S.g.restore();S.t.needsUpdate=true;if(S.y+H2>1024)console.warn('sign sheet full',key);const b=[S.x/2048,1-(S.y+H2)/1024,(S.x+W)/2048,1-S.y/1024];S.x+=W+6;S.h=Math.max(S.h,H2);boards58.set(key,b);return b}
const text58=(txt,col,bg,k=.74,font='800')=>(g,w,h)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}g.fillStyle=col;let f=h*k;g.font=`${font} ${f}px Arial,Helvetica,sans-serif`;const m=g.measureText(txt).width;if(m>w*.96)f*=w*.96/m;g.font=`${font} ${f}px Arial,Helvetica,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h*.53)};
// a board that follows a line of points
function strip58(k,pts,y0,y1,b,rev){const p=[],uv=[],ix=[];let L=0;const D=[0];for(let i=1;i<pts.length;i++)D.push(L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));pts.forEach((q,i)=>{const t=D[i]/L,s=b[0]+(b[2]-b[0])*(rev?1-t:t);p.push(...k.P(q[0],y0,q[1]),...k.P(q[0],y1,q[1]));uv.push(s,b[1],s,b[3]);if(i){const j=i*2;ix.push(j-2,j,j+1,j-2,j+1,j-1)}});const g=new Zt;g.setAttribute('position',new Pt(p,3));g.setAttribute('uv',new Pt(uv,2));g.setIndex(ix);g.computeVertexNormals();return new at(g,sheet58.m)}
function trafford58(k,o){
 const S=OT58[o.oid],y=OTF58.y-o.base,RED='#b3161f',WH='#d6dadc',GREY='#a6aeb2',DK='#1a1e22',CON='#a9aaa6';k.set(OTF58.x-o.x0,OTF58.z-o.z0,OTF58.a);
 const P=(u,h,v)=>k.P(u,h+y,v),out=OTF58.out[S],q4=(a,b,c,d,u0,v0,u1,v1,col,lay)=>k.quad(P(...a),P(...b),P(...c),P(...d),u0,v0,u1,v1,col,lay),wall=(r,h0,h1,op)=>k.walls(r.map(p=>k.at(...p)),h0===null?o.lo:h0+y,h1+y,op,false),bar=(a,b,t,c=WH,t1)=>k.bar(P(...a),P(...b),t,c,t1),box=(u,v,w,d,h0,h1,op,w1,d1,a)=>k.box(u,v,w,d,h0===null?o.lo:h0+y,h1+y,op,w1,d1,a);
 // how far out the back wall is from a point along a direction
 const all=[...OTF58.out.N,...OTF58.out.E,...OTF58.out.S,...[...OTF58.out.W].reverse()],ray=(u,v,a,b)=>{let R=0;for(let i=0;i<all.length;i++){const p=all[i],q=all[(i+1)%all.length],ex=q[0]-p[0],ey=q[1]-p[1],D=a*ey-b*ex;if(Math.abs(D)<1e-9)continue;const r=((p[0]-u)*ey-(p[1]-v)*ex)/D,s=((p[0]-u)*b-(p[1]-v)*a)/D;if(r>0&&s>=-1e-6&&s<=1.000001&&(!R||r<R))R=r}return R};
 // stations: where a row starts (u,v), which way it climbs (a,b), the length along the row, the depth to the back wall
 const F=6.3,mk=(u,v,a,b,s,t)=>({u:u+a*F,v:v+b*F,a,b,s,t,D:ray(u,v,a,b)-F}),line=(u0,v0,u1,v1,a,b,n)=>{const r=[],L=Math.hypot(u1-u0,v1-v0);for(let i=0;i<=n;i++)r.push(mk(u0+(u1-u0)*i/n,v0+(v1-v0)*i/n,a,b,L*i/n,i/n));return r},fan=(u,v,a0,a1,n)=>{const r=[];for(let i=0;i<=n;i++){const t=a0+(a1-a0)*i/n;r.push(mk(u,v,Math.cos(t),Math.sin(t),Math.abs(a1-a0)*28*i/n,i/n))}return r};
 const at=(q,d,h)=>P(q.u+q.a*d,h,q.v+q.b*d),mid=(A,t)=>{const x=t*(A.length-1),i=Math.min(A.length-2,Math.floor(x)),f=x-i,a=A[i],b=A[i+1],l=(m,n)=>m+(n-m)*f,h=Math.hypot(l(a.a,b.a),l(a.b,b.b));return{u:l(a.u,b.u),v:l(a.v,b.v),a:l(a.a,b.a)/h,b:l(a.b,b.b)/h,s:l(a.s,b.s),t,D:l(a.D,b.D)}};
 // one tier of seats: T(q) = [d0,h0,d1,h1]
 const tier=(A,T,op={})=>{const m=4,c=op.bow??.07,Y=(q,f)=>{const[,h0,,h1]=T(q);return h0+(h1-h0)*(f-c*4*f*(1-f))},X=(q,f)=>{const[d0,,d1]=T(q);return d0+(d1-d0)*f},R=(q,f,e=0)=>at(q,X(q,f),Y(q,f)+e);k.fl=-.55;
  for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1],ta=T(a),tb=T(b);
   for(let j=0;j<m;j++){const f=j/m,g=(j+1)/m;k.quad(R(a,f),R(b,f),R(b,g),R(a,g),a.s/3,X(a,f)/3.2,b.s/3,X(a,g)/3.2,RED,'seats')}
   k.quad(at(a,ta[0],ta[1]-1.25),at(b,tb[0],tb[1]-1.25),at(b,tb[0],tb[1]+.02),at(a,ta[0],ta[1]+.02),0,0,2,.4,op.front||WH,'plain');k.quad(at(a,ta[0]-.02,ta[1]-.5),at(b,tb[0]-.02,tb[1]-.5),at(b,tb[0]-.02,tb[1]-.1),at(a,ta[0]-.02,ta[1]-.1),0,0,2,.2,'#c01a22','plain');
   // the boxes behind the last row
   if(op.glass){const h=op.glass;k.quad(at(a,ta[2]+.1,ta[3]),at(b,tb[2]+.1,tb[3]),at(b,tb[2]+.1,tb[3]+h),at(a,ta[2]+.1,ta[3]+h),a.s/4,0,b.s/4,1,'#6d8791','curtain');k.quad(at(a,ta[2]-1.9,ta[3]+h),at(b,tb[2]-1.9,tb[3]+h),at(b,tb[2]+.1,tb[3]+h),at(a,ta[2]+.1,ta[3]+h),0,0,2,.5,'#8b9093','plain')}
   if(op.back){k.quad(at(a,ta[2]+.1,ta[3]),at(b,tb[2]+.1,tb[3]),at(b,tb[2]+.1,op.back(b)),at(a,ta[2]+.1,op.back(a)),a.s/6,0,b.s/6,1,op.bcol||'#8f979b',op.bsty||'panel')}}
  // gangways, with a way out from every second one
  const L=A.at(-1).s,n=Math.max(1,Math.round(L/(op.gap||11.5)));for(let i=op.ends?0:1;i<=(op.ends?n:n-1);i++){const q=mid(A,i/n),w=.58,sd=(d,h,e)=>P(q.u+q.a*d-q.b*e,h,q.v+q.b*d+q.a*e);for(let j=0;j<m;j++){const f=j/m,g=(j+1)/m;k.quad(sd(X(q,f),Y(q,f)+.07,-w),sd(X(q,f),Y(q,f)+.07,w),sd(X(q,g),Y(q,g)+.07,w),sd(X(q,g),Y(q,g)+.07,-w),0,0,.4,3,'#c9c8c2','plain')}
   if(i%2&&!op.novom){const f=op.vom||.42,d=X(q,f),h=Y(q,f),H=2.3,e=1.7,B=d+H/((T(q)[3]-T(q)[1])/(T(q)[2]-T(q)[0]));k.quad(sd(d,h-.1,-e),sd(d,h-.1,e),sd(d,h+H,e),sd(d,h+H,-e),0,0,1,1,DK,'plain');k.quad(sd(d,h+H,-e),sd(d,h+H,e),sd(B,h+H+.05,e),sd(B,h+H+.05,-e),0,0,1,1,CON,'plain');for(const s of[-1,1])k.tri(sd(d,h-.1,s*e),sd(d,h+H,s*e),sd(B,h+H,s*e),[0,0],[0,1],[1,1],CON,'plain')}}
  // a word in white seats: rows of the font on the rake
  if(op.word){const W=op.word,px=op.px||.92,w=(W.length*6-1)*px,q=mid(A,.5),f0=op.at||.3,D=T(q)[2]-T(q)[0],r=op.row||1.5;[...W].forEach((ch,ci)=>{const F2=FONT58[ch]||FONT58[' '];for(let j=0;j<7;j++){const bits=parseInt(F2.substr(j*2,2),16);let s=0;for(let i=0;i<=5;i++){const on=i<5&&bits>>(4-i)&1;if(on&&!s)s=i+1;if(!on&&s){const x=(n)=>(-w/2+(ci*6+n)*px)*(op.flip?-1:1),fa=f0+(6-j)*r/D,fb=f0+(7-j)*r/D-.004,YL=f=>{const j=Math.min(m-1,Math.floor(f*m)),t=f*m-j;return Y(q,j/m)*(1-t)+Y(q,(j+1)/m)*t},G=(e,f)=>P(q.u+q.a*X(q,f)-q.b*e,YL(f)+.06,q.v+q.b*X(q,f)+q.a*e);k.quad(G(x(s-1),fa),G(x(i),fa),G(x(i),fb),G(x(s-1),fb),0,0,(i-s+1)*px/3,r/3.2,'#f4f5f5','seats');s=0}}}})}k.fl=0};
 // a roof sheet: R(q) = [front depth, front height, back depth, back height]
 const roof=(A,R,G=9)=>{for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1],ra=R(a),rb=R(b),Y=(r,d)=>r[1]+(r[3]-r[1])*(d-r[0])/(r[2]-r[0]),n=4,ga=ra[0]+G,gb=rb[0]+G;
   k.fl=-.12;k.quad(at(a,ra[0],ra[1]),at(b,rb[0],rb[1]),at(b,gb,Y(rb,gb)),at(a,ga,Y(ra,ga)),a.s/5,0,b.s/5,G/5,'#dfe9ea','glassroof');
   for(let j=0;j<n;j++){const f=(r,g,t)=>g+(r[2]-g)*t,a0=f(ra,ga,j/n),a1=f(ra,ga,(j+1)/n),b0=f(rb,gb,j/n),b1=f(rb,gb,(j+1)/n);k.fl=-.2;k.quad(at(a,a0,Y(ra,a0)-.25),at(b,b0,Y(rb,b0)-.25),at(b,b1,Y(rb,b1)-.25),at(a,a1,Y(ra,a1)-.25),a.s/7,a0/7,b.s/7,a1/7,'#7f878b','seam');k.fl=0;k.quad(at(a,a0,Y(ra,a0)+.75),at(b,b0,Y(rb,b0)+.75),at(b,b1,Y(rb,b1)+.75),at(a,a1,Y(ra,a1)+.75),a.s/4,a0/4,b.s/4,a1/4,'#a9b1b5','seam')}
   k.fl=-.3;k.quad(at(a,ra[0],ra[1]-.75),at(b,rb[0],rb[1]-.75),at(b,rb[0],rb[1]+.85),at(a,ra[0],ra[1]+.85),0,0,2,.4,WH,'plain');k.fl=0;k.quad(at(a,ra[2],ra[3]-.8),at(b,rb[2],rb[3]-.8),at(b,rb[2],rb[3]+.85),at(a,ra[2],ra[3]+.85),0,0,2,.4,WH,'plain');
   // floodlights in a row along the front edge
   lamps.push([at(a,ra[0]+.5,ra[1]-1),at(b,rb[0]+.5,rb[1]-1)])}},lamps=[];
 // a white tube truss over the roof: two chords on the sheet, one above, laced, tied down at the back
 const truss=(q,r,H,n=7,w=1.2)=>{const Y=d=>r[1]+(r[3]-r[1])*(d-r[0])/(r[2]-r[0])+.85,d0=r[0]+1,d1=r[2]-.3,dp=d0+(d1-d0)*.68,T=d=>Y(d)+.35+H*(d<dp?Math.pow((d-d0)/(dp-d0),.8):1-(d-dp)/(d1-dp)*.55),A=(d,h,e)=>P(q.u+q.a*d-q.b*e,h,q.v+q.b*d+q.a*e),B=(a,b,t)=>k.bar(a,b,t,'#dfe3e5');for(const e of[-w,w])B(A(d0,Y(d0),e),A(d1,Y(d1),e),.34);const N=[];for(let i=0;i<=n;i++)N.push(d0+(d1-d0)*i/n);let p=null;for(const d of[...N,dp].sort((a,b)=>a-b)){const c=A(d,T(d),0);if(p)B(p,c,.46);p=c}for(let i=0;i<n;i++){const a=N[i],b=N[i+1],m=(a+b)/2;for(const e of[-w,w]){B(A(a,Y(a),e),A(m,T(m),0),.2);B(A(m,T(m),0),A(b,Y(b),e),.2)}}B(A(d1,T(d1),0),A(d1+.8,Y(d1)-7,0),.4)};
 // where a stand of more tiers ends beside a lower one: a wall under the seats, glass above them
 const end=(q,T,r,bot,n=5)=>{const[d0,h0,,]=T,d1=r[2]-.6,Y=d=>r[1]+(r[3]-r[1])*(d-r[0])/(r[2]-r[0])-.25,S2=d=>Math.min(Y(d)-.1,T[1]+(T[3]-T[1])*Math.min(1,(d-d0)/(T[2]-d0)));for(let i=0;i<n;i++){const a=d0+(d1-d0)*i/n,b=d0+(d1-d0)*(i+1)/n;k.quad(at(q,a,bot),at(q,b,bot),at(q,b,S2(b)+.9),at(q,a,S2(a)+.9),a/6,0,b/6,2,GREY,'panel');k.quad(at(q,a,S2(a)+.9),at(q,b,S2(b)+.9),at(q,b,Y(b)),at(q,a,Y(a)),a/5,0,b/5,2,'#d7e2e4','glassroof')}};
 const ex=new Gt,add=m=>{m.name='ot58';ex.add(m);return m},T1=()=>[0,.95,24,9.6],SM=t=>t*t*(3-2*t);
 const RN=()=>[2.5,45.4,60.4,42.8],RE=()=>[4,39.2,59.4,37],TE=()=>[22.4,13.6,50,33];
 if(S==='N'){
  // the middle of the ground is three tiers, and the corners two
  const A=line(-50.5,-35,50.5,-35,0,-1,12);tier(A,T1,{glass:2.9,ends:1});tier(A,()=>[22.4,13.6,37.6,22.4],{glass:2.8,ends:1,vom:.3});tier(A,()=>[35.6,26.3,57.6,40],{ends:1,back:()=>43,bow:.04,vom:.34});roof(A,RN,10);for(let i=0;i<=9;i++)truss(mid(A,.02+.96*i/9),RN(),8.4,8,1.5);
  for(const s of[-1,1]){const C=s<0?fan(-50.5,-35,Math.PI,Math.PI*1.5,10):fan(50.5,-35,0,-Math.PI/2,10),R=q=>{const t=SM(q.t),a=RE(),b=RN();return a.map((v,i)=>i===2?Math.min(q.D-.4,60.5):v+(b[i]-v)*t)};tier(C,T1,{glass:2.9,gap:9});tier(C,q=>[22.4,13.6,50+q.t*(1-q.t)*8,33+q.t*1.6],{gap:9,back:q=>R(q)[3]-.4});roof(C,R,9);for(const t of[.2,.5,.8]){const q=mid(C,t);truss(q,R(q),7.4,8,1.4)}
   // Flashing below the stair core and the joint with the main cantilever.
   box(s*99,-81.5,27,10,36.4,37.2,{col:GREY,topLay:'seam',under:true},27,10,s*Math.PI/4)
   bar([s*50.5,45.3,-43.8],[s*50.5,42.7,-101.7],.5)
   // the end of the third tier over the corner, and the stair tower with the roof's hub on top
   end(mid(A,s<0?0:1),[35.6,26.3,57.6,40],RN(),20);const x=s*101.5,v=-84;box(x,v,26.6,8,null,53,{sty:'panel',col:'#b0b7ba',top:'#aeb4b7'},26.6,8,s*Math.PI/4);const n=Math.SQRT1_2;for(const e of[-8.4,0,8.4])box(x+s*n*3.95+e*n,v-n*3.95+s*e*n,3.6,.5,2.4,50.5,{sty:'curtain',col:'#8fb0b2',bay:1.8,flo:3.8},3.6,.5,s*Math.PI/4);for(const e of[-9,9]){const bx=x+e*n,bz=v+s*e*n;bar([bx,53,bz],[bx,59,bz],.7);bar([bx,59,bz],[x-s*n*20,45,v+n*20],.4)}bar([x-9*n,59,v-s*9*n],[x+9*n,59,v+s*9*n],.5);box(x,v,27.2,8.6,51.9,53.2,{col:WH},27.2,8.6,s*Math.PI/4)}
  // outside: brick at the foot, silver cladding, long windows; three bays standing forward
  const W=(r,h)=>{wall(r,null,4.2,{sty:'brick',col:'#74453a'});wall(r,4.2,5,{sty:'plain',col:WH});wall(r,5,h>30?17:h-6,{sty:'panel',col:GREY});if(h>30){wall(r,17,24,{sty:'ribbon',col:'#a9b0b4',bay:6,flo:3.5});wall(r,24,h,{sty:'seam',col:GREY})}};W(out.slice(0,6),37.6);W(out.slice(5,10),41);W([[-59.5,-102.4],[58.7,-101.6]],43);W(out.slice(10,15),41);W(out.slice(14),37.6);
  for(const[a,b]of[[-59.5,-40.7],[-20.3,18.5],[36.7,58.6]]){const m=(a+b)/2,w=b-a;box(m,-105.3,w,6.4,null,4.6,{sty:'shop',col:'#5b6468',bay:4,flo:4.6});box(m,-105.3,w,6.4,4.6,34,{sty:'curtain',col:'#8fb0b2',bay:3.2,flo:3.7,top:'#b6bcbf'});for(let i=0;i<=Math.round(w/6.4);i++)box(a+i*w/Math.round(w/6.4),-108.6,.5,.5,null,34.6,{col:WH});box(m,-105.3,w+.8,7.2,34,35.2,{col:WH})}
  add(strip58(k,[[18.5,-109],[-20.3,-109]],y+29,y+32.6,sign58('saf',38,3.6,text58('SIR ALEX FERGUSON STAND','#d3121c','#f1f3f4',.7))));
  pitch58(k,y,add);
  // boards round the grass, and nets
  const T=['OLD TRAFFORD','THEATRE OF DREAMS','UNITED','STRETFORD END'],B0=sign58('ads',102,1.1,(g,W2,H2)=>{const n=8;for(let i=0;i<n;i++){g.fillStyle=i%2?'#14171a':'#b3111b';g.fillRect(i*W2/n,0,W2/n+1,H2);g.fillStyle='#fff';g.font=`800 ${H2*.7}px Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(T[i%4],(i+.5)*W2/n,H2*.55)}},20),bd=(r,n,s)=>add(strip58(k,r,y+.05,y+1.05,[B0[0]+(B0[2]-B0[0])*s/8,B0[1],B0[0]+(B0[2]-B0[0])*(s+n)/8,B0[3]]));bd([[-51,-38.2],[51,-38.2]],8,0);bd([[-7,37.4],[-51,37.4]],3,1);bd([[51,37.4],[7,37.4]],3,2);bd([[55.4,-34],[55.4,34]],5,3);bd([[-55.4,34],[-55.4,-34]],5,2);
  const net=sign58('net',7.32,2.44,(g,w,h)=>{g.strokeStyle='#f4f6f6';g.lineWidth=2.2;for(let i=0;i<=30;i++){g.beginPath();g.moveTo(i*w/30,0);g.lineTo(i*w/30,h);g.stroke()}for(let i=0;i<=10;i++){g.beginPath();g.moveTo(0,i*h/10);g.lineTo(w,i*h/10);g.stroke()}},50);for(const s of[-1,1]){const x=s*52.5;add(strip58(k,[[x+s*2.2,-3.66],[x+s*2.2,3.66]],y,y+2.3,net));for(const v of[-3.66,3.66])add(strip58(k,[[x,v],[x+s*2.2,v]],y,y+2.4,net))}
 }
 if(S==='E'||S==='W'){const s=S==='E'?1:-1,A=line(s*50.5,-35,s*50.5,35,s,0,9),B=line(s*50.5,-35,s*50.5,41.4,s,0,9);tier(A,T1,{glass:2.9,ends:1});tier(B,TE,{ends:1,back:()=>36.6,vom:.3,...S==='W'?{word:'STRETFORD END',flip:0,at:.37,px:.9,row:1.7,novom:0}:{}});roof(B,RE,9);for(let i=0;i<=7;i++)truss(mid(B,.02+.96*i/7),RE(),7.4,8,1.4);end(mid(B,1),TE(),RE(),4);wall([[s*115.2,41.4],[s>0?117.3:-118.9,41.4]],null,36.8,{sty:'panel',col:GREY});
  if(s>0){// the front: shop windows, tinted glass bowed out over the forecourt, white posts
   // (from pictures taken in 2025 and 2026) black doors under a white canopy, one great sheet of green glass bowed over the forecourt,
   // slatted wings, grey-blue cladding at the ends, red letters standing on top, and three white lattice frames holding the roof
   const r=out,G0=3.2,GT=G0+21.4,SL='#6f7f8c';for(const[a,b]of[[0,3],[7,10]]){const q=r.slice(a,b+1);wall(q,null,G0+4.2,{sty:'brick',col:'#8f3a30'});}
   for(const[a,b]of[[0,2],[8,10]]){const q=r.slice(a,b+1);wall(q,G0+4.2,G0+16.5,{sty:'ribbon',col:SL,bay:7,flo:4.1});wall(q,G0+16.5,G0+23,{sty:'panel',col:SL})}
   for(const[a,b]of[[2,3],[7,8]]){const q=r.slice(a,b+1);wall(q,G0+4.2,G0+23,{sty:'seam',col:'#6d8b8c'});for(let h=G0+5.4;h<G0+22.6;h+=.9)wall(q.map(p=>[p[0]+.12,p[1]]),h,h+.14,{col:'#8fa9a8'})}
   const c=r.slice(3,8);wall(c,null,G0+4.2,{col:'#17191c'});wall(c,G0+4.8,GT,{sty:'curtain',col:'#3fae9c',bay:1.55,flo:3.4});wall(c.map(p=>[p[0]+.12,p[1]]),GT,GT+.7,{col:'#30373b'});k.cap([...r.map(p=>k.at(...p)),k.at(113,41.3),k.at(113,-44.4)],G0+23+y,'#8d9498','seam');
   const cl=c.map((p,i)=>[0,...c.slice(1).map((q,j)=>Math.hypot(q[0]-c[j][0],q[1]-c[j][1]))].slice(0,i+1).reduce((a,b)=>a+b)),CL=cl.at(-1),on=(d,e=0)=>{let i=1;while(i<c.length-1&&d>cl[i])i++;const f=(d-cl[i-1])/(cl[i]-cl[i-1]),a=c[i-1],b=c[i],l=cl[i]-cl[i-1];return[a[0]+(b[0]-a[0])*f+(b[1]-a[1])/l*e,a[1]+(b[1]-a[1])*f-(b[0]-a[0])/l*e]};
   for(let i=0;i<=16;i++){const[u,v]=on(CL*i/16,.1);bar([u,G0+4.8,v],[u,GT,v],.09,'#c7d0d0')}for(let h=G0+8.2;h<GT;h+=3.4)for(let i=0;i<8;i++){const a=on(CL*i/8,.09),b=on(CL*(i+1)/8,.09);bar([a[0],h,a[1]],[b[0],h,b[1]],.08,'#2c4a49')}
   // the doors, lit from inside, with their names
   const dr=[['MEGASTORE',.1],['ENTRANCE',.27],['MEGASTORE',.72],['EXIT',.9]];for(const[t,f]of dr){const a=on(CL*f-2.9,.14),b=on(CL*f+2.9,.14);wall([a,b],G0-.4,G0+2.9,{sty:'curtain',col:'#c9b48a',bay:1.45,flo:3.3});add(strip58(k,[on(CL*f-2.5,.2),on(CL*f+2.5,.2)],y+G0+3,y+G0+3.95,sign58('d'+t,5,.95,text58(t,'#ffffff','#17191c',.62),40),1))}for(const f of[.42,.5,.58]){const a=on(CL*f-1.7,.14),b=on(CL*f+1.7,.14);wall([a,b],G0-.4,G0+3.1,{sty:'panel',col:'#2d3135'})}
   for(let i=0;i<10;i++){const a=on(CL*i/10,.05),b=on(CL*(i+1)/10,.05),A=on(CL*i/10,2.1),B=on(CL*(i+1)/10,2.1);for(const h of[G0+4.25,G0+4.7])q4([a[0],h,a[1]],[b[0],h,b[1]],[B[0],h,B[1]],[A[0],h,A[1]],0,0,2,1,'#e6eaeb','plain');q4([A[0],G0+4.25,A[1]],[B[0],G0+4.25,B[1]],[B[0],G0+4.7,B[1]],[A[0],G0+4.7,A[1]],0,0,2,.2,'#f1f4f4','plain')}
   box(128.6,-2.3,2.6,3.4,G0+4.2,G0+4.72,{col:'#e6eaeb',under:true});
   // the open concourse above, the white fascia, and the letters
   wall([[116.6,-44.4],[116.6,41.3]],G0+23,32.4,{col:'#2c3135'});wall([[117.1,-44.4],[117.1,41.3]],32.4,36.9,{sty:'seam',col:'#c3cacd'});for(let i=0;i<=11;i++){const v=-42+i*7.4;bar([117.6,G0+23,v],[117.6,33,v],.35,'#d5dadc');bar([117.6,G0+23,v],[117.6,32.6,v+3.7],.22,'#d5dadc')}
   for(const[e,kk,co]of[[.6,'mu','#d3121c'],[.25,'mu2','#7d0a11']])add(strip58(k,Array.from({length:9},(_,i)=>on(CL*(.13+.74*i/8),e)),y+GT+.55,y+GT+4.3,sign58(kk,37,3.75,text58('MANCHESTER UNITED',co,null,.95,'900')),1));for(let i=0;i<=12;i++){const[u,v]=on(CL*(.13+.74*i/12),.2);bar([u,GT,v],[u,GT+.9,v],.12,'#3a4145')}
   // the frames
   const fr=(cu,cv,a,w,d,h0,h1,legs)=>{const C=Math.cos(a),S1=Math.sin(a),X=(i,j,h)=>[cu+i*w/2*C-j*d/2*S1,h,cv+i*w/2*S1+j*d/2*C],m=5,LK=[[-1,-1],[1,-1],[1,1],[-1,1]],W3='#eef1f2';for(const[i,j]of LK)bar(X(i,j,legs?.(i,j)??h0),X(i,j,h1),.5,W3);for(let n=0;n<=m;n++){const h=h0+(h1-h0)*n/m;for(let q=0;q<4;q++){const A=LK[q],B=LK[(q+1)%4];bar(X(...A,h),X(...B,h),.26,W3);if(n<m){const g=h0+(h1-h0)*(n+1)/m;n%2?bar(X(...A,h),X(...B,g),.2,W3):bar(X(...B,h),X(...A,g),.2,W3)}}}};
   fr(119.5,-2,0,9,8.4,37,56.5,(i,j)=>i>0?GT+.6:36.5);for(const s of[-1,1]){const v=-2+s*38;fr(117,v,s*.5,9,8,37,53,()=>36.5);for(const e of[-3.4,3.4])bar([125.3,G0+4.6,v-s*7+e*.8],[121.6,38.6,v-s*2+e],.5,'#eef1f2');for(let i=0;i<4;i++){const X=(t,e)=>[125.3-3.7*t,G0+4.6+(38.6-G0-4.6)*t,v-s*(7-5*t)+e*(2.7+.7*t)],a=i/4,b=(i+1)/4;bar(X(b,-1),X(b,1),.22,'#eef1f2');bar(X(a,i%2?1:-1),X(b,i%2?-1:1),.18,'#eef1f2')}
    // the long beams between them
    for(const h of[46.5,50.5])bar([119,h,-2+s*4.2],[118,h-1,v-s*4],.34,'#eef1f2');for(let i=0;i<8;i++){const a=-2+s*(4.2+i*3.7),b=a+s*3.7;bar([119,i%2?50.3:46.3,a],[118.6,i%2?46:50,b],.18,'#eef1f2')}
    for(const e of[-2,2])box(120.8+e*.2,v+s*4.6+e,.5,1.5,50.6,52.6,{col:'#dfe5e6'})}
   // flags on the canopy of letters
   for(const[f,co]of[[.04,'#c1121f'],[.96,'#f3f3ef']]){const[u,v]=on(CL*f,-.6);bar([u,GT,v],[u,GT+7,v],.12,'#e6eaeb');q4([u,GT+5.2,v],[u,GT+5.2,v+2.4],[u,GT+6.8,v+2.4],[u,GT+6.8,v],0,0,1,1,co,'plain')}
   // the Munich clock and the plaque, by the corner of the two stands
   box(118.1,39,1.2,2.6,G0+4.4,G0+8.4,{col:'#b3111b',top:'#8c0d15',under:true});for(const f of['u','U'])k.clock(118.1+(f==='u'?.6:-.6),39,G0+6.9+y,2.2,f,'#f3f3ef');add(strip58(k,[[118.75,40.2],[118.75,37.8]],y+G0+4.5,y+G0+5.7,sign58('munich',2.4,1.2,(g,w,h)=>{g.fillStyle='#f3f3ef';g.fillRect(0,0,w,h);g.fillStyle='#111';g.textAlign='center';g.font=`800 ${h*.36}px Arial,sans-serif`;g.fillText('FEB 6th 1958',w/2,h*.42);g.fillText('MUNICH',w/2,h*.84)},80)));
   box(117.5,36.2,.3,2.6,1,G0+1.6,{col:'#2b2f2d'});
  }else{const W=(h0,h1,op)=>wall(out,h0,h1,op);W(null,4.2,{sty:'brick',col:'#74453a'});W(4.2,5,{sty:'plain',col:WH});W(5,15.8,{sty:'ribbon',col:'#a9b0b4',bay:6,flo:3.6});W(15.8,23,{sty:'seam',col:GREY});k.cap([...out.map(p=>k.at(...p)),k.at(-114,41.5),k.at(-114,-45.5)],23+y,'#b9bfc2','seam');wall([[-118.4,-45.5],[-118.4,41.5]],23,36.8,{sty:'panel',col:GREY});for(const[a,b]of[[-25.8,-6.6],[2.8,22.2]])box(-120.2,(a+b)/2,1,b-a-3,5,22,{sty:'curtain',col:'#8fb0b2',bay:3.2,flo:3.4});add(strip58(k,[[-60.45,15],[-60.45,-15]],y+38.1,y+40.3,sign58('se',30,2.2,text58('STRETFORD END','#c1121f','#e9edee',.86,'900'))));add(strip58(k,[[-79.05,33],[-79.05,-33]],y+12.45,y+13.55,sign58('seb',66,1.1,(g,W2,H2)=>{const T=[['ONE LOVE','#111','#fff'],['STRETFORD END','#b3111b','#fff'],['RED ARMY','#111','#f6d43a'],['FOR EVERY MANC A RELIGION','#f3f3f0','#b3111b'],['THE FLOWERS OF MANCHESTER','#111','#fff'],['20 TIMES','#b3111b','#f6d43a']],w=[8,12,8,17,17,8],S9=70;let x=0;T.forEach((t,i)=>{const l=W2*w[i]/S9;g.save();g.translate(x,0);text58(t[0],t[2],t[1],.74,'900')(g,l,H2);g.restore();x+=l})},20)));add(strip58(k,[[-119,-14],[-119,12]].map(p=>[p[0],p[1]]),y+26.6,y+30.6,sign58('ot',26,4,text58('OLD TRAFFORD','#c40f19',null,.95,'900'))))}
 }
 if(S==='S'){
  const D=q=>Math.min(34.5,q.D-3.2),TS=q=>[0,.95,D(q),.95+D(q)*.4],top=q=>Math.min(18.2,TS(q)[3]+3.2),RS=q=>[4,21.6,q.D-.3,19.2],A=line(50.5,35,-50.5,35,0,1,12),b0=A.map(q=>({...q,D:34.2+6}));
  tier(b0,TS,{ends:1,back:()=>19.3,bsty:'curtain',bcol:'#6d8791',word:'MANCHESTER UNITED',px:.86,row:1.75,at:.38,novom:1});roof(b0,()=>[4,21.6,40,19.4],8);for(let i=0;i<=11;i++)truss(mid(b0,.01+.98*i/11),[4,21.6,40,19.4],3.6,7,1);
  for(const s of[-1,1]){const C=s>0?fan(50.5,35,0,Math.PI/2,10):fan(-50.5,35,Math.PI,Math.PI/2,10);C.forEach(q=>q.D=Math.max(14,q.D));tier(C,TS,{gap:9,back:q=>RS(q)[3]-.2,bcol:'#a0a6a8'});
   // (its roof starts south of the end wall of the two-tier stand)
   const c2=C.slice(1).map(q=>{const m=(42-q.v)/Math.max(.05,q.b);return{...q,m:Math.max(4,m)}}).filter(q=>q.m<q.D-6);// Bridge the triangular slit between the first roof rib and the end stand.
   if(c2.length){
    const q=c2[0],a=at(q,q.m,21.4),b=at(q,q.D-.3,19.4)
    const c=P(s*101.4,19.4,41.4),d=P(s*60.8,21.4,41.4)
    k.quad(a,b,c,d,0,0,8,1,'#cbd2d6','seam')
    k.bar(d,a,.36,WH);k.bar(b,c,.45,WH)
   }
   roof(c2,q=>[q.m,21.4,Math.max(q.D-.3,q.m+4),19.4],4);for(const t of[.45,.75]){const q=mid(C,t),r=[Math.max(4,(43-q.v)/q.b),21.4,q.D-.3,19.4];truss(q,r,3.4,6,1)}}
  // Return the south facade into both end stands. Work from mapped endpoints
  // so the clock, east shop and players' tunnel stay in their own frames.
  for(const s of [-1,1]){
   const p=s>0?out[0]:out.at(-1),q=s>0?OTF58.out.E.at(-1):OTF58.out.W.at(-1)
   const join=[p,q],L=Math.abs(p[0]-q[0]),X=t=>p[0]+(q[0]-p[0])*t
   wall(join,null,4.2,{sty:'brick',col:'#74453a'})
   wall(join,4.2,5,{sty:'plain',col:WH})
   wall(join,5,12.4,{sty:'ribbon',col:'#899ca5',bay:4,flo:3.7})
   wall(join,12.4,19.4,{sty:'seam',col:GREY})
   for(let j=0;j<=4;j++){
    const u=X(j/4)
    box(u,41.65,.38,.55,null,19.6,{col:WH})
    if(j<4)box(X((j+.5)/4),41.72,L/4-.5,.32,3.65,4.15,{col:RED})
   }
   box(X(.5),39.4,L+.2,4.6,19.15,19.55,{col:WH,under:true})
   wall([[p[0],41.32],[s*115.3,41.32]],19.4,36.85,{sty:'panel',col:GREY})
   for(let i=0;i<4;i++)bar([X(i/4),i%2?35:20,41.55],[X((i+1)/4),i%2?20:35,41.55],.32)
   box(s*88.5,41.42,56.1,1.45,36.25,36.75,{col:GREY,under:true})
  }
  // outside: brick below, cladding above, over the railway
  wall(out,null,7.4,{sty:'brick',col:'#74453a'});wall(out,7.4,8.2,{sty:'plain',col:WH});wall(out,8.2,12.4,{sty:'ribbon',col:'#a6aeb2',bay:5,flo:4.2});wall(out,12.4,19.2,{sty:'seam',col:GREY});const c=[[58.3,76],[59.5,86.7],[58.3,88.5],[-57.9,89.2],[-64.7,87.9],[-67.4,75.4]];k.cap(c.map(p=>k.at(...p)),19.2+y,'#a9afb2','seam');box(0,84.4,96,5,19.2,21.4,{sty:'panel',col:'#b9bfc2',top:'#9aa0a3'});for(let i=0;i<6;i++)box(-40+i*16,80,4,2.4,19.4,20.9,{col:'#9aa1a5',top:'#83898c'});
  add(strip58(k,[[-22,89.5],[22,89.3]],y+13.2,y+16.4,sign58('sbc',44,3.2,text58('SIR BOBBY CHARLTON STAND','#d3121c','#eef1f2',.78)),0));
  // the old tunnel in the middle with a dugout each side, raised above the touchline; brick round them
  k.fl=-.5;box(0,41.6,5.2,5,0,2.7,{col:DK,top:'#9b2a2a',under:true});box(0,39,5.8,.4,2.3,3.1,{col:'#b3111b',top:'#b3111b'});for(const s of[-1,1]){box(s*2.9,41,.5,4.6,0,2.9,{sty:'brick',col:'#74453a'});const u=s*10.6;box(u,40.6,11.4,3.4,0,.75,{sty:'brick',col:'#74453a',top:CON});for(const j of[0,1])for(let i=0;i<9;i++)box(u-4.8+i*1.2,40+j*1.3,.62,.55,.75+j*.35,1.75+j*.35,{col:'#a5121b'});box(u,42.2,11.6,.3,.75,3,{col:'#3a4146'});q4([u-5.7,3,42.2],[u+5.7,3,42.2],[u+5.7,2.7,39.6],[u-5.7,2.7,39.6],0,0,3,1,'#cfdadd','glassroof');for(const e of[-5.6,5.6])bar([u+e,.7,39.6],[u+e,2.7,39.6],.12)}
  // the players' tunnel in the south-west corner, and its red awning
  const t=Math.PI*.75,cu=-50.5+Math.cos(t)*F,cv=35+Math.sin(t)*F,g=(d,e,h)=>[cu+Math.cos(t)*d-Math.sin(t)*e,h,cv+Math.sin(t)*d+Math.cos(t)*e];q4(g(-.1,-2.6,0),g(-.1,2.6,0),g(-.1,2.6,3.1),g(-.1,-2.6,3.1),0,0,1,1,DK,'plain');for(let i=0;i<5;i++){const a=i/5*Math.PI,b=(i+1)/5*Math.PI,X=x=>[Math.cos(x)*2.6,2.1+Math.sin(x)*1.1];q4(g(.5,...X(a)),g(-6.5,...X(a)),g(-6.5,...X(b)),g(.5,...X(b)),0,0,1,.3,i%2?'#f0f0ee':'#b3111b','plain')}for(const e of[-2.6,2.6])for(const d of[-6.4,-3])bar(g(d,e,0),g(d,e,2.2),.1);k.fl=0;
 }
 // the lights under the roof edge
 if(lamps.length){const p=[];for(const[a,b]of lamps){const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/3.6));for(let i=0;i<n;i++){const f=(i+.5)/n;p.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f])}}const m=new we(new St(.8,.34,.34),lamp58(),p.length),M=new zt;p.forEach((q,i)=>m.setMatrixAt(i,M.makeTranslation(...q)));m.frustumCulled=false;add(m)}
 return ex}
// grass to stand on: a flat deck over the uneven ground, for anyone who drops in
function deck58(W,x,z,c,s,y){const f=(u,v)=>({x:x+u*c-v*s,z:z+u*s+v*c}),a=f(-60,44.5),q=[a.x,a.z,-s,c,c,s,120,y,y,89],S=new Set;for(let u=0;u<=120;u+=8)for(let v=0;v<=89;v+=8){const p=f(-60+u,44.5-v);S.add((p.x>>5)*65536+(p.z>>5))}for(const k of S){const l=W.decks.get(k);if(l&&l.some(e=>e[0]===q[0]&&e[1]===q[1]))continue;l?l.push(q):W.decks.set(k,[q])}}
// the way in: from the shop doors to the players' tunnel and back, and the grass to stand on
class Ground58{constructor(P,W){this.G=P;const f=(u,v)=>{const c=Math.cos(OTF58.a),s=Math.sin(OTF58.a);return{x:OTF58.x+u*c-v*s,z:OTF58.z+u*s+v*c}};deck58(W,OTF58.x,OTF58.z,Math.cos(OTF58.a),Math.sin(OTF58.a),OTF58.y);this.out=f(128.4,2.2);this.in=f(-49.2,33.8);}
 hook(){const F=this.G.flight,p=F.prompt.bind(F),u=F.use.bind(F);this.on=1;F.prompt=()=>{const q=p();if(q||F.panel||F.active)return q;const d=this.near();return d?{text:d>0?'Walk out onto the pitch':'Leave the ground'}:null};F.use=()=>{if(u())return true;const d=!F.active&&this.near();if(!d)return false;this.go(d);return true}}
 near(){const m=this.G.brothers.me;if(m.vehicle||m.inside)return 0;return Math.hypot(m.x-this.out.x,m.z-this.out.z)<2.6?1:Math.hypot(m.x-this.in.x,m.z-this.in.z)<2.6?-1:0}
 go(d){const P=this.G,m=P.brothers.me;if(P.interiors.fade.dir)return;P.interiors.fadeOut(()=>{const e=d>0?this.in:this.out,h=OTF58.a+(d>0?-Math.PI*.2:0);m.x=e.x+Math.cos(h)*(d>0?3.4:3);m.z=e.z+Math.sin(h)*(d>0?3.4:3);if(d>0)m.y=OTF58.y+.02;else{m.y=0;P._needGround=true}m.heading=h;P.brothers.cam.yaw=h+Math.PI;P.brothers.vel&&(P.brothers.vel.x=P.brothers.vel.z=0);P.hud.toast(d>0?'Old Trafford \u00b7 the Theatre of Dreams':'Sir Matt Busby Way',4)})}}
let lampM58;function lamp58(){if(lampM58)return lampM58;const m=new Qt;m.colorNode=Q(H(.16,.17,.18),H(5.2,5.4,5.8),Z.night);return lampM58=m}
// the pitch: cross-cut grass, every line, both boxes, arcs and corners
let turfM58;function turf58(){if(turfM58)return turfM58;
 // u along, v across, in metres from the centre spot; every line keeps its true width and fades instead of breaking up when it is thinner than a pixel
 const m=new ze({roughness:.93}),q=re(),u=q.x,v=q.y,U=Rt(u),V1=Rt(v),fu=ka(u).max(.004),fv=ka(v).max(.004),in1=V(U,52.52).mul(V(V1,34.02)),
  ln=(d,f)=>Gs(z(.06).sub(d).div(f).add(.5),0,1).sub(Gs(z(-.06).sub(d).div(f).add(.5),0,1)).mul(f.mul(.55).add(1).min(1.6)),
  lu=(u0,h)=>ln(Rt(U.sub(u0)),fu).mul(V(V1,h)),lv=(v0,u0)=>ln(Rt(V1.sub(v0)),fv).mul(V(u0,U)),
  ring=(cu,cv,r)=>{const d=fe(It(U.sub(cu),V1.sub(cv)));return ln(Rt(d.sub(r)),ka(d).max(.004))},dot=(cu,r)=>{const d=fe(It(U.sub(cu),v));return Gs(z(r).sub(d).div(ka(d).max(.004)).add(.5),0,1)};
 let l=yt(lu(52.44,34),lv(33.94,-1));l=yt(l,lu(0,34));l=yt(l,ring(0,0,9.09));l=yt(l,yt(dot(0,.15),dot(41.5,.12)));l=yt(l,yt(lu(36,20.2),lv(20.16,36)));l=yt(l,yt(lu(47,9.2),lv(9.16,47)));l=yt(l,ring(41.5,0,9.09).mul(V(U,36)));l=yt(l,ring(52.5,34,.94));l=l.mul(in1).min(1);
 const bu=le(u.add(52.5).div(5.25)),bv=le(v.add(34).div(5.6667)),A=bu.sub(le(bu.div(2)).mul(2)),B=bv.sub(le(bv.div(2)).mul(2)),k=Q(z(.5),A.add(B).mul(.5),in1),far=K(.02,.16,fu.max(fv)),
  n=Js(q,1/9).toVar(),b=Js(It(u.div(.33),v.div(.05)),1/16),c=Js(It(u.div(.06),v.div(.4)),1/16),blade=Q(b.r,c.g,A).sub(.5).mul(z(1).sub(far));
 let g=Q(H(.037,.128,.018),H(.071,.194,.03),k).mul(n.g.sub(.5).mul(.3).add(1)).mul(blade.mul(.5).add(1));g=Q(g,H(.14,.17,.05),K(.6,.86,n.r).mul(.3));
 // worn goalmouths
 g=Q(g,H(.17,.15,.07),z(1).sub(K(1.2,5.2,fe(It(U.sub(51.6),v.mul(.7))))).mul(n.b.mul(.5).add(.12)));
 g=Q(g,H(.8,.82,.79).mul(blade.mul(.3).add(1)),l.mul(.93));m.colorNode=g;m.emissiveNode=g.mul(H(1.25,1.3,1.4)).mul(.34).mul(Z.night);m.name='turf58';haze56(m);return turfM58=m}
function pitch58(k,y,add){k.turf=y;const L=105,W=68,P=(u,v,e=0)=>k.P(u,y+e,v),p=[],n=[],q=[],ix=[],a=60,b=44.5;for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const u=-a+i*a/2,v=-b+j*b/2;p.push(...P(u,v));n.push(0,1,0);q.push(u,v);if(i&&j){const e=i*5+j;ix.push(e-6,e-5,e,e-6,e,e-1)}}
 const g=new Zt;g.setAttribute('position',new Pt(p,3));g.setAttribute('normal',new Pt(n,3));g.setAttribute('uv',new Pt(q,2));g.setIndex(ix);add(new at(g,turf58())).receiveShadow=true;k.fl=-.34;
 for(const s of[-1,1]){const X=d=>s*(L/2-d);for(const v of[-1,1]){k.bar(P(s*L/2,v*W/2),P(s*L/2,v*W/2,1.5),.05,'#f4f6f2');k.quad(P(s*L/2,v*W/2,1.15),P(s*L/2-s*.35,v*W/2,1.2),P(s*L/2-s*.35,v*W/2,1.45),P(s*L/2,v*W/2,1.5),0,0,.1,.1,'#d3121c','plain');k.bar(P(X(0),v*3.66),P(X(0),v*3.66,2.44),.12,'#ffffff')}k.bar(P(X(0),-3.66,2.44),P(X(0),3.66,2.44),.12,'#ffffff')}k.fl=0}
