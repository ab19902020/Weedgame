// Presentation only. Never consume a press or change the game's focus.
// A fault in the look of a screen must never stop the game behind it.
function try64(f,...a){try{return f(...a)}catch(e){console.warn('look64',f.name,e)}}
const county64 = (() => {
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e}
 const icon=path=>{
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path')
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','icon64');svg.setAttribute('aria-hidden','true')
  for(const [k,v] of Object.entries({d:path,fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linejoin':'round'}))p.setAttribute(k,v)
  svg.append(p);return svg
 }
 const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')||{matches:false}
 const active=new Set()
 function skip(){for(const finish of active)finish();active.clear()}
 function show(root,primary,rows,counts){
  if(!root)return
  root.classList.add('card64')
  if(primary)root.querySelector(primary)?.classList.add('primary64')
  if(motion.matches)return
  const anim=[],values=[]
  const enter=(el,delay,transform)=>anim.push(el.animate([{opacity:0,transform},{opacity:1,transform:'none'}],{duration:240,delay,easing:'ease-out',fill:'backwards'}))
  if(rows)Array.from(root.querySelectorAll(rows)).slice(0,12).forEach((el,i)=>enter(el,Math.min(i*32,225),'translateY(9px)'))
  for(const el of root.querySelectorAll('.stamp64'))enter(el,220,'scale(1.6) rotate(-9deg)')
  if(counts)for(const el of root.querySelectorAll(counts)){
   const node=el.firstChild
   if(node?.nodeType!==3)continue
   const s=node.data,m=s.match(/^([+£ ]*)([\d,]+)(!?| WON!)$/)
   if(m)values.push({node,s,m})
  }
  let id,step=0
  const finish=()=>{clearInterval(id);for(const a of anim)a.cancel();for(const {node,s} of values)node.data=s;active.delete(finish)}
  active.add(finish)
  id=setInterval(()=>{
   if(++step>=12||!root.isConnected||motion.matches)return finish()
   for(const {node,m} of values)node.data=m[1]+Math.round(Number(m[2].replaceAll(',',''))*(1-(1-step/12)**3)).toLocaleString('en-GB')+m[3]
  },42)
 }
 return {make,icon,show,skip}
})()
// Puts a class on root while el is in some state. Runs only when el's class or hidden changes, so it costs nothing per frame
// (the same thing with :has() in the styles took 0.1 ms of every frame).
function mirror64(el,root,cls,test){
 if(!el||!root||el.m64)return
 const f=()=>{const on=!!test(el);if(on!==root.classList.contains(cls))root.classList.toggle(cls,on)}
 el.m64=new MutationObserver(f);el.m64.observe(el,{attributes:true,attributeFilter:['class','hidden']});f()
}
function look64(P){
 new MutationObserver(changes=>{for(const c of changes)for(const el of c.addedNodes)if(el.nodeType===1)try64(report64,el)}).observe(document.body,{childList:true})
 for(const type of ['pointerdown','keydown'])window.addEventListener(type,county64.skip,true)
}

function race64(el,t){
 const race=el.closest('#race'),on=()=>!el.hidden&&!race?.hidden
 mirror64(el,document.body,'res64',on);mirror64(race,document.body,'res64',on)
 const {icon,show,make}=county64
 const head=el.querySelector('.rsHead'),result=t.result
 el.querySelector('.rsConfetti')?.remove()
 head.querySelector('.rsTrophy')?.remove()
 if(result.place<=3||result.medal)head.prepend(icon('M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2q0 7 6 7M18 5h4q0 7-6 7M12 14v6m-5 1h10'))
 const gap=el.querySelector('.me .rsGap')
 if(gap)head.append(make('span','delta64',gap.textContent))
 el.querySelector('.rsPrize em')?.classList.add('stamp64')
 show(el,'.rcAgain','.rsHead,li','.rsPrize span')
}
function drop64(el,arena){
 const name=String(arena.name).toLowerCase()
 el.style.setProperty('--art64','url(drop58/'+(['liverpool','bristol','london','manchester','berkshire'].includes(name)?name:'berkshire')+'.webp)')
 county64.show(el,'button','.plc,dl div','dd')
}
function round64(el,game){
 const pn=el.closest('.pn');mirror64(pn,el.closest('#works58'),'end64',()=>pn.classList.contains('on'))
 el.classList.toggle('bus64',game instanceof LastBus58)
 const sub=el.querySelector('p'),match=sub?.textContent.match(/^(?:You survived (\d+ rounds?)|Wave (\d+))/i)
 if(match){
  const hero=county64.make('strong','place64',match[1]||match[0])
  sub.textContent=sub.textContent.slice(match[0].length).replace(/^, /,'')
  if(sub.textContent)sub.classList.add('stamp64')
  sub.before(hero)
 }
 county64.show(el,'button','h2,dt,dd','dd')
}
function watchFight64(el){
 new MutationObserver(()=>try64(bars64,el)).observe(el,{childList:true})
 mirror64(el,el.closest('#fight28'),'end64',()=>!el.hidden&&el.classList.contains('card64'))
}
function bars64(el){
  const summary=el.querySelector('p'),match=summary?.textContent.match(/(Knockout|Decision).*?(\d+) landed.*?(\d+) received/)
  if(!match){if(!el.querySelector('.bars64'))el.classList.remove('card64');return}
  const [,title,a,b]=match,bars=county64.make('div','bars64')
  for(const n of [a,b]){
   const bar=county64.make('i','')
   bar.style.setProperty('--hits',100*n/Math.max(a,b,1)+'%');bars.append(bar)
  }
  summary.textContent=summary.textContent.slice(title.length).replace(/^[\s·]+/,'')
  summary.before(county64.make('strong','title64',title))
  summary.after(bars)
  county64.show(el,'button','strong,p,.bars64')
}
// the match report at full time, on the ticker
function full64(tk){tk.classList.add('full64');county64.show(tk.querySelector('.report26'),null,'div',null)}
function report64(el){
 const {show,icon}=county64
 if(el.id==='lastLightEnd'){
  el.querySelector('.swNew')?.classList.add('stamp64')
  show(el.firstElementChild,'button','h2,.swStats span','.swStats b')
 }else if(el.id==='shipBoard'){
  show(el,'.start,.cl','tr','td:nth-child(2)')
 }else if(el.id==='net63res'){
  show(el,'.go63','li','em')
 }else if(el.matches('.fPanel.catch')){
  el.querySelector('.cTop')?.prepend(icon('M2 5l5 4q8-7 15 3-7 10-15 3l-5 4 1-7ZM16 7q-4 5 0 10M17 11h2'))
  show(el,'button:last-child','.big,.badge')
 }
}

function phone64(phone){
 const {screen:key,body,G}=phone
 const pages=['quick84','races','outbreak','fight28','royale','bank','estate','homes','arms63','tech','angler','inbox','contacts','record64']
 body.classList.toggle('apps64',pages.includes(key));body.closest('#phone')?.classList.toggle('in64',pages.includes(key))
 if(!pages.includes(key))return
 body.dataset.page64=key
 const {make,icon}=county64
 const hero=body.querySelector('.phApp-head')||body.querySelector('section h2')
 const player=G.brothers.me
 const wins=Object.values(player.races||{}).map(r=>r?.wins).filter(Number.isFinite)
 const stats={
  outbreak:['Best wave',book28.swarmBestWave],races:['Wins',wins.length?wins.reduce((a,b)=>a+b):null],
  angler:['Fish caught',player.items?.fishing?.stats?.fish],royale:['Best place',player.royale?.best||null]
 }
 const row=stats[key]
 if(hero&&row&&Number.isFinite(row[1]))hero.append(make('small','pb64',row.join(' · ')))
 if(['contacts','inbox'].includes(key)){
  const note=body.querySelector('.phNote')
  if(note&&/^(No messages|Nobody saved)/i.test(note.textContent.trim())){
   note.classList.add('empty64')
   note.prepend(icon(key==='inbox'?'M2 5h20v14H2ZM2 6l10 8L22 6':'M8 9a4 4 0 1 1 8 0 4 4 0 1 1-8 0M4 21a8 7 0 0 1 16 0'))
  }
 }
 body.querySelector('.phGo:not(.ghost),.tour29,button[data-act=launch84],.phRow[data-act]')?.classList.add('start64')
}

// Reading the raw fields avoids fishing.kit() and royale.stats(), both of
// which initialise absent save fields. Keep zero counts but omit unset places.
function record64(game){
 const me=game.brothers.me,{make}=county64
 const root=make('div','records64')
 const head=make('div','phApp-head')
 head.append(make('b','','My record'))
 root.append(head)
 function group(title,entries){
  const rows=entries.filter(([,number])=>Number.isFinite(number))
  if(!rows.length)return
  root.append(make('h3','title64',title))
  for(const [label,value,format] of rows){
   const row=make('div','row64')
   row.append(make('span','',label),make('b','',format?format(value):value.toLocaleString('en-GB')))
   root.append(row)
  }
 }
 const courses=[...(game.racing?.venues||[]),...(game.racing?.custom||[])]
 for(const [id,r] of Object.entries(me.races||{})){
  const course=courses.find(c=>String(c.id)===id)
  group(course?.name||id,[['Best time',r?.best>0?r.best:null,Ll],['Wins',r?.wins],['Runs',r?.runs]])
 }
 group('Outbreak',[['Best wave',book28.swarmBestWave],['Best score',book28.swarmBestScore],['Most infected',book28.swarmBestKills]])
 group('Backyard Brawl',[['Wins',book28.wins],['Cups',book28.cups]])
 group('Night Bus · rounds',Object.entries(lastbus58best()||{}).map(([city,n])=>[city[0]?.toUpperCase()+city.slice(1),n]))
 const works=works58best()
 group('The Works',[['Best wave',works?.wave],['Wins',works?.wins],['Best time',works?.best>0?works.best:null,Ll]])
 const r=me.royale
 group('Drop Zone',[['Played',r?.played],['Wins',r?.wins],['Eliminated',r?.kills],['Best place',r?.best>0?r.best:null]])
 group('County Cup',[['Cups',book28.cupWins34]])
 const s=book28.season84
 if(Array.isArray(s?.results)&&leagues84[s.div]?.[s.club]){
  const rows=table84(s).rows,place=rows.findIndex(a=>a.i===s.club)
  group(leagues84[s.div][s.club][1],[['Matches',s.results.length],['Goals',s.goals],['Position',place>=0&&s.results.length?place+1:null],['Points',rows[place]?.pts]])
 }
 group('Angler · personal bests',Object.entries(me.items?.fishing?.pb||{}).map(([fish,lb])=>[n6[fish]?.name||fish,lb,bH]))
 if(root.children.length===1)root.append(make('p','empty64','No records yet.'))
 return root.outerHTML
}
