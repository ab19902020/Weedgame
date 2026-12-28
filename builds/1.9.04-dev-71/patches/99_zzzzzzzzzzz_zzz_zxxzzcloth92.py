# the wardrobe's clothes laid on the body in 3D: every part covered, patterns run over the seams, down jackets stand out
before(A,'var CG=class{constructor(t){this.G=t,this.byKey=new Map,t.tiles.listeners.push(',src('cloth92.js')+'\n')
_i=F[A].index('  ensureBase(cb){\n');_j=F[A].index('  load(t){let e=my[t];return e?.file?',_i);F[A]=F[A][:_i]+F[A][_j:]
rep(A,'''      this.ensureBase(()=>{
        if(t.look40!==sig)return;
        let cv=this.composeCustomCanvas(f);''','''      compose92({...f},body8(t),t.net63||P.quality==="low"?1024:2048).then(cv=>{
        if(t.look40!==sig)return;wear92(t,f);''')
rep(A,'''          tex.colorSpace=ie;tex.flipY=false;tex.needsUpdate=true;
          mat.map=tex;mat.needsUpdate=true;m.material=mat;
        }
      });''','''          tex.colorSpace=ie;tex.flipY=false;tex.generateMipmaps=true;tex.minFilter=sn;tex.anisotropy=4;tex.needsUpdate=true;
          mat.map=tex;mat.needsUpdate=true;m.material=mat;
        }
      }).catch(()=>{if(t.look40===sig)this.G.hud.toast("Outfit unavailable \\xB7 choose another look")});''')
rep(A,'    if(k==="track")return;\n    if(k==="bomber"){','    if(k!=="custom")wear92(t,null);\n    if(k==="track")return;\n    if(k==="bomber"){')
# greys that stay grey under a blue sky
rep(A,'c:[142,149,158],c2:[34,38,44],pat:"tech"','c:[156,152,147],c2:[38,38,40],pat:"tech"')
rep(A,'c:[78,85,94],c2:[20,22,26],pat:"tech2"','c:[92,89,86],c2:[22,22,24],pat:"tech2"')
rep(A,'c:[138,145,153],c2:[36,40,46],pat:"tech"','c:[152,148,143],c2:[40,40,42],pat:"tech"')
rep(A,'c:[93,99,107],c2:[124,130,138],pat:"denim"','c:[104,101,98],c2:[140,137,133],pat:"denim"')
rep(A,'kind:"bally",hex:7173246','kind:"bally",hex:0x7d7973')
rep(A,'kind:"beanie",hex:8160140','kind:"beanie",hex:0x8a857f')
rep(A,'kind:"cap",hex:7897226','kind:"cap",hex:0x87827c')
# names of our own
for a,b in(('Trapstar Hoodie','Trapline Hoodie'),('Trapstar Boss','Trapline Boss'),('Triple White AF1','Triple White Courts'),('White AF1 \\xB7','White Courts \\xB7'),('White AF1 ·','White Courts ·'),('Panda Dunks','Panda Lows'),('Stone Cargos \\xB7 Timbs','Stone Cargos \\xB7 Wheat Boots'),('Stone Cargos · Timbs','Stone Cargos · Wheat Boots')):
    F[A]=F[A].replace(a,b)
