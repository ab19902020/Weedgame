// can the D-pad get to every button of every window? walks the whole net from the first button
const g=GC,c=g.controller,W=ms=>new Promise(r=>setTimeout(r,ms)),OUTK={};
const net=(e)=>{const h=[...e.querySelectorAll("button,select,input,[tabindex]")].filter(A=>A.offsetWidth&&!A.disabled);if(!h.length)return'none';const seen=new Set([h[0]]),q=[h[0]];while(q.length){const d=q.pop();for(const p of[[0,-1],[0,1],[-1,0],[1,0]]){const n=c.nearest(d,h,p);if(n&&!seen.has(n)){seen.add(n);q.push(n)}}}const miss=h.filter(b=>!seen.has(b));return h.length+(miss.length?' MISSING '+miss.map(b=>(b.textContent.trim()||b.getAttribute('aria-label')||b.className||b.type).slice(0,22)).slice(0,8).join(' / '):' ok')};
const T=async(n,open,shut)=>{try{await open();await W(250);const p=c.panel();OUTK[n]=p?net(p)+' ['+(p.id||p.className)+']':'no panel';await shut?.();await W(120)}catch(e){OUTK[n]='ERR '+e.message.slice(0,90)}};
const M=g.hud.menu;await T('menu',()=>M.open());for(const b of[...M.el.querySelectorAll('button[data-go]')].map(b=>b.dataset.go))await T('menu '+b,()=>{g.hud.el('map').hidden||g.hud.toggleMap(false);M.el.hidden&&M.open();M.el.querySelector('button[data-go="'+b+'"]').click()});if(!M.el.hidden)M.close();
g.hud.el('map').hidden||g.hud.toggleMap(false);
for(const s of Object.getOwnPropertyNames(Object.getPrototypeOf(g.phone)).filter(k=>/^s_/.test(k)&&!/kerb/.test(k)).map(k=>k.slice(2)))await T('phone '+s,()=>{g.phone.open||g.phone.toggle(true);g.phone.go(s)});g.phone.open&&g.phone.toggle(false);
await T('tech',()=>g.techzone?.open?.()??g.tech?.open?.(),()=>c.panel()?.querySelector('[data-close]')?.click());
await T('air',()=>g.flight.openShop(),()=>g.flight.closeShop());
await T('online',()=>g.net63.ui.open(),()=>g.net63.ui.shut());
await T('quick',()=>g.net63.ui.quick(true),()=>g.net63.ui.quick(false));
await T('list',()=>__ev('pad89').sheet(g.controller),()=>__ev('pad89').top?.shut());
await T('controller',()=>__ev('pad89').page(),()=>__ev('pad89').top?.shut());
return OUTK;
