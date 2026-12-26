// every screen with text: [name, picture behind it, javascript that opens it, javascript that closes it]
// In the javascript: GC = the running game, ev('code') = run code inside the game's own scope (P is the game there), wait(ms).
// The numbers and names are made up; the drawing code is the game's own.
const menu=t=>`GC.hud.menu.open();await wait(200);[...document.querySelectorAll('#countyMenu button')].find(b=>b.textContent=='${t}').click()`;
const set=t=>`${menu('Settings')};await wait(250);[...document.querySelectorAll('#countyMenu button')].find(b=>b.textContent=='${t}')?.click()`;
const D=`const D=(n,tier,m,t,c)=>({name:n,tier,model:m,done:t,v:{paint:c}}),me={player:true,...D('You','','hyperw16',142.3,0x2040c0)},A=D('Aziz','Quick','orange_super',144.9,0xb01020),B=D('Mercy','Steady','porsche911',151.2,0x20a040),C=D('Dev','Rookie','bmwm3',158.8,0xd0a020);const H=GC.racing.hud;H.upd0||=H.update;H.update=()=>{};H.el.hidden=false;`;
const D0=`const H=GC.racing.hud;document.querySelector('.rcResults').hidden=true;H.el.hidden=true;H.update=H.upd0`;
const phone=(k,s)=>[`phone_${k}`,'day',`GC.phone.toggle(true);GC.phone.go('${s||k}')`,`GC.phone.toggle(false)`];
// these games have their own building and their own loop: run only that loop, without drawing (so they must stay last in the list)
const bus=(cls,arg)=>`ev('LastBus58.prototype.warm=Works58.prototype.warm=async()=>{}');GC.renderer.setAnimationLoop(null);clearInterval(window.BR);let l=performance.now();window.BR=setInterval(()=>{const n=performance.now(),d=Math.min(.05,(n-l)/1000),F=GC.fight28;l=n;if(!F)return;if(F.S&&F.ready&&!F.S.nodraw){F.S.nodraw=1;F.S.draw=()=>{}}F.frame(d)},25);ev("liveFight28=P.fight28=new ${cls}(P,'${arg}')");for(let i=0;i<1500&&!GC.fight28?.ready;i++)await wait(100);if(!GC.fight28?.ready)throw Error('did not load in time');await wait(1500)`;
module.exports=[
 // 1. end of a game
 ['race_won','race',`${D}H.results({result:{place:1,ranked:[me,A,B,C],prize:1200,newBest:true},me:{},V:{name:'Manchester: Deansgate Circuit'},best:46.2,splits:[47,46.2,49]})`,D0],
 ['race_lost','race',`${D}me.done=163.4;H.results({result:{place:4,ranked:[A,B,C,me],prize:0,best:141},me:{},V:{name:"London: Piccadilly to King's Cross"},best:46.2,splits:[]})`,D0],
 ['swarm_end','night',`const O=ev('Object.getPrototypeOf(P.outbreak)');O.finish.call({__proto__:O,over:false,swarm35:true,open59:true,G:GC,time:612,kills:41,bus27:{finish:()=>'<strong>WAVE 9 <em class="swNew">NEW BEST</em></strong><div class="swStats"><span><b>12,840</b>Score ★</span><span><b>41</b>Infected</span><span><b>12</b>Headshots</span><span><b>7x</b>Best Streak</span><span><b>2</b>Bosses</span><span><b>10:12</b>Survived</span></div><small>Best Wave: 9 · Best Kills: 41 · Best Score: 12,840</small>'}},'Overrun')`,`document.querySelector('#lastLightEnd')?.remove()`],
 ['lastlight_end','night',`const O=ev('Object.getPrototypeOf(P.outbreak)');O.finish.call({__proto__:O,over:false,G:GC,time:512,kills:63,stats74:{best:7,head:18,car:3},bus27:{finish:()=>'<strong>Two empty seats</strong><p>2 aboard</p>'}},'You made it out')`,`document.querySelector('#lastLightEnd')?.remove()`],
 ['drop_end','day',`const R=GC.royale;R.arena={name:'Manchester',x:0,z:-15000};R.buildHud?.();const q=R.drop58||Object.values(R).find(v=>v&&v.result&&v.lobby);R.hud.el.hidden=false;({__proto__:q,R:{__proto__:R,result:{won:false,place:4,teams:20,kills:6,squadKills:9},hud:R.hud,overT:9,mode:'squad',arena:R.arena,t:642,me:{lastBy:{name:'Moth'},by:'Moth'},opened:{size:7}},far58:184,crates58:1}).result()`,`const h=GC.royale.hud;h.end.hidden=true;h.el.classList.remove('over');h.el.hidden=true;GC.royale.arena=null`],
 ['ship_board','day',`const F=Object.create(GC.shipment);F.bots='Rook Kestrel Havoc Brick Jinx Sparrow Tank'.split(' ').map((m,i)=>({nm:m,team:(i+1)%2,score:1150-i*120,kills:14-i,deaths:6+i}));F.me={nm:'You',team:0,score:1320,kills:17,deaths:5};F.nameOf=c=>c.nm;F.score=[40,33];F.board(true,'VICTORY','+£500')`,`document.querySelector('#shipBoard')?.remove()`],
 ['fight_end','night',`window.F2=ev("new Fight28(P,1)");F2.ui.style.zIndex=99;F2.panel.hidden=false;F2.panel.innerHTML='<b>WIN   +£400</b><p>Knockout　 ·　 31 landed　 /　 14 received</p><p>Best chain 6　 ·　 Blocks 9　 ·　 Counters 3 · Parries 2</p><button data-i="8">Return　 ✕ / Enter</button>'`,`F2.leave()`],
 ['fish_catch','day',`GC.fishing.caught={name:'Common carp',s:'carp',weight:'14 lb 6 oz',kg:6.5,cm:71,first:false,pb:true,lakeBest:true,lakeName:'South Lake',peg:4,bait:'boilie',method:'carp'};const u=GC.fishingHud;u.upd0||=u.update;u.update=()=>{};u.el.hidden=false;u.card()`,`const u=GC.fishingHud;u.closePanel();u.el.hidden=true;u.update=u.upd0;GC.fishing.caught=null`],
 ['online_result','day',`GC.net63.ui.result({title:'Mia wins',sub:'Manchester: Deansgate Circuit, 3 laps',rows:'Mia Cal Zed Leon'.split(' ').map((n,i)=>[n,'1:0'+i+'.42 · best 0:20.1','£'+(800-i*90)])})`,`GC.net63.ui.noResult()`],
 // 2. big words and short messages
 ['nicked','night',`GC.hud.bigText('NICKED','busted')`,`document.querySelector('#bigText').hidden=true`],
 ['merked','night',`GC.hud.bigText('MERKED','wasted')`,`document.querySelector('#bigText').hidden=true`],
 ['banner_toast','day',`GC.hud.banner('BANK JOB   /   In, empty it, get away together','clear',9);GC.hud.toast('Zed cleared a case · +£1,200 each',9)`,`GC.hud.banner('','clear',.01)`],
 ['leave_question','race',`ev("f9(P,{title:'Leave the race?',body:'Your current progress in this session will be lost.'},()=>{})")`,`document.querySelector('#missionBailModal')?.remove()`],
 // 3. choosing a game
 ['ship_menu','day',`GC.shipment.openMenu()`,`document.querySelector('#shipMenu')?.remove()`],
 ['drop_lobby','day',`const q=GC.royale.drop58||Object.values(GC.royale).find(v=>v&&v.result&&v.lobby);q.lobby();await wait(3000)`,`const q=GC.royale.drop58||Object.values(GC.royale).find(v=>v&&v.result&&v.lobby);q.lb?.remove();q.lb=null;document.documentElement.classList.remove('d58on')`],
 ['stadium_menu','day',`GC.stadium.gate='players';GC.stadium.open()`,``],
 ['stadium_season','day',`[...document.querySelectorAll('button')].find(b=>b.offsetWidth&&/season/i.test(b.textContent))?.click()`,`GC.stadium.exit()`],
 ['online_games','day',`GC.net63.ui.open('games')`,`GC.net63.ui.shut()`],
 ['online_friends','day',`GC.net63.ui.open('friends')`,`GC.net63.ui.shut()`],
 // 4. menu, map, shops
 ['menu','day',`GC.hud.menu.open()`,`GC.hud.menu.close()`],
 ['settings','day',set('Display'),`GC.hud.menu.close()`],
 ['map','day',`GC.hud.toggleMap(true);await wait(1500)`,`GC.hud.toggleMap(false)`],
 ['shop_guns','night',`const a=GC.arms63;a.upd0||=a.update;a.update=()=>{};a.open(a.list[0]);await wait(1200)`,`GC.arms63.shut();GC.arms63.update=GC.arms63.upd0`],
 // 5. phone
 phone('home'),phone('quickplay','quick84'),phone('races'),phone('outbreak'),phone('brawl','fight28'),phone('dropzone','royale'),phone('bank'),phone('house','estate'),phone('homes'),phone('dealers','arms63'),phone('techzone','tech'),phone('angler'),phone('messages','inbox'),phone('contacts'),
 // 6. the zombie games in their own buildings (each loads a level first: slow)
 ['nightbus_play','bus',bus('LastBus58','reading'),``],
 ['nightbus_end','bus',`const F=GC.fight28;F.round=7;F.lost()`,`GC.fight28?.menu('leave');for(let i=0;i<40&&GC.fight28;i++)await wait(100)`],
 ['works_play','works',bus('Works58','over'),``],
 ['works_end','works',`GC.fight28.lost()`,`GC.fight28?.menu('leave');for(let i=0;i<40&&GC.fight28;i++)await wait(100)`],
];
