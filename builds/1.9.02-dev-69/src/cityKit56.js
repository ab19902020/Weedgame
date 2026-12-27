// Building kit for the cities (1.8.89): one material for every hand-made landmark and every mapped 3D building part, with
// its facades in one layered texture (a layer is one window bay by one floor), and a small geometry writer. Everything is
// written in the building's own frame: u along the front, v out of the front, y up from the ground floor.
const CB_LAY56=['plain','ashlar','brick','slate','sash','arch','triple','mill','curtain','fins','ribbon','lancet','shop','seam','grid','lattice','clock','rose','seats','glassroof','panel','stain'];
const CB56=Object.fromEntries(CB_LAY56.map((k,i)=>[k,i]));
function cbLayers56(){
 const S=256,N=CB_LAY56.length,out=new Uint8Array(S*S*4*N),c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});
 let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,W=v=>`rgb(${v},${v},${v})`,box=(x,y,w,h,v)=>{g.fillStyle=typeof v==='string'?v:W(v);g.fillRect(x,y,w,h)};
 const glass=[];let mask;
 // glass: colour as painted, marked in the mask
 const gl=(x,y,w,h,col='#2b3a46')=>{g.fillStyle=col;g.fillRect(x,y,w,h);mask.push([x,y,w,h])};
 const noise=(a,n=900)=>{for(let i=0;i<n;i++){const v=rnd()<.5?0:255,s=1+rnd()*5;g.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;g.fillRect(rnd()*S,rnd()*S,s,s)}};
 const courses=(n,b,line=.16,v=200,vary=16)=>{const h=S/n;for(let r=0;r<n;r++){const w=S/b,off=r%2?w/2:0;for(let i=-1;i<=b;i++){const k=v+(rnd()-.5)*vary*2;g.fillStyle=W(k|0);g.fillRect(i*w+off,r*h,w,h)}}g.fillStyle=`rgba(40,34,30,${line})`;for(let r=0;r<n;r++){g.fillRect(0,r*h,S,Math.max(1,h*.09));for(let i=0;i<=b;i++)g.fillRect(i*S/b+(r%2?S/b/2:0),r*h,Math.max(1,h*.07),h)}};
 const panes=(x,y,w,h,nx,ny,bar=3,col=228)=>{g.fillStyle=W(col);for(let i=1;i<nx;i++)g.fillRect(x+w*i/nx-bar/2,y,bar,h);for(let j=1;j<ny;j++)g.fillRect(x,y+h*j/ny-bar/2,w,bar)};
 const shade=(x,y,w,h)=>{const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'rgba(0,0,0,.55)');q.addColorStop(.25,'rgba(0,0,0,.12)');q.addColorStop(1,'rgba(160,190,215,.16)');g.fillStyle=q;g.fillRect(x,y,w,h)};
 const D={
  plain(){box(0,0,S,S,200);noise(.05,1400)},
  ashlar(){courses(4,2,.22,200,12);noise(.05)},
  brick(){courses(16,5,.24,196,26);noise(.05)},
  slate(){courses(8,8,.34,190,30);noise(.06)},
  sash(){courses(8,3,.10,200,8);noise(.03);box(66,26,124,14,232);box(74,38,108,172,222);box(62,206,132,14,236);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(62,220,132,5);gl(84,48,88,152);shade(84,48,88,152);panes(84,48,88,152,3,4)},
  arch(){courses(8,3,.14,200,8);noise(.03);g.fillStyle=W(228);g.beginPath();g.arc(128,112,74,Math.PI,0);g.lineTo(202,232);g.lineTo(54,232);g.fill();box(118,26,20,30,240);g.save();g.beginPath();g.arc(128,112,58,Math.PI,0);g.lineTo(186,224);g.lineTo(70,224);g.clip();gl(70,54,116,170);shade(70,54,116,170);panes(70,54,116,170,3,4);g.restore();box(46,226,164,10,236)},
  triple(){courses(8,3,.10,200,8);noise(.03);box(26,34,204,186,220);for(let i=0;i<3;i++){const x=36+i*63;gl(x,46,56,160);shade(x,46,56,160);panes(x,46,56,160,2,3)}box(20,212,216,12,236);box(20,28,216,10,234)},
  mill(){courses(24,6,.24,196,24);noise(.05);g.fillStyle=W(150);g.beginPath();g.ellipse(128,86,64,24,0,Math.PI,0);g.lineTo(192,206);g.lineTo(64,206);g.fill();gl(76,82,104,118,'#26323a');g.fillStyle='#26323a';g.beginPath();g.ellipse(128,84,52,14,0,Math.PI,0);g.fill();shade(76,72,104,128);panes(76,72,104,128,5,6,3,190);box(60,202,136,12,214)},
  curtain(){gl(0,0,S,S,'#3a5568');const q=g.createLinearGradient(0,0,S,S);q.addColorStop(0,'rgba(200,225,240,.20)');q.addColorStop(1,'rgba(0,10,20,.18)');g.fillStyle=q;g.fillRect(0,0,S,S);box(0,196,S,60,'#2b3d49');for(const x of[0,85,170])box(x,0,5,S,188);box(0,192,S,6,196);box(0,0,S,5,196)},
  fins(){gl(0,0,S,S,'#34424c');box(0,214,S,42,120);for(let i=0;i<4;i++){box(i*64,0,18,S,214);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(i*64+18,0,8,S)}},
  ribbon(){box(0,0,S,S,204);noise(.05);gl(0,60,S,112,'#33434d');shade(0,60,S,112);for(const x of[0,64,128,192])box(x,60,6,112,170);box(0,52,S,8,150);box(0,172,S,8,226);g.fillStyle='rgba(0,0,0,.10)';g.fillRect(0,0,3,60);g.fillRect(0,180,3,76)},
  lancet(){courses(10,4,.15,200,14);noise(.04);const P=(x,w,y0,y1)=>{g.beginPath();g.moveTo(x,y1);g.lineTo(x,y0+w*.8);g.quadraticCurveTo(x,y0+w*.2,x+w/2,y0);g.quadraticCurveTo(x+w,y0+w*.2,x+w,y0+w*.8);g.lineTo(x+w,y1);g.closePath()};g.fillStyle=W(232);P(62,132,12,238);g.fill();g.fillStyle=W(128);P(72,112,24,230);g.fill();for(const x of[80,132]){g.save();P(x,44,70,226);g.clip();gl(x,70,44,156,'#24303a');shade(x,70,44,156);panes(x,70,44,156,2,6,2,120);g.restore()}g.fillStyle='#24303a';g.beginPath();g.arc(128,58,15,0,7);g.fill();mask.push([117,47,22,22])},
  shop(){box(0,0,S,S,206);box(0,0,S,40,150);gl(22,52,212,176,'#2f3d47');shade(22,52,212,176);panes(22,52,212,176,3,1,6,90);box(22,84,212,5,90);box(0,228,S,28,120)},
  seam(){box(0,0,S,S,200);for(let i=0;i<8;i++){box(i*32,0,4,S,232);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(i*32+4,0,3,S)}noise(.03)},
  grid(){box(0,0,S,S,214);noise(.03);gl(34,36,122,176,'#33444f');shade(34,36,122,176);box(92,36,5,176,90);gl(164,36,58,176,'#33444f');shade(164,36,58,176);box(24,212,208,10,150);box(0,0,S,6,170)},
  lattice(){box(0,0,S,S,198);g.strokeStyle=W(120);g.lineWidth=14;for(let i=-2;i<4;i++){g.beginPath();g.moveTo(i*64*1,0);g.lineTo(i*64+128,S);g.moveTo(i*64+128,0);g.lineTo(i*64,S);g.stroke()}g.strokeStyle=W(226);g.lineWidth=5;for(let i=-2;i<4;i++){g.beginPath();g.moveTo(i*64-5,0);g.lineTo(i*64+123,S);g.moveTo(i*64+123,0);g.lineTo(i*64-5,S);g.stroke()}},
  clock(){box(0,0,S,S,150);g.fillStyle='#e9e4d2';g.beginPath();g.arc(128,128,122,0,7);g.fill();mask.push([20,20,216,216,1]);g.strokeStyle='#1d1c1a';g.lineWidth=8;g.beginPath();g.arc(128,128,116,0,7);g.stroke();for(let i=0;i<12;i++){g.save();g.translate(128,128);g.rotate(i*Math.PI/6);g.fillStyle='#1d1c1a';g.fillRect(-4,-106,8,24);g.restore()}for(const[a,l,w]of[[1.05,58,10],[4.7,92,7]]){g.save();g.translate(128,128);g.rotate(a);g.fillStyle='#1d1c1a';g.fillRect(-w/2,-l,w,l+14);g.restore()}},
  rose(){courses(10,4,.15,200,14);g.fillStyle=W(228);g.beginPath();g.arc(128,128,118,0,7);g.fill();const cs=['#5a2a34','#24405e','#6a5426','#2c4e3c'];for(let i=0;i<12;i++){g.fillStyle=cs[i%4];g.beginPath();g.moveTo(128,128);g.arc(128,128,104,i*Math.PI/6+.05,(i+1)*Math.PI/6-.05);g.fill()}mask.push([54,54,148,148]);g.fillStyle=W(228);g.beginPath();g.arc(128,128,26,0,7);g.fill()},
  seats(){box(0,0,S,S,96);for(let r=0;r<4;r++)for(let i=0;i<6;i++){const k=214+(rnd()-.5)*26;g.fillStyle=W(k|0);g.fillRect(i*S/6+3,r*64+16,S/6-7,38)}},
  glassroof(){gl(0,0,S,S,'#6f8791');for(let i=0;i<4;i++){box(i*64,0,5,S,205);box(0,i*64,S,3,205)}},
  panel(){box(0,0,S,S,202);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const k=202+(rnd()-.5)*16;box(i*64,j*64,64,64,k|0)}g.fillStyle='rgba(0,0,0,.26)';for(let i=0;i<4;i++){g.fillRect(i*64,0,2,S);g.fillRect(0,i*64,S,2)}},
  stain(){const cs=['#1f5fa8','#2a7fc4','#c9a227','#b2352f','#2f8f5b','#6a3f9a','#e07b2a'];for(let i=0;i<8;i++)for(let j=0;j<8;j++)gl(i*32,j*32,32,32,cs[(rnd()*cs.length)|0]);for(let i=0;i<8;i++){box(i*32,0,4,S,70);box(0,i*32,S,4,70)}},
 };
 CB_LAY56.forEach((k,n)=>{mask=[];g.clearRect(0,0,S,S);D[k]();const d=g.getImageData(0,0,S,S).data,b=new Uint8Array(S*S);
  // glass where it was painted and is still dark (the bars over it are not glass)
  for(const[x,y,w,h,all]of mask)for(let j=Math.max(0,y|0);j<Math.min(S,y+h);j++)for(let i=Math.max(0,x|0);i<Math.min(S,x+w);i++){const q=(j*S+i)*4;const m=Math.max(d[q],d[q+1],d[q+2]);if(all?m>150:k==='stain'?m>90:k==='glassroof'?m<190:m<(k==='curtain'?178:150))b[j*S+i]=255}
  // (rows go bottom up: v runs upwards)
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const q=(j*S+i)*4,o=n*S*S*4+((S-1-j)*S+i)*4;out[o]=d[q];out[o+1]=d[q+1];out[o+2]=d[q+2];out[o+3]=b[j*S+i]}});
 const t=new cp(out,S,S,N);t.format=1023;t.type=1009;t.wrapS=t.wrapT=1000;t.magFilter=1006;t.minFilter=1008;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
