# F1: the cockpit kit on every F1 car, and the driver's wheel fixed to its column inside it
before('app.js','var WN=class{constructor(t,e){this.G=t,this.arms=e',src('f1kit.js'))
rep('app.js','driver:{fwd:.31,side:0,eye:1.015},helmet:[.3,.72]}','driver:{fwd:.34,side:0,eye:.965},helmet:[.3,.72]}')
rep('app.js','driver:{fwd:.025,side:0,eye:1.01},helmet:[0,.7]}','driver:{fwd:-.06,side:0,eye:.965},helmet:[0,.7]}')
rep('app.js','xK={fwd:.411,down:.207,tilt:.19}','xK={fwd:.36,down:.2,tilt:.2}')
rep('app.js','B._bmF=this.frameNo,','B._bmF=this.frameNo,/^f1b?$/.test(B.model)&&(this.f1kit54||=new F1Kit54(this)).add(B,this._m,!!B.camInside,N),')
rep('app.js','this.props?.begin(),this.bikes?.begin();for(let B of t){B.show71=false','this.props?.begin(),this.bikes?.begin(),this.f1kit54?.begin();for(let B of t){B.show71=false')
rep('app.js','this.heroCars?.finish(),this.cockpit?.finish();let C=','this.heroCars?.finish(),this.cockpit?.finish(),this.f1kit54?.end(this.shadowsOn);let C=')
# banners on the right of the track, and on the stands there, read the right way round
rep('app.js','this.out[u]===0&&h("ads",d,A,E=>x(E)-.04,.2,1.1,48)','this.out[u]===0&&h("ads",d,A,E=>x(E)-.04,.2,1.1,A>0?-48:48)')
rep('app.js','[E-p*n/2,S,T-m*n/2],[0,0],[n/48,0],[n/48,1],[0,1]);for(let C in g)','[E-p*n/2,S,T-m*n/2],[r>0?n/48:0,0],[r>0?0:n/48,0],[r>0?0:n/48,1],[r>0?n/48:0,1]);for(let C in g)')
