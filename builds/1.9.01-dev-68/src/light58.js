// (dev-58) light that keeps still: a soft shadow edge fixed to the world instead of to the screen, shadow maps that are only redrawn when
// something really changed, contact shadows, road lines that never get thinner than a pixel, and trees that each have their own green
var eye58=ae.TSL.uniform(new ae.Vector3());
// Shadow edges: a 3x3 tent out of four smooth look-ups (the same four for every pixel, so nothing crawls when you walk)
var tent58=ae.TSL.Fn(({depthTexture:D,shadowCoord:c,shadow:s,depthLayer:l})=>{const T=ae.TSL,n=T.reference("mapSize","vec2",s).setGroup(T.renderGroup),px=T.vec2(1).div(n),
 at=(x,y)=>{let u=T.texture(D,T.vec2(x,y));if(D.isArrayTexture)u=u.depth(l);return u.compare(c.z)},
 p=c.xy.mul(n).add(.5),b=p.floor().toVar(),f=p.sub(b).toVar(),o=b.sub(.5).mul(px).toVar(),w0=T.vec2(3).sub(f.mul(2)).toVar(),w1=T.vec2(1).add(f.mul(2)).toVar(),
 u0=T.vec2(2).sub(f).div(w0).sub(1).mul(px).add(o).toVar(),u1=f.div(w1).add(1).mul(px).add(o).toVar();
 return at(u0.x,u0.y).mul(w0.x.mul(w0.y)).add(at(u1.x,u0.y).mul(w1.x.mul(w0.y))).add(at(u0.x,u1.y).mul(w0.x.mul(w1.y))).add(at(u1.x,u1.y).mul(w1.x.mul(w1.y))).div(16)});
