// Loaded in the same module as the Drive build's WaterRace79.
const CountyTour80 = (() => {
  const key = 'county.water.tour.80', points = [25,18,15,12,10,8];
  const names = ['You','Kieran','Mikey','Tash','Deano','Chloe'];
  const types = {jetski:'Jet ski', speedboat:'Speedboat', leonida:'Leonida'};
  const colours = [0x60efbc,0xe63946,0x00b4d8,0x8ac926,0xffbe0b,0xc77dff];
  const rounds = [
    ['wr_thames_ski','Reading • River Run',1],
    ['wr_sonning_ski','Sonning • Slalom',2],
    ['wr_coral_boat','Coral Bay • Breakwater',2],
    ['wr_palmpoint_gp','Palm Point • Outbound',2,true],
    ['wr_sonning_ski','Sonning • Backwash',3,true],
    ['wr_coral_boat','Coral Bay • Sprint',1,true],
    ['wr_thames_ski','Reading • Return leg',1,true],
    ['wr_palmpoint_gp','Palm Point • Grand Final',4]
  ];
  function calendar() {
    const calendar = rounds.map(([id,name,laps,reverse],i)=>{
      const c = WATER_COURSES79[id];
      const event = {...c,id:'tour80_'+i,name,laps};
      if(reverse) {
        if(c.mode==='river') event.anchors=c.anchors.slice().reverse();
        else event.shape=c.shape.slice().reverse();
      }
      return event;
    });
    // Offshore starts beyond the tiles of each island. Land returns use the air link.
    const cities=[
      ['London',6150,-9390,1,-2824.07,-7768.43,19.77],
      ['Bristol',-16450,-5640,-1,-12229.91,-3133.37,26.03],
      ['Liverpool',-13790,-11300,-1,-10573.79,-8683.18,33.13],
      ['Manchester',2590,-15350,1,-2059.99,-13449.32,24.22]
    ];
    const templates=[calendar[1],calendar[2],calendar[4],calendar[3]];
    cities.forEach(([city,x,z,dir,rx,rz,ry],i)=>{
      const base=templates[i];
      calendar.splice(2+i*2,0,{...base,id:'tour80_'+city,name:city+' • Offshore Cup',
        start80:{x,z},return80:{x:rx,z:rz,y:ry},beach:null,
        points80:base.shape.slice(0,-1).map(([a,b],k)=>({x:x+dir*(a+35*i),z:z+b*(1-i*.06)+(k%2)*28,y:12}))});
    });
    return calendar;
  }
  function fresh(year=1,garage={jetski:[0],speedboat:[0],leonida:[0]},cups=0) {
    return {year,cups,garage,results:[],pending:null};
  }
  function standings(s){
    const rows=names.map((name,id)=>({name,id,pts:0,places:[0,0,0,0,0,0]}));
    for(const result of s.results)result.order.forEach((id,i)=>{
      rows[id].pts+=result.dnf&&id===0?0:points[i];
      rows[id].places[i]++;
    });
    return rows.sort((a,b)=>{
      if(a.pts!==b.pts)return b.pts-a.pts;
      for(let i=0;i<6;i++)if(a.places[i]!==b.places[i])return b.places[i]-a.places[i];
      for(let i=s.results.length-1;i>=0;i--){
        const order=s.results[i].order;
        if(a.id!==b.id)return order.indexOf(a.id)-order.indexOf(b.id);
      }
      return a.id-b.id;
    });
  }
  function record(s,order,dnf=false) {
    const p=s.pending;
    if(!p||p.index!==s.results.length)return false;
    if(order.length!==6||!names.every((_,i)=>order.includes(i)))throw Error('Invalid grid');
    const fleet=s.garage[p.kind];
    if(p.bet){
      if(!dnf&&order.indexOf(0)<order.indexOf(p.rival))fleet.push(p.rival);
      else fleet.splice(fleet.indexOf(p.title),1);
    }else if(!dnf&&order[0]===0&&!fleet.length)fleet.push(0);
    s.results.push({order,dnf});
    s.pending=null;
    return true;
  }
  function install(R){
    const events=calendar();
    events.forEach(c=>WATER_COURSES79[c.id]=c);
    const read=()=>JSON.parse(localStorage.getItem(key)||'null')||fresh();
    const write=s=>localStorage.setItem(key,JSON.stringify(s));
    const fee=i=>200+50*i;
    const field=[1,2,3,4,5];
    function settle(r,dnf){
      const s=read();
      if(!s.pending)return '';
      const {bet,rival,kind}=s.pending;
      const order=dnf?[...field,0]:r.racers.slice().sort((a,b)=>a.pos-b.pos).map(a=>a.idx);
      if(!record(s,order,dnf))return '';
      const table=standings(s), rank=table.findIndex(a=>a.id===0)+1;
      const last=s.results.length===events.length;
      if(last&&rank===1)s.cups++;
      write(s);
      return (dnf?'DNF': '+'+points[order.indexOf(0)]+' pts')+' · '+table[rank-1].pts+
        ' total · '+(last?'Final':'Season')+' #'+rank+
        (bet?' · '+(order.indexOf(0)<order.indexOf(rival)?'Won ':'Lost ')+types[kind]:'')+
        (last?' · Champion: '+table[0].name:'');
    }
    function open(r) {
      if(r.active)return false;
      let s;
      try {
        s=read();
        if(s.pending)settle(r,true);
        s=read();write(s);
      }catch{r.G.hud?.toast?.('Season storage unavailable',3);return false}
      const i=s.results.length,c=events[i],fleet=c?s.garage[c.craft]:[];
      const rival=field.find(id=>!fleet.includes(id));
      const el=document.createElement('dialog');
      el.id='countyTour80';
      el.style.cssText='width:min(640px,88vw);max-height:80dvh;background:#101c23;color:#f4f7f6;border:1px solid #395561;border-radius:16px;padding:18px;font:15px system-ui;overflow:auto;touch-action:pan-y';
      el.innerHTML=`<style>#countyTour80::backdrop{background:#03080dc9}
      #countyTour80 button{border:0;padding:12px 16px;border-radius:9px;background:#aff75e;color:#101c23;font:bold 15px system-ui;margin:5px 5px 5px 0}
      #countyTour80 p{line-height:1.5;margin:8px 0}#countyTour80 summary{padding:10px 0;cursor:pointer;color:#8adbd2}</style>
      <button style="float:right;background:#dae5ea" data-close>Close</button>
      <small>WATER TOUR &nbsp; / &nbsp; SEASON ${s.year} &nbsp; / &nbsp; ${s.cups} CUPS</small>
      <h2>${c?c.name:standings(s)[0].name+' won the championship'}</h2>
      ${c?`<p>Round ${i+1} of ${events.length} · ${types[c.craft]} · ${c.mode==='river'?'Sprint':c.laps+' laps'} · First £${c.prize[0]}</p>
      <p>Cash £${r.G.brothers.me.cash??0} · Quitting after the start counts as a DNF.</p>
      <button data-go>Enter £${fee(i)}</button>
      ${fleet.length&&rival?`<button data-bet style="background:#ffcc77">Pink slip vs ${names[rival]}</button>`:!fleet.length?'Loan craft · Win to regain ownership.':''}
      <p data-msg></p>`:'<button data-new>Start next season</button>'}
      <p>${standings(s).map(a=>a.name+' <b>'+a.pts+'</b>').join(' &nbsp; · &nbsp; ')}</p>
      <details><summary>Calendar &amp; results</summary>${events.map((e,n)=>'<p>'+(n+1)+' &nbsp; '+e.name+' · '+(s.results[n]?(s.results[n].dnf?'DNF':'#'+(s.results[n].order.indexOf(0)+1)):types[e.craft])+'</p>').join('')}</details>
      <details><summary>Race garage &amp; rules</summary>${Object.keys(types).map(k=>'<p>'+types[k]+' · '+(s.garage[k].map(t=>t?names[t]:'Factory').join(', ')||'Loan only')+'</p>').join('')}
      <p>Points by place 25 / 18 / 15 / 12 / 10 / 8. DNF scores zero. Ties go to most wins, then next best places and latest finish. Pink slips replace the entry fee. Beat your rival to take their livery and title. Only tour craft are at stake.</p></details>`;
      document.body.append(el);
      el.onclose=()=>el.remove();
      el.querySelector('[data-close]').onclick=()=>{el.close();el.remove()};
      if(!c)el.querySelector('[data-new]').onclick=()=>{write(fresh(s.year+1,s.garage,s.cups));el.close();el.remove();open(r)};
      else{
        const msg=el.querySelector('[data-msg]');
        const go=bet=>{
          if(!bet&&!(r.G.brothers.me.cash>=fee(i))){msg.textContent='Insufficient cash. Earn more in Quick Play.';return}
          if(!r.start(c.id))return;
          r.entry80={index:i,kind:c.craft,title:fleet.at(-1)??0,rival,bet};
          el.close();el.remove();
        };
        el.querySelector('[data-go]').onclick=()=>go(false);
        const btn=el.querySelector('[data-bet]');
        if(btn)btn.onclick=()=>{
          msg.textContent='Risk your '+(fleet.at(-1)?names[fleet.at(-1)]:'Factory')+' '+types[c.craft]+' against '+names[rival]+'. Losing or abandoning forfeits it.';
          btn.textContent='Confirm pink slip';
          btn.onclick=()=>go(true);
        };
      }
      el.showModal();return true;
    }
    const proto=R.prototype;
    proto.tour80=function(){return open(this)};
    proto.begin80=function(){
      const p=this.entry80;
      if(!p)return true;
      const m=this.G.brothers.me,cost=p.bet?0:fee(p.index);
      try{
        const s=read();
        if(s.pending||s.results.length!==p.index||!(m.cash>=cost))throw Error();
        s.pending=p;write(s);
      }catch{this.stop(true);this.G.hud?.toast?.('Entry cancelled. Check funds and storage.',3);return false}
      m.cash-=cost;
      this.live80=true;
      try{this.G.save?.now?.()}catch{this.G.hud?.toast?.("Cash save failed",3)}
      return true;
    };
    const stop=proto.stop,finish=proto.finishPlayer;
    proto.stop=function(back){
      if(this.live80){try{settle(this,true)}catch{this.G.hud?.toast?.("Season storage unavailable",3)}}
      this.entry80=null;this.live80=false;
      return stop.call(this,back);
    };
    proto.finishPlayer=function(){
      if(this.state==='finished')return;
      const sorted=this.racers.slice().sort((a,b)=>{
        if(a.finTime!=null||b.finTime!=null)return (a.finTime??Infinity)-(b.finTime??Infinity);
        return this.progressOf(b)-this.progressOf(a);
      });
      sorted.forEach((r,i)=>r.pos=i+1);
      let summary="";
      if(this.live80){try{summary=settle(this,false)}catch{summary="Storage error. Result unsaved."}}
      this.live80=false;
      finish.call(this);
      if(summary){
        const btn=this.hud.querySelector('[data-wr="again"]');
        btn.textContent='Season table';
        btn.before(Object.assign(document.createElement('p'),{textContent:summary}));
        btn.onclick=e=>{e.stopPropagation();this.stop(true);open(this)};
      }
    };
  }
  return {install,calendar,standings,record,fresh,colours};
})();
