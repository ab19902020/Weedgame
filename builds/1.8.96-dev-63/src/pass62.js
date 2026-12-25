// ---- 1.8.95: the picture chain. The glow round lamps, headlights and the sun in 6 small passes instead of 12 large ones.
// The scene is thresholded at a quarter of the screen, halved twice by four, blurred once at the bottom and laid together again on the way up.
var up62=Ue(([t,uv8,sz])=>{ // smooth (B-spline) enlargement with four reads
 const p=uv8.mul(sz).sub(.5).toVar(),i=le(p).toVar(),f=p.sub(i).toVar(),f2=f.mul(f).toVar(),f3=f2.mul(f).toVar(),o=f.oneMinus().toVar();
 const a=o.mul(o).mul(o).div(6).toVar(),b=z(4).sub(f2.mul(6)).add(f3.mul(3)).div(6).toVar(),d=f3.div(6).toVar(),c=z(1).sub(a).sub(b).sub(d).toVar();
 const g0=a.add(b).toVar(),g1=c.add(d).toVar(),h0a=i.add(b.div(g0)).sub(.5).div(sz).toVar(),h1a=i.add(d.div(g1)).add(1.5).div(sz).toVar();
 return t.sample(It(h0a.x,h0a.y)).level(0).rgb.mul(g0.x).add(t.sample(It(h1a.x,h0a.y)).level(0).rgb.mul(g1.x)).mul(g0.y).add(t.sample(It(h0a.x,h1a.y)).level(0).rgb.mul(g0.x).add(t.sample(It(h1a.x,h1a.y)).level(0).rgb.mul(g1.x)).mul(g1.y))});
class Bloom62 extends on{
 static get type(){return"Bloom62Node"}
 constructor(tex,strength,threshold){super("vec4");this.tex62=tex;this.str62=strength;this.th62=threshold;this.updateBeforeType=ys.FRAME;this.m62=null;
  const rt=n=>{const r=new Dn(1,1,{depthBuffer:false,type:ui});r.texture.name="glow62."+n;r.texture.generateMipmaps=false;return r};
  this.rt62=["b0","d1","d2","d3","u1","u0"].map(rt);this.sz62=this.rt62.map(()=>Bt(new Ut(1,1)));this.out62=n1(this,this.rt62[5].texture)}
 getTextureNode(){return this.out62}
 setResolutionScale(){return this}
 setSize(w,h){const a=[Math.max(8,Math.ceil(w/4)),Math.max(8,Math.ceil(h/4))],b=[Math.max(4,Math.ceil(a[0]/4)),Math.max(4,Math.ceil(a[1]/4))],c=[Math.max(2,Math.ceil(b[0]/4)),Math.max(2,Math.ceil(b[1]/4))];[a,b,c,c,b,a].forEach((q,i)=>{const r=this.rt62[i];if(r.width!==q[0]||r.height!==q[1])r.setSize(q[0],q[1]);this.sz62[i].value.set(q[0],q[1])})}
 updateBefore({renderer:e}){this.st62=jc.resetRendererState(e,this.st62);const q=e.getDrawingBufferSize(size62);this.setSize(q.width,q.height);for(let i=0;i<6;i++){e.setRenderTarget(this.rt62[i]);zu.material=this.m62[i];zu.name="Glow [ "+this.rt62[i].texture.name+" ]";zu.render(e)}jc.restoreRendererState(e,this.st62)}
 setup(t){const ctx=t1(t.getSharedContext()),R=this.rt62.map(r=>pe(r.texture)),S8=this.sz62,uv8=re(),mk=(n,f)=>{const m=new Ri;m.contextNode=ctx;m.fragmentNode=Ue(f)();m.name="Glow62_"+n;m.needsUpdate=true;return m},T8=this.th62,src62=this.tex62;
  if(!this.m62)this.m62=[
   // only what is brighter than the limit, four reads so that a small lamp does not blink as it moves
   mk("b0",()=>{const th=z(T8).toVar(),e=H(0).toVar();for(const[x,y]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const c=src62.sample(uv8.add(It(x*.25,y*.25).div(S8[0]))).level(0).rgb.max(0).min(40).toVar(),l=$t(c,H(.2126,.7152,.0722));e.addAssign(c.mul(K(th,th.add(.01),l)))}return ke(e.mul(.25),1)}),
   ...[0,1].map(i=>mk("d"+(i+1),()=>{const e=H(0).toVar();for(const[x,y]of[[-1,-1],[1,-1],[-1,1],[1,1]])e.addAssign(R[i].sample(uv8.add(It(x,y).div(S8[i]))).level(0).rgb);return ke(e.mul(.25),1)})),
   mk("d3",()=>{const e=H(0).toVar();let w=0;for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const g=Math.exp(-(x*x+y*y)*1.6*1.6/(2*2.75*2.75));w+=g;e.addAssign(R[2].sample(uv8.add(It(x*1.6,y*1.6).div(S8[2]))).level(0).rgb.mul(g))}return ke(e.div(w),1)}),
   mk("u1",()=>{const e=H(0).toVar();for(const[x,y]of[[-1,-1],[1,-1],[-1,1],[1,1]])e.addAssign(R[1].sample(uv8.add(It(x*.5,y*.5).div(S8[1]))).level(0).rgb);return ke(e.mul(.25*.605).add(up62(R[2],uv8,S8[2]).mul(.724)).add(up62(R[3],uv8,S8[3]).mul(.936)),1)}),
   mk("u0",()=>{const e=H(0).toVar();for(const[x,y]of[[-1,-1],[1,-1],[-1,1],[1,1]])e.addAssign(R[0].sample(uv8.add(It(x*.5,y*.5).div(S8[0]))).level(0).rgb);return ke(e.mul(.25*.584).add(up62(R[4],uv8,S8[4])).mul(this.str62),1)})];
  return this.out62}
 dispose(){super.dispose();this.rt62.forEach(r=>r.dispose());this.m62?.forEach(m=>m.dispose())}
}
var size62=new Ut;
