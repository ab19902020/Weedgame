/* ---- racing (dev-62) ----
   Street circuits and sprints through London, Manchester, Liverpool and Bristol.
   Every road race is dressed for the day: walls with advertising along the start and round the outside of the bends (they are
   solid), red and white kerbs, painted grid boxes, flags, bunting over the start, and people behind the walls who go wild when
   the cars come. Each stretch is one mesh, made when you are near it, so a bend costs one draw.
   The rush of speed and the nitro glow are worked out in the picture itself instead of on layers of web page over it. */
const GP62=[
 {id:"gp-london",name:"London: The Mall Circuit",loop:true,laps:2,prize:6000,wp:[[-4675,-9298],[-5679,-9247],[-5123,-8374]]},
 {id:"gp-manchester",name:"Manchester: Deansgate Circuit",from:"Deansgate",loop:true,laps:3,prize:5500,wp:[[-2976,-15800],[-2225,-16250],[-2118,-15047]]},
 {id:"gp-liverpool",name:"Liverpool: The Strand Circuit",loop:true,laps:2,prize:5500,wp:[[-11526,-10070],[-10527,-10402],[-11239,-10895]]},
 {id:"gp-bristol",name:"Bristol: Redcliff Circuit",loop:true,laps:3,prize:5500,wp:[[-12235,-4571],[-11856,-5251],[-11382,-4468]]},
 {id:"sp-london-bridge",name:"London: Westminster to Tower Bridge",loop:false,prize:4500,wp:[[-4344,-8675],[-994,-9725]]},
 {id:"sp-london-cross",name:"London: Piccadilly to King's Cross",loop:false,prize:4200,wp:[[-5200,-9300],[-4344,-12000]]},
 {id:"sp-manchester",name:"Manchester: Piccadilly to Old Trafford",loop:false,prize:4500,wp:[[-1650,-15666],[-5000,-13700]]},
 {id:"sp-liverpool",name:"Liverpool: Pier Head to Anfield",loop:false,prize:4200,wp:[[-12000,-10600],[-9800,-13100]]},
 {id:"sp-bristol",name:"Bristol: Temple Meads to Clifton",loop:false,prize:4200,wp:[[-11400,-4730],[-14100,-5500]]}];
// a city circuit starts where the road stays wide and open the longest, so the field has spread out before the first tight bend
function start62(v,net,from){const c=v.line,n=c.length,at=i=>c[((i%n)+n)%n],turn=(i,d)=>{const a=at(i-d),b=at(i),e=at(i+d);let q=Math.atan2(e[2]-b[2],e[0]-b[0])-Math.atan2(b[2]-a[2],b[0]-a[0]);return Math.abs(Math.atan2(Math.sin(q),Math.cos(q)))},bad=[];
 for(let i=0;i<n;i++)bad.push(at(i)[3]<2.9||turn(i,2)>.3);let best=0,k=0;for(let i=0;i<n;i++){let ok=true;if(from){const q=net.nearest(at(i)[0],at(i)[2],10);ok=!!q&&net.roadName(q.e)===from}for(let j=-15;j<=8&&ok;j++)ok=!bad[((i+j)%n+n)%n]&&turn(i+j,2)<.09;if(!ok)continue;let m=0;while(m<150&&!bad[(i+m)%n])m++;if(m>best){best=m;k=i}}
 v.open62=best;if(!k)return;v.line=c.slice(k).concat(c.slice(0,k));v.checkpoints=pqt(v.line,true,0);v.grid=mqt(v.line,true,0)}
// one new race a frame, once the older ones are laid out (their order, and so the saved best times, stay as they were)
function cityRaces62(R){const i=R.city62=(R.city62??-1)+1,e=GP62[i];if(!e){R.city62=99;return}
 const r=Uu(R.G.net,e.wp,{loop:e.loop,laps:e.laps||1,name:e.name,id:e.id});
 if(r.venue&&r.venue.length>1200&&!!r.venue.loop===e.loop){if(e.loop)start62(r.venue,R.G.net,e.from);Object.assign(r.venue,{prize:e.prize,type:e.loop?"circuit":"sprint",custom:false,town:e.name.split(":")[0]});R.events.push(el(r.venue));R.lightsDirty=true}}
// a sprint ends some 60 m before the road that is closed for it does, so there is somewhere to go behind the line
function fin62(V){if(V.loop||V.fin62||V.type!=="sprint"||V.n<150)return;const F=V.fin62=V.n-17;V.checkpoints=V.checkpoints.filter(c=>c<F-12).concat(F)}
// a rival who is home: brakes, and keeps to the road while doing so. One who got home far ahead of you is parked at the side behind the line,
// first come furthest on, with the middle left free
function home62(R,p,m,t){const g=R.G,s=R.race,V=s.V,A=p.v;if(!V.fin62)return false;const far=Math.hypot(A.x-s.me.v.x,A.z-s.me.v.z)>330;
 if(p.park62==null){if(!far){if(p.i<m.n-3&&Math.abs(A.sp||0)>4){const q=amt(m,p,A,g.carDyn.ph(A),g.traffic.list,t,g.tiles,g.breakables);g.carDyn.drive(A,t,{...q,throttle:0,brake:.9,handbrake:false});g.carDyn.flush(A);return true}return false}
  const k=p.park62=s.parked62=(s.parked62??-1)+1,i=Math.max(V.fin62+2,V.n-2-2*k),h=Math.atan2(V.Z[i+1]-V.Z[i],V.X[i+1]-V.X[i]),l=k%2?-2.9:2.9;A.y=V.Y[i]+.05;R.placeCar(A,V.X[i]-Math.sin(h)*l,V.Z[i]+Math.cos(h)*l,h,V.Y[i]);p.i=i}
 if(!far){g.carDyn.drive(A,t,{throttle:0,brake:1,steer:0,handbrake:true,assists:1});g.carDyn.flush(A)}return true}
