/* ---- letting go (dev-62) ----
   The renderer keeps a record of everything it has ever drawn, and only drops it when the material goes. Streets share their
   materials, so every house, road and car that was ever on screen stayed in memory: about 140 MB for each race or trip across the map.
   Here a few records a frame are looked at. What is no longer part of the scene and has not been drawn for a while is released;
   should it come back, the renderer simply makes a new record. */
const M62={f:0,it:null,n:0};
function sweep62(R){const O=R?._objects,S8=O?._renderObjects;if(!S8)return;const f=++M62.f;if(!M62.it)M62.it=S8.values();let k=0;
 for(let n=0;n<48;n++){const q=M62.it.next();if(q.done){M62.it=null;return}
  const o=q.value,idle=f-(o.u62||0);if(idle<240||idle<900&&o.attributes!==null)continue;
  let p=o.object;while(p.parent)p=p.parent;if(p===o.scene||p.isScene||O.bindings.get(o).initialized!==true)continue;
  o.dispose();M62.n++;if(++k>5)return}}