// When and where the two standing shadow maps are drawn. near: round the player; far: three times as wide; moving things have a map of their own
class Sun58{
 constructor(P,N,O,L,I,dyn){Object.assign(this,{P,N,O,L,I,dyn});const V=ae.Vector3;this.s=[new V,new V];this.c=[new V(1e9),new V(1e9)];this.t=[-9,-9];this.A=new V(1e9,0,0);this.x=new V;this.y=new V;this.X=new V;this.q=new V;this.o=new V;this.up=new V(0,1,0);this.live=0;this.dirty=0;this.i=0;this.n=0}
 basis(d){this.x.crossVectors(this.up,d);if(this.x.lengthSq()<1e-8)this.x.set(1,0,0);this.x.normalize();this.y.crossVectors(d,this.x)}
 // the point nearest to X on the map's own grid; the grid hangs on a fixed spot nearby, so a slow turn of the sun slides it by a hair instead of throwing it about
 snap(d,px,o){this.basis(d);const A=this.A,q=this.q.subVectors(this.X,A),a=Math.round(q.dot(this.x)/px)*px,b=Math.round(q.dot(this.y)/px)*px,c=q.dot(d);return o.copy(A).addScaledVector(this.x,a).addScaledVector(this.y,b).addScaledVector(d,c)}
 off(o,d){const q=this.q.subVectors(this.X,o),k=q.dot(d);return Math.sqrt(Math.max(0,q.lengthSq()-k*k))}
 hook(){const T=this.P.tiles;if(this.h||!T?.listeners)return;this.h=true;T.listeners.push(()=>{this.dirty=performance.now()/1e3+1.6})}
 // things that turn out to move get their shadow from the map that is drawn every frame
 scan(){const C=this.P.scene.children;for(let k=0;k<24&&C.length;k++){this.i=(this.i+1)%C.length;const o=C[this.i];if(!o||!o.visible||o.isLight||o.isInstancedMesh||o===this.P.tiles?.group||o.layers.mask===1<<4)continue;const m=o.matrixWorld.elements,u=o.userData,v=m[12]+m[13]*3+m[14]*7+m[0]*50+m[8]*90+m[5]*20,w=u.p58;u.p58=v;if(w===undefined)continue;if(Math.abs(v-w)<.002){u.n58=0;continue}if((u.n58=(u.n58||0)+1)<4||u.done58)continue;u.done58=true;let c=false;o.traverse(e=>{if(e.castShadow)c=true;if(e.isInstancedMesh&&e.count>200)c=false});if(c)M0(o)}}
 step(x,y,z,J,speed,slack){this.hook();const now=performance.now()/1e3,L=this.L,I=this.I,N=this.N,O=this.O,first=this.t[0]<0;this.X.set(x,y,z);if(this.dyn)this.scan();
  if(this.A.distanceToSquared(this.X)>360*360)this.A.set(Math.round(x),Math.round(y),Math.round(z)); // far away from the last hanging point: a new one
  const busy=now<this.dirty,turn=i=>this.o.crossVectors(this.s[i],J).length(),mv=speed>1.5;this.n++;
  const wait=now<this.live?.03:busy?.24:.5,o0=this.off(this.c[0],this.s[0]),
   near=first||(this.dyn?o0>L*(mv?.12:.06)||now-this.t[0]>=wait||turn(0)>5.5e-4&&now-this.t[0]>.2:this.n%(slack||2)===0),
   far=O&&(this.t[1]<0||this.off(this.c[1],this.s[1])>L*.26||turn(1)>1.6e-3&&now-this.t[1]>.7||now-this.t[1]>(busy?.6:3)),jump=far&&this.off(this.c[1],this.s[1])>L*1.5;
  // one standing map per frame, taking turns; both only after a jump to another place
  if(near&&(first||jump||!far||this.last!==0)){this.last=0;this.s[0].copy(J).normalize();this.t[0]=now;this.snap(this.s[0],2*L/I[0],this.c[0]);const c=this.c[0],d=this.s[0];N.position.copy(c).addScaledVector(d,300);N.target.position.copy(c);N.shadow.needsUpdate=true;if(O){O.place(0,c,d);O.uC.value.copy(c);O.uX.value.copy(this.x);O.uY.value.copy(this.y)}if(!first&&!jump){this.moving(O);return}}
  if(far){this.last=1;this.s[1].copy(J).normalize();this.t[1]=now;this.snap(this.s[1],6*L/I[1],this.c[1]);O.place(1,this.c[1],this.s[1])}
  this.moving(O)}
 moving(O){if(O?.dyn){this.snap(this.s[0],3*this.L/this.I[2],this.o);O.place(2,this.o,this.s[0])}}}
// Road lines: every strip knows how far its corners are from its own middle line
function mark58(g){if(!g)return g;const p=g.attributes.position.array,n=p.length/3,e=new Float32Array(n*2);for(let i=0;i+5<n;i+=6){const a=i*3,b=a+3,c=a+6,d=a+15,ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[d]-p[a],vz=p[d+2]-p[a+2],lu=Math.hypot(ux,uz),lv=Math.hypot(vx,vz);if(lu===lv||Math.min(lu,lv)>1.2||Math.max(lu,lv)<.45)continue;
  // corners a b c a c d: the narrow way is a-b or a-d
  const s=lu<lv?[-1,1,1,-1,1,-1]:[-1,-1,1,-1,1,1],hx=(lu<lv?ux:vx)/2,hz=(lu<lv?uz:vz)/2;for(let k=0;k<6;k++){e[(i+k)*2]=hx*s[k];e[(i+k)*2+1]=hz*s[k]}}
 g.setAttribute("edge58",new ae.BufferAttribute(e,2));return g}
