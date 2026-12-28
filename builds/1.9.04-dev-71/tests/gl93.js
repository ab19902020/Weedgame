// the photo tools on a WebGL2 page: the canvas is read in the same task as the drawing
TR.frame=async(dt=1/30)=>{MY(dt,true)};
TR.pic=async(name,n=2)=>{for(let i=0;i<n;i++)MY(1/60,true);const c=GC.renderer.domElement,k=document.createElement('canvas');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0);TR.F.push([name,k.toDataURL('image/jpeg',.9)])};return 1
