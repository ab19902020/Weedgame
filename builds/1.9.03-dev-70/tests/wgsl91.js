const g=GC;let o=null;g.scene.traverse(x=>{if(x.name===NM&&!o&&x.visible)o=x});const s=await g.renderer.debug.getShaderAsync(g.scene,g.camera,o);return s.fragmentShader