var pix58=ae.TSL.uniform(.0016); // the width of a pixel one metre away
function lines58(m){const T=ae.TSL,e=T.attribute("edge58","vec2"),hw=e.length().toVar(),w=T.varyingProperty("float","w58"),s=T.varyingProperty("float","s58"),h=T.varyingProperty("float","h58");
 m.positionNode=T.Fn(()=>{const p=T.positionLocal.toVar(),W=T.modelWorldMatrix.mul(T.vec4(p,1)).xyz,v=W.sub(T.cameraPosition).toVar(),d=v.length().max(.1).toVar(),hs=hw.max(1e-4),a=T.vec3(e.x,0,e.y).div(hs),f=T.float(1).sub(a.dot(v.div(d)).pow(2)).max(4e-4).sqrt(),px=d.mul(pix58).div(f).min(.9).toVar(),on=T.step(.001,hw),nw=hs.add(px.mul(.75));
  w.assign(px);h.assign(hs.mul(on));s.assign(nw.mul(T.sign(e.x.add(e.y.mul(.013)))));p.assign(p.add(a.mul(nw.sub(hs)).mul(on)));return p})();
 const cov=T.min(s.add(w.mul(.5)),h).sub(T.max(s.sub(w.mul(.5)),h.negate())).div(w).clamp(0,1);return T.select(h.greaterThan(.001),cov,T.float(1))}
// Contact shadows: a short walk towards the sun through the depth of the picture, for the dark line where things stand on the ground
var con58=ae.TSL.uniform(new ae.Vector3(0,1,0)),conK58=ae.TSL.uniform(0);
function contact58(depth,cam){const T=ae.TSL,pi=T.uniform(cam.projectionMatrixInverse),pm=T.uniform(cam.projectionMatrix);return T.Fn(()=>{const uv=T.screenUV,d0=depth.sample(uv).r.toVar(),p=T.getViewPosition(uv,d0,pi).toVar(),gx=T.dFdx(p).toVar(),gy=T.dFdy(p).toVar(),n=gx.cross(gy).toVar(),o=T.float(1).toVar(),D=p.z.negate().toVar();n.assign(T.select(n.dot(p).greaterThan(0),n.negate(),n));n.assign(n.div(n.length().max(1e-9)));
  const nl=n.dot(con58).toVar();T.If(d0.lessThan(.99999).and(D.lessThan(42)).and(D.greaterThan(.8)).and(nl.greaterThan(.06)).and(conK58.greaterThan(.01)),()=>{const len=D.mul(.03).clamp(.2,.75).toVar(),hit=T.float(0).toVar(),b=n.mul(D.mul(.0022).add(.006));
   for(let i=1;i<=7;i++){const k=i/7,q=p.add(b).add(con58.mul(len.mul(k*k*.6+k*.4))),u=T.getScreenPosition(q,pm),z=T.getViewPosition(u,depth.sample(u).r,pi).z.sub(q.z);hit.assign(hit.max(T.smoothstep(D.mul(.0012).add(.004),D.mul(.003).add(.02),z).mul(T.float(1).sub(T.smoothstep(len.mul(.7),len.mul(1.1),z))).mul(1-.62*k)))}
   o.assign(T.float(1).sub(hit.mul(conK58).mul(T.smoothstep(.06,.3,nl)).mul(T.float(1).sub(T.smoothstep(26,42,D)))))});return o})()}
// every tree a little different: warmer or cooler, lighter or darker; near and far drawings of one tree agree
function hue58c(c,k){const h=k*7.13%1,b=.84+(k*3.77%1)*.3,t=(h-.5)*2;c.r*=b*(1+t*.17);c.g*=b*(1+t*.03);c.b*=b*(1-t*.16);const l=c.r*.3+c.g*.59+c.b*.11;if(c.g>c.r){c.r+=(l*1.02-c.r)*.34;c.g+=(l-c.g)*.34;c.b+=(l*.8-c.b)*.34}return c}
// the light levels of day and night, in one place (exposure, sky light, sun; and how much of the sky's blue ends up in the shade)
var tune58={exp:1.27,env:1.95,hemi:1.75,sun:.97,nexp:.8,nenv:1.9,nhemi:2.0,moon:1.6,blue:.66},blue58=ae.TSL.uniform(.66);
function neutral58(m){const c=m.colorNode,T=ae.TSL;m.colorNode=T.Fn(()=>{const v=T.vec4(c).toVar(),l=v.rgb.dot(T.vec3(.2126,.7152,.0722));return T.vec4(T.mix(v.rgb,T.vec3(1.03,1,.955).mul(l),blue58),v.a)})()}
