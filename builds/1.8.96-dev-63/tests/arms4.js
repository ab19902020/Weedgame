const g=GC,A=g.arms63,m=g.brothers.me,R=[];const ok=(n,v,x)=>R.push((v?'ok   ':'FAIL ')+n+(x!==undefined?' · '+(typeof x==='string'?x:JSON.stringify(x)):''));const step=(n)=>{for(let i=0;i<n;i++)MY(1/30,false)};g.renderer.setAnimationLoop(null);const C=g.combat,s=()=>C.s[g.brothers.active];
ok('fresh after the reload',A.fresh&&A.on,[A.bag,m.cash,m.weapon]);step(10);
A.bag.own=['knife','pistol'];A.bag.ammo={'9mm':20};A.bag.mag={pistol:7};s().mag.pistol=7;C.select('pistol');step(12);
A.found('ak');ok('house find',A.owns('ak')&&A.bag.ammo['762']===30,A.bag);C.select('ak');step(80);ok('hold it',m.weapon==='ak',[m.weapon,s().mag.ak]);C.reload(g.brothers.active);step(150);ok('loads',s().mag.ak===30&&A.left('ak')===0,[s().mag.ak,A.left('ak')]);
g.save.now();const sv=JSON.parse(localStorage['greenCounty.fresh.sandbox.v1']).brothers[0].arms63;ok('saved',sv.own.includes('ak')&&sv.mag.ak===30,sv);ok('dev save untouched',JSON.parse(localStorage['greenCounty.sandbox.v1']).brothers[0].cash===43210.5);
// a fight and a police shift, both without a reload
const t0=JSON.stringify(A.bag);g.phone.act('dutyOrder','suv');step(30);await PF.wait(500);step(30);ok('police shift on',!!g.duty34,[!!g.duty34,A.on,m.weapon]);try{(g.duty34?.end||g.duty34?.stop||g.duty34?.leave||g.duty34?.finish)?.call(g.duty34)}catch(e){R.push('x '+e.message)}step(60);ok('shift over',!g.duty34&&A.on,[!!g.duty34,A.on,m.weapon]);ok('same things',JSON.stringify(A.bag)===t0,A.bag);
return R.join('\n')
