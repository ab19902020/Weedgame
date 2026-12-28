// dying: the panel, again from the last gate with the same weapons, then leaving; the controller too
const f=GC.fight28,p=f.p,log=[],W=n=>Z8.wait(n),el=document.querySelector('#works58');
if(!f.open72.has(46)){f.go(1,true);f.save()}await W(30);f.have=['pistol','smg'];f.res.smg=90;f.save();log.push(['start',f.S.D.level,f.have.join()]);
f.pick.push;const e0=f.pick.length;for(const k of['shotgun','ak','carbine','sniper']){const a=f.at(46,12,0);f.put(k,p.x,p.y,p.z,{a:0});await W(12)}log.push(['picked',f.have.join(),e0,f.pick.length]);
p.max=100;p.hp=5;p.inv=0;f.hurt(50,p.x+1,p.z);await W(100);log.push(['gone',f.gone>0,f.over,el.querySelector('.pn').innerText.replace(/\n+/g,' | ')]);
window.HOLDPIC=1;return JSON.stringify(log)
