// arms3.js: mini games in fresh mode hand out their own guns and give yours back
const g=GC,A=g.arms63,m=g.brothers.me,R=[];const ok=(n,v,x)=>R.push((v?'ok   ':'FAIL ')+n+(x!==undefined?' · '+(typeof x==='string'?x:JSON.stringify(x)):''));const step=(n)=>{for(let i=0;i<n;i++)MY(1/30,false)};g.renderer.setAnimationLoop(null);const C=g.combat,s=()=>C.s[g.brothers.active];
A.shut();g.wanted.level=0;A.bag.own=['knife','pistol'];A.bag.ammo={'9mm':20};s().mag.pistol=7;A.bag.mag={pistol:7};C.select('pistol');step(12);
const before=JSON.stringify([A.bag,m.cash]);g.outbreak.act('swarm');for(let i=0;i<40&&!g.outbreak.active;i++){step(5);await PF.wait(100)}step(60);
ok('swarm runs, limits off',g.outbreak.active&&!A.on,[g.outbreak.active,A.on]);C.select('ak');step(30);ok('ak there',m.weapon==='ak',m.weapon);const h=document.querySelector('.ammo')?.innerText;ok('endless rounds shown',/∞/.test(h||''),h);
g.outbreak.finish(false);step(5);await PF.wait(300);document.querySelector('.swExit,[data-act=leave],[data-arg=leave]')?.click();for(let i=0;i<20&&g.outbreak.active;i++){step(10);await PF.wait(100)}step(40);
ok('ended',!g.outbreak.active&&A.on,[g.outbreak.active,A.on]);ok('ak gone',m.weapon!=='ak',m.weapon);C.select('pistol');step(12);ok('own things as before',JSON.stringify([A.bag,m.cash])===before,[before,A.bag,m.cash]);ok('rounds in the gun',s().mag.pistol===7,s().mag.pistol);
A.found('ak');ok('house find',A.owns('ak')&&A.bag.ammo['762']===30,A.bag);g.save.now();const sv=JSON.parse(localStorage['greenCounty.fresh.sandbox.v1']).brothers[0].arms63;ok('saved',sv.own.includes('ak')&&sv.ammo['762']===30,sv);ok('dev save untouched',JSON.parse(localStorage['greenCounty.sandbox.v1']).brothers[0].cash===43210.5);
return R.join('\n')
