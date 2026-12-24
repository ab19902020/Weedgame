# (dev-58) Light that keeps still: steady shadow edges, shadow maps redrawn only when needed, real tree shadows, contact shadows, ACES Filmic,
# road lines that never break up into dots, and trees that differ from one another.
A='app.js'
L=src('light58.js')
before(A,'var jD=4,$Ut=1|1<<30;',L+'\n')
# 1 the edge of a shadow
import re as _r
a=F[A];i=a.index('fct=Nt(({depthTexture:o14,shadowCoord:t,shadow:e,depthLayer:s})=>');j=a.index(',pct=Nt((',i)
F[A]=a[:i]+'fct=o14=>tent58(o14)'+a[j:]
rep(A,'T.shadowMap.type=i5','T.shadowMap.type=R2')
# 2 near and far flow into each other without a sprinkle of dots
rep(A,'d=K(.8,.96,h).toVar(),u=Dt(z(52.9829189).mul(Dt($t(qr.xy,It(.06711056,.00583715))))),f=ke(1,1,1,1).toVar("shadowValue");return _s(d.greaterThan(u),()=>{f.assign(s)}).Else(()=>{f.assign(e)}),this.dyn',
 'd=K(.72,.9,h).toVar(),f=ke(1,1,1,1).toVar("shadowValue");return _s(d.lessThan(.998),()=>{f.assign(e)}),_s(d.greaterThan(.002),()=>{f.assign(Q(f,s,d))}),this.dyn')
# 3 when the maps are drawn
a=F[A];i=a.index('return et.placeSun=(Et,Ct,Yt)=>{');j=a.index('},addEventListener("resize"',i)
F[A]=a[:i]+"""const S58=et.sh58=new Sun58(et,N,O,L,[I8,I,I],!!O?.dyn);return et.placeSun=(Et,Ct,Yt)=>{D.position.copy(B.position);eye58.value.copy(B.position);pix58.value=2*Math.tan(B.fov*Math.PI/360)/Math.max(200,innerHeight*T.getPixelRatio()*(et.post?.scale||1));con58.value.copy(Z.sunDir.value).normalize().transformDirection(B.matrixWorldInverse);conK58.value=et.lab?.contact===false?0:.62*Math.max(0,1-Z.night.value*1.6)*(1-.85*Z.cover.value)*c58l(J.sunIntensity*3);if(!N.castShadow)return;let qt=et.droneHigh?0:1;if(N.shadow.intensity!==qt&&(N.shadow.intensity=N.shadow.intensity+Math.max(-.05,Math.min(.05,qt-N.shadow.intensity))),O?.setIntensity(N.shadow.intensity),et.droneHigh)return;if(J.sunIntensity<=.015){mt||(mt=true,N.shadow.needsUpdate=true);return}mt=false;const Ei=et.brothers?.vehicleOf?.(et.brothers.me),Ii=Math.abs(Ei?.sp||0);if(Ei&&Ii>4){B.getWorldDirection(q);const En=Math.hypot(q.x,q.z)||1,hi=Math.min(L*.4,(Ii-4)*.9);Et+=q.x/En*hi,Yt+=q.z/En*hi}S58.step(Et,Ct,Yt,Z.sunDir.value,et.flight?.active||et.parachute?.state?9:Ii,st+(et.shadowSlack||0))"""+a[j:]
rep(A,'N.shadow.mapSize.set(I,I)','N.shadow.mapSize.set(I8,I8)')
rep(A,'let I=M.shadow.size||512,L=M.shadow.extent||60;','let I=M.shadow.size||512,I8=M.shadow.near||I,L=M.shadow.extent||60;const c58l=v=>Math.max(0,Math.min(1,v));')
rep(A,'N.shadow.normalBias=Math.max(.05,2*L/I*.9)','N.shadow.normalBias=Math.max(.045,2*L/I8*1.1)')
rep(A,'shadow:{size:1024,extent:36,far:430,every:2,trees:false,props:false,traffic:false}','shadow:{size:1024,near:1536,extent:36,far:430,every:2,traffic:false}')
rep(A,'shadow:{size:1280,extent:44,far:480,every:2,trees:false,props:false,traffic:false}','shadow:{size:1280,near:2048,extent:44,far:480,every:2,traffic:false}')
rep(A,'shadow:{size:1536,extent:72,far:540,every:2}','shadow:{size:1536,near:3072,extent:60,far:540,every:2}')
rep('app.js','this.run+=dt;','this.run+=dt;this.G.sh58&&(this.G.sh58.live=performance.now()/1000+.4);',1)
# 4 trees: the light card crown casts the shadow at every distance, measured from the eye and not from the sun
rep(A,'d=pe(o14,re()),u=fe(qe.sub(e)),f=d.a.mul(Q(z(1),z(2.4),K(25,160,u))).mul(Cdt(u)).mul(i$(u))','d=pe(o14,re()),u=fe(qe.sub(e)),u8=fe(eye58.sub(e)),f=d.a.mul(Q(z(1),z(2.4),K(25,160,u8))).mul(Cdt(u8))')
rep(A,'T=fe(qe.sub(de));E.opacityNode=Cdt(T)','T=fe(qe.sub(de));E.opacityNode=Cdt(fe(eye58.sub(de)))')
rep(A,'a.name="near-tree-"+n.name,a.castShadow=i&&e.budget?.shadow?.trees!==false','a.name="near-tree-"+n.name,a.castShadow=false')
# 5 road lines
rep(A,'let M=OD(t.markings,"surf",1)','let M=mark58(OD(t.markings,"surf",1))')
rep(A,'let o14=hM({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),t=fe(qe.xz.sub(de.xz)),e=z(1).sub(K(FD.sub(45),FD,t));o14.maskNode=cM(de).and(e.greaterThan($c(qr.xy).mul(.98).add(.01)));',
 'let o14=hM({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,transparent:true,depthWrite:false}),t=fe(qe.xz.sub(de.xz)),e=z(1).sub(K(FD.sub(45),FD,t));o14.maskNode=cM(de);o14.opacityNode=lines58(o14).mul(e);')
