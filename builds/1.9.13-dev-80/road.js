// County Championship uses the same venues, opponents and payout path as the free races.
const Roads80=(()=>{
 const names=['You','Vee','Luca','Farah','Max','Nia'],scores=[25,18,15,12,10,8];
 const rounds=[
  ['woodley'],['st-reading-idr','st-reading-a33'],['gp-london','sp-london-cross'],
  ['st-london-westend','st-london-docklands','st-london-embankment'],
  ['st-bristol-harbour','st-bristol-portway','st-bristol-bedminster'],['gp-bristol','sp-bristol'],
  ['gp-liverpool','sp-liverpool'],['st-liverpool-dockroad','st-liverpool-georgian'],
  ['st-manchester-northern','st-manchester-eastlands','st-manchester-mancunian'],['gp-manchester','sp-manchester'],
  ['st-bracknell','st-wokingham-road'],['island_tour']
 ];
 const blank=(year=1,fleet=['porsche911'],cups=0)=>({year,fleet,cups,results:[],pending:null});
 const key=g=>'county.road80.'+g.brothers.active;
 const save=(g,s)=>localStorage.setItem(key(g),JSON.stringify(s));
 const read=g=>JSON.parse(localStorage.getItem(key(g))||'null')||blank();
 function table(s){
   const rows=names.map((name,id)=>({name,id,pts:0,wins:0}));
   for(const r of s.results)r.order.forEach((id,i)=>{
     rows[id].pts+=id===0&&r.dnf?0:scores[i];
     if(!i)rows[id].wins++;
   });
   return rows.sort((a,b)=>b.pts-a.pts||b.wins-a.wins||
     (s.results.at(-1)?.order.indexOf(a.id)??a.id)-(s.results.at(-1)?.order.indexOf(b.id)??b.id));
 }
 function settle(s,order,dnf){
   const p=s.pending;
   if(!p||!names.every((_,i)=>order.includes(i))||order.length!==6)return '';
   let text='';
   if(p.bet){
     if(!dnf&&order.indexOf(0)<order.indexOf(1)){
       s.fleet.push(p.reward);text='Won '+p.reward;
     }else{
       const index=s.fleet.indexOf(p.model);
       if(index>=0)s.fleet.splice(index,1);
       text='Lost '+p.model;
     }
   }else if(!dnf&&order[0]===0&&!s.fleet.length)s.fleet.push('porsche911');
   if(p.season){
     s.results.push({order,dnf,id:p.id});
     const rows=table(s),rank=rows.findIndex(x=>!x.id);
     text+=(text?' · ':'')+(dnf?'DNF':'+'+scores[order.indexOf(0)]+' pts')+' · #'+(rank+1)+' overall';
     if(s.results.length===rounds.length){
       if(rank===0)s.cups++;
       text+=' · '+rows[0].name+' won the title';
     }
   }
   s.pending=null;s.last=text;return text;
 }
 const dnf=[1,2,3,4,5,0];
 function finish(R,ranked){
   const r=R.race;
   if(!r?.tour80)return;
   const s=read(R.G);
   if(!s.pending||s.pending.id!==r.V.id)return;
   const order=ranked.map(a=>a.driver80);
   for(const a of r.racers)if(!order.includes(a.driver80))order.push(a.driver80);
   const note=settle(s,order,!ranked.includes(r.me));
   save(R.G,s);r.tour80=false;r.note80=note;
   if(note)R.G.hud.toast(note,5);
 }
 function grid(R){
   const p=R.entry80,r=R.race;
   if(!p||p.id!==r.V.id||r.racers.length!==6)return;
   const s=read(R.G);
   let id=0;
   for(const a of r.racers){
     a.driver80=a.player?0:++id;
     if(!a.player){a.name=names[id];a.skill=Math.max(.75,Math.min(1.12,a.skill+(3-id)*.015));}
   }
   p.reward=r.racers.find(x=>x.driver80===1).v.model;
   s.pending=p;save(R.G,s);r.tour80=true;R.entry80=null;
   if(p.bet)R.G.hud.toast('Beat Vee for the '+p.reward+' • Your '+p.model+' is at stake',5);
 }
 function open(g){
   const R=g.racing,b=g.brothers,m=b.me,toast=t=>g.hud.toast(t,3);
   if(R.race||R.entry80||g.waterRace79?.active||g.boat.cur||g.boards.mode||m.swimming||g.wanted?.level||g.net63?.play?.kind('race')?.on?.())return toast('Finish your activity and start offline on dry land');
   if(!R.ready||R.city62!==99)return toast('Road events are loading. Try again in a moment.');
   let s;
   try{s=read(g);if(s.pending)settle(s,dnf,true);save(g,s)}catch{return toast('Road season storage unavailable')}
   const calendar=rounds.map(ids=>ids.map(id=>R.find(id)).find(Boolean));
   const i=s.results.length,c=calendar[i],owned=s.fleet.length>0,car=b.vehicleOf(m);
   const el=document.createElement('dialog');
   el.id='roadCup80';
   const fmt=v=>v?v.name+' · '+(v.type==='street'?'Open traffic':v.loop?v.laps+' laps':'Sprint'):'Route unavailable';
   const choices=R.all().filter(v=>!v.mx&&!v.kart&&!v.gp&&!v.custom&&['street','sprint','circuit'].includes(R.typeOf(v)));
   el.innerHTML=`<style>
   #roadCup80{background:#101919;color:#f2f7ee;border:1px solid #567168;width:min(650px,86vw);max-height:78dvh;overflow:auto;border-radius:14px;padding:16px;font:15px system-ui;touch-action:pan-y}
   #roadCup80::backdrop{background:#040906d9}#roadCup80 button,#roadCup80 select{font:bold 15px system-ui;border:0;background:#bdff76;color:#111e1b;border-radius:8px;padding:11px;margin:4px;max-width:94%}
   #roadCup80 select{background:#e6eee9}#roadCup80 summary{cursor:pointer;padding:9px 0;color:#b7efc9}
   #roadCup80 p{margin:8px 0}#roadCup80 h2{margin:6px 0}</style>
   <button data-x style="float:right">Close</button><small>COUNTY CHAMPIONSHIP · YEAR ${s.year} · ${s.cups} CUPS</small>
   <h2>${i===rounds.length?table(s)[0].name+' won the title':'Round '+(i+1)+' / '+rounds.length}</h2>
   <div data-last></div><p data-next></p>
   <label>Tour car <select data-car></select></label>
   <p>${car?'Current vehicle for normal races. Start on foot to race for titles.':owned?'Select a car for any round.':'Loan available. Win to regain a title.'}</p>
   ${i===rounds.length?'<button data-new>Next season</button>':c?'<button data-run>Race round</button>':''}
   <button data-slip style="background:#ffcc76">Pink slip vs Vee</button>
   <p data-confirm></p>
   <p>${table(s).map(a=>a.name+' <b>'+a.pts+'</b>').join(' · ')}</p>
   <details><summary>Calendar and points</summary><div data-list></div>
   <p>25 / 18 / 15 / 12 / 10 / 8 points. DNF scores zero. Wins then last finish break ties. Pink slips transfer tour rights. Leaving forfeits the title. Free-roam vehicles stay yours.</p></details>
   <h3>Single race</h3><select data-event></select><button data-solo>Race once</button>
   <button data-duel style="background:#ffcc76">Single pink slip</button><p>Single races leave standings unchanged. Normal street races keep your existing cash stake.</p>`;
   const q=k=>el.querySelector('[data-'+k+']');
   q('last').textContent=s.last||'';q('next').textContent=i<rounds.length?fmt(c):'';
   for(const model of owned?s.fleet:['porsche911'])q('car').add(new Option(model,model));
   choices.forEach((v,j)=>q('event').add(new Option(fmt(v),j)));
   calendar.forEach((v,j)=>{const p=document.createElement('p'),res=s.results[j];p.textContent=(j+1)+'. '+fmt(v)+(res?(res.dnf?' • DNF':' • #'+(1+res.order.indexOf(0))):'');q('list').append(p)});
   const close=()=>{el.close();el.remove()};
   q('x').onclick=close;el.onclose=()=>el.remove();
   if(q('new'))q('new').onclick=()=>{save(g,blank(s.year+1,s.fleet,s.cups));close();open(g)};
   let confirm='';
   async function enter(season,bet){
     const v=season?c:choices[+q('event').value],model=q('car').value;
     if(!v||R.race||R.entry80)return;
     if(bet){
       const tag=v.id+'|'+model+'|'+season;
       if(confirm!==tag){confirm=tag;q('confirm').textContent='Risk '+model+' against Vee on '+v.name+'. Quit or lose and you forfeit it. Tap the same pink slip again to confirm.';q('confirm').scrollIntoView({block:'nearest'});return}
     }
     close();
     if(season||bet)R.entry80={season,bet,model,id:v.id};
     try{await R.quickStart(v,model)}finally{R.entry80=null}
   }
   if(q('run'))q('run').onclick=()=>enter(true,false);
   q('slip').hidden=!c||!owned||!!car;q('duel').hidden=!owned||!!car;
   q('slip').onclick=()=>enter(true,true);q('duel').onclick=()=>enter(false,true);
   q('solo').onclick=()=>enter(false,false);
   document.body.append(el);el.showModal();
 }
 return {open,grid,finish,settle,table,blank,rounds};
})();
