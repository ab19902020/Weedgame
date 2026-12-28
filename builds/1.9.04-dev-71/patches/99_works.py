# Blackmoor Works: the new zombie game (story and Overtime), and its infected in the street outbreak too
A='app.js'
before(A,'var sD=class{',src('zed58.js')+'\n'+src('stage58.js')+'\n'+src('works58.js')+'\n'+src('horde58.js')+'\n')
# the old outbreak keeps the rules; the bodies are new
rep(A,'P.outbreak.active?P.outbreak.update(o14):P.peds.update(o14,P.focus,$o)','P.outbreak.active?(P.outbreak.update(o14),horde58(P,o14)):P.peds.update(o14,P.focus,$o)')
rep(A,'if(actor.split64)continue;','if(actor.split64||actor.z58)continue;')
rep(A,'if(!fx?.fragments?.length||a.split64||','if(!fx?.fragments?.length||a.split64||a.z58||')
rep(A,'fragment(t,e,s,i){let n=this.partIndex++','fragment(t,e,s,i){if(t.z58)return;let n=this.partIndex++')
rep(A,'t.dead=true;t.fallT=3;this.kills++;kill74(this,t,headshot,meta);','t.dead=true;t.fallT=3;t.how58=meta?.how;this.kills++;kill74(this,t,headshot,meta);')
rep(A,'cue(t=false){this.sfx(t?"scream":"growl")}','cue(t=false){if(this.G.horde58?.snd?.on)return;this.sfx(t?"scream":"growl")}')
# the phone page
rep(A,'''      +'<div class="lastLight"><small>BERKSHIRE''','''      +(this.active?"":works58menu())+'<div class="lastLight"><small>BERKSHIRE''')
F['hud.css']+='''
.works58on #hud,.works58on #yard,.works58on #countyStoryHint,.works58on #countyDot,.works58on #touch,.works58on #bSpecial,.works58on #gcRadioNow,.works58on #threats{display:none!important}
#phone .works58card{background:linear-gradient(90deg,#05090ce6 8%,#05090c66 55%,#05090c1a),url(works58.webp) center/cover;color:#e9eef0;border-radius:18px}
#phone .works58card span{color:#b9c6cb;display:block;max-width:62%}
#phone .phGo.works58go{background:#d9a441;color:#14100a}
'''
rep(A,'''    this.swarm35=t==="swarm";
    this.watch29=t==="watch";''','''    if(t==="works"||t==="over"){
      if(e.fight28)return;
      const no=e.royale.canStart();
      if(no||e.localJobs.job||e.localJobs.busy()||s.inside||e.taxis.job||s.swimming)return e.hud.toast(no||"Finish your job and stand outside on foot");
      if(t==="over"&&!works58best().wins)return e.hud.toast("Get out of the works once to open Overtime");
      e.phone.toggle(false);e.fight28=new Works58(e,t==="over"?"over":"story");return
    }
    this.swarm35=t==="swarm";
    this.watch29=t==="watch";''')
before(A,'var sD=class{','''function works58best(){try{return JSON.parse(localStorage.getItem("rtc_works58"))||{}}catch{return{}}}
function works58menu(){const b=works58best(),m=b.best?Math.floor(b.best/60)+":"+String(Math.floor(b.best%60)).padStart(2,"0"):"";
 return'<div class="lastLight works58card"><small>NIGHT SHIFT</small><strong>BLACKMOOR<br>WORKS</strong><span>The lights are off and the shift never went home</span></div>'
 +'<button class="phGo works58go" data-act="escape" data-arg="works">Enter the works</button>'
 +'<button class="phGo" data-act="escape" data-arg="over"'+(b.wins?"":' style="opacity:.55"')+'>Overtime \\u00B7 waves without end</button>'
 +'<p class="phLine">'+(b.wins?"Out in "+m+(b.wave?" \\u00B7 Overtime wave "+b.wave:""):"First person, torch in hand. Get out once to open Overtime.")+'</p>'}
''')
