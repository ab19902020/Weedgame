function rgSettings46(root){
 const bar=document.createElement('div'),head=root.querySelector('h2'),back=root.querySelector('.menuBack');
 const groups=['Display','Driving','Controls','Audio','Saves'];
 bar.className='rgTabs';bar.setAttribute('role','group');bar.setAttribute('aria-label','Settings categories');
 let group=2;
 const records=[];
 for(const el of [...root.children]){
  if(el===head||el===back)continue;
  if(el.tagName==='H3'&&el.textContent.startsWith('Save'))group=4;
  const key=el.dataset.rg;
  let slot=key?(/^vol/.test(key)?3:/^(steering|handling|raceLine|flightModel)$/.test(key)?1:/^(buttons|sprint|rumble|aim)$/.test(key)?2:0):el.tagName==='A'?3:group;
  records.push([el,slot])
 }
 const top=document.createElement('div');top.className='rgTop';
 root.prepend(top);top.append(head,back);top.after(bar);
 const list=document.createElement('div');list.className='rgList';root.append(list);
 for(const [el] of records)list.append(el);
 const switchTo=i=>{
  for(const [el,slot] of records)el.classList.toggle('rgOff',slot!==i);
  [...bar.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  list.scrollTop=0
 };
 groups.forEach((name,i)=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>switchTo(i);
  b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();const j=(i+(e.key==='ArrowRight'?1:4))%5;switchTo(j);bar.children[j].focus()};
  bar.append(b)
 });
 switchTo(0)
}
function rgVendor46(a,type){
 const brand={pub:['pub','Free house'],burger:['grill','Burger bar'],chicken:['grill','Fried chicken'],pizza:['grill','Pizzeria'],piri:['grill','Flame grill'],mex:['grill','Taqueria'],kebab:['grill','Kebab house'],sub:['deli','Sandwich shop'],bakery:['deli','Bakehouse'],chippy:['coast','Fish & chips'],seaside:['coast','Seafood kitchen'],hotelbar:['lounge','Cocktail lounge']}[type]||['grill','Kitchen'];
 a.dataset.kind=brand[0];a.dataset.food=type;
 const h=a.querySelector('.op-head'),tag=h.querySelector('small'),title=h.querySelector('b');
 tag.textContent=brand[1].toUpperCase();
 if(title.textContent.toLowerCase()===brand[1].toLowerCase())tag.textContent='BERKSHIRE';
 const badge=document.createElement('div');badge.className='rgSeal';badge.setAttribute('aria-hidden','true');
 const marks={pub:'M5 9h16l-2 19H7ZM21 11h3q6 0 4 7q-1 4-8 4M10 13l1 11m5-11-1 11M5 9Q2 4 9 5Q13 0 17 5Q24 4 21 9',grill:'M3 14Q4 5 16 5T29 14ZM3 18h7l6 4 6-4h7M4 22q0 5 5 5h14q5 0 5-5M12 9h1m5 1h1',coast:'M3 16Q13 3 24 16L30 10V22L24 16Q13 29 3 16ZM10 15h1M5 27q3-4 7 0t7 0t7 0',deli:'M4 12h19v6q0 8-9 8h-1q-9 0-9-8ZM23 14q9-1 6 5l-6 2M9 8l1-4m5 4 1-4M3 29h24',lounge:'M3 6h26L16 19ZM16 19v9M9 28h14M9 11h14'};
 badge.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+marks[brand[0]]+'"/></svg>';h.prepend(badge)
}