let cbMat56;
function cityMat56(){
 if(cbMat56)return cbMat56;
 const tex=cbLayers56(),m=new ze({roughness:.85,side:Ot}),uv=re(),lay=Te('lay','float'),col=Te('color','vec3');
 const T=pe(tex,uv).depth(_t(lay.add(.5))),g=T.a,lin=T.rgb.mul(T.rgb),wall=stone58(col.mul(lin.mul(1.62)),lay),cell=le(uv),h=Dt(kt($t(cell.add(le(lay.add(.5))),It(12.9898,78.233))).mul(43758.5453));
 const V0=Ie(de.sub(qe)),N0=Yn,R=V0.sub(N0.mul($t(V0,N0).mul(2))),fr=Le(z(1).sub(Rt($t(V0,N0))),3).mul(.55).add(.22),sky=Q(H(Z.horizon),H(Z.zenith),Gs(R.y.mul(1.4),0,1)).mul(Gs(R.y.mul(2.2).add(.62),.25,1));
 // (strongly coloured glass, like the green front of Old Trafford, colours what it reflects as well)
 const cM=col.x.max(col.y).max(col.z).max(.001),cm=col.x.min(col.y).min(col.z),gT=Q(H(1,1,1),col.div(cM),K(.6,.85,z(1).sub(cm.div(cM))).mul(.85));
 // glass: dark rooms behind, the sky in front; one window in two lit at night; the stone is floodlit from below
 m.colorNode=Q(wall,lin.mul(col.mul(.35).add(.65)).mul(gT).mul(.55),g);
 m.roughnessNode=Q(z(.86),z(.34),g);
 const gr58=V(18.5,lay).mul(V(lay,19.5)),lit=Q(V(.52,h).mul(V(.18,Dt(h.mul(7.31)))),z(.09),gr58).mul(g).mul(Z.night),warm=Q(H(1,.66,.33),H(.95,.9,.78),V(.8,Dt(h.mul(23.7)))).mul(Dt(h.mul(51.3)).mul(.5).add(.2)).mul(Dt(uv.y).mul(.7).add(.45));
 const fl58=Te('flood','float'),wh58=V(fl58,-.01),flood=Rt(fl58).mul(Z.night).mul(Q(Cs(ws.y.mul(-.022)),z(1),wh58));
 m.emissiveNode=sky.mul(gT).mul(fr).mul(g).mul(z(1).sub(Z.night.mul(.9))).mul(.62).add(warm.mul(lit).mul(1.15)).add(wall.mul(Q(H(1,.76,.46),H(1.25,1.3,1.4),wh58)).mul(flood).mul(z(1).sub(g)));
 m.name='city56';haze56(m);return cbMat56=m;
}
const cbHex56=new Map;function cbCol56(c){if(Array.isArray(c))return c;let v=cbHex56.get(c);if(!v){const n=String(c).toLowerCase(),k=new Lt({verdigris:'#5f9a86',sandstone:'#c0a884',limestone:'#cfc7b4',terracotta:'#b0613f',cream:'#e6dcc0',copper:'#6f9f8b'}[n]||(n[0]==='#'&&/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(n)||ae.Color.NAMES[n]!==void 0?n:'#b9b2a6'));const l=k.r*.3+k.g*.59+k.b*.11;cbHex56.set(c,v=[k.r,k.g,k.b].map(e=>e+(l-e)*.2))}return v}
// Follow individual polygon edges, including angled elevations. Keep short
// facets clear and batch all stonework and ironwork with the original mesh.
function facade67(k,r,lo,hi,spacing,material,style){
 if(hi-lo<3)return
 const side=area56(r)>0?1:-1
 for(let i=0;i<r.length;i++){
  const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
  if(len<spacing*1.5)continue
  const n=Math.min(18,Math.round(len/spacing))
  const pt=(t,h,out)=>[a[0]+dx*t+side*dz*out/len,h,a[1]+dz*t-side*dx*out/len]
  for(let j=1;j<n;j++){
   const t=j/n
   if(style==='glass'){
    k.bar(pt(t,lo,.055),pt(t,hi,.055),.18,material)
    continue
   }
   k.bar(pt(t,lo,.12),pt(t,hi,.12),.42,material)
   for(const h of [lo+.3,hi-.25])k.bar(pt(t,h-.18,.17),pt(t,h+.18,.17),.59,style==='stone'?'#e1d9c6':'#695044')
  }
  if(style==='mill'){
   const h=hi-.5
   k.bar(pt(.5,h,-.08),pt(.5,h,1.65),.23,'#34383a')
   k.bar(pt(.5,h-1.7,0),pt(.5,h,1.45),.15,'#454646')
   k.bar(pt(.5,h,1.48),pt(.5,h-1.1,1.48),.065,'#282c30')
  }
 }
}
class CityGeo56{
 constructor(){this.p=[];this.nn=[];this.uv=[];this.c=[];this.l=[];this.f=[];this.fl=0;this.set(0,0,0)}
 // the frame (u,v)->(x,z): v is the front's outward direction
 set(cx,cz,a){this.cx=cx;this.cz=cz;this.ca=Math.cos(a);this.sa=Math.sin(a);return this}
 at(u,v){return[this.cx+u*this.ca-v*this.sa,this.cz+u*this.sa+v*this.ca]}
 P(u,y,v){const q=this.at(u,v);return[q[0],y,q[1]]}
 tri(a,b,c,ua,ub,uc,col,lay){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z_=ux*vy-uy*vx;const l=Math.hypot(x,y,z_);if(l<1e-7)return;x/=l;y/=l;z_/=l;
  col=cbCol56(col);const L=typeof lay==='string'?CB56[lay]:lay;
  for(const[q,w]of[[a,ua],[b,ub],[c,uc]]){this.p.push(q[0],q[1],q[2]);this.nn.push(x,y,z_);this.uv.push(w[0],w[1]);this.c.push(col[0],col[1],col[2]);this.l.push(L);this.f.push(this.fl)}
 }
 // world corners a,b along the bottom, c above b, d above a
 quad(a,b,c,d,u0,v0,u1,v1,col,lay){this.tri(a,b,c,[u0,v0],[u1,v0],[u1,v1],col,lay);this.tri(a,c,d,[u0,v0],[u1,v1],[u0,v1],col,lay)}
 // a wall from (x0,z0) to (x1,z1) in windows: `bay` metres a bay, `flo` metres a floor (whole numbers of each)
 wall(a,b,y0,y1,o){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.02||y1-y0<.02)return;let{sty='plain',col='#c9c1b0',bay=3.6,flo=3.6}=o,u0=0,v0=0,u1,v1;
  const flat=sty==='plain'||sty==='ashlar'||sty==='brick'||sty==='seam'||sty==='panel'||sty==='slate'||sty==='lattice'||sty==='seats';
  if(!flat&&L<bay*.5){sty=o.side||'plain'}
  if(flat||L<bay*.5&&!flat){const k=sty==='brick'?1.2:sty==='lattice'?6:sty==='panel'?6:2.4;u1=L/k;v1=(y1-y0)/k;v0=0}
  else{u1=Math.max(1,Math.round(L/bay));v1=Math.max(1,Math.round((y1-y0)/flo));const s=(Math.abs(Math.round(a[0]*3+a[1]*7+y0*5))%23);u0=s;u1+=s;v0=s;v1+=s}
  this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],u0,v0,u1,v1,col,sty);
 }
 walls(r,y0,y1,o,closed=true){for(let i=0;i<r.length-(closed?0:1);i++)this.wall(r[i],r[(i+1)%r.length],y0,y1,o)}
 cap(r,y,col='#8b8a86',lay='plain',holes=[]){const f=typeof y==='function'?y:()=>y,V2=q=>q.map(p=>new Ut(p[0],p[1])),all=[r,...holes].flat();let t;try{t=Nr.triangulateShape(V2(r),holes.map(V2))}catch{return}for(const[a,b,c]of t){const A=all[a],B=all[b],C=all[c];if(!A||!B||!C)continue;const P=q=>[q[0],f(q[0],q[1]),q[1]],w=q=>[q[0]/3,q[1]/3];this.tri(P(A),P(B),P(C),w(A),w(B),w(C),col,lay)}}
 off(r,d){ // the ring moved out by d metres
  let s=0;const n=r.length;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n];s+=a[0]*b[1]-b[0]*a[1]}const k=s>0?1:-1,out=[];
  for(let i=0;i<n;i++){const p=r[(i+n-1)%n],q=r[i],w=r[(i+1)%n];let ax=q[0]-p[0],az=q[1]-p[1],bx=w[0]-q[0],bz=w[1]-q[1];const la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1;ax/=la;az/=la;bx/=lb;bz/=lb;let nx=az+bz,nz=-(ax+bx);const m=Math.hypot(nx,nz);if(m<.05){out.push([q[0]+az*d*k,q[1]-ax*d*k]);continue}nx/=m;nz/=m;const c=Math.max(.45,nx*az-nz*ax);out.push([q[0]+nx*d*k/c,q[1]+nz*d*k/c])}
  return out;
 }
 // a band standing out from the wall all round: cornice, string course, plinth, parapet coping
 band(r,y,h,d,col,lay='plain'){const o=this.off(r,d);this.walls(o,y,y+h,{sty:lay,col});for(const Y of[y,y+h])for(let i=0;i<r.length;i++){const j=(i+1)%r.length;this.quad([r[i][0],Y,r[i][1]],[r[j][0],Y,r[j][1]],[o[j][0],Y,o[j][1]],[o[i][0],Y,o[i][1]],0,0,1,.2,col,'plain')}}
 // a block, or one narrower at the top: sizes along u and v
 box(u,v,w,d,y0,y1,o={},w1=w,d1=d,a=0){const{col='#c9c1b0',top=col}=o,c=Math.cos(a),s=Math.sin(a),R=(x,z_)=>this.at(u+x*c-z_*s,v+x*s+z_*c),A=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>R(i*w/2,j*d/2)),B=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>R(i*w1/2,j*d1/2));
  if(w===w1&&d===d1)this.walls(A,y0,y1,o);else for(let i=0;i<4;i++){const j=(i+1)%4,L=Math.hypot(A[j][0]-A[i][0],A[j][1]-A[i][1]),nb=o.sty&&CB56[o.sty]>3&&o.sty!=='seam'?Math.max(1,Math.round(L/(o.bay||3.6))):L/2.4,nf=o.sty&&CB56[o.sty]>3&&o.sty!=='seam'?Math.max(1,Math.round((y1-y0)/(o.flo||3.6))):Math.hypot(y1-y0,(w-w1)/2)/2.4;this.quad([A[i][0],y0,A[i][1]],[A[j][0],y0,A[j][1]],[B[j][0],y1,B[j][1]],[B[i][0],y1,B[i][1]],0,0,nb,nf,col,o.sty||'plain')}
  if(w1>.05&&d1>.05&&!o.open)this.quad([B[0][0],y1,B[0][1]],[B[1][0],y1,B[1][1]],[B[2][0],y1,B[2][1]],[B[3][0],y1,B[3][1]],0,0,w1/3,d1/3,top,o.topLay||'plain');
  if(o.under)this.quad([A[0][0],y0,A[0][1]],[A[1][0],y0,A[1][1]],[A[2][0],y0,A[2][1]],[A[3][0],y0,A[3][1]],0,0,w/3,d/3,col,'plain')}
 // round things: [radius,height] profile turned about (u,v)
 turn(u,v,prof,n,o={},a0=0,a1=Math.PI*2,e=1){const{col='#c9c1b0',sty='plain',nb,nf=1}=o,[cx,cz]=this.at(u,v),q=(i,r)=>{const t=a0+(a1-a0)*i/n,x=Math.cos(t)*r,y=Math.sin(t)*r*e;return[cx+x*this.ca-y*this.sa,cz+x*this.sa+y*this.ca]};
  for(let k=0;k<prof.length-1;k++){const[r0,y0]=prof[k],[r1,y1]=prof[k+1];for(let i=0;i<n;i++){const a=q(i,r0),b=q(i+1,r0),c=q(i+1,r1),d=q(i,r1),f=nb?nb/n:Math.max(r0,r1)*(a1-a0)/n/2.4,h=nb?nf:Math.hypot(y1-y0,r1-r0)/2.4;this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[c[0],y1,c[1]],[d[0],y1,d[1]],i*f,0,(i+1)*f,h,col,sty)}}}
 dome(u,v,r,y,h,n=16,o={},m=6){const p=[];for(let i=0;i<=m;i++){const t=i/m*Math.PI/2;p.push([Math.max(.02,r*Math.cos(t)),y+h*Math.sin(t)])}this.turn(u,v,p,n,o)}
 col(u,v,r,y0,y1,c='#cfc8b8',n=8){this.turn(u,v,[[r*1.35,y0],[r*1.35,y0+r*.7],[r,y0+r*.9],[r*.86,y1-r*1.5],[r*1.3,y1-r*.4],[r*1.3,y1]],n,{col:c})}
 colonnade(u0,v0,u1,v1,n,r,y0,y1,c,seg=8){for(let i=0;i<n;i++){const t=n>1?i/(n-1):.5;this.col(u0+(u1-u0)*t,v0+(v1-v0)*t,r,y0,y1,c,seg)}}
 // roofs on a rectangle: ridge along u
 gable(u,v,L,W,y,h,col,lay='slate',end='#b9ae9c',hip=0){const A=(a,b,Y)=>this.P(u+a,Y,v+b),l=L/2,w=W/2,r=l-hip,s=Math.hypot(w,h);
  for(const k of[-1,1])this.quad(A(-l,k*w,y),A(l,k*w,y),A(r,0,y+h),A(-r,0,y+h),0,0,L/2,s/2,col,lay);
  for(const k of[-1,1])this.tri(A(k*l,-w,y),A(k*l,w,y),A(k*r,0,y+h),[0,0],[W/2,0],[W/4,s/2],hip?col:end,hip?lay:'plain')}
 barrel(u,v,L,W,y,h,n,col,lay='glassroof',end='curtain',endCol='#dfe6ea'){const A=(a,b,Y)=>this.P(u+a,Y,v+b),q=i=>{const t=Math.PI*i/n;return[-Math.cos(t)*W/2,y+Math.sin(t)*h]};for(let i=0;i<n;i++){const[b0,y0]=q(i),[b1,y1]=q(i+1),s=Math.hypot(b1-b0,y1-y0)/5;this.quad(A(-L/2,b0,y0),A(L/2,b0,y0),A(L/2,b1,y1),A(-L/2,b1,y1),0,i*s,L/5,(i+1)*s,col,lay);for(const k of[-1,1])if(end)this.quad(A(k*L/2,b0,y),A(k*L/2,b1,y),A(k*L/2,b1,y1),A(k*L/2,b0,y0),b0/4,0,b1/4,(y1-y)/4,endCol,end)}}
 // a thin bar between two points (masts, cables, spokes, trusses)
 bar(a,b,t,col,t1=t){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d)||1;let e=Math.abs(d[1])/L>.9?[1,0,0]:[0,1,0];let x=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]];const lx=Math.hypot(...x);x=x.map(q=>q/lx);const y=[d[1]*x[2]-d[2]*x[1],d[2]*x[0]-d[0]*x[2],d[0]*x[1]-d[1]*x[0]].map(q=>q/L);const c=(p,s,i,j)=>[0,1,2].map(k=>p[k]+(x[k]*i+y[k]*j)*s/2),K=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(c(a,t,...K[i]),c(a,t,...K[j]),c(b,t1,...K[j]),c(b,t1,...K[i]),0,0,.3,L/2.4,col,'plain')}}
 clock(u,v,y,s,face,col='#cfc8b8'){ // a dial s metres across, on the +v, -v, +u or -u side
  const d={v:[1,0,0,1],V:[-1,0,0,-1],u:[0,-1,1,0],U:[0,1,-1,0]}[face],A=(a,Y)=>this.P(u+d[0]*a+d[2]*.09,Y,v+d[1]*a+d[3]*.09);this.quad(A(-s/2,y-s/2),A(s/2,y-s/2),A(s/2,y+s/2),A(-s/2,y+s/2),0,0,1,1,col,'clock')}
 pediment(u,v,w,d,y,h,col){this.box(u,v,w,d,y,y+h*.22,{col,under:true});const A=(a,b,Y)=>this.P(u+a,Y,v+b),Y=y+h*.22;for(const k of[-1,1]){this.tri(A(-w/2,k*d/2,Y),A(w/2,k*d/2,Y),A(0,k*d/2,Y+h),[0,0],[w/3,0],[w/6,h/3],col,'plain');this.quad(A(k*w/2,-d/2,Y),A(k*w/2,d/2,Y),A(0,d/2,Y+h),A(0,-d/2,Y+h),0,0,d/3,w/6,'#7f8589','plain')}}
 // a temple front: steps, columns, pediment; w wide, d deep, standing out of the front wall at v
 portico(u,v,w,d,y0,y1,n,col,ph=w*.13){this.box(u,v+d/2+.6,w+2.4,d+1.2,y0-1.4,y0+.5,{col});this.box(u,v+d/2+.2,w+1.4,d+.4,y0+.5,y0+.9,{col});this.colonnade(u-w/2+.9,v+d-.9,u+w/2-.9,v+d-.9,n,Math.min(.75,(y1-y0)*.055),y0+.9,y1,col);if(d>5)for(const k of[-1,1])this.col(u+k*(w/2-.9),v+d*.45,Math.min(.75,(y1-y0)*.055),y0+.9,y1,col);this.pediment(u,v+d/2,w+.8,d+.8,y1,ph,col)}
 mesh(pk){if(pk)return new at(pack90(this),cityMat56());const g=new Zt;g.setAttribute('position',new Pt(this.p,3));g.setAttribute('normal',new Pt(this.nn,3));g.setAttribute('uv',new Pt(this.uv,2));g.setAttribute('color',new Pt(this.c,3));g.setAttribute('lay',new Pt(this.l,1));g.setAttribute('flood',new Pt(this.f,1));g.computeBoundingSphere();return new at(g,cityMat56())}
}
