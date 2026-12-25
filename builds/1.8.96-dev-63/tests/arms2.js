// arms2.js: the dealers and the counter (fresh mode, stepping). window.D0..D1 = which
const g=GC,A=g.arms63,m=g.brothers.me,R=[];const ok=(n,v,x)=>R.push((v?'ok   ':'FAIL ')+n+(x!==undefined?' · '+(typeof x==='string'?x:JSON.stringify(x)):''));
const step=(n,dt=1/30)=>{for(let i=0;i<n;i++)MY(dt,false)};g.renderer.setAnimationLoop(null);const C=g.combat,s=()=>C.s[g.brothers.active],He=__ev('He');
const d=A.list[0];await PF.go(d.x+Math.cos(d.h)*1.9,d.z+Math.sin(d.h)*1.9);step(3);const pos=()=>{m.x=d.x+Math.cos(d.h)*1.9;m.z=d.z+Math.sin(d.h)*1.9;m.y=g.tiles.ground(m.x,m.z)};pos();step(20);ok('can stand in front',Math.hypot(m.x-d.x,m.z-d.z)<2.6,[+(m.x-d.x).toFixed(2),+(m.z-d.z).toFixed(2)]);
const T=A.promptFor(m);ok('prompt',T?.act==='arms63',T?.text);ok('figure',!!d.a&&Math.abs(d.a.y-m.y)<.6,[d.a?.y,m.y]);
await PF.wait(1500);step(10);ok('crate',!!d.root,d.root?.children.length);
const pr=g.interiors?.promptFor?.(m)||g.prompt;A.act(T);ok('open',!!A.ui&&!!document.querySelector('#arms63'),[...document.querySelectorAll('#arms63 nav button')].map(b=>b.innerText).join());
const cl=q=>{const b=document.querySelector('#arms63 '+q);if(!b)return'no '+q;b.click();return document.querySelector('#arms63 footer')?.innerText};
m.cash=200;const c0=He(m);const k0=A.ui.S[0][1].find(k=>!A.owns(k)&&A.price(k,d)>c0);cl('[data-k="sel"][data-a="'+k0+'"]');ok('too dear: '+k0+' '+A.price(k0,d),!A.owns(k0),cl('[data-k="buy"]')+' / '+He(m));ok('still not owned',!A.owns(k0)&&He(m)===c0);
m.cash=20000;const buy=[];for(const[t,l]of A.ui.S){cl('[data-k="tab"][data-a="'+t+'"]');for(const k of l){if(A.owns(k))continue;const a=He(m),p=A.price(k,d);cl('[data-k="sel"][data-a="'+k+'"]');const msg=cl('[data-k="buy"]');buy.push(k+' '+p+(A.owns(k)&&He(m)===a-p?'':' BAD '+msg+' '+(a-He(m))))}}ok('buy every one',!buy.join().includes('BAD'),buy.join(', '));
cl('[data-k="tab"][data-a="Kit"]');ok('kit rows',true,[...document.querySelectorAll('#arms63 .kit63')].map(b=>b.innerText.replace(/\s*\n\s*/g,'/')).join(' | '));
const b9=A.bag.ammo['9mm']|0;cl('[data-k="ammo5"][data-a="9mm"]');ok('rounds',(A.bag.ammo['9mm']|0)>b9,[b9,A.bag.ammo['9mm']]);cl('[data-k="vest"]');ok('vest',m.houseVest===100);
cl('[data-k="shut"]');ok('shut',!A.ui&&!document.querySelector('#arms63'));
for(const k of A.bag.own){C.select(k);step(25);const w=g.combat.weapon?.(g.brothers.active);if(m.weapon!==k)ok('hold '+k,false,m.weapon)}ok('all owned can be held',true,A.bag.own.join());
for(const k of A.bag.own.filter(k=>__ev('CAL63')[k])){C.select(k);step(50);const w=__ev('fc')[k],c=__ev('CAL63')[k];s().mag[k]=0;A.bag.mag[k]=0;A.bag.ammo[c]=2;C.reload(g.brothers.active);step(260);const v=[s().mag[k],A.bag.ammo[c]|0];if(v[0]!==Math.min(2,w.mag)||v[1]!==2-Math.min(2,w.mag))ok('reload '+k,false,v)}ok('reload every gun with 2 rounds left',true);
g.wanted.level=1;A.act(T);ok('refuses with police',!A.ui);g.wanted.level=0;A.act(T);ok('opens again',!!A.ui);g.events.emit?.('noise',{kind:'gun',x:m.x,z:m.z});step(2);ok('shots shut it',!A.ui);A.act(T);ok('cold after shots',!A.ui);A.cold.clear();
A.act(T);PF.go&&g.teleport(d.x+9,d.z);step(4);ok('walking off shuts it',!A.ui);
const w=g.hud;ok('blips',A.blips().length===15);const ph=A.phone();ok('phone',(ph.match(/phRow/g)||[]).length===15);
return R.join('\n')
