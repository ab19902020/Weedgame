// A stronger "High" for the console. The lower presets in the game's settings stay as they are, and so does everything that is not a matter of the picture.
// The phone's High was chosen for a phone's GPU. What costs script time (number of people, cars, houses and draws) is unchanged here; what costs the GPU goes up.
module.exports=src=>{
 const put=(from,to)=>{if(src.split(from).length!==2)throw Error('dev-87 graphics mismatch: '+from.slice(0,70));src=src.replace(from,()=>to)}
 // A 4K picture from an inner one of 0.4 to 0.75 of it a side, chosen by the game's own frame-time control
 put('cloudSteps:12,outH:1080,outHDesk:2160,pixelRatio:[.75,1.25,1.5],shadow:{size:1536,near:3072,extent:60,far:540,every:2},antialias:true,fsr:true,outPr:2,scale:[.55,.8,1],treeDist:380,treeNear:110,lampDist:290,signDist:210,markDist:400,vehicleDist:560,peopleDist:150,post:true,ao:{scale:.45,samples:8},bloom:.26,ibl:48,iblEvery:12,grass:true,ssr:{scale:.35,quality:.3}',
  'cloudSteps:20,outH:2160,outHDesk:2160,pixelRatio:[.75,1.25,1.5],shadow:{size:3072,near:4096,extent:60,far:540,every:2},antialias:true,fsr:true,outPr:2,scale:devicePixelRatio>1.5?[.4,.56,.75]:devicePixelRatio>1?[.55,.81,1]:[.7,1,1],treeDist:520,treeNear:150,lampDist:380,signDist:280,markDist:520,vehicleDist:560,peopleDist:150,post:true,ao:{scale:.75,samples:16},bloom:.26,ibl:128,iblEvery:12,grass:true,shafts:true,ssr:{scale:.6,quality:.55}')
 // Contact shadows: more steps, and out to 80 m in place of 42
 // The sky is painted whole once and then refreshed a piece at a time. Done before its shader was ready, that first painting stayed black; now it is repeated until it has drawn
 put('u||!r){for(let p=0;p<6;p++)h(p);r=true;return}','u||!r){const was=n.info.render.drawCalls;for(let p=0;p<6;p++)h(p);r=n.info.render.drawCalls!==was;return}')
 put('D.lessThan(42)','D.lessThan(globalThis.shafts14?80:42)')
 put('for(let i=1;i<=7;i++){const k=i/7,q=p.add(b)','for(let i=1,N=globalThis.shafts14?14:7;i<=N;i++){const k=i/N,q=p.add(b)')
 put('T.smoothstep(26,42,D)','T.smoothstep(globalThis.shafts14?50:26,globalThis.shafts14?80:42,D)')
 // Soft edges of a shadow: sixteen filtered looks on a turned disc round the point, wider on the near map. A little noise is left, which the edge filter takes out
 put('return at(u0.x,u0.y).mul(w0.x.mul(w0.y))',`if(globalThis.shafts14){const a=T.interleavedGradientNoise(T.screenCoordinate.xy).mul(6.2831853).toVar(),w=px.mul(n.x.mul(.0004).clamp(1,1.6)).toVar(),s=T.float(0).toVar();
  for(let i=0;i<12;i++){const v=T.vogelDiskSample(T.int(i),T.int(12),a).mul(w);s.addAssign(at(c.x.add(v.x),c.y.add(v.y)))}return s.div(12)}
 return at(u0.x,u0.y).mul(w0.x.mul(w0.y))`)
 // Light shafts: from every point a walk towards the sun over the picture, adding up how much open sky is on the way. A quarter of the size a side, then smoothed
 put('{let N=x;x=Ue(()=>{let I=N.toVar(),L=ld.sub(.5)',`let shaft=null;if(t.shafts&&o14.Q.get("shafts")!=="0"){const T=ae.TSL,at=sunAt14,k=sunK14;
  shaft=Vw(T.Fn(()=>{const v=T.screenUV,o=T.float(0).toVar();T.If(k.greaterThan(.003),()=>{const go=at.sub(v).toVar(),far=go.mul(T.vec2(1.78,1)).length().toVar(),st=go.mul(T.min(T.float(1),T.float(.62).div(far.max(.001)))).div(20).toVar(),p=v.add(st.mul(T.interleavedGradientNoise(T.screenCoordinate.xy))).toVar();
   for(let j=0;j<20;j++){o.addAssign(T.step(.99999,d.sample(p).r).mul(T.step(0,p.x)).mul(T.step(p.x,1)).mul(T.step(0,p.y)).mul(T.step(p.y,1)).mul(1-j*.03));p.addAssign(st)}
   o.assign(o.div(14.3).mul(T.smoothstep(1.05,.05,far)).pow(1.6))});return T.vec4(o,0,0,1)})(),null,null,{resolutionScale:.25*r,type:Fn,format:Ma,depthBuffer:false});
  const q=T.vec2(4).div(T.screenSize);let sum=null;for(const [X,Y] of [[-.9,-.4],[.4,-.9],[.9,.4],[-.4,.9]]){const g=shaft.sample(ld.add(q.mul(T.vec2(X,Y)))).r;sum=sum?sum.add(g):g}
  x=x.add(H(Z.sunCol).mul(sum.mul(.25)).mul(k))}
  {let N=x;x=Ue(()=>{let I=N.toVar(),L=ld.sub(.5)`)
 put('b&&(b.resolutionScale=(t.ssr.scale??.5)*N))}','b&&(b.resolutionScale=(t.ssr.scale??.5)*N),shaft&&shaft.setResolutionScale(.25*N))}')
 // Where the sun is in the picture, and how strong its shafts are: a low sun, little cloud and some mist make the most of them
 put('function contact58(depth,cam){','var sunAt14=ae.TSL.uniform(new ae.Vector2(.5,.5)),sunK14=ae.TSL.uniform(0),sunV14=new ae.Vector3;function contact58(depth,cam){')
 put('con58.value.copy(Z.sunDir.value).normalize()',`{sunV14.copy(Z.sunDir.value).normalize();const e=sunV14.y;sunV14.transformDirection(B.matrixWorldInverse);const z=-sunV14.z;if(z>.05){const P=B.projectionMatrix.elements;sunAt14.value.set(.5+.5*P[0]*sunV14.x/z,.5-.5*P[5]*sunV14.y/z)}
   sunK14.value=c58l((z-.05)*3)*(1-Z.night.value)*(1-.8*Z.cover.value)*c58l(e*12+.6)*(.1+.3*Math.max(0,1-e*1.6))*c58l(J.sunIntensity*3)*(1-(et.karting?.hall||0))}con58.value.copy(Z.sunDir.value).normalize()`)
 // For the pictures between: where the camera and the player are in the one just drawn, and its depth
 put('render(){y.render()}}}','render(){y.render();next14(n,e,i,o14)}}}var look14=new Float64Array(25);function next14(pass,rend,cam,G){const g=rend.backend.get(pass.getTexture("depth"))?.textureGPU,me=G.brothers?.me,f=nativeGL.nextPicture;if(!g||!me||G.paused||globalThis.smooth14===false||globalThis.noSmooth14)return f(null,null);const a=look14,m=cam.matrixWorld.elements,p=cam.projectionMatrix.elements,v=G.brothers.vehicleOf?.(me),b=v||me;for(let k=0;k<3;k++){a[k]=m[k];a[3+k]=m[4+k];a[6+k]=m[8+k]}a[9]=m[12];a[10]=m[13];a[11]=m[14];a[12]=p[0];a[13]=p[5];a[14]=p[8];a[15]=p[9];a[16]=cam.near;a[17]=cam.far;a[18]=b.x;a[19]=(b.y||0)+1;a[20]=b.z;a[21]=v?Math.max(2.6,(v.L||v.len||4.4)*.62):1.5;a[22]=me.firstPerson&&!v?1:0;f(g,a)}')
 put('CF(o14){return','CF(o14){globalThis.shafts14=o14==="high";return')
 return src}