const PAL62={London:[0xc8102e,0xf5f5f0,0x1d3f94],Manchester:[0xf4b81c,0x16181c,0xf4f2ea],Liverpool:[0x00a398,0xf5f3ea,0xc8102e],Bristol:[0xff6b2c,0x1c9bd6,0xfdf6dc]};
// ---- the artwork: sixteen hoardings, the race's own name, and flat swatches ----
let art62=null;
function atlas62(name){
 const W=1024,H8=512;if(!art62){const c=document.createElement("canvas");c.width=W;c.height=H8;const t=new Ae(c);t.colorSpace=ie;t.anisotropy=4;art62={c,t,x:c.getContext("2d")}}
 const {x,t}=art62;if(art62.name===name)return t;art62.name=name;
 const put=(i,bg,fg,txt,sub,it)=>{const X=(i%4)*256,Y=(i>>2)*80;x.fillStyle=bg;x.fillRect(X,Y,256,80);x.save();x.beginPath();x.rect(X,Y,256,80);x.clip();x.fillStyle=fg;x.textAlign="center";x.textBaseline="middle";
  let s=46;do x.font=(it?"italic ":"")+"900 "+s+"px Arial, sans-serif";while(x.measureText(txt).width>232&&--s>14);x.fillText(txt,X+128,Y+(sub?33:42));if(sub){x.font="700 14px Arial, sans-serif";x.fillText(sub,X+128,Y+64)}x.restore()};
 x.fillStyle="#fff";x.fillRect(0,0,W,H8);
 [["#0b0f14","#5df4c2","TECHZONE","GADGETS · DRONES · REPAIRS"],["#ff6a00","#fff","sleazyJet","",1],["#d4122a","#fff","OWDI","VORSPRUNG, MATE",1],["#f7d10a","#111","MORBO TYRES","GRIPS LIKE GRANDMA"],
  ["#0c2d6b","#fff","PUI","HOLIDAYS, ROUGHLY"],["#f4f4f0","#c8102e","THE UNITED ROAD","RADIO · ALL MATCH LONG"],["#111","#f3c74a","KILN & CROWN","CASINO · READING"],["#1b7f3b","#fff","COUNTY FM","104.8 · TURN IT UP"],
  ["#fff","#0a49a8","BMV","THE ULTIMATE BILL",1],["#5b1fa6","#fff","SLINGSHOT","ENERGY DRINK",1],["#e9e4d4","#1b1b1b","BIG MICK'S","GARAGE · NO QUESTIONS"],["#c4161c","#ffe14d","Ferraro","",1],
  ["#073b3a","#e8fff8","KERB","YOUR RIDE IS 3 MINS AWAY"],["#ffe600","#b3001b","LADS' KEBABS","OPEN TILL SOMEONE CRIES"],["#1c1c1c","#fff","PORSHAY","",1],["#0d74c8","#fff","APEX KARTING","WOODLEY · INDOOR"]].forEach((a,i)=>put(i,...a));
 // the race's own board, twice as wide
 const [town,rest]=name.includes(":")?name.split(/: ?/):["RUN THE COUNTY",name],P8=PAL62[town]||[0xd42b2b,0xf4f4f4,0x14181e],hx=n=>"#"+n.toString(16).padStart(6,"0");
 for(const k of[0,1]){const X=k*512;x.fillStyle=hx(P8[k?1:0]);x.fillRect(X,320,512,80);x.fillStyle=k&&(P8[1]&255)>160?"#14181e":"#fff";x.textAlign="center";x.textBaseline="middle";let s=40;const T8=(k?town:rest).toUpperCase();do x.font="italic 900 "+s+"px Arial, sans-serif";while(x.measureText(T8).width>470&&--s>14);x.fillText(T8,X+256,352);x.font="700 15px Arial, sans-serif";x.fillText(k?"GRAND PRIX WEEKEND":town.toUpperCase()+" STREET RACE",X+256,385)}
 // chequers; the rest of the last strip stays white
 for(let a=0;a<16;a++)for(let b=0;b<2;b++){x.fillStyle=(a+b)%2?"#111":"#f6f6f6";x.fillRect(512+a*16,416+b*16,16,16)}
 t.needsUpdate=true;return t}
const WHITE62=[.02,1-490/512,.02,1-490/512];
let mat62=null;
function dressMat62(tex){if(mat62){return mat62}
 const m=mat62=new vt({roughness:.6,metalness:0,side:Ot}),k=Te("k62","vec3"),c=Te("tint62","vec3"),col=pe(tex,re()).rgb.mul(c).toVar();
 m.colorNode=col;m.emissiveNode=col.mul(k.x).mul(Z.night.mul(.95).add(.05));
 // people bounce, cloth waves
 const s=kt(Z.t.mul(8.5).add(k.z)),up=yt(k.y,0).mul(Rt(s)),side=Ve(k.y,0).mul(s);
 m.positionNode=ws.add(H(0,up,0)).add(zb.mul(side));return m}
