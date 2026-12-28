// ---- (dev-69) alloy wheels as real shapes: spokes with depth, cut faces, bolts, drilled discs and calipers; the same wheels as small pictures further away ----
let alloyP=null;const loadAlloy=()=>alloyP||=Promise.all([fetch("vehicles/alloy92.json").then(r=>r.json()),fetch("vehicles/alloy92.bin").then(r=>r.arrayBuffer())]).then(([J,B])=>({J,B})).catch(e=>(console.warn("alloy92",e),null));
const AL92=["y10","star20","twin5","v10cut","blade10","w15","v10","twist10","cross","petal","swirl","mesh","hex5","star5","multi20","five","six","six2","eight","four","steel","aero","fan","wire","slot5"];
// wheel design of the garage (row of rN) → shape
const RN92=["five","v10","eight","y10",null,"swirl","twin5","aero","cross","six","twist10","four","multi20","steel","six2","six","mesh","fan","wire","slot5","five","eight","petal","six","v10cut","star5","swirl","four",null,"mesh","six","hex5","five","star20","y10","blade10","v10","aero","star5","v10cut","twin5","star20","petal","w15","cross","hex5","blade10","twist10","swirl"];
// what a car leaves the works with: finishes (rows of Hu) and caliper colours to pick from
const FIN92={sport:[26,2,24,36,27,1,4],super:[26,24,38,4,36,1,35],suv:[27,26,36,2,38],lux:[6,20,36,38,26],family:[36,21,2,27,0,38],van:[0,21,0,37]},CAL92={sport:[1,2,3,1,5,4],super:[2,1,3,4,2],suv:[0,0,1,5],lux:[5,0,6],family:[0,0,0,0,1],van:[0]};
const KIND92={porsche911:"super",f40:"super",lambo:"super",hyperw16:"super",orange_super:"super",jaguargt2:"super",audir8:"super",maseratigt:"super",sport2:"super",sports:"super",bmwm3:"sport",audittrs:"sport",hothatch:"sport",coupe:"sport",coupe2:"sport",lux_tourer:"lux",lux_saloon:"lux",bentley:"lux",gclass:"suv",mercedeseqc:"suv",bmwx3:"suv",suv:"suv",suv2:"suv",rangerover:"suv",evsuv:"suv",renegade:"suv",van:"van",vwt1:"van",policevan:"van",ambulance:"van",cashtruck:"van",fire:"van",pickup:"van",offroad:"van",kart:"sport"};
// caliper colours: [name, red, green, blue, metal, lettering]
const CP92=[{id:0,name:"Stock Calipers",cost:0,rgb:[.20,.20,.21],m:.55},{id:1,name:"Racing Red",cost:180,rgb:[.62,.012,.014],m:.1},{id:2,name:"Signal Yellow",cost:180,rgb:[.86,.50,.004],m:.1},{id:3,name:"Track Orange",cost:180,rgb:[.86,.13,.006],m:.1},{id:4,name:"Electric Blue",cost:180,rgb:[.008,.09,.62],m:.15},{id:5,name:"Gloss Black",cost:140,rgb:[.014,.014,.016],m:.15},{id:6,name:"Polished Silver",cost:200,rgb:[.62,.64,.67],m:.9},{id:7,name:"Lime Green",cost:180,rgb:[.24,.66,.012],m:.1},{id:8,name:"Champagne Gold",cost:240,rgb:[.62,.40,.13],m:.85},{id:9,name:"Candy Purple",cost:220,rgb:[.20,.012,.42],m:.4},{id:10,name:"Pearl White",cost:180,rgb:[.80,.81,.83],m:.1},{id:11,name:"Hot Pink",cost:200,rgb:[.86,.03,.26],m:.1}];
const hash92=(a,b)=>{let h=Math.imul(a^0x9e3779b9,2654435761)^Math.imul(b+77,1597334677);h^=h>>>15;h=Math.imul(h,2246822519);return(h^h>>>13)>>>0},str92={};
const kind92=n=>KIND92[n]||"family",sid92=n=>str92[n]??=[...n].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261)>>>0;
const stockFin92=(n,B)=>n==="steel"||n==="fire"||n==="policevan"||n==="ambulance"?0:(k=>k[hash92(B.paint|0,sid92(n))%k.length])(FIN92[kind92(n)]);
class Alloy92{
 constructor(R){this.R=R;this.N=136;this.q={};this.ok=false;this.fly={};
  // the picture of all shapes for the wheels further away; filled when the shapes are there
  const S=640;this.px=new Uint8Array(S*S*4);const t=this.map=new zs(this.px,S,S);t.generateMipmaps=true;t.minFilter=sn;t.magFilter=fs;t.anisotropy=4;t.needsUpdate=true;
  loadAlloy().then(D=>{if(D){this.D=D;this.paint();this.base();this.ok=true}})}
 // 25 small pictures: how much is cut bright, how light, what is a bolt, and where there is metal at all
 paint(){const S=640,C=128,{J,B}=this.D,o9=this.px;AL92.forEach((k,c)=>{const d=J[k],[po,no,n,io,ni]=d.b,P=new Int16Array(B,po,n*4),N=new Int8Array(B,no,n*4),I=new Uint16Array(B,io,ni),cx=(c%5+.5)*C,cy=((c/5|0)+.5)*C,s=C*.485/32000;
   for(let t=0;t<d.n;t++){const a=t*2*Math.PI/d.n,co=Math.cos(a),si=Math.sin(a);for(let f=0;f<ni;f+=3){const v=[I[f],I[f+1],I[f+2]];if(N[v[0]*4+2]+N[v[1]*4+2]+N[v[2]*4+2]<130)continue;
     const X=v.map(i=>cx+(P[i*4]*co+P[i*4+1]*si)*s),Y=v.map(i=>cy+(-P[i*4]*si+P[i*4+1]*co)*s),x0=Math.floor(Math.min(...X)),x1=Math.ceil(Math.max(...X)),y0=Math.floor(Math.min(...Y)),y1=Math.ceil(Math.max(...Y)),den=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2]);if(Math.abs(den)<1e-6)continue;
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=((Y[1]-Y[2])*(x+.5-X[2])+(X[2]-X[1])*(y+.5-Y[2]))/den,w=((Y[2]-Y[0])*(x+.5-X[2])+(X[0]-X[2])*(y+.5-Y[2]))/den,q=1-u-w;if(u<-.02||w<-.02||q<-.02)continue;
      const g=j=>u*j(v[0])+w*j(v[1])+q*j(v[2]),o=(y*S+x)*4,m=g(i=>P[i*4+3])/128,nz=g(i=>N[i*4+2])/127,ao=g(i=>N[i*4+3])/127;o9[o]=Math.max(0,Math.min(255,m));o9[o+1]=Math.max(0,Math.min(255,255*ao*(.35+.65*nz)));o9[o+2]=0;o9[o+3]=255}}}
   // bolts and cap
   const dot=(x,y,r,m,l,b)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r){const o=((Math.round(y+j))*S+Math.round(x+i))*4;o9[o]=m;o9[o+1]=l;o9[o+2]=b;o9[o+3]=255}};
   dot(cx,cy,8,0,150,60);for(let l=0;l<d.lugs;l++){const a=d.lug+l*2*Math.PI/d.lugs;dot(cx+.185*Math.sin(a)*C*.485,cy+.185*Math.cos(a)*C*.485,2,255,230,255)}});this.map.needsUpdate=true}
 mesh(g,m,N,at){for(const[k,s]of at){const a=new es(new Float32Array(N*s),s);a.setUsage(ve);g.setAttribute(k,a)}const o=new we(g,m,N);o.instanceMatrix.setUsage(ve);o.frustumCulled=false;o.count=0;o.visible=false;o.castShadow=false;o.receiveShadow=true;this.R.wheels.parent.add(M0(o));const q={m:o,n:0,N,a:at.map(([k])=>g.attributes[k])};return q}
 lathe(P,seg,part){const v=[],n=[],a=[],I=[],np=P.length;let s=0;const L=[];for(let i=0;i<np;i++){const p=P[Math.max(0,i-1)],q=P[Math.min(np-1,i+1)],l=Math.hypot(q[0]-p[0],(q[1]-p[1])*.45)||1;L.push([(p[1]-q[1])*.45/l,(q[0]-p[0])/l])}
  for(let i=0;i<np;i++)for(let j=0;j<=seg;j++){const t=j/seg*2*Math.PI,x=Math.sin(t),y=Math.cos(t);v.push(P[i][0]*x,P[i][0]*y,P[i][1]);n.push(-L[i][0]*x,-L[i][0]*y,L[i][1]);a.push(P[i][2]??part)}
  for(let i=0;i<np-1;i++){if(P[i+1][3])continue;for(let j=0;j<seg;j++){const a9=i*(seg+1)+j,b=a9+1,c=a9+seg+1,d=c+1;I.push(a9,b,c,b,d,c)}}return{v,n,a,I}}
 join(L){const v=[],n=[],a=[],I=[];for(const q of L){const o=v.length/3;for(const x of q.v)v.push(x);for(const x of q.n)n.push(x);for(const x of q.a)a.push(x);for(const i of q.I)I.push(i+o)}const g=new Zt;g.setAttribute("position",new ee(new Float32Array(v),3));g.setAttribute("normal",new ee(new Float32Array(n),3));g.setAttribute("aP",new ee(new Float32Array(a),1));g.setIndex(I);return g}
 base(){const N=this.N;
  // tyre: from the bead out over the shoulder (metres of the tyre: radius 1, half width 1/2); the part inside the rim is left out while drawing
  const T=this.join([this.lathe([[.60,-.44],[.70,-.475],[.80,-.503],[.88,-.500],[.935,-.478],[.968,-.440],[.988,-.385],[1,-.30],[1,0],[1,.30],[.988,.385],[.968,.440],[.935,.478],[.88,.500],[.80,.503],[.70,.475],[.60,.44]],52,0)]);
  this.T=this.mesh(T,this.tyreMat(),N,[["iT",4]]);
  // rim: outer flange, stepped barrel, inner flange, a dark plate behind it all; radius of the rim = 1
  const B=this.join([this.lathe([[1.025,.468,1],[1.022,.498,1],[1.004,.513,1],[.978,.508,1],[.962,.488,1],[.957,.455,1],[.952,.36,2],[.936,.30,2],[.930,.12,2],[.885,.06,2],[.872,-.25,2],[.905,-.40,2],[.93,-.45,2]],52,1),this.lathe([[.24,-.36,3],[.94,-.36,3]],26,3)]);
  this.B=this.mesh(B,this.rimMat(false),N,[["iA",4],["iB",4]]);
  // disc and caliper; radius of the disc = 1
  const disc=this.lathe([[.17,.125,4],[.40,.118,4],[.425,.10,4],[.43,.042,4],[.435,.045,5],[.995,.045,5],[1,.040,6],[1,-.040,6],[.995,-.045,5],[.45,-.045,5]],44,5);
  this.K=this.mesh(this.join([disc,this.caliper()]),this.brakeMat(),N,[["iC",4],["iK",4]]);
  this.am=this.rimMat(true);this.vm=this.blurMat();this.V=this.mesh(this.join([this.lathe([[.10,-.185],[.24,-.18],[.42,-.135],[.60,-.085],[.78,-.045],[.955,-.004]],32,0)]),this.vm,40,[["iA",4],["iB",4]]);this.V.m.renderOrder=2}
 // a caliper with rounded ends, pistons standing out, a slot for the pads and a flat for the name
 caliper(){const v=[],n=[],a=[],I=[],F=22,A=.56,S=[[.50,-.20],[.49,.10],[.53,.20],[.62,.245],[.80,.25],[.96,.245],[1.07,.20],[1.115,.10],[1.12,-.06],[1.10,-.20]],np=S.length,at=(f,s)=>{const e=Math.abs(f),end=1-Math.pow(e,7)*.55,p=S[s],mid=.80;let r=mid+(p[0]-mid)*(1-.26*Math.pow(e,5)),z8=p[1]*end;if(s>=2&&s<=6&&z8>0){const b=[-.58,0,.58].reduce((m,c)=>Math.max(m,Math.exp(-Math.pow((f-c)/.17,2)*1.4)),0);z8+=(s>2&&s<6?.050:.014)*b-(s===4?.012:0)*(1-b)}const t=f*A;return[r*Math.cos(t),r*Math.sin(t),z8]};
  for(let i=0;i<=F;i++)for(let s=0;s<np;s++){const f=i/F*2-1,p=at(f,s);v.push(...p);const e=.02,q=at(Math.min(1,f+e),s),p0=at(Math.max(-1,f-e),s),u=S[Math.max(0,s-1)]&&at(f,Math.max(0,s-1)),w=at(f,Math.min(np-1,s+1)),X=[q[0]-p0[0],q[1]-p0[1],q[2]-p0[2]],Y=[w[0]-u[0],w[1]-u[1],w[2]-u[2]],c=[-(X[1]*Y[2]-X[2]*Y[1]),-(X[2]*Y[0]-X[0]*Y[2]),-(X[0]*Y[1]-X[1]*Y[0])],l=Math.hypot(...c)||1;const g=c.map(x=>-x/l),t=f*A,k=(p[0]-.80*Math.cos(t))*g[0]+(p[1]-.80*Math.sin(t))*g[1]+p[2]*g[2]<0?-1:1;n.push(g[0]*k,g[1]*k,g[2]*k);a.push(7)}
  for(let i=0;i<F;i++)for(let s=0;s<np-1;s++){const o=i*np+s;I.push(o,o+np,o+1,o+1,o+np,o+np+1)}
  // the two ends
  for(const i of[0,F]){const o=v.length/3,f=i?1:-1,t=f*A,m=[0,0,0];for(let s=0;s<np;s++){const p=at(f,s);v.push(...p);n.push(-Math.sin(t)*f,Math.cos(t)*f,0);a.push(7);for(let c=0;c<3;c++)m[c]+=p[c]/np}v.push(...m);n.push(-Math.sin(t)*f,Math.cos(t)*f,0);a.push(7);for(let s=0;s<np-1;s++)I.push(o+s,o+s+1,o+np)}
  return{v,n,a,I}}
 // whole wheel out of its repeats, with bolts, cap and, on the deep ones, a stepped ring
 design(k,q){const key=k+q;let o=this.q[key];if(o)return o;const{J,B}=this.D,d=J[k],[po,no,n,io,ni]=d[q],P=new Int16Array(B,po,n*4),N=new Int8Array(B,no,n*4),I0=new Uint16Array(B,io,ni),v=[],nn=[],a=[],ao=[],I=[];
  for(let t=0;t<d.n;t++){const w=t*2*Math.PI/d.n,c=Math.cos(w),s=Math.sin(w),b=v.length/3;for(let i=0;i<n;i++){const x=P[i*4]/32e3,y=P[i*4+1]/32e3,p=N[i*4]/127,r=N[i*4+1]/127;v.push(x*c+y*s,-x*s+y*c,P[i*4+2]/32e3);nn.push(p*c+r*s,-p*s+r*c,N[i*4+2]/127);a.push(P[i*4+3]/32640);ao.push(N[i*4+3]/127)}for(let i=0;i<ni;i++)I.push(I0[i]+b)}
  const hub=-d.dish-.012,big=q==="a",put=(P9,seg,x0,y0)=>{const b=v.length/3,np=P9.length;for(let i=0;i<np;i++){const p=P9[Math.max(0,i-1)],r=P9[Math.min(np-1,i+1)],l=Math.hypot(r[0]-p[0],r[1]-p[1])||1;for(let j=0;j<=seg;j++){const t=j/seg*2*Math.PI,x=Math.sin(t),y=Math.cos(t);v.push(x0+P9[i][0]*x,y0+P9[i][0]*y,P9[i][1]);nn.push(-(p[1]-r[1])/l*x*-1,-(p[1]-r[1])/l*y*-1,Math.abs(r[0]-p[0])/l);a.push(P9[i][2]);ao.push(1)}}
    for(let i=0;i<np-1;i++)for(let j=0;j<seg;j++){const o=b+i*(seg+1)+j;I.push(o,o+1,o+seg+1,o+1,o+seg+2,o+seg+1)}};
  // cap: a low dome with a raised edge
  put([[.001,hub+.012,3],[.062,hub+.010,3],[.070,hub+.016,2],[.084,hub+.014,2],[.098,hub-.02,2]],big?20:10,0,0);
  if(k!=="wire")for(let l=0;l<d.lugs;l++){const w=d.lug+l*2*Math.PI/d.lugs,x=.185*Math.sin(w),y=.185*Math.cos(w),z8=-d.dish*(1-0)-.036;put(big?[[.001,z8+.030,4],[.012,z8+.029,4],[.013,z8+.034,2],[.021,z8+.032,2],[.0235,z8+.024,2],[.026,z8-.004,2]]:[[.001,z8+.03,2],[.022,z8+.028,2],[.026,z8,2]],big?6:5,x,y)}
  if(d.lip<.9){put([[.828,-.030,0],[.840,.002,0],[.905,.004,1],[.957,.010,1],[.960,-.05,0]].reverse().map(p=>[...p]).reverse(),big?60:28,0,0);if(big)for(let i=0;i<24;i++){const w=(i+.5)*Math.PI/12;put([[.001,.022,2],[.008,.021,2],[.0105,.004,2]],6,.898*Math.sin(w),.898*Math.cos(w))}}
  const g=new Zt;g.setAttribute("position",new ee(new Float32Array(v),3));g.setAttribute("normal",new ee(new Float32Array(nn),3));g.setAttribute("aP",new ee(new Float32Array(a),1));g.setAttribute("aO",new ee(new Float32Array(ao),1));g.setIndex(I);
  o=this.q[key]=this.mesh(g,this.am,big?40:96,[["iA",4],["iB",4]]);o.born=this.now;return o}
 // rubber: side wall with raised lettering, tread with grooves
 tyreMat(){const t=new vt({metalness:0,roughness:.9,side:1}),i9=Te("iT","vec4"),p=Qs,r=fe(p.xy),an=y0(p.x,p.y).div(Math.PI*2).add(.5),band=r.sub(i9.x).div(z(1).sub(i9.x)),c=document.createElement("canvas");c.width=1024;c.height=64;const x=c.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,1024,64);x.fillStyle="#fff";x.textBaseline="middle";x.font="italic 900 46px Arial, sans-serif";x.fillText("GRIPSTONE",24,34);x.font="700 30px Arial, sans-serif";x.fillText("SPORT CONTRACT 7",330,34);x.font="600 24px Arial, sans-serif";x.fillText("245/35 ZR19  93Y  XL",690,34);
  const m=new Ae(c);m.wrapS=Ss;m.generateMipmaps=true;m.minFilter=sn;m.anisotropy=4;const side=V(.42,Rt(p.z)),out=V(.42,p.z),
   txt=pe(m,It(an.mul(2).negate().add(1),z(1).sub(band.sub(.30).div(.34)))).r.mul(V(.30,band)).mul(V(band,.64)).mul(out),ring=V(Rt(Dt(band.mul(7)).sub(.5)),.06).mul(V(.66,band)).mul(V(band,.97)),
   az=Rt(p.z),gr=V(Rt(az.sub(.085)),.011).max(V(Rt(az.sub(.235)),.012)),lat=V(Dt(an.mul(64).add(az.mul(1.7))),.13).mul(V(.25,az)).max(V(Dt(an.mul(64).add(p.z.mul(3))),.10).mul(V(Rt(az.sub(.16)),.055))),tr=z(1).sub(gr.max(lat).mul(.8)),
   dust=Ki(le(an.mul(90)).add(le(p.z.mul(20)).mul(131))).mul(.25);
  t.colorNode=Q(Q(H(.024,.024,.026),H(.040,.040,.042),dust).mul(tr),Q(Q(H(.022,.022,.024),H(.012),ring),Q(H(.10,.10,.105),H(.78,.77,.72),i9.y),txt),side);t.roughnessNode=Q(z(.94),Q(z(.80),z(.5),txt),side);t.maskNode=V(i9.x.mul(.99),r).greaterThan(.5);t.emissiveNode=Ji(de).mul(H(.022));return t}
 // painted, cut or polished metal
 rimMat(sp){const t=new vt({metalness:.8,roughness:.25,side:sp?0:Ot}),A=Te("iA","vec4"),B=Te("iB","vec4"),p=Qs,P=Te("aP","float"),r=fe(p.xy),mode=le(B.y),lip=Dt(B.y).mul(10),is=k=>V(k-.5,mode).mul(V(mode,k+.5)),nv=$t(Ie(Yn),Ie(qe.sub(de))).abs().clamp(0,1);
  let c=A.xyz,cut=is(1),m,ro=B.x,me=A.w;const g=r.mul(420),fw=ka(g).max(1e-4),line=kt(g).mul(z(1).sub(K(.6,2.2,fw))).mul(.07).add(1),ft=Dt(nv.mul(.9).add(r.mul(.3)).add(y0(p.y,p.x).div(6.2832))),rain=H(Je(ft.mul(6.2832)),Je(ft.add(.33).mul(6.2832)),Je(ft.add(.67).mul(6.2832))).mul(.32).add(.42);
  c=Q(c,rain,is(2));c=Q(c,c.mul(z(.6).add(Le(z(1).sub(nv),2).mul(1.4))),is(5));
  if(sp){const O=Te("aO","float"),bolt=V(1.5,P).mul(V(P,2.5)),cap=V(2.5,P).mul(V(P,3.5)),hole=V(3.5,P),k=K(.35,.65,P).mul(z(1).sub(V(1.5,P))).mul(cut),rr=fe(p.xy).div(.062),mark=V(Rt(rr.sub(.80)),.045).max(V(Rt(p.x.add(p.y.mul(.18))),.0085).mul(V(rr,.62))).max(V(Rt(p.y.sub(.012)),.0075).mul(V(p.x,.03)).mul(V(-.022,p.x)).mul(V(rr,.7)));
   c=Q(c,H(.72,.73,.75).mul(line),k);c=Q(c,H(.60,.61,.64),bolt);c=Q(c,Q(H(.018),H(.70,.71,.74),mark),cap);c=Q(c,H(.02),hole);t.aoNode=O.mul(.75).add(.25);c=c.mul(O.mul(.45).add(.55));
   ro=Q(Q(Q(ro,z(.17),k),z(.22),bolt),z(.25),cap);me=Q(Q(Q(me,z(.95),k),z(.95),bolt),z(.6),cap).mul(z(1).sub(hole))}
  else{const flange=V(P,1.5),plate=V(2.5,P),deep=K(-.45,.42,p.z).mul(.75).add(.25),il=le(lip.add(.5)),L=k=>V(k-.5,il).mul(V(il,k+.5)),bright=cut.mul(L(0)).max(L(1)).max(L(5));
   c=Q(c.mul(deep).mul(.8),c,flange);c=Q(c,H(.72,.73,.75).mul(line),bright.mul(flange));c=Q(c,H(.02),L(2).mul(flange));c=Q(c,H(.72,.46,.12),L(3).mul(flange));c=Q(c,H(.010,.010,.011),plate);
   ro=Q(Q(ro.add(.12),ro,flange),z(.12),bright.mul(flange));ro=Q(ro,z(.9),plate);me=Q(me,z(.95),bright.max(L(3)).mul(flange)).mul(z(1).sub(plate)).mul(z(1).sub(L(2).mul(flange).mul(.7)))}
  t.colorNode=c;t.roughnessNode=ro.clamp(.06,1);t.metalnessNode=me.clamp(0,1);t.emissiveNode=Ji(de).mul(c).mul(.55);return t}
 // iron disc with holes, slots and a fine turned face; the caliper over it with its name
 brakeMat(){const t=new vt({metalness:.7,roughness:.4}),C=Te("iC","vec4"),D=Te("iK","vec4"),P=Te("aP","float"),p=Qs,r=fe(p.xy),an=y0(p.y,p.x).div(Math.PI*2).add(.5),ar=an.add(D.x),st=le(D.y.add(.5)),gE=k=>V(k-.5,st),is=k=>V(k-.5,P).mul(V(P,k+.5));
  const cv=document.createElement("canvas");cv.width=512;cv.height=128;const x=cv.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,512,128);x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";x.font="italic 900 92px Arial, sans-serif";x.fillText("STOPPA",256,68);const m=new Ae(cv);m.generateMipmaps=true;m.minFilter=sn;m.anisotropy=4;
  const N=12,row=le(r.sub(.50).div(.115)),fa=Dt(ar.mul(N*3).add(row.mul(.333))).sub(.5).mul(6.2832).mul(r).div(N*3),fr=Dt(r.sub(.50).div(.115)).sub(.5).mul(.115),hole=V(fe(It(fa,fr)),.021).mul(V(.50,r)).mul(V(r,.955)).mul(gE(3)),
   sl=Dt(ar.mul(8).add(r.mul(.42))).sub(.5).mul(6.2832).mul(r).div(8),slot=V(Rt(sl),.010).mul(V(.50,r)).mul(V(r,.95)).mul(gE(1)).mul(z(1).sub(gE(3))),
   face=is(5),hat=is(4),edge=is(6),cal=is(7),pad=V(.46,r).mul(V(r,.985)),turn=kt(r.mul(520)).mul(z(1).sub(K(.6,2.2,ka(r.mul(520)).max(1e-4)))).mul(.05).add(1),
   sweep=Le(Rt(Je(an.sub(.25).mul(6.2832))),6).mul(.55).add(Le(Rt(kt(an.sub(.31).mul(6.2832))),14).mul(.35)),
   iron=Q(H(.30,.30,.31).mul(turn).mul(sweep.add(.62)),H(.17,.10,.065),z(1).sub(pad).mul(.75)),cer=H(.055,.055,.060).mul(turn).add(V(.83,Ki(le(p.x.mul(60)).add(le(p.y.mul(60)).mul(177)))).mul(.035)),
   dc=Q(iron,cer,gE(4).mul(z(1).sub(gE(5)))).mul(z(1).sub(hole.mul(.95))).mul(z(1).sub(slot.mul(.8))),vent=V(.45,Dt(ar.mul(44))).mul(V(Rt(p.z),.022));
  const f8=y0(p.y,p.x).div(.56),fl=D.z,u8=Q(f8.negate(),f8,fl).mul(.5).add(.5),v8=Q(r,z(1.60).sub(r),fl).sub(.70).div(.20),tx=pe(m,It(u8.sub(.5).mul(1.28).add(.5),v8)).r.mul(V(.245,p.z)).mul(V(Rt(f8),.76)).mul(V(0,v8)).mul(V(v8,1)).mul(V(.5,D.w)),lum=$t(C.xyz,H(.3,.6,.1)),
   seam=V(Rt(p.z.sub(.02)),.018).max(V(Rt(Rt(f8).sub(.90)),.012).mul(V(.1,p.z))),pins=V(fe(It(Rt(f8).sub(.29).mul(.45),r.sub(1.0))),.020);
  let c=Q(H(.10,.10,.105),dc,face);c=Q(c,H(.16,.13,.115),hat);c=Q(c,H(.20,.19,.185).mul(z(1).sub(vent.mul(.9))),edge);const cc=Q(Q(C.xyz.mul(z(1).sub(seam.mul(.65))),Q(H(.88),H(.02),V(.45,lum)),tx),H(.62),pins);c=Q(c,cc,cal);
  t.colorNode=c;t.metalnessNode=Q(Q(z(.75),z(.3),hat),C.w.mul(z(1).sub(tx)),cal).mul(z(1).sub(hole.mul(face)));t.roughnessNode=Q(Q(z(.36),z(.7),hat),z(.26),cal);t.emissiveNode=Ji(de).mul(c).mul(.55);t.side=Ot;return t}
 // spokes at speed: a turning blur with the width of the real spokes
 blurMat(){const t=new vt({metalness:.7,roughness:.3});t.transparent=true;t.depthWrite=false;const A=Te("iA","vec4"),B=Te("iB","vec4"),r=fe(Qs.xy),cx=Dt(B.z.div(5)).mul(5),cy=le(B.z.div(5)),R9=r.mul(.485),S9=(k)=>{const a=k*Math.PI/4+.21;return pe(this.map,It(cx.add(.5).add(R9.mul(Math.sin(a))),cy.add(.5).add(R9.mul(Math.cos(a)))).div(5),z(2.6))};let s=S9(0);for(let k=1;k<8;k++)s=s.add(S9(k));s=s.div(8);
  const an=y0(Qs.y,Qs.x).div(6.2832),st=kt(an.mul(6.2832*9).add(B.w)).mul(.10).add(1),cut=V(.5,le(B.y)).mul(V(le(B.y),1.5));const c=Q(A.xyz,H(.72,.73,.75),s.r.div(s.a.max(.05)).mul(cut)).mul(s.g.div(s.a.max(.05)).mul(.8).add(.2)).mul(st);t.colorNode=c;t.metalnessNode=A.w;t.roughnessNode=B.x.add(.1).clamp(0,1);t.opacityNode=s.a.mul(1.1).clamp(0,.96).mul(Dt(B.y).mul(1.02).clamp(0,1));t.emissiveNode=Ji(de).mul(c).mul(.5);return t}
 start(e){this.e=e;this.now=performance.now()/1e3;for(const k in this.q)this.q[k].n=0;if(this.T){this.T.n=this.B.n=this.K.n=this.V.n=0}}
 // colours of one car's wheels, worked out when something about them changes
 look(B,name,Ee){const u=B.custom,key=(B.paint|0)+"|"+Ee+"|"+(u?[u.wheel,u.rimLip,u.secondary,u.caliper,u.rimStyle].join():"")+"|"+(B.tune?.brakes|0)+(B.tune?.tyres|0);let o=B._al92;if(o&&o.key===key&&o.name===name)return o;
  const h=hash92(B.paint|0,sid92(name)),kd=kind92(name),F=Hu[u?.wheel>0?u.wheel:stockFin92(name,B)]||Hu[0],c=this._c||=new Lt,rgb=F.mode===3?(c.setHex(B.paint??0xe8e8e8),[c.r,c.g,c.b]):F.mode===4?(c.setHex(u?.secondary??1184534),[c.r,c.g,c.b]):F.rgb,lip=u?.rimLip|0,lc=lip===4?(c.setHex(B.paint??0xe8e8e8),[c.r,c.g,c.b]):rgb,bs=B.tune?.brakes|0,cl=CAL92[kd],ci=u?.caliper>0?u.caliper:bs>=3?[1,2,3,4][h%4]:cl[(h>>>8)%cl.length],cp=CP92[ci]||CP92[0],mo=F.mode===3||F.mode===4?0:F.mode||0;
  return B._al92={key,name,A:[...rgb,F.metal],L:[...lc,lip===4?.45:F.metal],ro:F.rough,mo,lip,C:[...cp.rgb,cp.m],st:bs?Math.min(5,bs):kd==="super"?h>>>4&1?3:4:kd==="sport"?3:kd==="lux"||kd==="suv"?1:0,nm:ci>0?1:0,ty:(B.tune?.tyres|0)>=4?1:0}}
 // one wheel; false: too far or not ready, draw the small picture
 put(B,j,name,ce,Ee,x,z8,front,k,G9,spin,W9){if(!this.ok)return false;const sh=RN92[Ee];if(!sh)return false;const T=this.T;if(T.n>=T.N)return false;const o=this.look(B,name,Ee),q=B.player||W9<64?"a":"b",D0=this.design(sh,q),young=this.now-D0.born<.7,Et=j.wr,R=Et*ce,wd=j.tyreR&&!front?j.tyreR:j.tyre||.22,left=z8<0,m=this.M||=new zt,s=this.S9||=new zt;T.n++;
  // how fast it turns
  if(k===0||B._t92===void 0){const dt=this.now-(B._t92||0);if(dt>.004){const w=Math.abs(spin-(B._s92??spin))/Math.max(dt,.008);B._w92=dt>.5?0:(B._w92||0)*.6+Math.min(w,400)*.4;B._s92=spin;B._t92=this.now}}
  const bl=Math.max(0,Math.min(1,((B._w92||0)-24)/16));
  m.makeRotationZ(left?spin:-spin);const st=front?B.player?B.steer:B.steerVis:0;s.makeRotationY((left?Math.PI:0)-(st||0));m.premultiply(s);const y=Et+(B.touch61?B.touch61[k]:0);m.setPosition(x,y,z8);m.premultiply(G9);const e=m.elements,ax=e[8],ay=e[9],az=e[10];
  const T0=(q,sx,sy,sz,off)=>{const a=q.m.instanceMatrix.array,i=q.n*16;for(let c=0;c<4;c++){a[i+c]=e[c]*sx;a[i+4+c]=e[4+c]*sy;a[i+8+c]=e[8+c]*sz;a[i+12+c]=e[12+c]}a[i+12]+=ax*off;a[i+13]+=ay*off;a[i+14]+=az*off;return q.n++};
  const zf=wd*.488,al=()=>{const D=D0;if(D.n>=D.N)return;const i=T0(D,R,R,R,young?zf-.02:zf)*4,c=D.a[0].array,f=D.a[1].array;c[i]=o.A[0];c[i+1]=o.A[1];c[i+2]=o.A[2];c[i+3]=o.A[3];f[i]=o.ro;f[i+1]=o.mo+.01;f[i+2]=0;f[i+3]=0};
  T.n--;if(young){al();return false}let i=T0(T,Et,Et,wd,0)*4;let a=T.a[0].array;a[i]=ce;a[i+1]=o.ty;a[i+2]=spin;a[i+3]=0;
  i=T0(this.B,R,R,wd,0)*4;a=this.B.a[0].array;const b=this.B.a[1].array;a[i]=o.L[0];a[i+1]=o.L[1];a[i+2]=o.L[2];a[i+3]=o.L[3];b[i]=o.ro;b[i+1]=o.mo+o.lip/10+.01;b[i+2]=0;b[i+3]=0;
  // from inside the car's own arch only the back of the wheel shows
  const dx=this.e.x-e[12],dy=this.e.y-e[13],dz=this.e.z-e[14];if(dx*ax+dy*ay+dz*az<-.06)return true;
  
  if(bl<1)al();
  if(bl>0&&this.V.n<this.V.N){const D=this.V;i=T0(D,R,R,R,zf+.004)*4;const c=D.a[0].array,f=D.a[1].array;c[i]=o.A[0];c[i+1]=o.A[1];c[i+2]=o.A[2];c[i+3]=o.A[3];f[i]=o.ro;f[i+1]=o.mo+bl*.97+.005;f[i+2]=AL92.indexOf(sh);f[i+3]=spin*3}
  // disc and caliper do not turn with the wheel, only with the steering: behind the front wheel, ahead of the back one
  if(sh!=="aero"&&sh!=="steel"||W9<30){const rd=R*(o.st>=3?.76:o.st>0?.71:.64),K9=this.K,fl=front?!left:left;m.makeRotationZ(fl?Math.PI:0).premultiply(s).setPosition(x,y,z8).premultiply(G9);const D=J92d[sh]??.18;i=T0(K9,rd,rd,rd,Math.min(.004,zf-R*(D+.115)-rd*.125))*4;const c=K9.a[0].array,f=K9.a[1].array;c[i]=o.C[0];c[i+1]=o.C[1];c[i+2]=o.C[2];c[i+3]=o.C[3];f[i]=(left?-spin:spin)/6.2832;f[i+1]=o.st;f[i+2]=fl?1:0;f[i+3]=o.nm}
  return true}
 end(){if(!this.T)return;for(const q of[this.T,this.B,this.K,this.V,...Object.values(this.q)]){q.m.count=q.n;q.m.visible=q.n>0;if(q.n)for(const a of[q.m.instanceMatrix,...q.a]){a.clearUpdateRanges();a.addUpdateRange(0,q.n*a.itemSize);a.needsUpdate=true}}}
}
const J92d={y10:.2,star20:.17,twin5:.19,v10cut:.15,blade10:.21,w15:.18,v10:.19,twist10:.2,cross:.17,petal:.17,swirl:.2,mesh:.1,hex5:.18,star5:.18,multi20:.13,five:.16,six:.17,six2:.16,eight:.13,four:.24,steel:.1,aero:.03,fan:.06,wire:.16,slot5:.12};
