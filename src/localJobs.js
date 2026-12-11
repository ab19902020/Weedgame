import { cash } from './food.js';
import { distanceLabel } from './navigation.js';

const work = {
  supper: ['Supper rush', 120, 'Collect a hot order on foot, then deliver it to a house. £60 extra within three minutes of collection.', ['Food','Houses'], ['Collect the order','Hand over supper']],
  vinyl: ['The missing records', 220, 'The DJ left his records behind. Pick up the cases, collect the cables and meet him outside the pub.', ['Houses','Shops','Pubs'], ['Pick up vinyl','Collect cables','Meet the DJ']],
  courier: ['Last train home', 170, 'Return a lost bag from a pub to the station. Make both handovers on foot.', ['Pubs','Stations'], ['Collect the bag','Return the bag']],
  survey: ['Above the rooftops', 280, 'Fly your drone 12–60 m above two sites. Hover steadily within 35 m for three seconds each.', ['Shops','Food'], ['Survey the roof','Check the aerial']],
  wildlife: ['County field notes', 190, 'On foot, keep three different animal species near the centre of the screen for one second each. Get within 25 m.'],
  fishing: ['Two on the bank', 210, 'Land two fish on your own tackle. Use Angler on the phone to find a lake.'],
  smooth: ['The chauffeur trial', 160, 'Drive a car for 1 km at 15–45 mph. Stay smooth. Speeding or hard braking costs 50 m.']
};
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export class LocalJobs {
  constructor(G){
    this.G=G;
    this.hud=document.createElement('div');
    this.hud.id='countyObjective';
    this.hud.hidden=true;
    (document.getElementById('hud')||document.body).append(this.hud);
  }
  get book(){return this.G.brothers.me.localJobs ||= {done:{},earned:0};}
  get job(){return this.book.active;}
  busy(){
    const G=this.G;
    return G.royale?.active || G.shipment?.active || G.racing?.race || G.episodes?.hold || G._needGround || G.heist?.active;
  }
  screen(){
    const b=this.book,j=b.active;
    let html='<div class="phApp-head"><b>Local Jobs</b><span>'+Object.values(b.done).reduce((a,n)=>a+n,0)+' finished · £'+b.earned+' earned</span></div>';
    if(j){
      const [title,,desc]=work[j.id];
      return html+'<div class="phQuote"><small>IN PROGRESS</small><strong>'+title+'</strong><p class="phLine">'+desc+'</p><p class="phLine">'+esc(this.hint(j))+'</p>'+
        (j.stops.length?'<button class="phGo" data-act="localRoute">Show route</button>':'')+
        '<button class="phRow" data-act="localCancel">Leave job</button></div>';
    }
    return html+Object.entries(work).map(([id,[name,pay,desc]])=>
      '<button class="localOffer" data-act="localStart" data-arg="'+id+'"><b>'+name+'<em>£'+pay+'</em></b><span>'+desc+'</span><small>'+(b.done[id]?'Completed ×'+b.done[id]+' · Play again':'Take job  →')+'</small></button>').join('');
  }
  start(id){
    if(this.job || !work[id])return;
    const G=this.G;
    if(this.busy())return G.hud.toast('Return to free roam first');
    if(id==='survey'&&!G.drone?.kit?.(G.brothers.me))return G.hud.toast('Get a drone at TechZone first');
    const stops=[];
    for(const category of work[id][3]||[]){
      const list=G.taxis.destinations(category).filter(p=>stops.every(q=>dist(p,q)>80));
      if(!list.length)return G.hud.toast('No suitable stops nearby. Try another area.');
      const p=list[(this.book.done[id]||0)%Math.min(4,list.length)];
      stops.push({x:p.x,z:p.z,name:p.name||category});
    }
    this.book.active={id,stops,index:0,elapsed:0,seen:[],metres:0};
    this.lastFish=G.fishing?.caught;
    this.previous=null;this.hold=0;this.subject=null;
    G.phone.toggle(false);this.route(); G.save.dirty=true;
    G.hud.toast(work[id][0]+' · '+this.hint(this.job),4);
  }
  route(){
    const j=this.job,p=j?.stops[j.index];
    if(p)this.G.hud.nav.set({...p,localJob:j.id});
  }
  finish(paid){
    const G=this.G,b=this.book,j=b.active;
    if(!j)return;
    if(G.hud.nav.pin?.localJob===j.id)G.hud.nav.set(null);
    delete b.active; this.hud.hidden=true;
    if(paid){
      const [title,pay]=work[j.id], tip=j.id==='supper'&&j.elapsed<=180?60:0;
      const me=G.brothers.me;
      me.cash=Math.round((cash(me)+pay+tip)*100)/100;
      b.done[j.id]=(b.done[j.id]||0)+1;b.earned+=pay+tip;
      G.hud.banner(title+' · +£'+(pay+tip)+(tip?' including tip':''),'clear',4);
      G.haptics?.tick?.();
    }else G.hud.toast('Job cancelled');
    G.save.dirty=true;
  }
  hint(j){
    if(j.id==='wildlife')return j.seen.length+'/3 species · Look at an animal within 25 m';
    if(j.id==='fishing')return j.index+'/2 landed · Find a peg with Angler';
    if(j.id==='smooth')return Math.floor(j.metres)+'/1000 m · Keep 15–45 mph';
    const p=j.stops[j.index],me=this.G.brothers.me;
    const d=dist(p,j.id==='survey'&&this.G.drone.active?this.G.drone.p:me);
    const extra=j.id==='survey'?' · Hover 12–60 m high':d<20?' · Stop on foot':'';
    const tip=j.id==='supper'&&j.index&&j.elapsed<180?' · Tip '+Math.ceil(180-j.elapsed)+'s':'';
    return work[j.id][4][j.index]+' · '+p.name+' · '+distanceLabel(d)+extra+tip;
  }
  observe(dt,j){
    const G=this.G,cam=G.camera.position,me=G.brothers.me;
    let pick=null,score=.965;
    if(!me.vehicle&&!me.inside&&!G.drone.active){
      const m=G.camera.matrixWorld.elements;
      for(const a of G.wildlife.sim.list){
        if(a.gone||a.hidden||a.dead||j.seen.includes(a.key))continue;
        const x=a.x-cam.x,y=a.y+.35-cam.y,z=a.z-cam.z,d=Math.hypot(x,y,z);
        if(d>Math.min(25,a.S.draw*G.wildlife.sim.drawScale)||d<.1)continue;
        const dot=-(x*m[8]+y*m[9]+z*m[10])/d;
        if(dot>score){score=dot;pick=a;}
      }
    }
    if(this.subject!==pick){this.subject=pick;this.hold=0;}
    if(pick&&(this.hold+=dt)>=1){
      j.seen.push(pick.key);G.hud.toast('Recorded · '+pick.S.name,2);this.hold=0;
      if(j.seen.length>=3)this.finish(true);
    }
  }
  drive(dt,j){
    const B=this.G.brothers,v=B.vehicleOf(B.me),last=this.previous;
    if(!v||v.def?.wheels===2||v.def?.W<1.3){this.previous=null;return;}
    const speed=Math.abs(v.sp||0);
    if(last?.v===v && dt>0){
      const travelled=dist(last,v);
      const over=speed>20.12;
      if((over&&!last.over || last.speed-speed>dt*6 && last.speed>7) && !(j.cooldown>0)){
        j.metres=Math.max(0,j.metres-50);j.cooldown=3;
        this.G.hud.toast(over?'Too fast · −50 m':'Hard braking · −50 m');
      }
      j.cooldown=(j.cooldown||0)-dt;
      if(speed>=6.7&&!over&&travelled<=dt*25+.25)j.metres+=travelled;
      if(j.metres>=1000)this.finish(true);
    }
    this.previous={v,x:v.x,z:v.z,speed,over:speed>20.12};
  }
  update(dt){
    const G=this.G,me=G.brothers.me,j=me.localJobs?.active;
    const idle=!j||this.busy()||G.phone.open||G.estate?.care?.mode;
    this.hud.hidden=!!idle||!!G.fishing.active;
    if(idle){this.previous=null;this.hold=0;return;}
    if(j.id==='wildlife')this.observe(dt,j);
    else if(j.id==='smooth')this.drive(dt,j);
    else if(j.id==='fishing'){
      const fish=G.fishing.caught;
      if(fish&&fish!==this.lastFish&&G.fishing.state==='landed'){
        this.lastFish=fish;
        if(++j.index>=2)this.finish(true);else G.hud.toast('First fish landed · one more to go');
      }
    }else{
      const p=j.stops[j.index],D=G.drone,survey=j.id==='survey';
      if(j.index)j.elapsed+=dt;
      const ready=survey ? D.active&&dist(D.p,p)<35&&D.agl>=12&&D.agl<=60&&D.v.length()<3 :
        !me.vehicle&&!me.inside&&!D.active&&!me.swimming&&dist(me,p)<12&&Math.hypot(G.brothers.vel.x,G.brothers.vel.z)<1.15;
      this.hold=ready?this.hold+dt:0;
      if(this.hold>=(survey?3:1.5)){
        this.hold=0;
        if(++j.index>=j.stops.length)this.finish(true);
        else{this.route();G.hud.toast(this.hint(j),4);G.save.dirty=true;}
      }
    }
    if(!this.job)return;
    if((this.refresh=(this.refresh||0)-dt)<=0){
      this.refresh=.2;
      const pct=Math.min(100,Math.floor(this.hold*100/(j.id==='survey'?3:j.id==='wildlife'?1:1.5)));
      const line=work[j.id][0]+(pct?' · '+pct+'%':'')+'\n'+this.hint(j);
      if(this.hud.textContent!==line)this.hud.textContent=line;
    }
  }
}
