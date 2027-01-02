// CanvasRenderingContext2D over the native canvas in ui/src/canvas.rs. The numbers follow the order of Canvas::op there.
const G=globalThis
const N=Object.fromEntries('save restore scale rotate translate transform setTransform beginPath closePath moveTo lineTo quadraticCurveTo bezierCurveTo arc ellipse arcTo rect roundRect fill stroke clip fillRect strokeRect clearRect globalAlpha lineWidth lineCap lineJoin miterLimit dash lineDashOffset nothing shadowBlur shadowOffsetX shadowOffsetY imageSmoothingEnabled textAlign textBaseline letterSpacing filter globalCompositeOperation'.split(' ').map((k,i)=>[k,i]))
const lists={lineCap:['butt','round','square'],lineJoin:['miter','round','bevel'],textAlign:['start','left','center','right','end'],textBaseline:['alphabetic','top','middle','bottom','hanging','ideographic'],globalCompositeOperation:'source-over source-in source-out source-atop destination-over destination-in destination-out destination-atop lighter copy xor multiply screen overlay darken lighten color-dodge color-burn hard-light soft-light difference exclusion hue saturation color luminosity'.split(' ')}
export class Path2D{constructor(p){this.ops=[];if(typeof p==='string')this.ops.push(['svg',p]);else if(p)this.ops.push(...p.ops)}addPath(p){this.ops.push(...p.ops)}}
for(const k of 'moveTo lineTo quadraticCurveTo bezierCurveTo arc ellipse arcTo rect roundRect closePath'.split(' '))Path2D.prototype[k]=function(...a){this.ops.push([k,...a])}
const ramp=(kind,a)=>{const r=cvRamp(kind,...a);return {r,addColorStop(at,c){cvStop(r,at,String(c))}}}
const start=()=>({fillStyle:'#000000',strokeStyle:'#000000',shadowColor:'rgba(0, 0, 0, 0)',font:'10px sans-serif',globalAlpha:1,lineWidth:1,miterLimit:10,lineDashOffset:0,shadowBlur:0,shadowOffsetX:0,shadowOffsetY:0,imageSmoothingEnabled:true,letterSpacing:'0px',filter:'none',lineCap:'butt',lineJoin:'miter',textAlign:'start',textBaseline:'alphabetic',globalCompositeOperation:'source-over',dash:[],direction:'ltr',imageSmoothingQuality:'low',fontKerning:'auto'})
export class CanvasRenderingContext2D{
 constructor(canvas){this.canvas=canvas;this._s=start();this._saved=[];this._m=[1,0,0,1,0,0];this._reset()}
 _reset(){this._cv=cvNew(this.canvas.width,this.canvas.height);this._s=start();this._saved=[];this._m=[1,0,0,1,0,0]}
 save(){this._saved.push([{...this._s},this._m]);cvOp(this._cv,0)}
 restore(){const p=this._saved.pop();if(p){[this._s,this._m]=p;cvOp(this._cv,1)}}
 _mul(a,b,c,d,e,f){const m=this._m;this._m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,m[0]*e+m[2]*f+m[4],m[1]*e+m[3]*f+m[5]]}
 scale(x,y){this._mul(x,0,0,y,0,0);cvOp(this._cv,2,x,y)}
 rotate(r){const c=Math.cos(r),s=Math.sin(r);this._mul(c,s,-s,c,0,0);cvOp(this._cv,3,r)}
 translate(x,y){this._mul(1,0,0,1,x,y);cvOp(this._cv,4,x,y)}
 transform(a,b,c,d,e,f){this._mul(a,b,c,d,e,f);cvOp(this._cv,5,a,b,c,d,e,f)}
 setTransform(a=1,b=0,c=0,d=1,e=0,f=0){if(typeof a==='object')({a,b,c,d,e,f}=a);this._m=[a,b,c,d,e,f];cvOp(this._cv,6,a,b,c,d,e,f)}
 resetTransform(){this.setTransform()}
 getTransform(){const [a,b,c,d,e,f]=this._m;return {a,b,c,d,e,f}}
 arc(x,y,r,a,b,c){cvOp(this._cv,N.arc,x,y,r,a,b,c?1:0)}
 ellipse(x,y,rx,ry,rot,a,b,c){cvOp(this._cv,N.ellipse,x,y,rx,ry,rot,a,b,c?1:0)}
 roundRect(x,y,w,h,r=0){let L=(Array.isArray(r)?r:[r]).map(v=>typeof v==='object'?v.x:+v);L=L.length===1?[L[0],L[0],L[0],L[0]]:L.length===2?[L[0],L[1],L[0],L[1]]:L.length===3?[L[0],L[1],L[2],L[1]]:L;cvOp(this._cv,N.roundRect,x,y,w,h,...L)}
 _with(p,f){ // a Path2D takes the place of the current path for one call
  cvOp(this._cv,7);for(const [k,...a] of p.ops)if(k==='svg')cvStyle(this._cv,4,a[0]);else this[k](...a);f()
 }
 fill(p,r){if(p instanceof Path2D)this._with(p,()=>cvOp(this._cv,N.fill,r==='evenodd'?1:0));else cvOp(this._cv,N.fill,p==='evenodd'?1:0)}
 stroke(p){if(p instanceof Path2D)this._with(p,()=>cvOp(this._cv,N.stroke));else cvOp(this._cv,N.stroke)}
 clip(p,r){if(p instanceof Path2D)this._with(p,()=>cvOp(this._cv,N.clip,r==='evenodd'?1:0));else cvOp(this._cv,N.clip,p==='evenodd'?1:0)}
 setLineDash(a){a=[...a];this._s.dash=a;if(a.length<15)cvOp(this._cv,N.dash,...a)}
 getLineDash(){return [...this._s.dash]}
 fillText(s,x,y,m){cvText(this._cv,false,String(s),x,y,m||0)}
 strokeText(s,x,y,m){cvText(this._cv,true,String(s),x,y,m||0)}
 measureText(s){const [width,up,down,l,t,r,b]=cvMeasure(this._cv,String(s));return {width,fontBoundingBoxAscent:up,fontBoundingBoxDescent:down,emHeightAscent:up,emHeightDescent:down,actualBoundingBoxLeft:-l,actualBoundingBoxRight:r,actualBoundingBoxAscent:-t,actualBoundingBoxDescent:b}}
 createLinearGradient(...a){return ramp(0,[...a,0,0])}
 createRadialGradient(...a){return ramp(1,a)}
 createConicGradient(...a){return ramp(2,[...a,0,0,0])}
 drawImage(i,...a){
  const p=source(i);if(!p)return;const [cv,w,h]=p
  if(a.length===2)a=[0,0,w,h,a[0],a[1],w,h];else if(a.length===4)a=[0,0,w,h,...a]
  cvImage(this._cv,cv,...a)
 }
 createImageData(w,h){return typeof w==='object'?new ImageData(w.width,w.height):new ImageData(w,h)}
 getImageData(x,y,w,h){return new ImageData(new Uint8ClampedArray(cvRead(this._cv,x|0,y|0,w|0,h|0)),w|0,h|0)}
 putImageData(d,x,y,dx=0,dy=0,dw=d.width,dh=d.height){cvWrite(this._cv,d.data,d.width,d.height,x|0,y|0,dx|0,dy|0,dw|0,dh|0)}
 isPointInPath(){return false}getContextAttributes(){return {alpha:true}}
}
const P=CanvasRenderingContext2D.prototype
for(const k of 'beginPath closePath moveTo lineTo quadraticCurveTo bezierCurveTo arcTo rect fillRect strokeRect clearRect'.split(' ')){const n=N[k];P[k]=function(...a){cvOp(this._cv,n,...a)}}
const prop=(k,put)=>Object.defineProperty(P,k,{get(){return this._s[k]},set(v){put.call(this,v)}})
for(const k of 'globalAlpha lineWidth miterLimit lineDashOffset shadowBlur shadowOffsetX shadowOffsetY'.split(' '))prop(k,function(v){v=+v;if(!Number.isFinite(v)||k==='lineWidth'&&v<=0||k==='globalAlpha'&&(v<0||v>1)||this._s[k]===v)return;this._s[k]=v;cvOp(this._cv,N[k],v)})
for(const k in lists)prop(k,function(v){const i=lists[k].indexOf(v);if(i<0||this._s[k]===v)return;this._s[k]=v;cvOp(this._cv,N[k],i)})
prop('imageSmoothingEnabled',function(v){this._s.imageSmoothingEnabled=!!v;cvOp(this._cv,N.imageSmoothingEnabled,v?1:0)})
prop('letterSpacing',function(v){const n=parseFloat(v)||0;this._s.letterSpacing=String(v);cvOp(this._cv,N.letterSpacing,String(v).endsWith('em')?n*(parseFloat(/[\d.]+px/.exec(this._s.font))||10):n)})
prop('filter',function(v){v=String(v);this._s.filter=v;const m=/blur\(([\d.]+)px/.exec(v);cvOp(this._cv,N.filter,m?+m[1]:0)})
for(const k of ['direction','imageSmoothingQuality','fontKerning'])prop(k,function(v){this._s[k]=v})
;['fillStyle','strokeStyle','shadowColor','font'].forEach((k,i)=>prop(k,function(v){
 if(this._s[k]===v&&typeof v==='string')return
 if(v&&v.r)cvInk(this._cv,i===1,v.r);else if(!cvStyle(this._cv,i,String(v)))return
 this._s[k]=v
}))
// The native picture behind whatever a script can draw or hand to WebGL
export function source(i){
 if(i?._ctx)return i._ctx._cv?[i._ctx._cv,i.width,i.height]:null
 const p=i?._bits||(i?.data&&i.width?i:null);if(!p||!p.data)return null
 if(!p._cv){p._cv=cvNew(p.width,p.height);cvWrite(p._cv,p.data,p.width,p.height,0,0,0,0,p.width,p.height)}
 return [p._cv,p.width,p.height]
}
G.ImageData=class{constructor(a,b,c){if(typeof a==='number'){this.width=a;this.height=b;this.data=new Uint8ClampedArray(a*b*4)}else{this.data=a;this.width=b;this.height=c??a.length/4/b}}}
G.OffscreenCanvas=class{
 constructor(w,h){this._w=w|0;this._h=h|0}
 get width(){return this._w}set width(v){this._w=v|0;this._ctx?._reset()}
 get height(){return this._h}set height(v){this._h=v|0;this._ctx?._reset()}
 getContext(t){return t==='2d'?this._ctx||=new CanvasRenderingContext2D(this):null}
 transferToImageBitmap(){const p=this._ctx.getImageData(0,0,this._w,this._h);this._ctx._reset();return new ImageBitmap(p)}
 async convertToBlob(){const p=this.getContext('2d').getImageData(0,0,this._w,this._h);return new Blob([encodePNG(new Uint8Array(p.data.buffer||p.data),this._w,this._h)],{type:'image/png'})}
 addEventListener(){}removeEventListener(){}
}
G.CanvasRenderingContext2D=G.OffscreenCanvasRenderingContext2D=CanvasRenderingContext2D;G.Path2D=Path2D
// What WebGL reads from a picture, a canvas or an ImageData
G.pixels=s=>{
 if(s._ctx&&!s._gl)return s._ctx.getImageData(0,0,s.width,s.height)
 if(s._bits)return s._bits
 if(s.data&&s.width)return s
 return {width:s.width||1,height:s.height||1,data:new Uint8Array((s.width||1)*(s.height||1)*4)}
}
// Fonts that the code loads itself, used by canvases only
G.FontFace=class{
 constructor(family,src,o={}){this.family=family;this.src=src;this.o=o;this.status='unloaded'}
 async load(){
  const b=typeof this.src==='string'?await (await fetch(/url\((['"]?)(.*?)\1\)/.exec(this.src)[2])).arrayBuffer():this.src
  const w=parseFloat(this.o.weight);uiFont(this.family.replace(/["']/g,''),/\s/.test(String(this.o.weight||'').trim())?0:w||(this.o.weight==='bold'?700:0),this.o.style==='italic',b);this.status='loaded';return this
 }
}
G.fontSet={ready:Promise.resolve(),add(){},delete(){},check:()=>true,load:async()=>[],forEach(){},[Symbol.iterator]:()=>[][Symbol.iterator]()}
G.fonts=G.fontSet
