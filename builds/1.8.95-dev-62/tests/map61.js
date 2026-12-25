// MP.*: the atlas driven with real pointer events
window.MP={w:ms=>new Promise(r=>setTimeout(r,ms)),V:()=>GC.hud.mapView,
 ev(t,x,y,id=1){const c=document.getElementById('mapC');c.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',isPrimary:id===1,clientX:x,clientY:y,bubbles:true,button:0,buttons:t==='pointerup'?0:1}))},
 async drag(x0,y0,x1,y1){MP.ev('pointerdown',x0,y0);for(let i=1;i<=6;i++){MP.ev('pointermove',x0+(x1-x0)*i/6,y0+(y1-y0)*i/6);await MP.w(16)}await MP.w(60);MP.ev('pointerup',x1,y1);await MP.w(120)},
 async tap(x,y){MP.ev('pointerdown',x,y);await MP.w(40);MP.ev('pointerup',x,y);await MP.w(250)},
 async hold(x,y){MP.ev('pointerdown',x,y);await MP.w(800);MP.ev('pointerup',x,y);await MP.w(300)},
 card:()=>{const e=document.getElementById('mCard');return e.hidden?'no card':e.innerText.replace(/\s+/g,' ').slice(0,110)},
 async north(){const H=GC.hud;H.toggleMap(true);await MP.w(300);const o=['opened at '+MP.pos()];document.getElementById('mMe').click();await MP.w(900);o.push('locate '+MP.pos());let last=1e9,n=0;while(n<60&&Math.abs(MP.V().z-last)>1){last=MP.V().z;await MP.drag(480,110,480,340);n++}o.push(n+' drags north, ends '+MP.pos());return o.join('\n')},
 pos:()=>{const v=MP.V();return Math.round(v.x)+','+Math.round(v.z)+' scale '+v.s.toFixed(4)},
 async pick(x,z,s=.5){const u=GC.hud.atlasUI;u.glide(x,z,s);await MP.w(1300);const g=MP.pos();await MP.tap(480,216);const c=MP.card();u.select(null);await MP.hold(480,216);const p=GC.hud.nav.pin;for(let i=0;i<30&&p&&!GC.hud.nav.route;i++){GC.hud.nav.update(GC.brothers.me);await MP.w(100)}const r=GC.hud.nav.route;const out=x+','+z+' -> '+g+' | '+c+' | pin '+(p?Math.round(p.x)+','+Math.round(p.z)+' '+p.name:'none')+' | route '+(r?(r.length/1000).toFixed(1)+' km':'none');document.getElementById('mClear').click();await MP.w(100);return out}};return 1
