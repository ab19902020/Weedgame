// The writers' hand: letters are built from bars with flared ends, not from a font.
const RND=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// skeletons in a unit box; a stroke with "c" bends
const AB={
A:[.92,['l',.04,1.02,.5,-.02],['l',.42,-.02,.94,1.04],['l',.2,.68,.86,.6]],
B:[.86,['l',.16,-.02,.14,1.02],['c',.1,.05,.6,.0,.82,.2,.62,.43,.2,.47],['c',.2,.5,.72,.46,.94,.72,.72,.98,.08,.97]],
C:[.86,['c',.94,.2,.66,-.02,.24,.1,.06,.5,.2,.88,.6,1.02,.98,.8]],
D:[.9,['l',.16,-.02,.14,1.02],['c',.08,.03,.6,.02,.92,.42,.7,.9,.06,.98]],
E:[.8,['l',.16,.0,.14,1.0],['l',.06,.04,.94,.0],['l',.12,.5,.76,.45],['l',.06,.97,1.0,.95]],
F:[.78,['l',.18,.0,.14,1.06],['l',.06,.04,.98,-.02],['l',.14,.5,.78,.45]],
G:[.9,['c',.92,.18,.62,-.03,.22,.1,.06,.5,.22,.9,.62,1.02,.88,.86],['l',.9,.98,.88,.5],['l',.98,.54,.5,.57]],
H:[.88,['l',.16,-.04,.12,1.04],['l',.86,-.02,.88,1.04],['l',.1,.54,.92,.46]],
I:[.46,['l',.5,-.02,.48,1.02]],
K:[.88,['l',.16,-.02,.14,1.04],['l',.92,-.03,.2,.56],['l',.34,.42,.98,1.05]],
L:[.74,['l',.2,-.04,.16,1.0],['l',.08,.96,1.0,.92]],
M:[1.18,['l',.1,1.04,.16,-.03],['l',.1,-.02,.52,.7],['l',.48,.7,.88,-.03],['l',.84,-.02,.92,1.05]],
N:[.92,['l',.14,1.04,.14,-.03],['l',.08,-.02,.88,1.0],['l',.86,1.02,.88,-.05]],
O:[.92,['o',.5,.5,.4,.48]],
P:[.82,['l',.18,-.02,.14,1.06],['c',.08,.05,.62,-.02,.92,.24,.68,.54,.18,.58]],
R:[.88,['l',.16,-.02,.14,1.04],['c',.08,.05,.62,-.02,.88,.22,.66,.48,.2,.53],['l',.4,.5,.98,1.06]],
S:[.82,['c',.92,.16,.62,-.03,.2,.08,.14,.34,.5,.48,.88,.66,.78,.94,.4,1.02,.02,.86]],
T:[.84,['l',.5,.02,.48,1.06],['l',.0,.08,1.0,.0]],
U:[.88,['c',.14,-.04,.1,.5,.2,.9,.54,1.02,.84,.86,.88,.45,.86,-.04]],
V:[.88,['l',.04,-.03,.54,1.04],['l',.46,1.04,.98,-.05]],
W:[1.2,['l',.04,-.02,.28,1.03],['l',.24,1.03,.52,.3],['l',.5,.3,.76,1.03],['l',.72,1.03,.98,-.05]],
X:[.9,['l',.06,-.02,.94,1.04],['l',.94,-.04,.06,1.02]],
Y:[.86,['l',.04,-.03,.52,.54],['l',.98,-.05,.3,1.05]],
Z:[.86,['l',.06,.04,.96,.02],['l',.92,.04,.08,.96],['l',.04,.96,1.0,.94]],
J:[.72,['c',.7,-.02,.74,.5,.66,.88,.36,1.02,.02,.82],['l',.34,.02,1.0,-.02]],
Q:[.94,['o',.5,.48,.4,.47],['l',.52,.66,1.0,1.1]],
'2':[.8,['c',.08,.2,.42,-.03,.88,.18,.7,.52,.08,.96],['l',.04,.98,1.0,.94]],'4':[.86,['l',.7,-.03,.06,.66],['l',.0,.68,1.0,.64],['l',.74,.3,.7,1.05]],'6':[.84,['c',.84,.02,.36,.12,.1,.6,.3,.98,.72,.98,.86,.7,.6,.5,.16,.62]],'7':[.8,['l',.02,.04,.98,.0],['l',.94,.0,.4,1.05]],'9':[.84,['c',.84,.42,.36,.52,.12,.28,.36,.0,.8,.06,.86,.42,.62,1.04]],
'0':[.84,['o',.5,.5,.36,.48]],'1':[.5,['l',.55,-.02,.52,1.03],['l',.55,0,.08,.26]],'3':[.8,['c',.08,.1,.55,-.03,.84,.2,.5,.46],['c',.46,.47,.94,.56,.86,.9,.45,1.02,.04,.88]],
'5':[.8,['l',.9,.02,.2,.04],['l',.22,.02,.18,.46],['c',.16,.44,.68,.36,.92,.68,.66,1.0,.06,.92]],'8':[.84,['o',.5,.25,.3,.23],['o',.5,.72,.37,.27]]};
const cr=(P,n=9)=>{const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];for(let k=0;k<n;k++){const t=k/n,u=t*t,v=u*t;o.push([.5*(2*b[0]+(c[0]-a[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*u+(3*b[0]-a[0]-3*c[0]+d[0])*v),.5*(2*b[1]+(c[1]-a[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*u+(3*b[1]-a[1]-3*c[1]+d[1])*v)])}}o.push(P[P.length-1]);return o};
const line=(s)=>{const k=s[0],v=s.slice(1);if(k==='o'){const[x,y,a,b]=v,P=[];for(let i=0;i<=40;i++){const t=i/40*Math.PI*2-1.3;P.push([x+Math.cos(t)*a,y+Math.sin(t)*b])}return P}const P=[];for(let i=0;i<v.length;i+=2)P.push([v[i],v[i+1]]);if(k==='c')return cr(P);const o=[];for(let i=0;i<=10;i++)o.push([P[0][0]+(P[1][0]-P[0][0])*i/10,P[0][1]+(P[1][1]-P[0][1])*i/10]);return o};
// lays a word out: each letter's strokes as lists of points in pixels
function word(txt,o){const{x,y,w,h,R,lap=.13,slant=-.1,arch=0,wave=0,jit=.06,grow=0}=o,L=[...txt].map(c=>AB[c]||AB.O),tot=L.reduce((a,l)=>a+l[0],0)-lap*(L.length-1),u=w/tot;let q=0;const out=[];
 L.forEach((l,i)=>{const a=l[0],t=(q+a/2)/tot,s=1+(R()-.5)*jit*2+grow*(Math.abs(t-.5)*2),dy=(R()-.5)*jit*h*1.2+Math.sin(t*6.28)*wave*h,ro=(R()-.5)*jit*2.4+(t-.5)*arch*1.2;
  const S=l.slice(1).map(z=>line(z).map(([px,py])=>{let X=(px-.5)*a*u*1.02,Y=(py-.5)*h*s;const c=Math.cos(ro),n=Math.sin(ro);[X,Y]=[X*c-Y*n,X*n+Y*c];X+=-Y*slant*-1*-1;return[x+(q+a/2)*u+X+(-Y*slant),y+h/2+Y+dy+arch*h*(Math.pow((t-.5)*2,2)-.4)]}));out.push(S);q+=a-lap});return{L:out,u}}
// a bar with flared, slanted ends as an outline
function bar(P,hw,R,fl=1){const n=P.length,D=[0];for(let i=1;i<n;i++)D.push(D[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const T=D[n-1],A=[],B=[],f0=1+fl*(.18+R()*.34),f1=1+fl*(.18+R()*.34),k0=(R()-.5)*fl,k1=(R()-.5)*fl;const loop=Math.hypot(P[0][0]-P[n-1][0],P[0][1]-P[n-1][1])<hw*.4;
 for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;const d=D[i],e=T-d;let w=hw;if(!loop){const g=hw*1.5;if(d<g)w*=1+(f0-1)*Math.pow(1-d/g,1.6);if(e<g)w*=1+(f1-1)*Math.pow(1-e/g,1.6)}let sx=0,sy=0;if(!loop&&i===0){sx=tx*k0*hw;sy=ty*k0*hw}if(!loop&&i===n-1){sx=tx*k1*hw;sy=ty*k1*hw}A.push([P[i][0]-ty*w+sx,P[i][1]+tx*w+sy]);B.push([P[i][0]+ty*w-sx,P[i][1]-tx*w-sy])}
 const p=new Path2D;if(loop){A.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath();const C=B.slice().reverse();C.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath()}else{A.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));for(let i=B.length-1;i>=0;i--)p.lineTo(...B[i]);p.closePath()}return p}
// an arrow growing out of the end of a bar, the way writers finish a letter
function arrow(P,hw,end){const n=P.length,a=end?P[n-1]:P[0],b=end?P[n-4]:P[3],l=Math.hypot(a[0]-b[0],a[1]-b[1])||1,tx=(a[0]-b[0])/l,ty=(a[1]-b[1])/l,p=new Path2D,q=(u,v)=>[a[0]+tx*u-ty*v,a[1]+ty*u+tx*v],W=hw;p.moveTo(...q(-W*.6,-W*.8));p.lineTo(...q(W*.5,-W*.7));p.lineTo(...q(W*.2,-W*1.7));p.lineTo(...q(W*2.3,W*.1));p.lineTo(...q(W*.1,W*1.7));p.lineTo(...q(W*.4,W*.8));p.lineTo(...q(-W*.6,W*.8));p.closePath();return p}
const mk=(w,h)=>typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h});
// every picture is drawn in its own fixed units; SC says how many points a unit gets, so near and far copies are the same picture
let SC=1;const lay=(w,h)=>{const c=mk(Math.max(1,Math.ceil(w*SC)),Math.max(1,Math.ceil(h*SC))),g=c.getContext('2d');g.scale(SC,SC);return[c,g]};
const HSL=(h,s,l)=>{h=((h%360)+360)%360;s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>Math.round(255*(l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1))))).toString(16).padStart(2,'0');return'#'+f(0)+f(8)+f(4)};
const of=(R,l)=>l[Math.floor(R()*l.length)%l.length];
// spray: soft dots, denser towards the middle
function mist(g,x,y,r,col,n,R,a=.35){g.fillStyle=col;for(let i=0;i<n;i++){const t=R()*6.283,d=r*Math.pow(R(),.72),s=.5+R()*1.5;g.globalAlpha=a*(1-d/r*.8);g.beginPath();g.arc(x+Math.cos(t)*d,y+Math.sin(t)*d,s,0,7);g.fill()}g.globalAlpha=1}
function puff(g,x,y,r,col,a=1){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,col.length===7?col+'00':col);g.globalAlpha=a;g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalAlpha=1}
function drip(g,x,y,l,w,col){g.strokeStyle=col;g.fillStyle=col;g.lineCap='round';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x+.6,y+l);g.stroke();g.beginPath();g.arc(x+.6,y+l,w*.78,0,7);g.fill()}
function shine(g,x,y,r,col='#fff'){g.save();g.translate(x,y);puff(g,0,0,r*.8,'#ffffff',.75);g.fillStyle=col;for(const a of[0,Math.PI/2]){g.save();g.rotate(a+.12);g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.1,0,-r*.09);g.lineTo(r,0);g.quadraticCurveTo(0,r*.1,0,r*.09);g.closePath();g.fill();g.restore()}g.restore()}
// a tag: one quick line, thick and thin with the direction of the hand
function tag(g,txt,x,y,w,h,col,R,o={}){const q=word(txt,{x,y,w,h,R,lap:o.lap??.1,slant:o.slant??-.28,jit:.16,wave:.05}),t=o.t||h*.075;g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle=col;g.fillStyle=col;const nib=o.nib??.7;
 for(const S of q.L)for(const P of S){const e=P.map((p,i)=>[p[0]+Math.sin(i*.9+R()*.4)*t*.12,p[1]+Math.cos(i*.7)*t*.12]);for(let i=0;i<e.length-1;i++){const a=Math.atan2(e[i+1][1]-e[i][1],e[i+1][0]-e[i][0]),k=i/e.length;g.lineWidth=t*(1-nib*.5+nib*Math.abs(Math.sin(a+.7)))*(o.spray?1:.82+.3*Math.sin(k*3.1));g.beginPath();g.moveTo(...e[i]);g.lineTo(...e[i+1]);g.stroke()}
  if(o.spray)for(let i=0;i<e.length;i+=2)mist(g,e[i][0],e[i][1],t*1.5,col,5,R,.3);if(o.drip&&R()<o.drip){const p=e[e.length-1];drip(g,p[0],p[1],h*(.12+R()*.5),t*.34,col)}}
 if(o.line){g.lineWidth=t*.8;g.beginPath();g.moveTo(x-w*.02,y+h*1.16);g.quadraticCurveTo(x+w*.5,y+h*1.04,x+w*1.06,y+h*1.1);g.lineTo(x+w*.94,y+h*1.24);g.stroke()}
 if(o.crown){const X=x+w*.1,Y=y-h*.16,s=h*.3;g.lineWidth=t*.7;g.beginPath();g.moveTo(X,Y);g.lineTo(X-s*.12,Y-s*.8);g.lineTo(X+s*.32,Y-s*.3);g.lineTo(X+s*.6,Y-s);g.lineTo(X+s*.9,Y-s*.3);g.lineTo(X+s*1.36,Y-s*.8);g.lineTo(X+s*1.22,Y);g.closePath();g.stroke()}
 if(o.halo){g.lineWidth=t*.6;g.beginPath();g.ellipse(x+w*.86,y-h*.14,h*.24,h*.08,-.1,0,7);g.stroke()}g.restore()}
