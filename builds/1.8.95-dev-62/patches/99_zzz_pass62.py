# 1.8.95: the picture chain (pass62.js): fewer, smaller and leaner passes
before(A,'function i1t(o14){const countyColour',src('pass62.js'))
rep(A,'let N=t1t(ke(x,1),Q(z(t.bloom*.405),z(t.bloom),Z.night),.45,Q(z(2.8),z(1.76),Z.night));','let N=new Bloom62(h,Q(z(t.bloom*.405),z(t.bloom),Z.night),Q(z(2.8),z(1.76),Z.night));')
# helper pictures: 8 bits where 8 bits are shown, one channel for the corner shade, and no depth buffer of their own
rep(A,'m=Vw(MX(N,d,It(I.x,0),i,2,.6),null,null,{resolutionScale:t.ao.scale*r}),A=Vw(MX(m,d,It(0,I.y),i,2,.6),null,null,{resolutionScale:t.ao.scale*r})','m=Vw(MX(N,d,It(I.x,0),i,2,.6),null,null,{resolutionScale:t.ao.scale*r,type:Fn,format:Ma,depthBuffer:false}),A=Vw(MX(m,d,It(0,I.y),i,2,.6),null,null,{resolutionScale:t.ao.scale*r,type:Fn,format:Ma,depthBuffer:false})')
rep(A,'R=Vw(C,null,null,{resolutionScale:r})','R=Vw(C,null,null,{resolutionScale:r,type:Fn,depthBuffer:false})')
rep(A,'B=Vw(IX(R),null,null,{resolutionScale:r})','B=Vw(IX(R),null,null,{resolutionScale:r,type:Fn,depthBuffer:false})')
# the scene's second and third layer: 4 bytes a pixel each instead of 8
rep(A,'l?n.setMRT(qz({output:jz,normal:TA,metalrough:It(YY,ij)})):c&&n.setMRT(qz({output:jz,normal:TA}));','l?n.setMRT(qz({output:jz,normal:TA.mul(.5).add(.5),metalrough:It(YY,ij)})):c&&n.setMRT(qz({output:jz,normal:TA.mul(.5).add(.5)}));if(l||c)n.getTexture("normal").type=e.backend.isWebGPUBackend?35902:ui;if(l)n.getTexture("metalrough").type=Fn;')
rep(A,'default:he("WebGPURenderer: Unsupported texture type with RGBAFormat.",s)','case 35902:r=Ft.RGB10A2Unorm;break;default:he("WebGPURenderer: Unsupported texture type with RGBAFormat.",s)')
rep(A,'this.normalNode.rgb.normalize()','this.normalNode.rgb.mul(2).sub(1).normalize()')
rep(A,'this.normalNode.sample(At).rgb.normalize()','this.normalNode.sample(At).rgb.mul(2).sub(1).normalize()')
rep(A,'this.normalNode.sample(l).rgb.normalize()','this.normalNode.sample(l).rgb.mul(2).sub(1).normalize()')
rep(A,'W=$t(u.xyz,_b.mul(ke(0,1,0,0)).xyz)','W=$t(u.xyz.mul(2).sub(1),_b.mul(ke(0,1,0,0)).xyz)')
# nothing is written to memory that is never read: the colour side of the shadow maps, the depth of full-screen passes
rep(A,'c?A.storeOp=zo.Discard:A.storeOp=zo.Store}}else{','c||t.textures[m].name==="ShadowMap"&&this.renderer.shadowMap.transmitted!==true?A.storeOp=zo.Discard:A.storeOp=zo.Store}}else{')
rep(A,'h?r.depthStoreOp=zo.Discard:r.depthStoreOp=zo.Store','h||t.fullscreenPass===true?r.depthStoreOp=zo.Discard:r.depthStoreOp=zo.Store')
rep(A,'i.texture.name="ShadowMap",i.texture.type=t.mapType,i.depthTexture=s','i.texture.name="ShadowMap",i.texture.type=t.mapType,e.renderer.shadowMap.transmitted!==true&&t.mapType===Fn&&(i.texture.format=Ma),i.depthTexture=s')
# the sky picture: a quarter of one side per frame, not a whole side with its clouds; at once after a jump, and in lightning
rep(A,'h(a),a=(a+1)%6}}}}Tu();','if(Z.flash.value>.02){q62&&(q62=0,part62(false));h(a),a=(a+1)%6;return}{const w=t/2;part62(true,(q62&1)*w,(q62>>1)*w,w);h(a);part62(false);q62++;if(q62===4)q62=0,a=(a+1)%6}}}}}Tu();')
rep(A,'let f=o14.racing?.race?.state==="racing"?Math.max(l,4):l;if(!(!u&&r&&++c%f)){','{')
rep(A,'return{rt:e,update(d,u=false){','let q62=0;const part62=(on,x=0,y=0,w=t)=>{e.scissorTest=on;e.scissor.set(x,y,w,w);n.autoClearColor=!on};return{rt:e,update(d,u=false){')
# reflections: the picture only shows them on smooth, level surfaces (water, wet road, car roofs), where the first of six copies is the one that is read
rep(A,'p=n1(this,this._blurRenderTarget.texture).level(g)','p=n1(this,this._ssrRenderTarget.texture)')
rep(A,'for(let a=0;a<i.texture.mipmaps.length;a++)vM.material=a===0?this._copyMaterial:this._blurMaterial','for(let a=0;a<0;a++)vM.material=a===0?this._copyMaterial:this._blurMaterial')
rep(A,'f.greaterThanEqual(1).discard();let p=e1(','f.greaterThanEqual(1).discard();z(this.roughnessNode).greaterThan(.18).discard();let p=e1(')
rep(A,'A=this.normalNode.rgb.mul(2).sub(1).normalize().toVar(),g=(this.camera.isPerspectiveCamera','A=this.normalNode.rgb.mul(2).sub(1).normalize().toVar();this._cameraWorldMatrix.mul(ke(A,0)).y.lessThan(.62).discard();let g=(this.camera.isPerspectiveCamera')
rep(A,'e=new bb(t,{type:ui,generateMipmaps:false});','e=new bb(t,{type:ui,generateMipmaps:false,depthBuffer:false});')
