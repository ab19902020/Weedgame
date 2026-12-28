# 1.8.93: at High quality the picture is drawn into several layers at once (colour, surface direction, shine). A material that
# writes its own final colour (fragmentNode) filled in the colour only, and both WebGPU and WebGL2 refuse to draw that: the Night
# Bus infected, their floor shadows, the blood and the smoke and sparks were never seen at High.
#  - solid things fill in every layer; see-through ones put nothing in the others, and nothing is kept of it
#  - a shader the graphics driver refuses now counts towards the switch to WebGL2, so nothing can stay invisible
rep(A,'let l=this.fragmentNode;l.isOutputStructNode!==true&&(l=l.convert(t.getOutputType())),a=this.setupOutput(t,l)}',
 'let l=this.fragmentNode,o60=l.isOutputStructNode===true;o60||(l=l.convert(t.getOutputType())),a=this.setupOutput(t,l);if(!o60&&s!==null){let d=e.getMRT();if(d!==null){sA.assign(a);a=d;if(this.transparent===true)a=d.merge(qz(Object.fromEntries(Object.keys(d.outputNodes).filter(q=>q!=="output").map(q=>[q,ke(0,0,0,0)]))));else this.mrtNode!==null&&(a=d.merge(this.mrtNode))}}}')
rep(A,'else L=m;x.push({format:I,blend:L,writeMask:g})}','else L=m;x.push({format:I,blend:L,writeMask:B.length>1&&N.name!=="output"&&i.transparent===true&&i.fragmentNode&&i.fragmentNode.isOutputStructNode!==true?0:g})}')
rep(A,'he(`WebGPURenderer: Async render pipeline creation failed (${R}): ${L}`),await','he(`WebGPURenderer: Async render pipeline creation failed (${R}): ${L}`),window.__shaderFail60?.(R+": "+L),await')
rep(A,'window.__gpuFallback=e,addEventListener("error"','window.__gpuFallback=e,window.__shaderFail60=s=>{let g=window.__gpuLog||=[],n=performance.now();g.push({t:n,m:String(s).replace(/\\s+/g," ").slice(0,300)});g.length>20&&g.shift();g.filter(w=>n-w.t<1e4).length>=3&&e("WebGPU shader refused: "+s)},addEventListener("error"')
#  - (1.9.05) only where there are several layers: a picture with one layer has no name, and nothing see-through was drawn in it
# shaders still being built are counted, so a loading screen can wait for them
rep(A,'let e=[];return t.updateForRender=function(s){this.getForRender(s,e),e.length=0},true}','let e=[],w=window.shaders60={n:0};return t.updateForRender=function(s){this.getForRender(s,e);for(let q of e){w.n++;q.finally(()=>w.n--)}e.length=0},true}')
rep(A,'let r=t[a],l=null;if(e!==null){let c=e.getBlendMode(r.name);','let r=t[a],l=null;if(t.length>1&&r.name!=="output"&&s.transparent===true&&s.fragmentNode&&s.fragmentNode.isOutputStructNode!==true){n.blendEquationSeparateiOES(a,i.FUNC_ADD,i.FUNC_ADD);n.blendFuncSeparateiOES(a,i.ZERO,i.ONE,i.ZERO,i.ONE);continue}if(e!==null){let c=e.getBlendMode(r.name);')