// ---- a small mesh writer ----
class Pen62{constructor(ox,oy,oz){Object.assign(this,{ox,oy,oz,p:[],n:[],u:[],c:[],k:[],i:[]})}
 v(x,y,z,nx,ny,nz,u,v,c,e=0,w=0,ph=0){this.p.push(x-this.ox,y-this.oy,z-this.oz);this.n.push(nx,ny,nz);this.u.push(u,v);this.c.push(c[0],c[1],c[2]);this.k.push(e,w,ph);return this.p.length/3-1}
 quad(a,b,c8,d,N,uv,col,e=0,w=0,ph=0){const[u0,v0,u1,v1]=uv,i=this.v(...a,...N,u0,v0,col,e,w,ph);this.v(...b,...N,u1,v0,col,e,w,ph);this.v(...c8,...N,u1,v1,col,e,w,ph);this.v(...d,...N,u0,v1,col,e,w,ph);this.i.push(i,i+1,i+2,i,i+2,i+3)}
 mesh(mat,name){const g=new Zt;g.setAttribute("position",new Pt(this.p,3));g.setAttribute("normal",new Pt(this.n,3));g.setAttribute("uv",new Pt(this.u,2));g.setAttribute("tint62",new Pt(this.c,3));g.setAttribute("k62",new Pt(this.k,3));g.setIndex(this.i);g.computeBoundingSphere();const m=new at(g,mat);m.position.set(this.ox,this.oy,this.oz);m.name=name;m.receiveShadow=true;m.castShadow=false;return m}}
const lin62=h=>{const c=new Lt(h);return[c.r,c.g,c.b]};
const SKIN62=[0xe2b594,0xc98f6b,0x8d5a3b,0x5a3a28,0xf0c8a8].map(lin62),TOPS62=[0xc8202e,0x1f4fa8,0xf3f3ee,0x1a1c20,0xf2b21b,0x2e8b57,0x7a3fa0,0xe86a1c,0x5f7f9a,0xb6c4cc].map(lin62),HAIR62=[0x1b1512,0x3a2618,0x6b4a2a,0x9a7a4a,0x55555a].map(lin62),LEGS62=[0x1d2430,0x33363c,0x4a5a72,0x5a4c3c].map(lin62);
// a figure for the second row: turned shapes, not a box; about a hundred triangles
function figure62(P8,x,y,z,h,rnd){const s=.92+rnd()*.16,ph=rnd()*6.28,w=rnd()<.62?.05+rnd()*.16:0,top=TOPS62[rnd()*TOPS62.length|0],skin=SKIN62[rnd()*SKIN62.length|0],hair=HAIR62[rnd()*HAIR62.length|0],legs=LEGS62[rnd()*LEGS62.length|0],C=Math.cos(h),S8=Math.sin(h),W8=WHITE62;
 const ring=(cy,rx,rz,col,n=6)=>{const o=[];for(let i=0;i<n;i++){const a=i/n*6.2832,lx=Math.cos(a)*rx,lz=Math.sin(a)*rz,nx=Math.cos(a),nz=Math.sin(a);o.push(P8.v(x+(lz*C-lx*S8)*s,y+cy*s,z+(lz*S8+lx*C)*s,nz*C-nx*S8,.15,nz*S8+nx*C,W8[0],W8[1],col,0,w,ph))}return o},
  join=(a,b)=>{const n=a.length;for(let i=0;i<n;i++){const j=(i+1)%n;P8.i.push(a[i],b[i],b[j],a[i],b[j],a[j])}};
 const L0=ring(.02,.1,.09,legs),L1=ring(.88,.17,.12,legs);join(L0,L1);
 const B0=ring(.86,.175,.125,top),B1=ring(1.2,.2,.135,top),B2=ring(1.43,.19,.11,top),B3=ring(1.5,.06,.06,skin);join(B0,B1);join(B1,B2);join(B2,B3);
 const H0=ring(1.5,.055,.06,skin),H1=ring(1.6,.085,.1,skin),H2=ring(1.7,.08,.095,hair),H3=ring(1.77,.03,.035,hair);join(H0,H1);join(H1,H2);join(H2,H3);
 // arms: up when cheering, folded down otherwise
 const upA=w>.1;for(const q of[-1,1]){const sx=q*.2,ex=q*(upA?.27+rnd()*.12:.25),ey=upA?1.86+rnd()*.14:.98,ez=upA?.12:.1,A8=[];for(const[t,r]of[[0,.055],[1,.035]]){const cx=sx+(ex-sx)*t,cy=1.4+(ey-1.4)*t,cz=ez*t,o=[];for(let i=0;i<4;i++){const a=i/4*6.2832+.78,lx=cx+Math.cos(a)*r,lz=cz+Math.sin(a)*r;o.push(P8.v(x+(lz*C-lx*S8)*s,y+cy*s,z+(lz*S8+lx*C)*s,Math.sin(a)*C-Math.cos(a)*S8,.1,Math.sin(a)*S8+Math.cos(a)*C,W8[0],W8[1],t?skin:top,0,w,ph))}A8.push(o)}join(A8[0],A8[1])}}
// how far the kerb is on either side of the line, all the way round (plus = the side of the line's own normal)
function room62(net,V){if(V.rm62)return V.rm62;const n=V.n,at8=i=>V.loop?((i%n)+n)%n:Math.max(0,Math.min(n-1,i)),A8=new Float32Array(n).fill(NaN),B8=new Float32Array(n).fill(NaN),ok=e=>net.flags[e]&16&&!net.dead?.[e];
 for(let i=0;i<n;i++){const a=at8(i-1),b=at8(i+1);let dx=V.X[b]-V.X[a],dz=V.Z[b]-V.Z[a];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const q=net.nearest(V.X[i],V.Z[i],12,ok);if(!q||Math.abs(q.dx*dx+q.dz*dz)<.86)continue;const c=(V.X[i]-q.x)*dz-(V.Z[i]-q.z)*dx,w=net.width[q.e]/2;A8[i]=Math.max(1.4,w-c);B8[i]=Math.max(1.4,w+c)}
 const fill=T8=>{let last=NaN;for(let r=0;r<2;r++)for(let i=0;i<n;i++)isNaN(T8[i])?T8[i]=last:last=T8[i];for(let i=0;i<n;i++)if(isNaN(T8[i]))T8[i]=V.HW[i]+1;const M8=T8.slice(),O8=T8.slice();for(let i=0;i<n;i++){let m=0;for(let k=-3;k<=3;k++)m=Math.max(m,T8[at8(i+k)]);M8[i]=m}for(let i=0;i<n;i++){let s=0;for(let k=-3;k<=3;k++)s+=M8[at8(i+k)];O8[i]=s/7}return O8};
 const a8=fill(A8),b8=fill(B8);
 // a lane too narrow for two racing cars side by side: the barriers go back onto the pavement
 for(let i=0;i<n;i++){const w=7.6-a8[i]-b8[i];if(w>0){a8[i]+=w/2;b8[i]+=w/2}}
 // the tightest bends of a walled circuit are taken a little slower: there is no run-off
 if(/^gp-/.test(V.id)&&V.VMAX&&!V.v62){V.v62=1;for(let i=0;i<n;i++){const v=V.VMAX[i];if(v<24)V.VMAX[i]=v*(.86+.14*Math.max(0,Math.min(1,(v-13)/11)))}}
 return V.rm62=[a8,b8]}
