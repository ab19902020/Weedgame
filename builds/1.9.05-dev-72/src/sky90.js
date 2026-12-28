// ---- The light of the sky on every surface.
// Each lit surface looked it up in the renderer's folded sky map: two to four times, each time some ninety calculations to find the
// right one of the folded faces. Now the soft levels of that map are unfolded once, whenever the sky has changed, on a small sheet
// (six squares, one per level of roughness), where a direction is found with ten calculations. The levels are the renderer's own,
// so the picture stays the same. Only smooth things (glass, paint, water) still look in the folded map, they need its sharp levels.
const Sky90={N:48,L:6,rt:null,tex:null,quad:null,src:null};
function oct90(d){const s=Rt(d.x).add(Rt(d.y)).add(Rt(d.z)),x=d.x.div(s),y=d.z.div(s),g=(v)=>ge(v.greaterThanEqual(0),z(1),z(-1));
 return It(ge(d.y.greaterThanEqual(0),x,z(1).sub(Rt(y)).mul(g(x))),ge(d.y.greaterThanEqual(0),y,z(1).sub(Rt(x)).mul(g(y)))).mul(.5).add(.5)}
function sheet90(){if(Sky90.rt)return Sky90;const{N,L}=Sky90,rt=Sky90.rt=new Dn(N,N*L,{type:ui,format:Ci,depthBuffer:false,minFilter:fs,magFilter:fs,wrapS:fn,wrapT:fn,generateMipmaps:false});
 rt.texture.name='sky90';Sky90.tex=rt.texture;return Sky90}
const at90=(uv,l)=>pe(Sky90.tex,It(uv.x.mul(Sky90.N-1).add(.5).div(Sky90.N),uv.y.mul(Sky90.N-1).add(.5).add(l.mul(Sky90.N)).div(Sky90.N*Sky90.L))).level(0).rgb;
// light from all sides on a matt surface
function matt90(d){sheet90();return at90(oct90(d),z(0))}
// reflection in a surface of this roughness (0.31 and more)
const gloss90=Ue(([d,r])=>{const u=oct90(d).toVar(),t=yt(yt(z(1).sub(r).mul(5),z(.8).sub(r).mul(7.5).add(1)),z(.4).sub(r).mul(10.5263).add(4)).clamp(0,5).toVar(),l=le(t);
 return Q(at90(u,l),at90(u,Ve(l.add(1),5)),t.sub(l))});
// after every change of the sky; tex is the renderer's folded map
function bake90(e,tex){const o=sheet90(),h=_vt(tex.image.height);
 if(!o.quad||o.src!==tex){o.src=tex;const m=new Ri();m.name='sky90';m.depthTest=m.depthWrite=false;m.fog=false;m.toneMapped=false;
  m.fragmentNode=Ue(()=>{const p=re().mul(It(o.N,o.N*o.L)),l=le(p.y.div(o.N)),q=It(p.x,p.y.sub(l.mul(o.N))).sub(.5).div(o.N-1).mul(2).sub(1).toVar(),y=z(1).sub(Rt(q.x)).sub(Rt(q.y)).toVar(),g=(v)=>ge(v.greaterThanEqual(0),z(1),z(-1)),
    d=Ie(H(ge(y.greaterThanEqual(0),q.x,z(1).sub(Rt(q.y)).mul(g(q.x))),y,ge(y.greaterThanEqual(0),q.y,z(1).sub(Rt(q.x)).mul(g(q.y))))).toVar(),
    r=ge(l.lessThan(.5),z(1),ge(l.lessThan(1.5),z(.8),ge(l.lessThan(2.5),z(.66667),ge(l.lessThan(3.5),z(.53333),ge(l.lessThan(4.5),z(.4),z(.305))))));
   return ke(fvt(pe(tex),H(d.x,d.y.negate(),d.z),r,z(h.texelWidth),z(h.texelHeight),z(h.maxMip)),1)})();
  o.quad?.material.dispose();o.quad=new b0(m)}
 const a=e.getRenderTarget(),b=e.getActiveCubeFace(),c=e.getActiveMipmapLevel(),t=e.toneMapping,s=e.autoClear;
 try{e.toneMapping=lu;e.autoClear=false;e.setRenderTarget(o.rt);o.quad.render(e)}finally{e.setRenderTarget(a,b,c);e.toneMapping=t;e.autoClear=s}}
// the sheet's own code may still be compiling when it is first drawn (the renderer then skips it): loading waits until it is filled
async function first90(e,tex){for(let i=0;i<80;i++){bake90(e,tex);try{const p=await e.readRenderTargetPixelsAsync(Sky90.rt,2,2,1,1);if(p[3])return i}catch(x){return -1}await new Promise(r=>setTimeout(r,25))}return 80}
