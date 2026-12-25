# 1.8.95: less work per frame for the processor (cpu62.js)
before(A,'var duty32=null;const calls32=',src('cpu62.js'))
# 1. tables and matrices are sent to the graphics chip when they change, not every frame
rep(A,'if(s*16*4<=o14.getUniformBufferLimit())e=Ow(t.array,"mat4",s).element(mu);else{let a=GR','if(s*16*4<=o14.getUniformBufferLimit()){let b62=Ow(t.array,"mat4",s);b62.src62=t,e=b62.element(mu)}else{let a=GR')
rep(A,'this.nodeUniform=t,this.groupNode=e,this.isNodeUniformBuffer=true}set updateRanges(t)','this.nodeUniform=t,this.groupNode=e,this.isNodeUniformBuffer=true,this.v62=void 0}update(){let t=this.nodeUniform,e=t.src62?t.src62.version:t.v62;return e===void 0?true:this.v62===e?false:(this.v62=e,true)}release(){this.v62=void 0}clone(){let t=super.clone();return t.v62=void 0,t}set updateRanges(t)')
rep(A,'e[n]=a.x,e[n+1]=a.y,e[n+2]=a.z||0,e[n+3]=a.w||0}}setup(t)','e[n]=a.x,e[n+1]=a.y,e[n+2]=a.z||0,e[n+3]=a.w||0}let c62=this.c62;if(c62===void 0||c62.length!==e.length)this.c62=e.slice(),this.v62=(this.v62||0)+1;else for(let i=0;i<e.length;i++)if(c62[i]!==e[i]){c62.set(e),this.v62++;break}}setup(t)')
rep(A,'if(l.isUniformBuffer)l.update()&&s.updateBinding(l);','if(l.isUniformBuffer)l.update()&&(s.updateBinding(l),l.groupNode&&l.groupNode.shared!==true&&(W62.n=1));')
# 2. two look-ups per draw kept on the thing itself
rep(A,'Xh[0]=e,Xh[1]=t;let s=this.groupsData.get(Xh);return s===void 0&&this.groupsData.set(Xh,s={}),Xh[0]=null,Xh[1]=null,s.version!==e.version?(s.version=e.version,true):false}','return t.gv62!==e.version?(t.gv62=e.version,true):false}')
rep(A,'getCacheKey(t,e){Xh[0]=t,Xh[1]=e;let s=this.renderer.info.calls,i=','getCacheKey(t,e){let s=this.renderer.info.calls;if(this.ks62===s&&this.kt62===t&&this.ke62===e)return this.kk62;Xh[0]=t,Xh[1]=e;let i=')
rep(A,'return Xh[0]=null,Xh[1]=null,i.cacheKey}get isToneMappingState()','return Xh[0]=null,Xh[1]=null,this.ks62=s,this.kt62=t,this.ke62=e,this.kk62=i.cacheKey}get isToneMappingState()')
# 3. scenery that did not change is drawn again without being prepared again
rep(A,'needsRefresh(t,e){if(this.hasNode||','needsRefresh(t,e){let w62=t.e62;if(w62===void 0&&(w62=t.e62=calm62(t.object)),w62&&W62.on){let q=t.k62===void 0?t.k62=new Calm62:t.k62;if(q.same(t,t.object)&&--q.left>0){if(this.r62!==e.renderId)return this.r62=e.renderId,$h.SHARED;return $h.NONE}return this.r62=e.renderId,q.left=0,W62.n=0,$h.FULL}if(this.hasNode||')
rep(A,'this._nodes.updateForRender(c),this._bindings.updateForRender(c)):h===$h.SHARED&&(this._nodes.updateBefore(c),this._nodes.updateForRender(c),this._bindings.updateSharedForRender(c)),this._pipelines.updateForRender(c),','this._nodes.updateForRender(c),this._bindings.updateForRender(c),c.k62!==void 0&&(c.k62.left=W62.n?0:9+(t.id&7))):h===$h.SHARED&&(this._nodes.updateBefore(c),this._nodes.updateForRender(c),this._bindings.updateSharedForRender(c)),h!==$h.NONE&&this._pipelines.updateForRender(c),')
rep(A,'_destroyTexture(t){if(this.has(t)===true){','_destroyTexture(t){if(this.has(t)===true){W62.g++;')
# 4. groups that stand still, or are hidden, are left out of the walk that places everything
rep(A,'let e=this.children;for(let s=0,i=e.length;s<i;s++)e[s].updateMatrixWorld(t)}updateWorldMatrix(t,e,s=false)','walk62(this,t)}updateWorldMatrix(t,e,s=false)')
rep(A,'this.matrixWorldNeedsUpdate=false,this.layers=new Dx','this.matrixWorldNeedsUpdate=false,this.z62=0,this.n62=0,this.layers=new Dx')
rep(A,'a.group.matrixAutoUpdate=false,a.group.updateMatrix();','a.group.matrixAutoUpdate=false,a.group.updateMatrix(),a.group.z62=2;')
rep(A,'this.group.add(p),this.resorts.push(','p.z62=1,this.group.add(p),this.resorts.push(')
# 5. fewer things drawn that nobody can see
rep(A,'T._projectObject=function(Yt,...qt){if(Yt.isInstancedMesh&&Yt.count===0&&!Yt.children.length)return;','T._projectObject=function(Yt,q1,q2,q3,q4){if(Yt.isInstancedMesh===true&&(Yt.count===0||Yt.frustumCulled===false&&Yt.visible&&dead62(Yt))&&!Yt.children.length)return;')
rep(A,'Et.call(this,Yt,...qt)})}if(T.backend','Et.call(this,Yt,q1,q2,q3,q4)})}if(T.backend')
rep(A,'t.count!==void 0&&(c=Math.max(0,t.count))','t.count!==void 0&&(c=Math.max(0,t.l62!==void 0&&t.l62<t.count?t.l62:t.count))')
rep(A,'let Bs=224,Pn=34e3','let Bs={high:200,balanced:160}[t.quality]||112,Pn=34e3')
rep(A,'l&&(l.userData.beam.visible=true)}if(this.offer=null','l&&(l.userData.beam.visible=true,near62(l,r<420))}if(this.offer=null')
rep(A,'for(let a of this.markers.values())a.userData.beam.visible=false;else','for(let a of this.markers.values())a.userData.beam.visible=false,near62(a,Math.hypot(a.position.x-s.x,a.position.z-s.z)<420);else')
# every platform of every station on the map was one object, always drawn; now one each, and only the near ones
rep(A,'[1.05/Ad,1,h]];for(let E of this.platforms){let T=E.pts.length','[1.05/Ad,1,h]],s62=[],p62=[];for(let E of this.platforms){s62.push([s.length,i.length,E]);let T=E.pts.length')
i62=F[A].index('let g=new Zt;g.setAttribute("position",new Pt(s,3)),g.setAttribute("color",new Pt(e,3)),g.computeVertexNormals();let x=new at(g,new vt({vertexColors:true,roughness:.85,side:Ot}))')
j62=F[A].index('this.lampMat=new vt({color:16774364',i62)
F[A]=F[A][:i62]+'''{let a62=new vt({vertexColors:true,roughness:.85,side:Ot}),b62=new vt({color:10470607,transparent:true,opacity:.25,roughness:.05,side:Ot,depthWrite:false}),c62=(k,m,E)=>{k.computeVertexNormals();let x=new at(k,m);x.matrixAutoUpdate=false,x.userData.m62=[E.mid[0],E.mid[2]],p62.push(x);return x};s62.forEach(([a,b,E],j)=>{let[c,d]=s62[j+1]||[s.length,i.length],k=new Zt;k.setAttribute("position",new Pt(s.slice(a,c),3)),k.setAttribute("color",new Pt(e.slice(a,c),3));let x=c62(k,a62,E);x.receiveShadow=true,x.castShadow=!!t.renderer?.shadowMap?.enabled,x.name="station-platforms";d>b&&(k=new Zt,k.setAttribute("position",new Pt(i.slice(b,d),3)),c62(k,b62,E))})}'''+F[A][j62:]
rep(A,'v.name="stations",v.add(x,y,w,cht(this))','v.name="stations",v.z62=2,v.add(...p62,w,cht(this))')
rep(A,'update(t,e){let s=this.G;if(this.lampMat){','update(t,e){let s=this.G;if((this.t62=(this.t62||0)+1)%24===1&&this.group)for(let c of this.group.children)if(c.isMesh&&!c.isInstancedMesh){let m=c.userData.m62;c.visible=Math.hypot((m?m[0]:c.position.x)-e.x,(m?m[1]:c.position.z)-e.z)<(m?1500:600)}if(this.lampMat){')
rep(A,'t.parent=this,this.children.push(t)','t.parent=this,this.n62=-1,this.children.push(t)',2)
# 6. every clump of trees and row of lamps had a shader of its own, built (20-40 ms) whenever a street came into view.
#    Now they share one, and each brings its own table of places; and shaders are kept when their last user leaves
before(A,'function r0t(o14,t){','function sync62(q){let t=q.instanceMatrix,a=t&&GR.get(t);a&&copy62(t,a,q.count,16);let c=q.instanceColor,h=c&&nat.get(c);h&&copy62(c,h,q.count,3)}function own62(q,r){if(r.isInterleavedBufferAttribute){let d=r.data,t=q.instanceMatrix;if(d.im62===void 0||!t||d.im62===t)return r;let a=GR.get(t);a||(a=new Tf(t.array,16,1),a.im62=t,GR.set(t,a)),a.usage!==t.usage&&a.setUsage(t.usage);let l=a.at62||(a.at62=[]),k=r.offset/4;return l[k]||(l[k]=new Gr(a,r.itemSize,r.offset),l[k].isInstancedBufferAttribute=true),l[k]}let c=q.instanceColor;if(r.ic62===void 0||!c||r.ic62===c)return r;let h=nat.get(c);return h||(h=new es(c.array,3),h.ic62=c,h.setUsage(c.usage),nat.set(c,h)),h}')
rep(A,'a||(a=new Tf(t.array,16,1),GR.set(t,a));let r=t.usage===ve','a||(a=new Tf(t.array,16,1),a.im62=t,GR.set(t,a));let r=t.usage===ve')
rep(A,'h||(h=new es(t.array,3),nat.set(t,h)),l=h;','h||(h=new es(t.array,3),h.ic62=t,nat.set(t,h)),l=h;')
rep(A,'(a!==null||l!==null)&&a0t(()=>{a!==null&&a.version!==o14.version&&(a.clearUpdateRanges(),a.updateRanges.push(...o14.updateRanges),o14.clearUpdateRanges(),a.version=o14.version),t&&l!==null&&l.version!==t.version&&(l.clearUpdateRanges(),l.updateRanges.push(...t.updateRanges),t.clearUpdateRanges(),l.version=t.version)});','(a!==null||l!==null)&&Up(wo.BEFORE_OBJECT,({object:q})=>sync62(q));')
rep(A,'if(a.node&&a.node.attribute?r=a.node.attribute:','if(a.node&&a.node.attribute?r=this.object.isInstancedMesh===true?own62(this.object,a.node.attribute):a.node.attribute:')
rep(A,'(t.isInstancedMesh||t.count>1)&&(i+=t.uuid+",")','(t.isInstancedMesh||t.count>1)&&(i+=(t.isInstancedMesh&&t.userData.attrInstancing===true?"i62"+t.instanceMatrix.usage+(t.instanceColor?"c"+t.instanceColor.usage:""):t.uuid)+",")')
rep(A,'e.usedTimes--,e.usedTimes===0&&this.nodeBuilderCache.delete(this.getForRenderCacheKey(t))','e.usedTimes--,this.keep62(e)')
rep(A,'getForCompute(t,e=false){let s=this.get(t),i=s.nodeBuilderState;','keep62(e){let c=this.nodeBuilderCache;if(e.usedTimes===0&&c.size>520)for(let[k,v]of c)v.usedTimes<=0&&c.delete(k)}getForCompute(t,e=false){let s=this.get(t),i=s.nodeBuilderState;')
rep(A,'e&&(e.usedTimes--,e.usedTimes===0&&this._releasePipeline(e),e.isComputePipeline?','e&&(e.usedTimes--,e.isComputePipeline&&e.usedTimes===0&&this._releasePipeline(e),e.isComputePipeline?')
rep(A,'(e.fragmentProgram.usedTimes--,e.vertexProgram.usedTimes--,e.vertexProgram.usedTimes===0&&this._releaseProgram(e.vertexProgram),e.fragmentProgram.usedTimes===0&&this._releaseProgram(e.fragmentProgram))),super.delete(t)}','(e.fragmentProgram.usedTimes--,e.vertexProgram.usedTimes--,e.usedTimes===0&&this.caches.size>620&&this.keep62())),super.delete(t)}keep62(){for(let e of [...this.caches.values()])e.usedTimes===0&&!e.isComputePipeline&&this._releasePipeline(e);for(let s of["vertex","fragment"])for(let e of [...this.programs[s].values()])e.usedTimes===0&&this._releaseProgram(e)}')
# 7. nothing moves between the picture and its shadows: one walk through the scene is enough
rep(A,'n.render(a,e.camera),a.name=r}updateShadow','a.matrixWorldAutoUpdate=false,n.render(a,e.camera),a.matrixWorldAutoUpdate=true,a.name=r}updateShadow')
# 8. traffic lights change now and then, not sixty times a second
rep(A,'draw(t,e,s){let i=0,n=0,a=0,r=260*260,l=new G(0,1,0);for(let c of this.heads)','draw(t,e,s){const o62=this.o62||(this.o62=[1e9,0,0]);if(Math.abs(t.x-o62[0])+Math.abs(t.z-o62[1])<8&&s>=o62[2]&&s-o62[2]<.1)return;o62[0]=t.x;o62[1]=t.z;o62[2]=s;let i=0,n=0,a=0,r=260*260,l=new G(0,1,0);for(let c of this.heads)')
rep(A,'F-(this._miniAt||0)<30||(this._miniAt=F,this.drawMini())','F-(this._miniAt||0)<42||(this._miniAt=F,this.drawMini())')
# 9. a blurred bar over a moving 3D picture makes the phone blur the picture again every frame: solid bars instead
F['hud.css']+='''
/* (v1.8.95) bars over the running game: no blur of the live picture behind them */
#royaleHud .rhTop>div,#royaleHud .rhSafe,#royaleHud .rhEnd,#royaleHud .rhPreload,#sonningCareHud .scBar,#bSpecial{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
#royaleHud .rhTop>div,#royaleHud .rhSafe,#sonningCareHud .scBar{background-color:rgba(9,15,22,.74)!important}
'''
# 10. no more hiccups while driving: quick sizes of models, big jobs one per frame, grass laid out over several frames
rep(A,'setFromBufferAttribute(t){this.makeEmpty();for(let e=0,s=t.count','setFromBufferAttribute(t){if(plain62(t))return box62(this,t);this.makeEmpty();for(let e=0,s=t.count')
rep(A,'let i=0;for(let n=0,a=t.count;n<a;n++)xr.fromBufferAttribute(t,n),i=Math.max(i,s.distanceToSquared(xr));if(e)','let i=0;if(plain62(t))i=ball62(t,s);else for(let n=0,a=t.count;n<a;n++)xr.fromBufferAttribute(t,n),i=Math.max(i,s.distanceToSquared(xr));if(e)')
rep(A,'this.apply(b)&&x++','this.apply(b)&&(x++,job62.f=P.frame)')
rep(A,'if(s.todo.length&&s.p&&!(P.frame%2))','if(s.todo.length&&s.p&&!(P.frame%2)&&turn62("city"))')
rep(A,'x&&!this.G.Q.has("nolod1batch")&&this.rebuild(x)','x&&!this.G.Q.has("nolod1batch")&&turn62("merge")&&this.rebuild(x)')
rep(A,'(!l.scale||f>(u-d*1.05)*.8||p>.14||m)&&this.miniCache(l,i,n,u,s)','(!l.scale||(f>(u-d*1.05)*.8||p>.14||m)&&turn62("mini"))&&this.miniCache(l,i,n,u,s)')
rep(A,'t.lod===0&&this.placePoles()}placePoles(){','t.lod===0&&(this.p62=1)}placePoles(){this.p62=0;')
rep(A,'update(){if(this.G.time>=this.nextSigns){this.nextSigns=this.G.time+1;','update(){this.p62&&(this.p62+=1)>40&&turn62("poles")&&this.placePoles();if(this.G.time>=this.nextSigns){this.nextSigns=this.G.time+1;')
rep(A,'return{mesh:A,update(E){let _now=performance.now(),_fast=','let j62=null;const t62=new Float32Array(iZ*16);return{mesh:A,update(E){if(j62){j62.next().done&&(j62=null);return}let _now=performance.now(),_fast=')
rep(A,'g._t=_now,g.copy(E);let T=o14.tiles,k=0,S=Yb(o14)','g._t=_now,g.copy(E);j62=this.grow62(E.clone());j62.next().done&&(j62=null)},*grow62(E){let T=o14.tiles,k=0,S=Yb(o14)')
rep(A,'for(let F=B;F<=D&&k<iZ;F++)for(let N=C;N<=R&&k<iZ;N++){let I=v(N,F)','const q62=Math.max(1,Math.ceil((D-B+1)/7));for(let F=B;F<=D&&k<iZ;F++){if(F>B&&(F-B)%q62===0)yield;for(let N=C;N<=R&&k<iZ;N++){let I=v(N,F)')
rep(A,'x.compose(w.set(U,J,W),b,y.set(ot,ot*et,ot)),A.setMatrixAt(k++,x)}A.count=k,A.instanceMatrix.needsUpdate=true}}}','x.compose(w.set(U,J,W),b,y.set(ot,ot*et,ot)),x.toArray(t62,k++*16)}}A.instanceMatrix.array.set(k*16<t62.length?t62.subarray(0,k*16):t62);A.count=k;A.instanceMatrix.clearUpdateRanges();k&&A.instanceMatrix.addUpdateRange(0,k*16);A.instanceMatrix.needsUpdate=true}}}')

