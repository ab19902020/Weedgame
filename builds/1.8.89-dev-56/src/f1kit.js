/* ---- (dev-54) The Formula One cockpit, on every F1 car.
   The two supplied models have an open tub with nothing in it, and the wheel stood 13 cm clear of it in the driver's view.
   Each car now has a body-coloured cowl and cockpit rim, a carbon tub with the dash and the steering column, a halo,
   mirrors, and a driver in a helmet holding the wheel. Two instanced draws (three with the halo) serve the whole grid.
   Lengths: x ahead of the opening's front edge, y above the road, z to the right. */
const F1X={f1:.8,f1b:.4}
const F1EYE={x:-.46,y:.965},F1WHEEL={fwd:.36,down:.2,tilt:.2}
function kitGeo54(list){
 const parts=list.map(([g,col,paint=0])=>{
  g=g.index?g.toNonIndexed():g
  for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k)
  const n=g.attributes.position.count,c=new Float32Array(n*4),k=new Lt(col)
  for(let i=0;i<n;i++){c[i*4]=k.r;c[i*4+1]=k.g;c[i*4+2]=k.b;c[i*4+3]=paint}
  g.setAttribute('kit',new Pt(c,4));return g})
 const out=Bi(parts);parts.forEach(g=>g.dispose());return out
}
function kitMat54(gloss){
 const m=new vt({roughness:.4,metalness:.18}),k=Te('kit','vec4'),p=Te('iPaint','vec3')
 // kit.w: 0 plain, 1 the car's paint, 2 carbon weave, 3 visor glass
 const paint=V(.5,k.w).mul(z(1).sub(V(1.5,k.w))),carbon=V(1.5,k.w).mul(z(1).sub(V(2.5,k.w))),glass=V(2.5,k.w)
 const q=qs54().mul(150),weave=V(.5,Dt(q.x.add(q.z).mul(.5))).sub(V(.5,Dt(q.y.add(q.z).mul(.5)))).abs()
 m.colorNode=Q(k.xyz,p,paint).mul(Q(z(1),weave.mul(.55).add(.72),carbon))
 m.roughnessNode=Q(Q(Q(z(gloss),z(.26),paint),z(.42),carbon),z(.06),glass)
 m.metalnessNode=Q(Q(z(.08),z(.3),paint),z(.75),glass)
 return m
}
const qs54=()=>Ea   // the vertex's own position
function strip54(rows,closed=false){
 // rows of points (each an array of [x,y,z]) lofted into a smooth surface
 const n=rows.length,m=rows[0].length,P=new Float32Array(n*m*3),I=[]
 rows.forEach((r,i)=>r.forEach((p,j)=>P.set(p,(i*m+j)*3)))
 for(let i=0;i+1<n;i++)for(let j=0;j+1<m;j++){const a=i*m+j,b=a+1,c=a+m,d=c+1;I.push(a,c,b,b,c,d)}
 const g=new Zt;g.setAttribute('position',new Pt(P,3));g.setIndex(I);g.computeVertexNormals();return g
}
function rim54(){
 // the cockpit's rim, a horseshoe from the left headrest round the front to the right: [x,z,out(x,z),lip height,base reach]
 const half=[[.03,0,1,0,.80,.5],[.028,.06,1,.03,.80,.5],[.015,.12,.98,.18,.799,.46],[-.015,.172,.86,.5,.797,.34],[-.07,.212,.55,.83,.793,.17],[-.15,.236,.22,.97,.788,.105],[-.27,.25,.04,1,.79,.085],[-.4,.252,0,1,.802,.08],[-.54,.246,-.06,1,.826,.078],[-.66,.23,-.12,.99,.852,.075]]
 const L=[...half.slice(1).reverse().map(([x,q,nx,nz,y,o])=>[x,-q,nx,-nz,y,o]),...half]
 const outer=[],lip=[],inner=[]
 for(const [x,q,nx,nz,y,o] of L){
  const at=(d,h)=>[x+nx*d,h,q+nz*d],base=.6+.045*Math.min(1,(.5-o)/.4)
  outer.push([at(o,base-.03),at(o*.72,base+(y-base)*.2),at(o*.44,base+(y-base)*.52),at(o*.2+.006,base+(y-base)*.84),at(.016,y-.006)])
  lip.push([at(.017,y-.012),at(.013,y),at(0,y+.006),at(-.013,y),at(-.018,y-.02)])
  inner.push([at(-.017,y-.018),at(-.021,y-.07),at(-.026,y-.2),at(-.03,.42)])
 }
 return[strip54(outer),strip54(lip),strip54(inner)]
}
function tube54(pts,r,seg=22,rad=9){return new vf(new V0(pts.map(p=>k0(...p))),seg,r,rad,false)}
function hoop54(up=0){return tube54([[-.72,.87,-.25],[-.56,1.0+up,-.272],[-.36,1.062+up,-.268],[-.16,1.07+up,-.215],[-.045,1.06+up,-.1],[-.02,1.056+up,0],[-.045,1.06+up,.1],[-.16,1.07+up,.215],[-.36,1.062+up,.268],[-.56,1.0+up,.272],[-.72,.87,.25]],.021,54,10)}
function f1Parts54(){
 const [outer,lip,inner]=rim54(),carbon=0x1b1d22,body=[[outer,0xffffff,1],[lip,carbon,2],[inner,0x101216,2]]
 // the dash: a panel inside the front lip, its hood reaching back to the wheel, and the column out of it
 body.push([strip54([-.17,-.12,-.06,0,.06,.12,.17].map(q=>{const w=1-(q/.17)**2;return[[-.012,.79,q],[-.05-.03*w,.784,q],[-.062-.035*w,.765,q],[-.03,.69,q],[-.01,.5,q]]})),0x15171b,2])
 body.push([strip54([-1,-.8,-.4,0,.4,.8,1].map(q=>{const a=q*1.35,s=Math.sin(a),c=Math.cos(a);return[[0,.735+c*.062,s*.085],[-.055,.738+c*.056,s*.074],[-.088,.74+c*.046,s*.06]]})),0x23262c,0])
 body.push([new Xt(.022,.03,.14,14).rotateZ(Math.PI/2).rotateZ(-.2).translate(-.03,.752,0),0x6c727b,0])
 // the headrest pads and the seat back
 for(const s of[1,-1])body.push([en(.3,.1,.05,3,.022).rotateY(s*.06).translate(-.5,.79,s*.205),0x24262b,0])
 body.push([en(.09,.34,.36,3,.03).rotateZ(-.24).translate(-.68,.66,0),0x1c1e23,0])
 // mirrors on their stalks
 for(const s of[1,-1]){
  body.push([tube54([[.0,.72,s*.24],[.02,.8,s*.34],[.02,.835,s*.4]],.009,8,6),carbon,2])
  body.push([en(.055,.062,.15,3,.02).translate(.022,.853,s*.455),0xffffff,1])
  body.push([new St(.004,.045,.126).translate(-.0075,.853,s*.455),0xb8c6d4,3])
 }
 const halo=[[hoop54(),0x1a1c20,2],[tube54([[.17,.72,0],[.12,.85,0],[.04,.99,0],[-.02,1.056,0]],.017,14,9),0x1a1c20,2]]
 // the driver: helmet, visor, shoulders, arms to the wheel, gloves, the wheel
 const hx=-.47,hy=.93,helmet=new Be(.128,22,16).scale(1.13,1.06,.95).translate(hx,hy,0)
 const driver=[[helmet,0xffffff,1]]
 driver.push([new Be(.1305,22,7,Math.PI-.98,1.96,1.12,.5).scale(1.135,1.06,.955).translate(hx,hy,0),0x120f18,3])
 driver.push([new ae.TorusGeometry(.119,.011,8,30,1.96).rotateX(Math.PI/2).rotateY(.98).scale(1.13,1,.95).translate(hx,hy-.032,0),0xf4f4f0,0])
 driver.push([new Be(.131,20,5,0,Math.PI*2,0,.34).scale(1.13,1.06,.95).translate(hx,hy,0),0xf4f4f0,0])
 driver.push([new St(.12,.012,.02).translate(hx-.02,hy+.138,0),0x18191d,0])
 driver.push([new Be(.2,18,10).scale(.62,.62,1.06).translate(hx-.06,.72,0),0xe9e7e2,0])
 driver.push([new Xt(.1,.13,.08,18).translate(hx-.01,.825,0),0x202227,0])
 const wx=-.1,wy=.765
 for(const s of[1,-1]){
  driver.push([tube54([[hx-.02,.75,s*.17],[hx+.12,.69,s*.215],[-.22,.7,s*.2],[wx-.035,wy-.012,s*.152]],.04,14,9),0xe9e7e2,0])
  driver.push([new Be(.037,10,8).scale(1.1,1.25,.9).translate(wx-.018,wy,s*.146),0xb51f2a,0])
 }
 const wheel=[[en(.03,.13,.25,3,.022).rotateZ(-.2).translate(wx,wy,0),0x16181c,2],[new St(.004,.05,.09).rotateZ(-.2).translate(wx-.0165,wy+.012,0),0x2aa9c9,0]]
 return{body:kitGeo54(body),halo:kitGeo54(halo),driver:kitGeo54([...driver,...wheel])}
}
class F1Kit54{
 constructor(R){this.R=R;this.n=0;this.m=null;this.c=new Lt;this.t=new zt;this.o=new zt}
 build(){
  const P=f1Parts54(),M=kitMat54(.55),MAX=10;this.meshes={}
  for(const k of['body','halo','driver']){
   const g=P[k],a=new es(new Float32Array(MAX*3),3);a.setUsage(ve);g.setAttribute('iPaint',a)
   const m=new we(g,M,MAX);m.instanceMatrix.setUsage(ve);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=k!=='halo';m.receiveShadow=true;m.name='f1-kit-'+k
   this.R.scene.add(m);this.meshes[k]=m
  }
  this.m=true
 }
 begin(){this.n=0;this.h=0;this.d=0}
 // m: the car's body matrix; own: you're in the seat (your own arms and wheel are drawn instead)
 add(v,m,own,d2){
  if(this.n>=10||d2>150*150)return
  this.m||this.build()
  this.o.makeTranslation(F1X[v.model]??.8,0,0);this.t.copy(m).multiply(this.o)
  this.c.setHex(v.paint??0xffffff)
  const put=(k,i)=>{const M=this.meshes[k];M.setMatrixAt(i,this.t);this.c.toArray(M.geometry.attributes.iPaint.array,i*3)}
  put('body',this.n++);if(!own){put('halo',this.h++);v.burnt||put('driver',this.d++)}
 }
 end(shadows){
  if(!this.m)return
  for(const[k,n]of[['body',this.n],['halo',this.h],['driver',this.d]]){
   const M=this.meshes[k];M.count=n;M.visible=n>0;M.castShadow=shadows&&k!=='halo'
   if(n){M.instanceMatrix.needsUpdate=true;M.geometry.attributes.iPaint.needsUpdate=true}
  }
 }
}
