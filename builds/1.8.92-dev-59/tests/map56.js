const P=GC,e={x:EX,z:EZ,s:ES},c=document.createElement('canvas');c.width=1200;c.height=760;const g=c.getContext('2d'),h=P.hud;let ok=0;for(let i=0;i<30&&!ok;i++){ok=h.atlas.paint(g,e,1200,760,1,(a,b)=>h.ovTile(a,b),[]);await new Promise(r=>setTimeout(r,150))}
return c.toDataURL('image/jpeg',.9)