# 11. tables that are rewritten now and then (cars, people, sparks): sent when they change, once, and only the part in use
rep(A,'(s.version<i.version||i.usage===ve)&&(this.backend.updateAttribute(t),s.version=i.version)','send62(this.get(i),s,i)&&(this.backend.updateAttribute(t),s.version=i.version)')
rep(A,'s.version=this._getBufferAttribute(t).version;else{','s.version=this._getBufferAttribute(t).version,first62(this,t,s);else{')
rep(A,'P.cityWorld=new CityWorld56(P);P.bridges=new Bridges56(P);','P.landmarks.group.z62=3;P.cityWorld=new CityWorld56(P);P.cityWorld.group.z62=3;P.bridges=new Bridges56(P);P.bridges.group.z62=3;')
rep(A,'this.group.name="coastalResorts",','this.group.name="coastalResorts",this.group.z62=3,')
rep(A,'{g:new Gt,todo:[]','{g:Object.assign(new Gt,{z62:3}),todo:[]')
# 12. brand names on shop signs: one look instead of a hundred before a sign is painted
rep(A,'let s=t;for(let i of KOt)','let s=t;if(any62().test(t))for(let i of KOt)')
before(A,'function iM(o14){','let ANY62=null;const any62=()=>ANY62||(ANY62=(()=>{try{return new RegExp(KOt.map(k=>"(?:"+k.re.source+")").join("|"),"iu")}catch{return/^/}})());')
# 13. bus stop poles: the ground is asked once per stop, not two hundred times whenever a tile arrives
rep(A,'let r=t.tiles.ground(n,a);r!=null&&(e.makeRotationY(-this.stopHeadings[i]),','let y62=this.y62||(this.y62=[]),r=y62[i]??(t.tiles.tileAt(n,a)?y62[i]=t.tiles.ground(n,a)??void 0:null);r!=null&&(e.makeRotationY(-this.stopHeadings[i]),')

# the map of roofs that keep the rain off: its list and its last step each take a frame of their own
rep(A,'||this._coverDirty&&!this._cov){this._coverDirty=false;let g=[];','||this._coverDirty&&!this._cov)if(turn62("cover")){this._coverDirty=false;let g=[];')
rep(A,'if(d.i<d.list.length)return;let{ox:m,oz:A}=d;','if(d.i<d.list.length||!d.urgent&&!turn62("cover2"))return;let{ox:m,oz:A}=d;')