class Dress62{
 constructor(G8,V){this.G=G8;this.V=V;this.zones=[];this.t=0;this.people=[];this.rm=room62(G8.net,V);V._li||=nk(V);const n=V.n,on=i=>V.loop||i>=0&&i<n,ty=V.type||(V.loop?"circuit":"sprint"),add=z=>{const m=this.at(z.i);z.x=V.X[m];z.z=V.Z[m];this.zones.push(z)};
  this.tex=atlas62(V.name||"RUN THE COUNTY");this.mat=dressMat62(this.tex);const t=(V.name||"").split(":")[0];this.pal=(PAL62[t]||[0xd42b2b,0xf4f4f4,0x14181e]).map(lin62);
  const S8=V.start||0;for(const s of[1,-1])add({kind:"start",i:S8+6,a:S8-14,b:S8+24,s,rows:2,grid:s>0});
  if(!V.loop&&ty!=="p2p"){const F=V.fin62||n-6;for(const s of[1,-1])add({kind:"finish",i:F,a:F-20,b:Math.min(n-2,F+14),s,rows:2})}
  if(ty!=="p2p"&&ty!=="drag")for(const q of mOt(V))add({kind:"turn",i:q.i,a:q.i-8,b:q.i+9,s:q.dir>0?1:-1,rows:2,kerb:q});
  // a Grand Prix street circuit has walls all the way round
  if(/^gp-/.test(V.id))for(let a=0;a<n;a+=36)for(const s of[1,-1])add({kind:"wall",i:Math.min(n-1,a+18),a,b:Math.min(n,a+37),s,rows:0});
  const had=new Set;for(const z of this.zones){z.own=new Set;for(let i=z.a;i<=z.b;i++){if(!on(i))continue;const k=this.at(i)*2+(z.s>0?1:0);if(!had.has(k)){had.add(k);z.own.add(k)}}}
 }
 at(i){const n=this.V.n;return this.V.loop?((i%n)+n)%n:Math.max(0,Math.min(n-1,i))}
 // the edge of the road beside point i, d metres past the kerb on side s
 edge(i,s,d){const V=this.V,m=this.at(i),a=this.at(i-1),b=this.at(i+1);let dx=V.X[b]-V.X[a],dz=V.Z[b]-V.Z[a];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const r=(s>0?this.rm[0]:this.rm[1])[m]+d;return[V.X[m]+dz*s*r,V.Z[m]-dx*s*r,-dz*s,dx*s,V.Y[m]]}
 ground(x,z,y){const T8=this.G.tiles,g=T8.ground(x,z,y+1.2);return g!=null&&Math.abs(g-y)<2.5?g:y}
 free(x,z,i,pad){ // not inside a building, not on another stretch of the course
  let ok=true;this.G.tiles.buildingsNear(x,z,.6,(P8,s,n)=>{if(n>2&&Un(P8,s,n,x,z)){ok=false;return false}});return ok&&this.apart(x,z,pad)}
 apart(x,z,pad){const V=this.V,L=V._li,cx=Math.floor(x/L.cell),cz=Math.floor(z/L.cell);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const c=L.m.get(cx+a+","+(cz+b));if(c)for(const j of c){const X=x-V.X[j],Z8=z-V.Z[j];if(X*X+Z8*Z8>196)continue;const p=this.at(j-1),q=this.at(j+1);let dx=V.X[q]-V.X[p],dz=V.Z[q]-V.Z[p];const l=Math.hypot(dx,dz)||1,al=(X*dx+Z8*dz)/l;if(Math.abs(al)>2.6)continue;const off=(X*dz-Z8*dx)/l;if(off>0?off<this.rm[0][j]+pad:-off<this.rm[1][j]+pad)return false}}
  return true}
 // how many metres of run-off the outside of the course gets at every point: 1 m on a sharp bend, 5 m on a hairpin (no car turns round
 // inside a street's width), coming and going gently before and after
 runs(){if(this.ro)return this.ro;const C8=this.cut=new Set,V=this.V,n=V.n,W=[new Float32Array(n),new Float32Array(n)];for(let i=0;i<n;i++){const a=this.at(i-3),c=this.at(i+3),x=V.X[i]-V.X[a],z=V.Z[i]-V.Z[a],u=V.X[c]-V.X[i],w=V.Z[c]-V.Z[i],q=Math.atan2(x*w-z*u,x*u+z*w),A=Math.abs(q);if(A<.55)continue;const m=A>1.55?5:A>1.2?3:A>.85?1.8:1,T8=W[q>0?0:1];
  // the inside of a bend with an opening in it (a junction the course crosses): no barrier there at all, its end would point at the cars
  const is=q>0?-1:1;let op=false;for(let k=-4;k<=1&&!op;k++){const e=this.edge(i+k,is,.45);op=!this.apart(e[0],e[1],-.4)}if(op)for(let k=-3;k<=4;k++)C8.add(this.at(i+k)*2+(is>0?1:0));
  for(let k=-9;k<=11;k++){const j=this.at(i+k),f=m*Math.min(1,Math.max(0,1-(Math.abs(k)-3)/(k>0?8:6)));if(f>T8[j])T8[j]=f}}return this.ro=W}
 // moves the wall's points out there; no steeper than about 30 degrees, so nobody meets a barrier head on
 runoff(pts,s){const V=this.V,W=this.runs()[s>0?0:1],n=pts.length,D8=new Float32Array(n),U=[];for(let k=0;k<n;k++){const p=pts[k];if(!p)continue;const i=this.at(p[5]),w=W[i];if(!w)continue;let ux=p[0]-V.X[i],uz=p[1]-V.Z[i];const l=Math.hypot(ux,uz)||1;U[k]=[ux/l,uz/l];let d=0;for(let e=0;e<=w+3;e+=.4){const x=p[0]+ux/l*e,z=p[1]+uz/l*e;if(!this.free(x,z,i,-9)){break}d=e;if(this.apart(x,z,w))break}D8[k]=d}
  for(let k=1;k<n;k++)if(pts[k]&&pts[k-1])D8[k]=Math.min(D8[k],D8[k-1]+1.5);for(let k=n-2;k>=0;k--)if(pts[k]&&pts[k+1])D8[k]=Math.min(D8[k],D8[k+1]+1.5);
  for(let k=0;k<n;k++)if(D8[k]>0){pts[k][0]+=U[k][0]*D8[k];pts[k][1]+=U[k][1]*D8[k]}}
 build(z){const V=this.V,g=this.G,q8=this.quality=g.quality==="low"?0:g.quality==="medium"||g.quality==="balanced"?1:2,m=this.at(z.i);z.done=true;z.seg=[];z.cr=[];const y0=V.Y[m],P8=new Pen62(z.x,y0,z.z),rnd=(()=>{let s=(m*2654435761^(z.s>0?77:991))>>>0;return()=>(s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9>>>0)/4294967296})(),W8=WHITE62,wall=[.62,.63,.62],dark=[.05,.055,.065];
  const line=d=>{let L=[];for(let i=z.a-3;i<=z.b+3;i++){if(!V.loop&&(i<0||i>=V.n))continue;const e=this.edge(i,z.s,d);e.i=i;L.push(e)}
    for(let r=0;r<2;r++)L=L.map((e,k)=>{if(!k||k===L.length-1)return e;const o=[(L[k-1][0]+2*e[0]+L[k+1][0])/4,(L[k-1][1]+2*e[1]+L[k+1][1])/4,e[2],e[3],e[4]];o.i=e.i;
     // on the outside of a sharp bend a smoothed line would cut across the road: it keeps its corner there
     return this.apart(o[0],o[1],.2)||!this.apart(e[0],e[1],.2)?o:e});return L};
  const walk=(L,step,f)=>{let rest=0;for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;let t=rest;for(;t+step<=l+.001;t+=step)f(a,b,t/l,Math.min(1,(t+step)/l),l,a.i);rest=t>=l?t-l:0}};
  // the walls: two and a half metres each, a painted cap, a hoarding on the road side, a strip of light along the top at night
  const base=line(.45),SEG=2.5;let run=rnd()*16|0,cnt=0;const pts=[];
  // each stretch this zone owns, from its first point exactly to the first point of the next zone, so that the pieces meet
  {let last=null;const put=(x,y,e)=>{last=[x,y];pts.push([x,y,e[2],e[3],e[4],e.i])},mine=e=>z.own.has(this.at(e.i)*2+(z.s>0?1:0));for(let k=0;k<base.length;k++){const e=base[k],f=base[k+1];if(!f||!mine(e)){last=null;continue}
    if(!last){pts.push(null);put(e[0],e[1],e)}for(;;){const l=Math.hypot(f[0]-last[0],f[1]-last[1]);if(l<SEG)break;put(last[0]+(f[0]-last[0])*SEG/l,last[1]+(f[1]-last[1])*SEG/l,e)}
    if(!mine(f)&&Math.hypot(f[0]-last[0],f[1]-last[1])>.05)put(f[0],f[1],e)}}
  this.runoff(pts,z.s);
  let end62=null;
  const race62=z.kind==="start"||z.kind==="finish";
  for(let k=1;k<pts.length;k++){let a=pts[k-1];const b=pts[k];if(!a||!b)continue;if(this.runs()&&this.cut.has(this.at(a[5])*2+(z.s>0?1:0)))continue;const w62=this.runs()[z.s>0?0:1][this.at(a[5])],h62=w62>=2.9?w62*.45:-.65;if(!this.free((a[0]+b[0])/2,(a[1]+b[1])/2,a[5],h62)||!this.free(a[0],a[1],a[5],-.4)||!this.free(b[0],b[1],b[5],-.4))continue;
   // a hole after pieces that were left out: this one starts where the last one ended, if that stays off the road
   const g62=end62?Math.hypot(end62[0]-a[0],end62[1]-a[1]):0;if(g62>.05&&g62<9&&this.free((end62[0]+a[0])/2,(end62[1]+a[1])/2,a[5],-.65))a=[end62[0],end62[1],a[2],a[3],a[4],a[5]];end62=[b[0],b[1]];const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
   let nx=-(b[1]-a[1]),nz=b[0]-a[0];const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;if(nx*a[2]+nz*a[3]<0){nx=-nx;nz=-nz} // towards the road
   const ya=this.ground(a[0],a[1],a[4])-.05,yb=this.ground(b[0],b[1],b[4])-.05,T8=.2,H1=.98,al=[a[0],a[1]],bl=[b[0],b[1]],A8=(p,y,h,t)=>[p[0]-nx*t,y+h,p[1]-nz*t];
   z.seg.push({k:"wall",P:new Float32Array([a[0]-nx*.1,a[1]-nz*.1,b[0]-nx*.1,b[1]-nz*.1]),s:0,T:.2,x:mx,z:mz,y:(ya+yb)/2,nx,nz});
   P8.quad(A8(al,ya,0,0),A8(bl,yb,0,0),A8(bl,yb,H1,0),A8(al,ya,H1,0),[nx,.1,nz],W8,wall);
   P8.quad(A8(al,ya,0,T8),A8(bl,yb,0,T8),A8(bl,yb,H1,T8),A8(al,ya,H1,T8),[-nx,.1,-nz],W8,wall);
   const cap=cnt%2?this.pal[0]:this.pal[1];P8.quad(A8(al,ya,H1,-.015),A8(bl,yb,H1,-.015),A8(bl,yb,H1+.02,T8+.01),A8(al,ya,H1+.02,T8+.01),[0,1,0],W8,cap,.25);
   P8.quad(A8(al,ya,H1-.09,-.02),A8(bl,yb,H1-.09,-.02),A8(bl,yb,H1+.005,-.02),A8(al,ya,H1+.005,-.02),[nx,0,nz],W8,cap,1.5);
   // which advert: three alike, then the next; every fourth pair is the race's own board
   if(cnt%3===0)run++;const own=run%5===0,cell=own?null:(run*7+3)%16,w2=own?[(cnt%2?512:0)/1024+.004,1-398/512,(cnt%2?1024:512)/1024-.004,1-322/512]:[((cell%4)*256+3)/1024,1-((cell>>2)*80+78)/512,((cell%4)*256+253)/1024,1-((cell>>2)*80+2)/512];
   // the wall runs left to right as seen from the road or the other way round
   const rt=(b[0]-a[0])*nz-(b[1]-a[1])*nx>0,L=rt?al:bl,R8=rt?bl:al,yl=rt?ya:yb,yr=rt?yb:ya;P8.quad(A8(L,yl,.1,-.02),A8(R8,yr,.1,-.02),A8(R8,yr,H1-.1,-.02),A8(L,yl,H1-.1,-.02),[nx,0,nz],w2,[.95,.95,.95],.55);
   if(q8&&cnt%(race62?4:z.rows?5:12)===2){ // a flag on a pole
    const c=race62?this.pal[(cnt>>2)%3]:this.pal[cnt%2],px=mx-nx*.45,pz=mz-nz*.45,tx=(b[0]-a[0])/SEG,tz=(b[1]-a[1])/SEG,ph=k*1.3;P8.quad([px-tx*.025,ya,pz-tz*.025],[px+tx*.025,ya,pz+tz*.025],[px+tx*.02,ya+4.6,pz+tz*.02],[px-tx*.02,ya+4.6,pz-tz*.02],[nx,0,nz],W8,[.75,.76,.78]);
    const N=4;for(let j=0;j<N;j++){const y1=ya+1.9+j*.66,y2=y1+.66,w1=.72-(j===0?.16:0),w3=j===N-1?.36:.74,i=P8.v(px,y1,pz,nx,0,nz,W8[0],W8[1],c,.12,-.03,ph+j*.5);P8.v(px+tx*w1,y1,pz+tz*w1,nx,0,nz,W8[0],W8[1],c,.12,-.2,ph+j*.5-1.2);P8.v(px+tx*w3,y2,pz+tz*w3,nx,0,nz,W8[0],W8[1],c,.12,-.2,ph+j*.5-.7);P8.v(px,y2,pz,nx,0,nz,W8[0],W8[1],c,.12,-.03,ph+j*.5+.5);P8.i.push(i,i+1,i+2,i,i+2,i+3)}}
   // the people: the front row is for the recorded crowd, the second is baked in
   const rows=q8?z.rows:Math.min(1,z.rows);for(let r=0;r<rows;r++)for(let j=0;j<3;j++){if(rnd()<(r?.22:.12)+(z.kind==="turn"?.12:0))continue;const f=(j+.2+rnd()*.6)/3,d=.75+r*.72+rnd()*.24,x=a[0]+(b[0]-a[0])*f-nx*d,zz=a[1]+(b[1]-a[1])*f-nz*d;if(!this.free(x,zz,a[5],.3))continue;const y=this.ground(x,zz,a[4]),h=Math.atan2(nz,nx)+(rnd()-.5)*.7;
    if(!r)z.cr.push({x,y,z:zz,h,r:rnd()});else figure62(P8,x,y,zz,h,rnd)}
   cnt++}
  if(z.kerb){ // red and white along the inside
   const s=-z.s,E8=[];for(let i=z.i-5;i<=z.i+5;i++)if(V.loop||i>=0&&i<V.n)E8.push(this.edge(i,s,-.46));let c=0,o=null;for(let k=1;k<E8.length;k++){const a=E8[k-1],b=E8[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>9)continue;const N=Math.max(1,Math.round(l/1.05));for(let j=0;j<N;j++){const f=j/N,g8=(j+1)/N,p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],q=[a[0]+(b[0]-a[0])*g8,a[1]+(b[1]-a[1])*g8],y1=this.ground(p[0],p[1],a[4]),y2=this.ground(q[0],q[1],b[4]),nx=a[2],nz=a[3];c++;P8.quad([p[0]+nx*.3,y1+.022,p[1]+nz*.3],[q[0]+nx*.3,y2+.022,q[1]+nz*.3],[q[0]-nx*.3,y2+.075,q[1]-nz*.3],[p[0]-nx*.3,y1+.075,p[1]-nz*.3],[nx*.1,.99,nz*.1],W8,c%2?[.62,.03,.03]:[.8,.8,.78],.1)}}}
  if(z.grid)for(const G9 of V.grid||[]){const[x,zz,h]=G9,c=Math.cos(h),s=Math.sin(h),y=this.ground(x,zz,y0)+.028,D8=[.72,.72,.7],bar=(f0,f1,l0,l1)=>P8.quad([x+c*f0-s*l0,y,zz+s*f0+c*l0],[x+c*f1-s*l0,y,zz+s*f1+c*l0],[x+c*f1-s*l1,y,zz+s*f1+c*l1],[x+c*f0-s*l1,y,zz+s*f0+c*l1],[0,1,0],W8,D8,.05);bar(2.55,2.7,-1.15,1.15);bar(1.6,2.55,-1.15,-1.02);bar(1.6,2.55,1.02,1.15)}
  if(z.grid&&q8)for(const o of[-6,2,10,18]){ // bunting over the start
   const a=this.edge(V.start+o,1,.9),b=this.edge(V.start+o,-1,.9);if(!this.free(a[0],a[1],0,.1)||!this.free(b[0],b[1],0,.1))continue;const ya=this.ground(a[0],a[1],a[4]),yb=this.ground(b[0],b[1],b[4]),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>26)continue;const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,N=Math.round(l/.55);for(const[p,y]of[[a,ya],[b,yb]])P8.quad([p[0]-tz*.04,y,p[1]+tx*.04],[p[0]+tz*.04,y,p[1]-tx*.04],[p[0]+tz*.03,y+6.6,p[1]-tx*.03],[p[0]-tz*.03,y+6.6,p[1]+tx*.03],[tz,0,-tx],W8,[.7,.71,.73]);
   for(let j=0;j<N;j++){const f=(j+.5)/N,y=ya+(yb-ya)*f+6.5-Math.sin(f*3.1416)*.75,x=a[0]+(b[0]-a[0])*f,zz=a[1]+(b[1]-a[1])*f,c=this.pal[j%3],i=P8.v(x-tx*.2,y,zz-tz*.2,tz,0,-tx,W8[0],W8[1],c,.12,0,j);P8.v(x+tx*.2,y,zz+tz*.2,tz,0,-tx,W8[0],W8[1],c,.12,0,j);P8.v(x,y-.46,zz,tz,0,-tx,W8[0],W8[1],c,.12,-.16,j*.8+o);P8.i.push(i,i+1,i+2)}}
  if(P8.i.length){z.mesh=P8.mesh(this.mat,"race62");z.mesh.matrixAutoUpdate=false;z.mesh.updateMatrix();g.scene.add(z.mesh)}
 }
 // near a stretch: make it (one a turn); far from it: take it off the picture
 update(dt,race){const g=this.G,v=race.me.v;this.t-=dt;if(this.t<=0){this.t=.12;let best=null,bd=1e9;for(const z of this.zones){const d=z.d=Math.hypot(z.x-v.x,z.z-v.z);if(z.done){if(z.mesh)z.mesh.visible=d<520;continue}const T8=g.tiles.tileAt?.(z.x,z.z);if(d<330&&d<bd&&T8&&T8.lod===0){best=z;bd=d}}if(best)this.build(best)}this.crowd(dt,race)}
 crowd(dt,race){const g=this.G,cam=g.camera.position,max=[0,10,20][this.quality??2]||0,near=this.nb62||(this.nb62=[]);this.ct=(this.ct||0)-dt;
  if(this.ct<=0){this.ct=.25;near.length=0;if(max)for(const z of this.zones){if(!z.cr||z.d>150)continue;for(const c of z.cr){const d=(c.x-cam.x)**2+(c.z-cam.z)**2;if(d<4900&&(d<100||g.camInfo?.visible?.(c.x,c.y+1,c.z,1)!==false))near.push([d,c])}}near.sort((a,b)=>a[0]-b[0]);if(near.length>max)near.length=max;const keep=new Set(near.map(n=>n[1]));this.people=this.people.filter(p=>{if(keep.has(p.c62)){keep.delete(p.c62);return true}(this.pool||=[]).push(p);return false});
   for(const c of keep){const p=c.p||(this.pool?.length>40&&this.pool.shift())||{id:"fan62-"+(this.seq=(this.seq||0)+1),visible:true,speed:0,look:g.people.constructor.randomLook(Math.random)};if(p.c62&&p.c62!==c)p.c62.p=null;c.p=p;p.c62=c;Object.assign(p,{x:c.x,y:c.y,z:c.z,heading:c.h,t:c.r*9,rig:p.look.female?"woman":"casual",idle58:null});this.people.push(p)}
   let close=1e9;for(const p of this.people){let q=1e9;for(const r of race.racers){const w=r.v;if(Math.abs(w.sp||0)>5)q=Math.min(q,(w.x-p.x)**2+(w.z-p.z)**2)}close=Math.min(close,q);const k=p.c62.r;if(q<1600)p.ex62=1.6+k*2;p.idle58=p.ex62>0?["wave2","jacks","wave","dance","jacks"][k*5|0]:k<.3?"idle_look":k<.5?"idle_phone":k<.72?"talk_a":"idle_fold"}
   if(close<900&&(this.hz62||0)<=0){this.hz62=7;const p=this.people[0];p&&g.audio?.packShot?.("crowd",p.x,p.y+1,p.z,.75,.96+Math.random()*.1)}}
  this.hz62=(this.hz62||0)-dt;for(const p of this.people){p.t+=dt;p.ex62=(p.ex62||0)-dt}}
 gather(t,n,out){for(const z of this.zones){if(!z.seg?.length||(t.x-z.x)**2+(t.z-z.z)**2>12100)continue;for(const s of z.seg)if(Math.abs(s.x-t.x)<n+1.3&&Math.abs(s.z-t.z)<n+1.3&&Math.abs((t.y||0)-s.y)<2&&(t.x-s.x)*s.nx+(t.z-s.z)*s.nz>-.25)out.push(s)}} // solid from the road; from behind the way back is open
 clear(){for(const z of this.zones)if(z.mesh){this.G.scene.remove(z.mesh);z.mesh.geometry.dispose()}this.zones=[];this.people=[]}
}
// ---- the last look at the grid: the camera comes round from the front of your car and settles behind it ----
function grid62(B,car){const G8=B.G,race=G8.racing?.race;if(!race||race.state!=="countdown"||race.kart||race.V.mx||B.cam.car>2)return;const u=Math.max(0,Math.min(1,(race.t+3.9)/2.9));if(u>=1)return;const c=G8.camera,e=u*u*u*(u*(u*6-15)+10),V=race.V,m=race.me.i,rm=V.rm62,sg=rm&&rm[0][m]>rm[1][m]?-1:1,rl=rm?Math.max(rm[0][m],rm[1][m])-.5:9,x=c.position.x-car.x,z=c.position.z-car.z,y=c.position.y-(car.y||0),r1=Math.hypot(x,z),a1=Math.atan2(z,x),a=a1+sg*2.55*(1-e),rq=4.7+(r1-4.7)*e,r=Math.min(rq,rl/Math.max(.05,Math.abs(Math.sin(a-car.heading)))),h=1.05+(y-1.05)*e+Math.sin(u*Math.PI)*.95,q=(B.q62||=new Vt).copy(c.quaternion);
 const g=G8.tiles.ground(car.x+Math.cos(a)*r,car.z+Math.sin(a)*r,(car.y||0)+2);c.position.set(car.x+Math.cos(a)*r,Math.max((car.y||0)+h,(g??-1e9)+.45),car.z+Math.sin(a)*r);c.lookAt(car.x,(car.y||0)+.75,car.z);if(e>.35){const f=(e-.35)/.65;c.quaternion.slerp(q,f*f*(3-2*f))}c.updateMatrixWorld()}
