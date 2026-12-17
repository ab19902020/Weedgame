class Night28{constructor(r){this.run=r;this.g=r.G;this.stage=-1;this.items=[];this.found=0;this.tapes=0;this.wait=0;this.target=null}reset(){clear28(this.items);this.items=[];this.target=null}setup(p,base){const r=this.run,i=r.stage;this.reset();this.stage=i;this.got=0;const make=(a,rad,name,kind,col)=>{const pos=spot28(this.g,base,a,rad,this.items);if(pos)this.items.push({...pos,name,kind,marker:token28(this.g,pos,col,kind)})};const theta=Math.random()*6.28;const pair=[["Medicine bag","Ice pack"],["Battery","Aerial"],["Bus keys","Starter pack"]][i];if(r.long28)for(let j=0;j<2;j++)make(theta+Math.PI*j,13+6*j,pair[j],"cargo",7077836);make(theta+1.45,24,"Tape "+(i+1),"tape",16757556);make(theta-1.45,11,"Emergency bell","bell",7912703);this.need=this.items.filter(x=>x.kind==="cargo").length;if(this.need)this.g.hud.banner(["Cold chain \xB7 recover the medicine","Dead air \xB7 restore the signal","Last stop \xB7 restart the bus"][i],"clear",3)}route(){const r=this.run;this.g.hud.nav.set(this.target?{x:this.target.x,z:this.target.z,name:this.target.name}:{...r.stops[r.stage]},false)}update(dt,d){const r=this.run,g=this.g,p=g.brothers.me,i=r.stage,base=r.stops[i];if(this.stage!==i){this.note="";if(this.items.length)this.reset();if(d>43||g.tiles.ground(base.x,base.z,p.y)==null)return false;this.setup(p,{...base,y:p.y})}const foot=!p.vehicle&&!p.inside&&!p.swimming;let closest,dist=Infinity,tape;for(const a of this.items){if(a.done)continue;a.marker.root.visible=d<95;if(d>95)continue;if(r.time>=(this.tick29||0))a.marker.tick(r.time);const l=Math.hypot(p.x-a.x,p.z-a.z);if(foot&&l<2.25&&Math.abs(p.y-a.y)<2.3){a.done=true;a.marker.clear();a.marker=null;chime28(g,i);if(a.kind==="cargo"){this.got++;this.found++;p.hp=Math.min(100,p.hp+12);g.hud.toast(a.name+" recovered \xB7 "+this.got+" / "+this.need);r.rush28=r.time+7}else if(a.kind==="tape"){this.tapes++;book28["tape"+i]=1;save28();if(book28.tape0&&book28.tape1&&book28.tape2)r.bus27?.destination28?.("17    JUNE");const n=[0,1,2].filter(k=>book28["tape"+k]).length;badge28("reels",n-(book28.reels||0));g.hud.banner("Route 17 \xB7 "+reels28[i].split(" \u2014 ")[1],"clear",6)}else{r.lure28={x:a.x,z:a.z,until:r.time+9};g.hud.toast("Bell ringing \xB7 infected drawn away for 9 seconds")}}else if(a.kind==="cargo"&&l<dist){dist=l;closest=a}else if(a.kind==="tape")tape=a}if(r.time>=(this.tick29||0))this.tick29=r.time+(g.thermalGov?.cool===false?.08:.033);if(this.got<this.need){if(!this.target||this.target.done){this.target=closest||this.items.find(a=>a.kind==="cargo"&&!a.done);this.route()}this.wait-=dt;if(this.wait<=0){this.wait=.14;r.box.textContent="DEAD AIR   /   "+yj(720-r.time)+"   \xB7   "+this.got+" / "+this.need+"\n"+this.target.name+"   \xB7   "+compass28(p,this.target)+(foot?"":"   \xB7   Exit vehicle")}return true}if(this.target){this.target=null;this.route();r.refresh=0}this.note=d<52&&tape?"  \xB7  \u266B "+compass28(p,tape):"";return false}finish(win){this.reset();if(win){badge28("route");if(this.run.long28)badge28("night")}return" \xB7 "+this.tapes+"/3 tapes"+(this.run.long28?" \xB7 "+this.found+" supplies":"")+(win&&this.tapes===3?"<br>Hidden ending \xB7 June\u2019s return<br>At dawn Frank turns the empty bus around. A school choir is waiting at the old depot. There\u2019s another run to make.":"")}}class Parcels28{constructor(r){this.r=r;this.list=[];this.count=0;this.limit=r.t+95;this.start29=r.t;const p=r.G.brothers.me,a=Math.atan2(r.zone.z-p.z,r.zone.x-p.x);this.color=ledger28.filter(([k,,,m=1])=>book28[k]>=m).length>=6?13009407:16764229;for(let i=0;i<3;i++){let pos=spot28(r.G,p,a+[.9,-.6,.1][i],18+11*i,this.list);if(pos)this.list.push({...pos,marker:token28(r.G,pos,this.color,"parcel")})}if(this.list.length)r.log("Express \xB7 "+this.list.length+" parcels / 95s","")}end(){clear28(this.list);this.list=[]}tick(){const r=this.r,g=r.G,p=g.brothers.me;if(!this.list.length)return;if(!r.me.alive||r.t>this.limit||r.state!=="live"){this.end();return}for(const v of this.list){if(!v.marker)continue;if(r.t>=(this.next29||0))v.marker.tick(r.t);if(p.vehicle||p.inside||Math.abs(p.y-v.y)>2.2||Math.hypot(p.x-v.x,p.z-v.z)>2.6)continue;v.marker.clear();v.marker=null;this.count++;chime28(g,this.count-1);if(this.count===1)r.me.medkits++;else r.me.armour=Math.min(100,(r.me.armour||0)+30);if(this.count===3){badge28("drop");if(r.t-this.start29<=45){badge28("fastdrop");r.me.medkits++;r.log("Express bonus \xB7 spare med kit","")}}g.hud.toast("Express "+this.count+"/"+this.list.length+" \xB7 "+(this.count===1?"Med kit":"Armour")+" \xB7 "+Math.ceil(this.limit-r.t)+"s");r.drawLoad()}if(r.t>=(this.next29||0))this.next29=r.t+(g.thermalGov?.cool===false?.08:.033);if(this.count===this.list.length)this.end()}draw(c,X,Z10,size){if(!this.list.length)return;c.save();c.fillStyle=this.color===16764229?"#ffcd45":"#c681ff";c.strokeStyle="#131931";c.lineWidth=size*.38;for(const a of this.list)if(a.marker){c.beginPath();c.arc(X(a.x),Z10(a.z),size,0,7);c.fill();c.stroke()}c.restore()}}function dock28(s,dt){const b=s.ring28;if(!b||s.state!=="live"||b.count===3)return;if(!b.token){const[u,v]=s.grid.nearestFree(...[[-13,7],[14,-8],[0,0]][b.count]),[x,z10]=s.toWorld(u,v);b.u=u;b.v=v;b.token=token28(s.G,{x,z:z10,y:s.gy},4315903,"dock")}b.token.tick(s.t);const inside=s.me.alive&&Math.hypot(s.me.u-b.u,s.me.v-b.v)<2.55;const contested=s.bots.some(o14=>o14.alive&&o14.team!==s.me.team&&Math.hypot(o14.u-b.u,o14.v-b.v)<3);b.time=inside?contested?b.time:b.time+dt:0;b.token.root.scale.setScalar(1-Math.min(b.time/8,.26));if(b.time>=2){b.token.clear();b.token=null;b.time=0;b.count++;chime28(s.G,b.count-1);s.me.score+=75;s.banner("DOCK RUNNER   "+b.count+" / 3","+75 personal points",1.6);if(b.count===3){badge28("dock");if(s.me.deaths===0)badge28("dockclean")}}}function net29(t){if(!t.swing29)return e2t[Math.max(0,t.attempts-(t.shot?1:0))%5];const time=t.P.t||0;const pos=t.net29??=[0,0];pos[0]=Math.sin(time*(1.15+.09*Math.max(0,t.attempts-(t.shot?1:0))))*2.93;pos[1]=1.23+Math.sin(time*1.82)*.59;return pos}const shift29=[["First call","Mo","casual","mist","I thought you had all gone. The others followed the canal."],["Crossing","Jen","woman","drizzle","I heard a whistle. The runners are following it."],["Lost signal","Vic","builder","overcast","The old box is still working. Keep it lit."],["Blackout","Ada","sophia","storm","Someone in orange is calling the whole street over."],["First light","Dev","casual","clearing","That\u2019s everyone. We can take the towpath home."]];class Watch29{constructor(r){this.r=r;this.g=r.G;this.base=r.stops[0];this.wave=0;this.safe=0;this.score=0;this.rowsWorld=[];this.total=0;this.gap=0;this.last=0;this.begin()}begin(){const r=this.r,g=this.g,c=this.base,i=this.wave,p=g.brothers.me;this.clear();this.tag=false;this.home=false;this.time=0;this.late=0;this.last=r.kills;this.gap=0;this.limit=23+3*i;this.hp=p.hp;this.flawless=true;const a=i*2.4+Math.random(),spot=spot28(g,c,a,16+i*2,[])||spot28(g,c,a+1,7,[])||{...c};const med=spot28(g,c,a+Math.PI,12,[spot]);this.cache=med?{...med,token:token28(g,med,6881174,"pack")}:null;this.flag=token28(g,spot,16760388,"dock");this.zone??=token28(g,c,6746111,"dock");this.g.world.setHour([19,20,22,4,6][i]);g.world.force(shift29[i][3]);this.person={...spot,id:"watch-"+i,rig:shift29[i][2],story:true,t:0,phase:0,gaitPhase:0,visible:true,heading:0,speed:0,speedNow:0,pose:"idle",alpha:1,look:{skin:i%2?10839621:14988169,top:[2653859,14456150,15311404,12535890,2529907][i],legs:1188148,shoe:1,h:1}};this.rowsWorld[0]=this.person;this.route();g.hud.banner("WATCH   0"+(i+1)+"   /   "+shift29[i][0]+" \xB7 Find "+shift29[i][1],"clear",2.4);r.next=r.time+1.8;r.immune=2.3;r.rush28=0;r.refresh=0}clear(){this.flag?.clear();this.cache?.token?.clear();this.flag=null;this.cache=null;this.rowsWorld.length=0}route(){this.g.hud.nav.set({...this.tag?this.base:this.person,name:this.tag?"Blue refuge":shift29[this.wave][1]},false)}update(dt){const r=this.r,g=this.g,c=this.base,p=g.brothers.me,o14=this.person,d=SA(p,c),i=this.wave,foot=!p.inside&&!p.vehicle&&!p.swimming;this.total+=dt;this.zone.tick(r.time);this.flag?.tick(r.time);this.cache?.token.tick(r.time);if(p.hp<this.hp)this.flawless=false;this.hp=p.hp;if(this.gap>0){this.gap-=dt;if(this.gap<=0){this.wave++;this.begin()}return}if(d>48||!foot)this.late+=dt;else this.late=0;if(this.late>10)return r.finish("Left the watch");if(this.cache&&foot&&SA(p,this.cache)<2.2&&Math.abs(p.y-this.cache.y)<2.5){this.cache.token.clear();this.cache=null;if(this.tag&&!this.home){this.kit34=true;g.hud.toast("Supplies secured \xB7 escort back for +150")}else{p.hp=Math.min(100,p.hp+35);r.immune=2;chime28(g,0);g.hud.toast("Field bag \xB7 health restored \xB7 2s shield")}}if(!this.home){o14.t+=dt;if(!this.tag){o14.heading=Math.atan2(p.z-o14.z,p.x-o14.x);if(foot&&SA(p,o14)<2.8&&Math.abs(p.y-o14.y)<2.4){this.tag=true;this.flag.clear();this.flag=null;this.route();chime28(g,1);g.hud.toast(shift29[i][1]+" \xB7 Stay within 7 m and lead me to blue",3)}}if(this.tag){const len=SA(c,o14),moving=SA(p,o14)<7&&foot,step=Math.min(len,dt*2.48);if(len<2.7&&d<4&&foot){this.home=true;this.rowsWorld.length=0;this.safe++;this.score+=200;if(this.kit34){this.kit34=false;this.score+=150;this.supplies34=(this.supplies34||0)+1;r.immune=5;p.hp=Math.min(100,p.hp+20)}chime28(g,2);g.hud.toast(shift29[i][1]+" \xB7 "+shift29[i][4],3.8)}else{o14.heading=Math.atan2(c.z-o14.z,c.x-o14.x);const v=moving&&len>2.2?2.48:0;o14.pose=v?"walk":"idle";o14.speed=o14.gaitSpeed=o14.speedNow=v;o14.phase=o14.gaitPhase+=v*dt*2.6;if(v){o14.x+=(c.x-o14.x)*step/len;o14.z+=(c.z-o14.z)*step/len;o14.y=g.tiles.ground(o14.x,o14.z,o14.y)??o14.y}}}}if(this.safe>0&&foot&&d<6&&p.hp>0){this.aid34=(this.aid34||0)-dt;if(this.aid34<=0&&p.hp<80){p.hp=Math.min(80,p.hp+3+2*this.safe);this.aid34=9;g.hud.toast("Refuge crew \xB7 first aid")}if(this.safe>=2){this.guard34=(this.guard34||0)-dt;if(this.guard34<=0){const closest=g.peds.list.find(z10=>z10.infected&&!z10.dead&&SA(z10,c)<5);if(closest){closest.stun=Math.max(closest.stun||0,1.6);this.guard34=8}}}}if(foot&&d<=48)this.time+=dt;if(this.time>this.limit-8&&!this.warned){this.warned=true;r.rush28=r.time+7;g.hud.toast("Last surge \xB7 stay close to blue")}if(this.time>=this.limit&&this.home&&d<=5&&foot){this.score+=Math.min(12,r.kills-this.last)*25+(this.flawless?125:0);this.warned=false;if(this.safe===5)return r.finish("Dawn patrol",true);this.gap=4;r.next=r.time+5;r.immune=5;p.hp=Math.min(100,p.hp+20);for(const z10 of g.peds.list)if(z10.infected){z10.stun=4;z10.swipe=0}r.box.textContent="REFUGE   /   "+this.safe+" safe \xB7 "+this.score+" pts\n"+(this.flawless?"Untouched +125 \xB7 ":"")+"Catch your breath \xB7 +20 health";return}if(r.time<r.refresh)return;r.refresh=r.time+.14;const job=this.late?"Return on foot \xB7 "+Math.ceil(10-this.late)+"s":!this.tag?"Find "+shift29[i][1]+" \xB7 "+compass28(p,o14):!this.home&&SA(p,o14)>7?"Wait for "+shift29[i][1]+" \xB7 "+compass28(p,o14):!this.home?"Escort to blue \xB7 "+compass28(p,c):d>5?"Return to blue \xB7 "+compass28(p,c):"Hold the refuge";r.box.classList.toggle("danger",this.late>0||p.hp<35);r.box.textContent="WATCH  "+(i+1)+"/5   \xB7   "+Math.max(0,Math.ceil(this.limit-this.time))+"s   \xB7   "+this.score+" pts \xB7 "+this.safe+" crew"+(this.kit34?" \xB7 Deliver kit":"")+"\n"+job+(this.cache&&(p.hp<80||this.tag&&!this.home)?"   + "+compass28(p,this.cache):"")}finish(win){this.clear();this.zone?.clear();if(win)badge28("watch");if(win&&this.score>=1700)badge28("watchGold");book28.watchBest=Math.max(this.score,book28.watchBest||0);save28();return this.safe+"/5 rescued \xB7 "+this.score+" pts<br>Best watch \xB7 "+book28.watchBest}}function variant29(run,z10){
  const i=run.swarm35?run.bus27.wave:run.watch29?run.bus27.wave:run.stage;
  if(z10.boss35){
    z10.type=2;
    z10.look.top=9180436;
    z10.look.legs=1315860;
    z10.look.cap=true;
    z10.look.h=1.32;
    z10.look.build=.92;
    z10.maxHp=z10.hp=320+i*65;
    return
  }
  if(i>=2&&run.seq%9===0){
    // Hazmat Bloater: toxic volatile infected — detonates on death!
    z10.bloater35=true;
    z10.look.top=11398434;
    z10.look.legs=2768416;
    z10.look.h=1.14;
    z10.look.build=.88;
    z10.maxHp=z10.hp=82+Math.min(70,i*8);
    return
  }
  if(i>=1&&run.seq%7===0){
    // Orange Caller / Screamer: rallies nearby horde into a frenzy sprint
    z10.caller29=true;
    z10.look.top=16737575;
    z10.look.cap=true;
    z10.maxHp=z10.hp=72+Math.min(50,i*6);
    z10.look.h=1.06;
    return
  }
  if(i>=1&&run.seq%5===0){
    // Crimson Sprinter: bursts forward aggressively
    z10.sprinter29=true;
    z10.look.top=10449114;
    z10.maxHp=z10.hp=44+Math.min(35,i*4);
    return
  }
  z10.maxHp=z10.hp
}
function alarm29(run,z10,d){
  if(!z10.caller29||z10.alarm29||z10.stun>0||d>14)return;
  z10.alarm29=true;
  if(!(run.alert29>run.time)){
    run.alert29=run.time+11;
    run.rush28=run.time+5.5;
    run.sfx("scream");
    run.G.hud.toast("Screamer alert \xB7 horde converging!",2.2)
  }
  for(const o14 of run.G.peds.list)if(!o14.dead&&o14!==z10&&SA(o14,z10)<22)o14.burst29=run.time+3.5
}
const swarmWeapons35=[
  [1,"pistol","Pistol"],
  [2,"shotgun","Pump Shotgun"],
  [3,"uzi","Uzi SMG"],
  [4,"carbine","Carbine"],
  [5,"ak","Assault Rifle"],
  [6,"sawnoff","Sawn-off Shotgun"],
  [7,"heavy","Heavy Pistol"],
  [8,"grenade","Frag Grenades"]
];
const swarmWeather35=["mist","drizzle","overcast","storm","clearing"];
const swarmHours35=[19,21,23,1,4,5.5];
class Swarm35{
  constructor(r){
    this.r=r;
    this.g=r.G;
    this.wave=1;
    this.score=0;
    this.headshots=0;
    this.bosses=0;
    this.combo=0;
    this.comboT=0;
    this.bestCombo=0;
    this.drops=[];
    this.crate=null;
    this.boss=null;
    this.overdrive=0;
    this.gap=0;
    this.rowsWorld=[];
    this.waveKills=0;
    this.waveTarget=12;
    this.spawnedInWave=0;
    this.bossSpawned=false;
    this.unlocked=new Set(["pistol"]);
    this.startWave(1)
  }
  clearDrops(){
    for(const d of this.drops)d.token?.clear();
    this.drops.length=0;
    this.crate?.token?.clear();
    this.crate=null
  }
  startWave(w){
    const r=this.r,g=this.g,p=g.brothers.me;
    this.wave=w;
    this.waveKills=0;
    this.spawnedInWave=0;
    this.waveTarget=10+w*5+Math.floor(w*w*.4);
    this.bossWave=w%3===0;
    this.bossSpawned=false;
    this.boss=null;
    this.gap=0;
    // Dynamic escalating night atmosphere
    g.world.setHour(swarmHours35[(w-1)%swarmHours35.length]);
    g.world.force(swarmWeather35[(w-1)%swarmWeather35.length]);
    // Unlock milestone weapon & drop supply crate every wave after wave 1
    const unlock=swarmWeapons35.find(x=>x[0]===w);
    if(unlock&&!this.unlocked.has(unlock[1])){
      this.unlocked.add(unlock[1]);
      if(w===1){
        if(!g.combat?.key?.(g.brothers.active))g.combat?.select?.("pistol")
      }
    }
    if(w>1)this.spawnCrate(p,unlock);
    r.sfx(this.bossWave?"boss":"wave");
    const sub=this.bossWave?"BOSS WAVE \xB7 JUGGERNAUT INCOMING":this.waveTarget+" infected closing in";
    g.hud.banner("SWARM  WAVE  "+String(w).padStart(2,"0")+"   /   "+sub,this.bossWave?"pursuit":"clear",3.2);
    r.next=r.time+1.2;
    r.rush28=w>=3?r.time+4:0;
    r.refresh=0
  }
  spawnCrate(p,unlock){
    this.crate?.token?.clear();
    this.crate=null;
    const pos=spot28(this.g,p,Math.random()*6.28,12+Math.random()*8,[])||spot28(this.g,p,Math.random()*6.28,6,[]);
    if(!pos)return;
    this.crate={
      ...pos,
      weapon:unlock?unlock[1]:null,
      weaponName:unlock?unlock[2]:"Supply Cache",
      token:token28(this.g,pos,16764229,"parcel"),
      born:this.r.time
    };
    this.g.hud.nav.set({x:pos.x,z:pos.z,name:this.crate.weaponName},false);
    this.g.hud.toast("Supply crate dropped \xB7 "+this.crate.weaponName+" ("+compass28(p,pos)+")",3.5)
  }
  maybeDrop(z10){
    if(this.drops.length>=6)return;
    const guaranteed=z10.boss35||z10.bloater35;
    if(!guaranteed&&Math.random()>.23)return;
    const p=this.g.brothers.me;
    const roll=Math.random();
    let kind,col,label;
    if(z10.boss35){kind="overdrive";col=16765248;label="2x Overdrive"}
    else if(p.hp<55&&roll<.42){kind="med";col=4915048;label="Medkit"}
    else if(this.r.armour<40&&roll<.64){kind="armour";col=5026303;label="Armour Plate"}
    else if(roll<.78){kind="overdrive";col=16765248;label="2x Overdrive"}
    else if(roll<.9){kind="shock";col=6881279;label="Shock Flare"}
    else{kind="reload";col=16754768;label="Ammo +150"}
    const pos={x:z10.x,y:z10.y,z:z10.z};
    this.drops.push({...pos,kind,label,born:this.r.time,token:token28(this.g,pos,col,"pack")})
  }
  onKill(z10,headshot){
    const r=this.r,g=this.g;
    this.waveKills++;
    if(headshot)this.headshots++;
    this.combo=this.comboT>0?this.combo+1:1;
    this.comboT=4.8;
    if(this.combo>this.bestCombo)this.bestCombo=this.combo;
    const mult=Math.min(5,1+Math.floor(this.combo/3));
    const base=z10.boss35?500:z10.bloater35?160:z10.caller29?140:z10.type===2?150:z10.sprinter29?120:100;
    const pts=Math.round(base*mult*(headshot?1.5:1));
    this.score+=pts;
    if(z10.boss35){
      this.bosses++;
      if(this.boss===z10)this.boss=null;
      r.sfx("wave");
      g.hud.banner("JUGGERNAUT DOWN   +"+pts+" PTS","clear",2.8)
    }else if(this.combo===5||this.combo===10||this.combo===15||this.combo===25){
      const titles={5:"KILLING SPREE x2",10:"RAMPAGE x4",15:"UNSTOPPABLE x5",25:"SWARM SLAYER x5"};
      r.popFeed(titles[this.combo]+" \xB7 +"+pts)
    }else if(headshot){
      r.popFeed("HEADSHOT +"+pts)
    }
    this.maybeDrop(z10);
    r.refresh=0
  }
  collectDrop(d){
    const r=this.r,g=this.g,p=g.brothers.me;
    chime28(g,d.kind==="overdrive"?2:d.kind==="shock"?1:0);
    if(d.kind==="med"){
      p.hp=Math.min(100,p.hp+35);r.immune=Math.max(r.immune,1.5);
      r.popFeed("+35 HEALTH")
    }else if(d.kind==="armour"){
      r.armour=Math.min(100,r.armour+45);
      r.popFeed("+45 ARMOUR")
    }else if(d.kind==="overdrive"){
      this.overdrive=Math.max(this.overdrive,12);
      this.refillMag();
      r.popFeed("2x DAMAGE OVERDRIVE · 12s")
    }else if(d.kind==="shock"){
      r.sfx("blast");
      let stunned=0;
      for(const z10 of g.peds.list)if(z10.infected&&!z10.dead&&SA(z10,p)<17){
        z10.stun=Math.max(z10.stun||0,4.2);z10.swipe=0;
        const a=Math.atan2(z10.z-p.z,z10.x-p.x);
        const nx=z10.x+Math.cos(a)*2.2,nz=z10.z+Math.sin(a)*2.2;
        if(g.tiles.bodyClear(nx,nz,.35)){z10.x=nx;z10.z=nz}
        stunned++
      }
      g.haptics?.rumble?.(.65,.4,220);
      r.popFeed("SHOCK FLARE · "+stunned+" STUNNED")
    }else{
      this.refillMag();
      this.score+=150;
      r.popFeed("MAG TOPPED UP · +150")
    }
  }
  refillMag(){
    const g=this.g,act=g.brothers.active,k=g.combat?.key?.(act),w=k?fc[k]:null;
    if(w&&g.combat?.s?.[act]){g.combat.s[act].mag[k]=w.mag||12;g.combat.s[act].reloadT=0}
  }
  route(){
    if(this.crate)this.g.hud.nav.set({x:this.crate.x,z:this.crate.z,name:this.crate.weaponName},false);
    else if(this.boss&&!this.boss.dead)this.g.hud.nav.set({x:this.boss.x,z:this.boss.z,name:"Juggernaut"},false);
    else this.g.hud.nav.set(null)
  }
  update(dt){
    const r=this.r,g=this.g,p=g.brothers.me;
    if(this.comboT>0){this.comboT-=dt;if(this.comboT<=0)this.combo=0}
    if(this.overdrive>0)this.overdrive=Math.max(0,this.overdrive-dt);
    // Tick & collect world drops
    for(let i=this.drops.length-1;i>=0;i--){
      const d=this.drops[i];
      d.token?.tick(r.time);
      if(r.time-d.born>28){d.token?.clear();this.drops.splice(i,1);continue}
      if(!p.inside&&SA(p,d)<2.35&&Math.abs(p.y-d.y)<2.4){
        d.token?.clear();this.drops.splice(i,1);this.collectDrop(d)
      }
    }
    // Tick & collect tactical supply crate
    if(this.crate){
      this.crate.token?.tick(r.time);
      if(!p.inside&&SA(p,this.crate)<2.6&&Math.abs(p.y-this.crate.y)<2.5){
        const cr=this.crate;
        cr.token?.clear();this.crate=null;
        chime28(g,2);
        p.hp=Math.min(100,p.hp+30);
        r.armour=Math.min(100,r.armour+35);
        this.refillMag();
        if(cr.weapon){
          g.combat?.select?.(cr.weapon);
          this.refillMag();
          g.hud.toast("Equipped "+cr.weaponName+" \xB7 +30 HP \xB7 +35 Armour",3)
        }else{
          g.hud.toast("Supply cache \xB7 +30 HP \xB7 +35 Armour \xB7 Full Mag",3)
        }
        this.route()
      }
    }
    // Wave breather countdown
    if(this.gap>0){
      this.gap-=dt;
      if(this.gap<=0){this.startWave(this.wave+1);return}
      if(r.time>=r.refresh){
        r.refresh=r.time+.15;
        this.drawHud()
      }
      return
    }
    // Spawn boss halfway through every 3rd wave
    if(this.bossWave&&!this.bossSpawned&&this.waveKills>=Math.floor(this.waveTarget*.45)){
      const b=r.spawn(p,true);
      if(b){
        this.bossSpawned=true;
        this.boss=b;
        r.sfx("boss");
        g.hud.banner("JUGGERNAUT INBOUND \xB7 BRING IT DOWN!","pursuit",3.2);
        this.route()
      }
    }
    // Check wave completion (all wave kills done AND boss dead if boss wave)
    const bossAlive=this.boss&&!this.boss.dead;
    if(this.waveKills>=this.waveTarget&&!bossAlive){
      const bonus=250+this.wave*100;
      this.score+=bonus;
      p.hp=Math.min(100,p.hp+25);
      r.armour=Math.min(100,r.armour+25);
      r.immune=3.5;
      this.gap=6.5;
      r.next=r.time+7;
      // Stagger any remaining stragglers during wave breather
      for(const z10 of g.peds.list)if(z10.infected&&!z10.dead){z10.stun=5;z10.swipe=0}
      r.sfx("wave");
      g.hud.banner("WAVE "+String(this.wave).padStart(2,"0")+" CLEARED   +"+bonus+" PTS \xB7 +25 HP & ARMOUR","clear",3.5);
      r.refresh=0;
      return
    }
    if(r.time>=r.refresh){
      r.refresh=r.time+.12;
      this.drawHud()
    }
  }
  drawHud(){
    const r=this.r,p=this.g.brothers.me,rem=Math.max(0,this.waveTarget-this.waveKills);
    const mult=Math.min(5,1+Math.floor(this.combo/3));
    const armPct=Math.round(r.armour||0);
    const bossAlive=this.boss&&!this.boss.dead;
    const bossPct=bossAlive?Math.max(0,Math.round(100*this.boss.hp/Math.max(1,this.boss.maxHp))):0;
    const topLine=this.gap>0
      ?"SWARM  \xB7  WAVE "+String(this.wave).padStart(2,"0")+" CLEARED  \xB7  NEXT IN "+Math.ceil(this.gap)+"s"
      :"SWARM  \xB7  WAVE "+String(this.wave).padStart(2,"0")+"  \xB7  "+rem+" LEFT  \xB7  "+this.score.toLocaleString()+" PTS";
    const subParts=[r.kills+" DOWN","ARM "+armPct+"%"];
    if(this.combo>=2)subParts.push("COMBO x"+mult+" ("+this.combo+")");
    if(this.overdrive>0)subParts.push("2x DMG "+Math.ceil(this.overdrive)+"s");
    if(this.crate)subParts.push("CRATE "+compass28(p,this.crate));
    else if(bossAlive)subParts.push("BOSS "+compass28(p,this.boss));
    r.box.classList.toggle("danger",p.hp<35||bossAlive);
    r.box.innerHTML='<div class="swTop">'+topLine+'</div>'
      +'<div class="swSub">'+subParts.join("  \xB7  ")+'</div>'
      +'<div class="swBars"><span class="swArm" title="Armour"><i style="width:'+armPct+'%"></i></span>'
      +(this.combo>=2?'<span class="swCmb"><i style="width:'+Math.round(100*this.comboT/4.8)+'%"></i></span>':"")+'</div>'
      +(bossAlive?'<div class="swBoss"><b>JUGGERNAUT</b><span><i style="width:'+bossPct+'%"></i></span></div>':"")
  }
  finish(){
    this.clearDrops();
    const isNewWave=this.wave>(book28.swarmBestWave||0);
    const isNewScore=this.score>(book28.swarmBestScore||0);
    book28.swarmBestWave=Math.max(this.wave,book28.swarmBestWave||0);
    book28.swarmBestKills=Math.max(this.r.kills,book28.swarmBestKills||0);
    book28.swarmBestScore=Math.max(this.score,book28.swarmBestScore||0);
    save28();
    return'<strong>WAVE '+this.wave+(isNewWave?' <em class="swNew">NEW BEST</em>':'')+'</strong>'
      +'<div class="swStats">'
      +'<span><b>'+this.score.toLocaleString()+'</b>Score'+(isNewScore?' ★':'')+'</span>'
      +'<span><b>'+this.r.kills+'</b>Infected</span>'
      +'<span><b>'+this.headshots+'</b>Headshots</span>'
      +'<span><b>'+this.bestCombo+'x</b>Best Streak</span>'
      +'<span><b>'+this.bosses+'</b>Bosses</span>'
      +'<span><b>'+yj(this.r.time)+'</b>Survived</span>'
      +'</div>'
      +'<small>Best Wave: '+book28.swarmBestWave+' \xB7 Best Kills: '+book28.swarmBestKills+' \xB7 Best Score: '+book28.swarmBestScore.toLocaleString()+'</small>'
  }
}
class LastBus{constructor(run){this.run=run;this.G=run.G;this.people=[];this.rows=[];this.queue=[];this.panel=null;this.stage=-1;this.tick=0;const e=document.createElement("section");e.id="lastBus27";e.innerHTML='<div class="line" hidden><b></b><span></span></div><article hidden><small></small><h2></h2><p></p><div></div></article>';document.body.append(e);this.el=e;this.sub=e.querySelector(".line");this.card=e.querySelector("article");this.audio=new Audio;this.audio.preload="auto";this.key=ev2=>{if(!this.panel||ev2.type!=="keydown")return;ev2.stopImmediatePropagation();ev2.preventDefault();if(ev2.repeat)return;if(ev2.code==="Digit1"||ev2.code==="Digit2")this.pick(ev2.code==="Digit2"?1:0);else if(ev2.code==="Enter"||ev2.code==="Space")this.pick(this.index);else if(["ArrowLeft","ArrowRight","KeyA","KeyD"].includes(ev2.code))this.focus(1-this.index)};window.addEventListener("keydown",this.key,true);this.say("signal")}say(id2,urgent=false){if(urgent){this.queue=[];this.audio.pause();clearTimeout(this.timer);this.now=null}this.queue.push(id2);this.next()}next(){if(this.now)return;if(!this.queue.length){this.sub.hidden=true;return}const id2=this.now=this.queue.shift(),[,who,text]=lastCast[id2],a=this.audio;this.sub.hidden=!!this.panel;this.sub.firstChild.textContent=who;this.sub.lastChild.textContent=text;a.src="audio/lastbus/"+id2+".mp3";a.volume=Math.min(1,this.G.audio?.sfxBus?.gain?.value??.92);const done=()=>{if(this.now===id2){clearTimeout(this.timer);this.now=null;this.next()}};a.onended=done;this.timer=setTimeout(done,Math.max(8400,text.length*93));a.play().catch(()=>{})}focus(i){this.index=i;this.rows.forEach((b,k)=>b.classList.toggle("chosen",i===k))}prompt(id2,opts){const[,who,words]=lastCast[id2],box=this.card;this.panel=id2;this.armed=performance.now()+350;box.hidden=false;box.children[0].textContent="LAST LIGHT    /    "+["01   THE DOSE","02   OPEN CHANNEL","03   TWO SEATS"][this.run.stage];box.children[1].textContent=who;box.children[2].textContent=words;this.rows=opts.map(([line,hint],i)=>{const b=document.createElement("button");b.innerHTML="<b>"+(i+1)+"\u3000"+line+"</b><span>"+hint+"</span>";b.onclick=()=>this.pick(i);b.onpointerenter=()=>this.focus(i);return b});box.lastChild.replaceChildren(...this.rows);this.focus(0);this.G.input.release();this.G.input.pressed.clear();document.exitPointerLock?.();this.say(id2,true)}pad(pressed){if(pressed(14)||pressed(15))this.focus(1-this.index);if(pressed(0))this.pick(this.index)}pick(index){if(!this.panel||performance.now()<this.armed)return;const scene=this.panel,r=this.run,g=this.G,p=g.brothers.me;this.panel=null;this.card.hidden=true;this.sub.hidden=true;g.input.release();g.input.pressed.clear();r.immune=2.5;r.hold=0;if(scene==="shop"){this.ahead=!index;if(index){p.hp=100;this.aid=true}this.say(index?"care":"ahead",true);r.stage=1}else if(scene==="relay"){this.broadcast=!index;this.say(index?"quiet":"open",true);r.stage=2;this.rescued=index?3:7}else{this.wait=!index;this.say(index?"leave":"wait",true);this.extra=index?3:15}this.goal=null;this.timeAt=0;r.refresh=0;r.route()}finish(win){window.removeEventListener("keydown",this.key,true);this.card.hidden=true;this.people.length=0;const count=(this.rescued||0)+(this.wait?2:0);this.say(win?this.wait?"bridge":this.broadcast?"empty":"dawn":"lost",!win);return win?count+" aboard \xB7 "+(this.wait?"The promise":this.broadcast?"Two empty seats":"Radio silence"):"The last bus"}actor(i,point,y,dt){const nia=i===0,o14=this.people[i]??={id:"lastbus-"+i,rig:nia?"woman":"casual",story:true,t:0,phase:0,visible:true,heading:0,speed:0,pose:"idle",look:{top:nia?1346179:14719016,legs:2370627,shoe:1252128,h:nia?.96:1.01,skin:nia?9590072:14066818,hair:nia?1775384:5784886}};const p=this.G.brothers.me;o14.x=point.x;o14.z=point.z;o14.y=y;o14.t+=dt;o14.visible=true;o14.heading=Math.atan2(p.z-o14.z,p.x-o14.x);o14.mouth=this.now&&lastCast[this.now][1]===(nia?"Nia":"Frank")?.25+.48*Math.abs(Math.sin(o14.t*16)):0;return o14}mark(dt,dist){const r=this.run,g=this.G,spot=r.stops[r.stage];if(!this.rowsWorld)this.rowsWorld=[];this.rowsWorld.length=0;if(dist>90)return;const y=g.tiles.ground(spot.x,spot.z,g.brothers.me.y);if(y==null)return;const actor=this.actor(r.stage===1?1:0,spot,y,dt);this.rowsWorld.push(actor);if(r.stage===2){if(!this.bus&&r.time>=(this.buildAt||0)){this.buildAt=r.time+3;this.bus=this.buildBus(spot,y)}if(this.bus)this.bus.visible=true;const p={x:spot.x+1.55,z:spot.z+.5};this.rowsWorld.push(this.actor(1,p,g.tiles.ground(p.x,p.z,y)??y,dt));if(dist<39&&!this.announced){this.announced=true;this.say("platform")}}}buildBus(p,y){const T=ae,tiles=this.G.tiles;let best,score=-1;for(let k=0;k<12;k++){const a=k*Math.PI/6,c=Math.cos(a),s=Math.sin(a),x=p.x-s*3.8,z10=p.z+c*3.8;let fine=true,level=0;for(let u of[-4.8,-2.4,0,2.4,4.8])for(let v of[-1.18,1.18]){const X=x+c*u-s*v,Z10=z10+s*u+c*v,Y=tiles.ground(X,Z10,y);if(Y==null||Math.abs(y-Y)>.72||!tiles.bodyClear(X,Z10,.35))fine=false;level+=Math.abs(y-Y)}if(fine&&1/(1+level)>score){best={x,z:z10,a};score=1/(1+level)}}if(!best)return null;const root=new T.Group;root.position.set(best.x,tiles.ground(best.x,best.z,y)??y,best.z);root.rotation.y=-best.a;const part=bj(root,new T.BoxGeometry,105),dark=1318955,glass=3164249;part(482122,0,1.03,0,10.25,1.49,2.46);part(15724257,0,2.16,0,10.2,1.53,2.4);part(868152,0,2.95,0,10.28,.14,2.5);part(14277843,-1,3.11,0,3.4,.25,1.82);for(const sign of[-1,1]){part(14988116,0,1.29,sign*1.242,10.24,.12,.025);for(let i=0;i<8;i++)part(glass,-4.4+i*1.24,2.14,sign*1.22,1.16,1.25,.06);for(const x of[-3.22,3.17]){for(const[rad,color,depth]of[[.52,1579294,1.19],[.32,6713463,1.33],[.17,dark,1.36]]){const disc=new T.Mesh(new T.CylinderGeometry(rad,rad,depth===1.19?.32:.065,16),new T.MeshStandardMaterial({color}));disc.rotation.x=Math.PI/2;disc.position.set(x,.52,sign*depth);root.add(disc)}}part(dark,4.17,1.47,sign*1.255,1.37,2.39,.05);for(let a of[3.85,4.49])part(glass,a,1.66,sign*1.29,.56,1.93,.025);part(16380350,5.155,.78,sign*.87,.07,.23,.5);part(12657684,-5.16,.8,sign*1.01,.04,.54,.19)}part(glass,5.13,1.89,0,.08,1.41,2.31);this.destination28=eD(root,book28.reels===3?"17    JUNE":"17    LAST BUS",5.19,2.66,0,2.25,.38,Math.PI/2,"#142128");eD(root,"COUNTY   /   EVACUATION",-.6,1.03,-1.26,4.9,.55,Math.PI,"#075b4a");this.G.scene.add(root);return root}update(dt,l){const r=this.run,g=this.G,p=g.brothers.me;this.mark(dt,l);if(r.night28?.update(dt,l))return;if(this.aid&&p.hp<=42){this.aid=false;p.hp=Math.min(100,p.hp+35);g.hud.toast("Nia\u2019s dressing \xB7 35 health recovered")}const onFoot=!p.vehicle&&!p.inside&&!p.swimming,near=onFoot&&l<(r.stage===2?12:6);const length=r.stage===0?1:r.stage===1?this.ahead?4:8:this.extra??(this.broadcast?16:10);let goal=r.stage===0?"Meet Nia at the shop":r.stage===1?this.ahead?"Help Frank start the relay":"Deliver the dose to Frank":this.extra?this.wait?"Cover the last two survivors":"Get aboard":"Protect the boarding area";if(near)r.hold+=dt;else r.hold=Math.max(0,r.hold-dt*.75);if(r.hold>=length){if(!r.stage)this.prompt("shop",[["Send Nia ahead","Frank starts the relay early"],["Ask for help","Restore health and carry her dressing"]]);else if(r.stage===1)this.prompt("relay",[["Broadcast the location","More passengers \xB7 longer defence"],["Stay off air","Shorter defence \xB7 fewer passengers"]]);else if(this.broadcast&&!this.extra)this.prompt("late",[["Wait for them","Hold the station another 15 seconds"],["Leave now","Board in three seconds"]]);else r.finish("Last bus out",true);return}if(r.time>=r.refresh){r.refresh=r.time+.15;r.box.classList.toggle("danger",r.immune>0);r.box.textContent="LAST BUS   /   0"+(r.stage+1)+"    "+yj(720-r.time)+"    "+r.kills+" down\n"+goal+" \xB7 "+(near?Math.ceil(length-r.hold)+"s":l<12&&!onFoot?"On foot":Math.ceil(l)+" m");if(r.night28?.note)r.box.textContent+=r.night28.note}}}var SA=(o14,t)=>Math.hypot(o14.x-t.x,o14.z-t.z),yj=o14=>Math.floor(o14/60)+":"+String(Math.floor(o14%60)).padStart(2,"0"),wj="rtc.lastLight.best",rht=["Find Nia","Meet Frank","Board the last bus"];function sOt(o14,t){let e=t,s=[];for(let[i,n]of[["Shops",320],["Petrol stations",900],["Stations",2200]]){let a=[...o14.hud.placeCategories[i](),...o14.manifest?.districts||[]].filter(l=>Number.isFinite(l.x+l.z)&&SA(l,t)>80&&s.every(c=>SA(c,l)>120));a.sort((l,c)=>Math.abs(SA(l,e)-n)-Math.abs(SA(c,e)-n));let r;for(let l of a){let c=o14.net.nearest(l.x,l.z,250,h=>o14.net.flags[h]&16&&!/motorway|trunk/.test(o14.net.classes[o14.net.cls[h]]));if(!(!c||SA(c,t)<60||s.some(h=>SA(h,c)<100))){r={x:c.x,z:c.z,name:l.title||l.name||i};break}}if(!r)return null;s.push(r),e=r}return s}function iOt(o14,t,swarm=false){
  let e=Math.min(o14._fps||30,o14.thermalGov?.pacing?.limit||60);
  if(swarm){
    const cap=e<22?12:e<35?20:30;
    return Math.min(cap,12+t*3)
  }
  return e<25?8:Math.min(e<40?14:19,10+t*5)
}
var sD=class{
  constructor(t){this.G=t,this.active=false}
  screen(){
    let t=0;
    try{t=Number(localStorage.getItem(wj))}catch{}
    const bw=book28.swarmBestWave||0,bk=book28.swarmBestKills||0,bs=book28.swarmBestScore||0;
    return'<div class="phApp-head"><b>Outbreak</b><span>'+(bw?"Best Swarm \xB7 Wave "+bw+" ("+bk+" kills)":t?"Fastest escape \xB7 "+yj(t):"Survival \xB7 Solo")+'</span></div>'
      +'<div class="lastLight"><small>BERKSHIRE &nbsp; / &nbsp; OUTBREAK</small><strong>LAST<br>LIGHT</strong><span>\u25CF &nbsp; ENDLESS SWARM &amp; EVACUATION</span></div>'
      +(this.active
        ?'<p class="phLine">'+(this.swarm35?"Endless Swarm \xB7 Wave "+this.bus27.wave+" \xB7 "+this.bus27.score.toLocaleString()+" pts":this.watch29?"Night Watch \xB7 wave "+(this.bus27.wave+1):rht[this.stage])+" \xB7 "+this.kills+' infected down</p>'
          +'<button class="phGo" data-act="escape" data-arg="route">Resume</button>'
          +'<button class="phRow" data-act="escape" data-arg="leave">End run &amp; reload save</button>'
        :'<p class="phLine"><b>Endless Swarm:</b> Hold out against relentless waves until they take you out. Fight Walkers, Runners, Brutes, Screamers, Explosive Bloaters &amp; Boss Juggernauts. Chain combos, grab supply drops &amp; unlock heavier weapons every wave.</p>'
          +'<button class="phGo swarmBtn" data-act="escape" data-arg="swarm">\u2620 Endless Swarm \xB7 Take Them On</button>'
          +(bw?'<p class="phLine">Swarm Best \xB7 Wave '+bw+' \xB7 '+bk+' kills \xB7 '+bs.toLocaleString()+' pts</p>':"")
          +'<p class="phLine"><b>Story &amp; Escort Runs:</b> Find Nia and board the last bus out of Reading, or hold Night Watch rescuing five survivors.</p>'
          +'<button class="phGo" data-act="escape" data-arg="start">Start evacuation (Last Bus)</button>'
          +'<button class="phGo" data-act="escape" data-arg="night">Dead Air \xB7 extended route</button>'
          +'<button class="phGo" data-act="escape" data-arg="watch">Night Watch \xB7 rescue five</button>'
          +'<p class="phLine">Watch best \xB7 '+(book28.watchBest||0)+' pts. Free roam saves before every run.</p>')
      +club28()
  }
  act(t){
    let e=this.G,s=e.brothers.me;
    if(this.active){
      if(t==="leave")return location.reload();
      e.phone.toggle(false),this.route();return
    }
    this.swarm35=t==="swarm";
    this.watch29=t==="watch";
    if(!this.swarm35&&!this.watch29&&t!=="start"&&t!=="night")return;
    this.long28=t==="night";
    let i=e.royale.canStart();
    if(i||e.localJobs.job||e.localJobs.busy()||s.inside||e.taxis.job||s.swimming)return e.hud.toast(i||"Finish your job and stand outside on foot");
    let n=this.swarm35||this.watch29?[{x:s.x,y:s.y,z:s.z,name:this.swarm35?"Swarm Zone":"Refuge"}]:sOt(e,s);
    if(!n)return e.hud.toast("No escape route here \xB7 try a different district");
    if(!e.save.now())return e.hud.toast("Could not save free roam");
    this.launchRun(n)
  }
  launchRun(n){
    let e=this.G,s=e.brothers.me;
    // Clean any old overlays/drops on instant replay
    document.getElementById("lastLightEnd")?.remove();
    this.box?.remove();
    this.fxEl?.remove();
    this.feedEl?.remove();
    this.bus27?.clearDrops?.();
    Object.assign(this,{
      active:true,over:false,stops:n,stage:0,time:0,hold:0,kills:0,next:0,refresh:0,seq:0,sound:0,immune:1.5,armour:this.swarm35?50:25,rush28:0,alert29:0,lure28:null
    });
    e.phone.toggle(false),e.peds.list.length=0,e.peds.hold=true,e.traffic.hold=true,
    e.world.setHour(18),e.world.force("mist"),s.hp=100;
    // Ensure player is armed when taking on zombies!
    if(!e.combat?.key?.(e.brothers.active))e.combat?.select?.("pistol");
    this.box=document.createElement("div");
    this.box.id="lastLightHud";
    if(this.swarm35)this.box.className="swarmHud";
    this.fxEl=document.createElement("div");
    this.fxEl.id="swarmFx";
    this.feedEl=document.createElement("div");
    this.feedEl.id="swarmFeed";
    const host=document.getElementById("hud")||document.body;
    host.append(this.fxEl,this.box,this.feedEl);
    this.route();
    if(this.swarm35){
      this.bus27=new Swarm35(this);
      this.night28=null;
      return
    }
    !this.watch29&&e.hud.banner("The Last Bus \xB7 Find Nia","clear",3);
    if(this.watch29){this.bus27=new Watch29(this);this.night28=null;return}
    this.bus27=new LastBus(this);
    this.night28=new Night28(this);
    if(this.long28)e.world.setHour(20)
  }
  popFeed(txt){
    if(!this.feedEl)return;
    const d=document.createElement("div");
    d.textContent=txt;
    this.feedEl.append(d);
    while(this.feedEl.children.length>4)this.feedEl.firstChild.remove();
    setTimeout(()=>d.remove(),2100)
  }
  flashHit(){
    if(!this.fxEl)return;
    this.fxEl.classList.remove("hit");
    void this.fxEl.offsetWidth;
    this.fxEl.classList.add("hit")
  }
  route(){
    if((this.swarm35||this.watch29)&&this.bus27)return this.bus27.route();
    if(this.night28?.stage===this.stage&&this.night28.target)return this.night28.route();
    this.G.hud.nav.set({...this.stops[this.stage]},false)
  }
  finish(t,e=false){
    if(this.over)return;
    if(this.over=true,e&&!this.watch29&&!this.swarm35)try{
      let i=Number(localStorage.getItem(this.long28?wj+".night":wj));
      (!i||this.time<i)&&localStorage.setItem(this.long28?wj+".night":wj,String(this.time))
    }catch{}
    this.G.phone.toggle(false);
    const report=this.bus27.finish(e)+(this.night28?.finish(e)||"");
    if(this.box)this.box.hidden=true;
    if(this.fxEl)this.fxEl.classList.remove("low","hit");
    let s=document.createElement("div");
    s.id="lastLightEnd",s.dataset.pad="menu";
    const subLine=this.swarm35?"":("<p>"+yj(this.time)+" elapsed \xB7 "+this.kills+" infected down</p>");
    const btns=this.swarm35
      ?'<div class="swEndBtns"><button class="swAgain">Fight Swarm Again</button><button class="swExit">Reload free roam</button></div>'
      :'<button class="swExit">Reload free roam</button>';
    s.innerHTML="<div><small>"+(this.swarm35?"OUTBREAK &nbsp; / &nbsp; ENDLESS SWARM":"LAST LIGHT &nbsp; / &nbsp; RUN REPORT")+"</small><h2>"+t+"</h2><div class=\"swReport\">"+report+"</div>"+subLine+btns+"</div>";
    const again=s.querySelector(".swAgain");
    if(again)again.onclick=()=>{
      const me=this.G.brothers.me;
      this.launchRun([{x:me.x,y:me.y,z:me.z,name:"Swarm Zone"}])
    };
    s.querySelector(".swExit").onclick=()=>location.reload();
    document.body.append(s)
  }
  sfx(kind){
    let e=this.G.audio,s=e?.ctx;
    if(!s||!e.sfxBus||s.state!=="running")return;
    let t0=s.currentTime;
    const tone=(type,f1,f2,dur,vol,delay=0)=>{
      let o=s.createOscillator(),g=s.createGain();
      o.type=type;o.frequency.setValueAtTime(f1,t0+delay);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t0+delay+dur);
      g.gain.setValueAtTime(1e-4,t0+delay);g.gain.linearRampToValueAtTime(vol,t0+delay+.02);g.gain.exponentialRampToValueAtTime(1e-4,t0+delay+dur);
      o.connect(g).connect(e.sfxBus);o.start(t0+delay);o.stop(t0+delay+dur+.02)
    };
    if(kind==="head")tone("triangle",1180,1720,.09,.08);
    else if(kind==="wave"){tone("sawtooth",150,220,.38,.09,0);tone("sawtooth",220,330,.46,.08,.18)}
    else if(kind==="boss"){tone("sawtooth",82,54,.95,.16,0);tone("triangle",123,78,.85,.12,.1)}
    else if(kind==="blast"){tone("sawtooth",135,34,.48,.22,0);tone("sine",90,28,.55,.2,.03)}
    else if(kind==="scream"){tone("sawtooth",480,980,.42,.08,0);tone("sine",720,1240,.38,.06,.05)}
    else if(kind==="bite"){tone("sawtooth",190,68,.18,.14,0)}
    else{
      // Varied zombie growl
      const base=76+Math.random()*42;
      tone("sawtooth",base,base*.58,.55,.09,0);
      tone("triangle",base*1.45,base*.75,.48,.07,.04)
    }
  }
  cue(t=false){this.sfx(t?"scream":"growl")}
  spawn(t,isBoss=false){
    let e=this.G;
    for(let s=0;s<8;s++){
      let i=Math.random()*6.283,n=(isBoss?22:16)+Math.random()*20,a=t.x+n*Math.cos(i),r=t.z+n*Math.sin(i);
      if(!isBoss&&n<26&&e.camInfo?.visible?.(a,t.y+1,r,1))continue;
      let l=e.tiles.ground(a,r,t.y);
      if(l==null||Math.abs(l-t.y)>5||!e.tiles.bodyClear(a,r,.45))continue;
      let c=++this.seq;
      const wScale=this.swarm35?Math.min(12,this.bus27.wave-1):0;
      let h=isBoss?2:this.rush28>this.time&&c%2?1:c%6===0?2:c%3===0?1:0;
      let d=Object.assign(e.people.constructor.randomLook(),{
        citizen:null,skin:[9741710,11907994,8557975][h],top:[5518905,3688011,6640452,6893875][c%4],legs:2631986,bag:false,cap:false,hood:false,idle:0,h:[.99,.94,1.15][h]
      });
      const hpBase=[52,39,112][h]+wScale*(h===2?12:5);
      const z10={
        id:"infected-"+c,infected:true,type:h,boss35:isBoss,look:d,x:a,y:l,z:r,heading:i+Math.PI,
        hp:hpBase,maxHp:hpBase,visible:true,alpha:1,mode:"walk",pose:"walk",phase:i,gaitPhase:i,
        t:0,cd:0,stun:0,swipe:0,fallAge:0,think:0,turn:c%2?1:-1
      };
      e.peds.list.push(z10);
      variant29(this,z10);
      return z10
    }
    return null
  }
  detonateBloater(z10){
    const e=this.G,s=e.brothers.me;
    this.sfx("blast");
    e.fireFx?.puff?.(z10.x,z10.y+1,z10.z,0,1.2,0,2.8,.15,.15,.9,0,.6);
    e.fireFx?.flame?.(0,z10.x,z10.y+.8,z10.z,0,1.5,0,2.2,.2,.2,1.1,0,.45);
    e.haptics?.rumble?.(.7,.5,240);
    // Toxic splash damages & knocks back nearby zombies in a chain reaction!
    let chain=0;
    for(const o14 of e.peds.list){
      if(!o14.infected||o14.dead||o14===z10)continue;
      const dist=SA(o14,z10);
      if(dist<7.5){
        const ang=Math.atan2(o14.z-z10.z,o14.x-z10.x);
        const dmg=Math.round(95*(1-dist/8.5));
        this.hit(o14,ang,dmg,{how:"bloater",push:2.6},"shot");
        chain++
      }
    }
    // Hurts player too if standing right next to a dying bloater!
    const pd=SA(s,z10);
    if(pd<4.2&&this.immune<=0){
      this.damagePlayer(Math.round(24*(1-pd/4.8)));
      this.popFeed("BLOATER BLAST!")
    }else if(chain>0){
      this.popFeed("TOXIC CHAIN \xB7 "+chain+" HIT!")
    }
  }
  damagePlayer(rawDmg){
    const e=this.G,s=e.brothers.me;
    let dmg=rawDmg;
    if(this.armour>0){
      const absorbed=Math.min(this.armour,Math.ceil(dmg*.65));
      this.armour=Math.max(0,this.armour-absorbed);
      dmg-=absorbed
    }
    s.hp=Math.max(0,s.hp-dmg);
    this.immune=.62;
    this.sfx("bite");
    this.flashHit();
    e.haptics?.rumble?.(.55,.35,140)
  }
  hit(t,e,s,meta={},kind="shot"){
    if(t.dead||this.over)return;
    const headshot=meta?.zone==="head";
    const mult=(headshot?1.75:1)*(this.swarm35&&this.bus27.overdrive>0?2:1);
    const dmg=s*mult;
    t.hp-=dmg;
    // Physical stagger & knockback along bullet/melee direction
    t.stun=t.boss35?.14:.34;
    t.swipe=0;
    t.cd=Math.max(t.cd||0,.58);
    t.dir=e;
    const push=t.boss35?.15:Math.min(.95,(meta?.push||.45)*.28);
    if(Number.isFinite(e)&&push>0){
      const nx=t.x+Math.cos(e)*push,nz=t.z+Math.sin(e)*push;
      if(this.G.tiles.bodyClear(nx,nz,.32)){t.x=nx;t.z=nz}
    }
    // Blood hit feedback
    if(this.G.gore?.hit){
      try{this.G.gore.hit(t,new G(t.x,t.y+(headshot?1.58:1.15),t.z),new G(Math.cos(e||0),.2,Math.sin(e||0)),headshot?1.35:.8)}catch{}
    }
    if(headshot)this.sfx("head");
    if(t.hp<=0){
      t.dead=true;t.fallT=3;this.kills++;
      if(t.bloater35&&meta?.how!=="bloater")this.detonateBloater(t);
      if(this.swarm35)this.bus27.onKill(t,headshot)
    }
  }
  step(t,e,s,i){
    let n=this.G;
    if(t.t+=e,t.dead){t.fallAge+=e;return}
    t.cd-=e,t.stun=Math.max(0,t.stun-e);
    alarm29(this,t,i);
    const reach=t.boss35?2.25:1.75;
    let a=i<reach&&Math.abs(s.y-t.y)<1.7&&!s.inside&&!s.vehicle;
    if(a&&t.cd<=0&&!t.stun&&(t.swipe=.8,t.cd=t.boss35?1.95:t.type===2?2.2:1.55),t.swipe>0){
      let f=t.swipe;
      t.swipe=Math.max(0,f-e);
      if(f>.32&&t.swipe<=.32&&a&&this.immune<=0&&n.tiles.bodyClear((t.x+s.x)/2,(t.z+s.z)/2,.17)){
        this.damagePlayer(t.boss35?34:t.type===2?22:12)
      }
    }
    const bell28=this.lure28?.until>this.time&&i>2.5&&t.type!==2&&!t.boss35?this.lure28:s;
    let r=Math.atan2(bell28.z-t.z,bell28.x-t.x)+(t.type===1&&i>4?.38*t.turn:0);
    t.heading+=Math.atan2(Math.sin(r-t.heading),Math.cos(r-t.heading))*Math.min(1,e*7);
    const waveBoost=this.swarm35?1+Math.min(.32,(this.bus27.wave-1)*.04):1;
    let baseSpd=t.boss35?2.15:t.sprinter29?(t.t%3.4<1.45?4.65:1.5):[1.68,3.9,1.32][t.type];
    let l=t.stun||i<1.03||bell28!==s&&SA(t,bell28)<1?0:baseSpd*waveBoost*(t.burst29>this.time?1.24:1)*(this.long28&&this.stage===2?1.12:1)*(1+.18*Math.sin(t.phase))*(t.swipe>.4?.28:1);
    if(t.speedNow=t.speed=t.gaitSpeed=l,t.phase+=e*(l*2.7+.5),t.gaitPhase=t.phase,t.mouth=t.swipe?.95:.32+.2*Math.sin(t.t*4),t.think+=e,t.think<(i>14?.072:.03))return;
    let c=t.think*l;
    if(t.think=0,!c)return;
    let h=0,d=0;
    if(i<12)for(let f of n.peds.list){
      if(f===t||f.dead)continue;
      let p=t.x-f.x,m=t.z-f.z,A=p*p+m*m;
      if(A<.85&&A>1e-4){let g=.92/Math.sqrt(A)-1;h+=p*g,d+=m*g}
    }
    let u=Math.min(.45,c/Math.max(.01,Math.hypot(h,d)));
    for(let f=0;f<3;f++){
      let p=t.heading+(f===0?.12*Math.sin(t.t*2):f===1?1.32*t.turn:-1.32*t.turn),m=t.x+c*Math.cos(p)+h*u,A=t.z+c*Math.sin(p)+d*u;
      if(!n.tiles.bodyClear(m,A,.31))continue;
      let g=n.tiles.ground(m,A,t.y);
      if(!(g==null||Math.abs(g-t.y)>.8)){f===2&&(t.turn*=-1),t.x=m,t.z=A,t.y=g;return}
    }
  }
  update(t){
    let e=this.G,s=e.brothers.me,i=e.peds.list;
    if(this.over||e._needGround||(this.box.hidden=e.phone.open,e.phone.open))return;
    if(this.bus27.panel)return;
    this.time+=t,this.immune-=t,this.sound-=t;
    // Only enforce 12-minute curfew in Evacuation / Dead Air / Watch modes — Endless Swarm runs until you fall!
    if(!this.swarm35&&this.time>=720)return this.finish("Curfew reached");
    if(this.fxEl)this.fxEl.classList.toggle("low",s.hp>0&&s.hp<32);
    let cap=iOt(e,this.swarm35?this.bus27.wave:this.watch29?Math.min(2,this.bus27.wave):this.stage===2&&!this.bus27.broadcast?1:this.stage,this.swarm35);
    let n=1/0,aliveCount=0;
    for(let d=i.length-1;d>=0;d--){
      let u=i[d],f=SA(u,s);
      if(!u.infected||u.fallAge>3||(!u.boss35&&(f>67||i.length>cap&&f>18&&!e.camInfo?.visible?.(u.x,u.y+1,u.z,1)))){
        i.splice(d,1);continue
      }
      // If a Boss falls way behind when kiting across town, keep it advancing rather than despawning
      this.step(u,t,s,f);
      if(!u.dead){aliveCount++;n=Math.min(n,f)}
    }
    if(s.hp<=0)return this.finish(this.swarm35?"Overrun · Wave "+this.bus27.wave:"Overrun");
    n<12&&this.sound<=0&&(this.cue(),this.sound=1.6+Math.random()*1.6);
    const canSpawn=this.swarm35
      ?(this.bus27.gap<=0&&aliveCount<cap&&(this.bus27.waveKills+aliveCount)<this.bus27.waveTarget+4)
      :(i.length<cap);
    const interval=this.swarm35?Math.max(.18,.44-this.bus27.wave*.025):(this.bus27.wait||this.rush28>this.time?.24:.42);
    if(this.time>=this.next&&canSpawn){this.next=this.time+interval;this.spawn(s,false)}
    this.bus27.update(t,this.swarm35?0:SA(s,this.stops[this.stage]))
  }
};