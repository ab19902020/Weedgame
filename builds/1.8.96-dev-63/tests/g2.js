const m=GC.hud.menu,o=[];const w=t=>new Promise(r=>setTimeout(r,t));const st=l=>o.push(l+': cap '+GC.phoneCap+' target '+GC._phoneTarget+' fps '+GC._fps+' calls '+JSON.stringify(GCN.calls)+' frames '+(GC.frame-f0)+' in '+((performance.now()-t0)/1000).toFixed(1)+'s ema '+(GC._ema||0).toFixed(1)+' scale '+GC.post?.scale);
m.close();await w(6000);let f0=GC.frame,t0=performance.now();await w(2500);st('default');
for(const v of ['Maximum \xB7 up to 120 FPS','Battery saver \xB7 30 FPS','Smooth \xB7 60 FPS']){m.settings.frameRate62=v;m.apply();f0=GC.frame;t0=performance.now();await w(v[0]==='M'?6000:3000);st(v)}
m.open();await w(300);const el=[...m.el.querySelectorAll('*')].filter(e=>/Frame rate|Phone cooling|heat/i.test(e.textContent)&&e.children.length<4).map(e=>e.textContent.trim().slice(0,120));m.close();
return o.join('\n')+'\nmenu: '+[...new Set(el)].join(' / ')+'\npaused '+document.hidden