// ---- speed, nitro, the tow and a checkpoint, drawn in the picture (they were four sheets of web page and a canvas) ----
function rush62(f,air,nit,kick,dt){const G8=f.G;if(!G8.post){return false}const k=1-Math.exp(-dt*7),want=Math.min(1,air*2.4+nit*.75+kick*.35),R=Z.rush62;R.value+=(want-R.value)*k;if(R.value<.004)R.value=0;Z.nit62.value+=(nit-Z.nit62.value)*(1-Math.exp(-dt*10));if(Z.nit62.value<.004)Z.nit62.value=0;
 const cp=(f._flashT||0)/.45,tw=f.tw62||0,c=Z.edge62.value;c.x=nit*.01+kick*.04+cp*cp*.05;c.y=nit*.05+kick*.09+cp*cp*.24+tw*.5;c.z=nit*.17+kick*.2+cp*cp*.28+tw*.62;return true}
function rushOff62(){if(Z.rush62.value||Z.nit62.value){Z.rush62.value=0;Z.nit62.value=0}const c=Z.edge62.value;c.x=c.y=c.z=0}
// ---- a racing car that touches a wall is turned along it, in the direction of the race, instead of standing with its nose in it ----
function wall62(dyn,v,e,b,dt){const race=dyn.G.racing?.race;if(!race||race.kart||race.V.mx||!(v.racer||v.player))return;const r=race.racers.find(q=>q.v===v),V=race.V;if(!r||!V?.X||race.state!=="racing")return;
 let k=0,nx=0,nz=0;for(const q of b)if(q[4]>k){k=q[4];nx=q[2];nz=q[3]}if(!k)return;
 const i=r.i||0,j=V.loop?(i+3)%V.n:Math.min(V.n-1,i+3),h=V.loop?(i-1+V.n)%V.n:Math.max(0,i-1),dx=V.X[j]-V.X[h],dz=V.Z[j]-V.Z[h];let tx=-nz,tz=nx;if(tx*dx+tz*dz<0){tx=-tx;tz=-tz}
 const l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,sp=Math.hypot(e.vx,e.vz),end=Math.abs(nx*ux+nz*uz)>.8;
 // against the end of a barrier or nearly standing: turn into the race again and come away towards the line; else along the wall
 if(end||sp<3.5){tx=ux;tz=uz;const ox=V.X[i]-v.x,oz=V.Z[i]-v.z,o=Math.hypot(ox,oz);if(o>.8){const g=Math.min(.5,o*.12);tx+=ox/o*g;tz+=oz/o*g;if(!v.player){const q=Math.min(o,1.7*dt)/o;v.x+=ox*q;v.z+=oz*q}}}else{tx+=nx*.12;tz+=nz*.12}
 let d=Math.atan2(tz,tx)-v.heading;d-=Math.PI*2*Math.round(d/(Math.PI*2));const a=Math.abs(d);if(a>2.1||a<.02)return;
 const rate=sp<3.5?1.9:v.player?.9:1.5,step=Math.min(a,rate*dt)*Math.sign(d);v.heading+=step;e.w*=Math.exp(-dt*4);if(e.w*d<0)e.w*=.6;
 // the tail swings out, the car does not turn into the wall
 v.x+=nx*Math.abs(step)*.65;v.z+=nz*Math.abs(step)*.65;
 const m=e.vx*tx+e.vz*tz;if(m>1){const f=Math.min(1,dt*3);e.vx+=(tx*m-e.vx)*f;e.vz+=(tz*m-e.vz)*f}}