rep(A,'this.addMesh(a,M,this.mats.mark,{receive:true}).name="markings"','Object.assign(this.addMesh(a,M,this.mats.mark,{receive:true}),{name:"markings",renderOrder:-3})')
# 6 filmic tone curve, neutral shade, contact shadows
rep(A,'T.toneMapping=Kr.get("tm")==="aces"?xp:kf','T.toneMapping=Kr.get("tm")==="agx"?kf:xp')
rep(A,'x=p?h.rgb.mul(Q(z(1),A.sample(ld).r,g)):h.rgb,b=null;','x=p?h.rgb.mul(Q(z(1),A.sample(ld).r,g)):h.rgb,b=null;if(o14.Q.get("contact")!=="0")x=x.mul(contact58(d,i));')
rep(A,'F.color.copy(Z.zenith.value).lerp(ht,.52)','F.color.copy(Z.zenith.value).lerp(ht58,.52+.26*(1-Z.night.value))')
rep(A,'ht=new Lt(.78,.86,.96);','ht=new Lt(.78,.86,.96),ht58=new Lt(.9,.9,.88);')
rep(A,'H(.985,1.005,1.038)','H(1.0,1.0,1.006)')
# 7 trees of many greens
rep(A,'f.setRGB(m[_][0],m[_][1],m[_][2]),n.setColorAt(g,f)','hue58c(f.setRGB(m[_][0],m[_][1],m[_][2]),k),n.setColorAt(g,f)')
rep(A,'v=.9+A*.754877666%1*.2;a.setColorAt(m,u.setRGB(M[0]*v,M[1]*v,M[2]*v))','v=.92+A*.754877666%1*.16;a.setColorAt(m,hue58c(u.setRGB(M[0]*v,M[1]*v,M[2]*v),A*.61803%1))')
rep(A,'m=d.rgb.mul(2).mul(s.mul(.18).add(.9))','m=d.rgb.mul(2)')
rep(A,'g=pe(o14,re()),x=g.rgb.mul(2).mul(c.mul(.18).add(.9))','g=pe(o14,re()),x=g.rgb.mul(2)')
rep(A,'t.colorNode=ke(m.mul(Sa(e)),f);','t.roughnessNode=Q(z(.55),z(.96),Dt($t(p,H(43.7,91.3,17.9)))).add(d.g.sub(.5).mul(.22)).clamp(.45,1),t.colorNode=ke(m.mul(Sa(e)),f);')
rep(A,'t.colorNode=ke(v.mul(Sa(r)),E);','t.roughnessNode=Q(z(.93),Q(z(.55),z(.96),Dt($t(A,H(43.7,91.3,17.9)))).add(g.g.sub(.5).mul(.22)).clamp(.45,1),n),t.colorNode=ke(v.mul(Sa(r)),E);')
# 8 a tree keeps its place in the list of near trees, so it does not twitch or change colour when the list is made again
a=F[A];i=a.index('rebuild(t){let e=this.near+8,s=e*e,i=this.list;i.length=0;');j=a.index('place(t){let{t:e,i:s,im:i,k:n}=t,a=e.treeData',i)
F[A]=a[:i]+"""rebuild(t){let e=this.near+8,s=e*e,i=this.list,S=this.slots58||=new Map,v=this.gen58=(this.gen58||0)+1;i.length=0;for(let n of this.G.tiles.tiles.values()){let a=n.treeData,r=n.treeMesh;if(!a||!r)continue;let l=n.data.ox,c=n.data.oz;if(!(t.x<l-e||t.x>l+256+e||t.z<c-e||t.z>c+256+e))for(let h=0,d=a.length/8;h<d;h++){let u=a[h*8]+l-t.x,f=a[h*8+2]+c-t.z;if(u*u+f*f>s)continue;const id=n.key+"|"+h;let g=S.get(id);if(!g||g.t!==n){let p=this.kinds[a[h*8+5]];if(!p?.length)continue;let m=p[Math.floor(a[h*8+6]*7919)%p.length],A=this.meshes.get(m);if(g&&g.im!==A){this.free58(g);g=null}if(!g){const F8=A.free58||=[],k=F8.length?F8.pop():(A.n58||0)<l3t?A.n58=(A.n58||0)+1:0;if(!k)continue;g={im:A,k:k-1,name:m}}g.t=n;g.i=h;g.sig=0;S.set(id,g);this.place(g);r.crowns.getColorAt(h,this._c);g.im.setColorAt(g.k,this._c);g.im.d58=true}g.gen=v;i.push(g)}}for(const[id,g]of S)if(g.gen!==v){this.free58(g);S.delete(id)}for(let n of this.meshes.values()){n.count=n.n58||0;if(n.d58){n.d58=false;n.instanceMatrix.needsUpdate=true;n.instanceColor&&(n.instanceColor.needsUpdate=true)}}}free58(g){g.im.setMatrixAt(g.k,this._z58||=new zt().makeScale(0,0,0));(g.im.free58||=[]).push(g.k+1);g.im.d58=true}"""+a[j:]
# 9 the levels
rep(A,'n.scale.setScalar(.45),i.add(n);let a=Bt(.14)','n.scale.setScalar(.45),neutral58(n.material),i.add(n);let a=Bt(.14)')
rep(A,'et.updateLighting=()=>{const f54=et.wet54?.level||0;','et.tune58=tune58;et.updateLighting=()=>{const n58=Z.night.value,mix58=(a,b)=>a+(b-a)*n58;blue58.value=tune58.blue*(1-n58);const f54=et.wet54?.level||0;')
rep(A,'T.toneMappingExposure*=(et.countyExposure||1)','F.intensity*=mix58(tune58.hemi,tune58.nhemi),et.ibl&&(C.environmentIntensity*=mix58(tune58.env,tune58.nenv)),N.intensity*=mix58(tune58.sun,tune58.moon),T.toneMappingExposure*=mix58(tune58.exp,tune58.nexp)*(et.countyExposure||1)')
rep(A,'.add(.118).mul(countyColour).add(1)','.add(.02).mul(countyColour).add(1)')
# the simple crown gives way to the detailed tree only in the picture, never in the shadow
rep(A,'let w=Ie(e.sub(qe)),M=Le(yt($t(w,Z.sunDir),0),5)','t.maskNode=i$(u).greaterThan(.5),t.maskShadowNode=ae.TSL.bool(true);let w=Ie(e.sub(qe)),M=Le(yt($t(w,Z.sunDir),0),5)')
rep(A,'shExt=(e.shadow?.extent||0)+132','shExt=(e.shadow?.extent||0)*2.9+128')
# leaves a little less loud under the filmic curve
rep(A,'m=Q(H($t(m,H(.2126,.7152,.0722))),m,.96)','m=Q(H($t(m,H(.2126,.7152,.0722))),m,.8)')
rep(A,'x=Q(H($t(x,Rdt)),x,.92)','x=Q(H($t(x,Rdt)),x,.77)')
rep(A,'M.mul(1.12).add(v.mul(.19)).add(.03)','M.mul(.8).add(v.mul(.13)).add(.02)')
rep(A,'k.mul(1.12).add(S.mul(.19)).add(.03)','k.mul(.8).add(S.mul(.13)).add(.02)')
