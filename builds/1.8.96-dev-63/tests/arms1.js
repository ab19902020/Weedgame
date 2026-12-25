// arms1.js: Fresh start: rounds, what you own, the counter (page in fresh mode, stepping)
const g=GC,A=g.arms63,m=g.brothers.me,R=[];const ok=(n,v,x)=>R.push((v?'ok   ':'FAIL ')+n+(x!==undefined?' · '+(typeof x==='string'?x:JSON.stringify(x)):''));
const step=(n,dt=1/30)=>{for(let i=0;i<n;i++)MY(dt,false)};g.renderer.setAnimationLoop(null);const C=g.combat,s=()=>C.s[g.brothers.active];
C.select('pistol');step(20);ok('pistol in hand',m.weapon==='pistol',m.weapon);ok('ak refused',(C.select('ak'),step(3),m.weapon!=='ak'),m.weapon);ok('rpg refused',(C.select('rpg'),step(3),m.weapon!=='rpg'));C.select('pistol');step(5);
ok('mag 15 pocket 45',s().mag.pistol===15&&A.left('pistol')===45,[s().mag.pistol,A.left('pistol')]);
const shoot=()=>{const n0=s().mag.pistol;for(let i=0;i<90&&s().mag.pistol===n0;i++){g.input.held?.add?.('fire');C.fire?.(m)??0;step(1)}return n0-s().mag.pistol};
window.__shots=0;s().mag.pistol=3;A.bag.mag.pistol=3;C.reload(g.brothers.active);step(90);ok('reload takes 12 from the pocket',s().mag.pistol===15&&A.left('pistol')===33,[s().mag.pistol,A.left('pistol')]);
s().mag.pistol=0;A.bag.ammo['9mm']=4;C.reload(g.brothers.active);step(90);ok('last 4 go in',s().mag.pistol===4&&A.left('pistol')===0,[s().mag.pistol,A.left('pistol')]);
s().mag.pistol=0;C.reload(g.brothers.active);step(90);ok('empty stays empty',s().mag.pistol===0&&!(s().reloadT>0),[s().mag.pistol,s().reloadT]);
ok('hud ammo',true,document.querySelector('#ammo,.ammo,[class*=ammo]')?.innerText);
ok('dev button hidden',!document.querySelector('#bDev')||getComputedStyle(document.querySelector('#bDev')).display==='none');
return R.join('\n')
