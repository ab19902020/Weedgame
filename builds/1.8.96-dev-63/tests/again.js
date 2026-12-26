const g=GC,m=g.brothers.me,O=g.outbreak,o={};RUN.off();localStorage.removeItem('greenCounty.net.at');
g.phone.toggle(true);g.phone.go('outbreak');await W8(150);g.phone.body.querySelector('[data-act=escape][data-arg=swarm]').click();
const bad=()=>g.peds.list.filter(p=>!isFinite(p.x+p.y+p.z)).length;const go=async ms=>{let n=0,b=0;const t=performance.now();while(performance.now()-t<ms){for(let i=0;i<10;i++){m.hp=100;MY(1/30,false);n++}b=Math.max(b,bad());await W8(0)}return n+' steps, bad '+b+', zombies '+g.peds.list.filter(p=>p.infected&&!p.dead).length};
o.first=await go(9000);O.finish('test');await W8(300);document.querySelector('#lastLightEnd .swAgain').click();await W8(200);o.again=[O.active,O.over,!!document.querySelector('#lastLightEnd')].join();o.second=await go(16000);
O.finish('test');document.querySelector('#lastLightEnd')?.remove();O.active=false;
const w=g.net63.ui,txt=()=>document.querySelector('#net63')?.innerText.replace(/\s+/g,' ').slice(-150);w.open('play');await W8(300);const press=()=>[...document.querySelectorAll('#net63 button')].find(b=>/go online/i.test(b.textContent)).click();press();await W8(1500);o.noAddr=txt();
localStorage.setItem('greenCounty.net.at','wss://run-the-county-online.onrender.com');press();await W8(9000);o.stored=txt();o.head=document.querySelector('#net63 header').innerText.replace(/\s+/g,' ');w.tap('off');w.shut();
g.save?.now?.();o.saved=Object.keys(localStorage).filter(k=>localStorage[k].length>400).map(k=>k+':'+localStorage[k].length);return JSON.stringify(o,null,1)
