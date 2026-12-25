// stale: every object below a resting group must stand where a full recalculation would put it
const M=__ev('zt');const bad={};let n=0;const w=(o,pm,rest)=>{const loc=o.matrixAutoUpdate?new M().compose(o.position,o.quaternion,o.scale):o.matrix;const m=new M().multiplyMatrices(pm,loc);n++;
if(rest||1){const a=m.elements,b=o.matrixWorld.elements;let d=0;for(let i=0;i<16;i++)d=Math.max(d,Math.abs(a[i]-b[i]));let v=true;for(let p=o;p;p=p.parent)if(!p.visible){v=false;break}if(d>.002&&v){let p=o;while(p.parent&&p.parent!==GC.scene)p=p.parent;const k=(o.name||o.type)+'<'+(o.parent?.name||o.parent?.type)+' in '+(p.name||p.type)+'#'+p.id+' z'+p.z62+' d'+d.toFixed(3);bad[k]=(bad[k]||0)+1}}
for(const c of o.children)w(c,m,rest||c.z62===2)};
w(GC.scene,new M(),false);return n+' objects, stale and visible: '+JSON.stringify(bad)
