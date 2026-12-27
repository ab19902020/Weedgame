# 1.8.96: online with friends (net63.js, netui63.js, netgame63.js)
import os
A='app.js'
N=src('net63.js').replace('@@NET63@@',os.environ.get('NET63',''))
before(A,'var duty32=null;const calls32=',N+src('netui63.js')+src('netgame63.js')+src('netz63.js')+src('netbank63.js')+src('netscore63.js')+src('netship63.js')+src('netdrop63.js')+src('netbus63.js')+src('networks63.js'))
rep(A,'P.arms63=new Arms63(P);','P.arms63=new Arms63(P);P.net63=new Net63(P);')
# after the hud and the rest exist
rep(A,'P.renderer.setAnimationLoop(Nne);resume63(P);','P.renderer.setAnimationLoop(Nne);resume63(P);new NetUi63(P.net63);new Play63(P.net63);if(P.net63.back)P.net63.start();')
rep(A,'P.fireFx.update(o14),P.arms63.update(o14)','P.fireFx.update(o14),P.net63.update(o14),P.arms63.update(o14)')
rep(A,'xy(c,P.arms63.actors)','xy(c,P.arms63.actors),P.net63.add(c)')
# figures
rep(A,'d.hero&&(this.heroSlot=u)','d.hero&&!l.net63&&(this.heroSlot=u)')
rep(A,'d.hero&&this.outfits?.apply(u)','d.hero&&(l.net63?l.net63.fit:this.outfits)?.apply(u)')
rep(A,'r.id==="brother0"?-2:','r.id==="brother0"?-2:r.net63?-1.95:')
rep(A,'h&&r.id!=="brother0"&&','h&&!r.net63&&r.id!=="brother0"&&')
i=F[A].index('d.hero&&!l.net63&&(this.heroSlot=u)');j=F[A].rfind('<n.length&&r<8;',0,i);assert j>0;F[A]=F[A][:j]+'<n.length&&r<8+Math.min(4,P.net63?.near||0);'+F[A][j+len('<n.length&&r<8;'):]
rep(A,'if(/^brother/.test(t))','if(/^(brother|net-)/.test(t))')
rep(A,'P.people.rigs.onHero=(o14,t,e)=>{','P.people.rigs.onHero=(o14,t,e)=>{if(t.net63)return t.net63.pose(o14,t,e);')
rep(A,'P.combat.beginFrame();','P.combat.beginFrame();P.net63.hands();')
# a friend's bike: the friend rides it, nobody else
rep(A,'p.fallenBike||p.hidden||p.burnt||!p.def)','p.fallenBike||p.hidden||p.burnt||!p.def||p.net63)')
rep(A,'p._rigShown&&p!==d&&(p._rigShown=false)','p._rigShown&&p!==d&&!p.net63&&(p._rigShown=false)')
# riding along
rep(A,'!P.taxis.ride(o14)&&','!P.taxis.ride(o14)&&!P.net63.ride(o14)&&')
rep(A,'P.taxis.riding&&P.taxis.view(o14)','P.taxis.riding&&P.taxis.view(o14),P.net63.ride63&&P.net63.view(o14)')
rep(A,'.arms63?.promptFor(i)','.arms63?.promptFor(i)||P.net63?.promptFor(i)')
rep(A,'||this.G.arms63?.act(t)','||this.G.arms63?.act(t)||this.G.net63?.act(t)')
# map, phone
rep(A,'for(let n of o14.arms63?.blips()||[])e(n);','for(let n of o14.arms63?.blips()||[])e(n);for(let n of o14.net63?.blips()||[])e(n);')
rep(A,'arms:["#8a3a1c",','net63:["#2f7fd6","M12 12.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 21c0-4 3.300-6.500 7.500-6.500s7.500 2.500 7.500 6.500z"],arms:["#8a3a1c",')
rep(A,'{key:"arms",label:"Gun dealers"','{key:"net63",label:"Friends and players",icon:"net63",pri:99,minS:0,label0:0},{key:"arms",label:"Gun dealers"')
rep(A,'s_arms63(){return this.G.arms63.phone()}','s_arms63(){return this.G.arms63.phone()}s_net63(){return this.G.net63.ui.phone()}')
rep(A,'case"arms63":return s.arms63.route(e);','case"arms63":return s.arms63.route(e);case"net63":return s.net63.ui.open(e);')
rep(A,'${d("arms63","arms63",','${d("net63","net63",\'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="8" r="3.6"/><path d="M2 20c0-4.200 3-6.800 7-6.800s7 2.600 7 6.800z"/><circle cx="17.200" cy="9" r="2.800"/><path d="M16.500 13.400c3.300 0 5.500 2.200 5.500 5.600h-4"/></svg>\',"Online")}${d("arms63","arms63",')
# a race with friends on the grid
i=F[A].index('p.player)continue;let m=p.line||i;');F[A]=F[A][:i]+'p.player)continue;if(p.net63){s.net63?P.net63.play.kind("race").follow(this,p,i,t):p.dnf=true;continue}let m=p.line||i;'+F[A][i+len('p.player)continue;let m=p.line||i;'):]
rep(A,'if(s.t+=t,this.fx.update(t,s)','if(s.t=s.net63?P.net63.play.kind("race").clock(s.t,t):s.t+t,this.fx.update(t,s)')
rep(A,'m.player||e.carDyn.drive(m.v,t,{throttle:0,brake:1,','m.player||m.net63||e.carDyn.drive(m.v,t,{throttle:0,brake:1,')
rep(A,'h.done=s.t,this.finish();return}e.hud.toast?','h.done=s.t,s.net63?P.net63.play.kind("race").mine(this,s):this.finish();return}e.hud.toast?')
rep(A,'h.done=s.t,h.cp=1,this.finish();return}','h.done=s.t,h.cp=1,s.net63?P.net63.play.kind("race").mine(this,s):this.finish();return}')
rep(A,'this.hud.reset(),this.hud.el.classList.toggle("kart",!!h)','this.hud.reset(),P.net63?.play?.kind("race").grid(),this.hud.el.classList.toggle("kart",!!h)')
i=F[A].index('remain(t){let e=this.race?.V||t.V;if(!e?.dest)return 0;');k='remain(t){let e=this.race?.V||t.V;if(!e?.dest)return 0;';rep(A,k,k+'if(t.net63&&!t.bot)return Math.hypot(t.v.x-e.dest.x,t.v.z-e.dest.z)*1.25;')
F['hud.css']+=src('net63.css')
# "Race again" with friends: the group is asked again
rep(A,'again(){let t=this.race,e=t?.V;if(e){if(this.end(','again(){if(this.race?.net63&&P.net63.play.again())return;let t=this.race,e=t?.V;if(e){if(this.end(')
# ---- zombies together
O1='this.time+=t,this.immune-=t,this.sound-=t;'
rep(A,'if(this.bus27.panel)return;\n    '+O1,'if(this.bus27.panel||this.net63?.wait())return;\n    '+O1+'if(this.net63?.client)return this.net63.loop(this,t);')
rep(A,'const g9=prey59(this,u,s,f,t);if(g9!==0||u.dead)this.step(u,t,g9||s,g9?SA(u,g9):f);','let s9=s;if(this.net63){const q=this.net63.near(u,s,SA(u,s));s9=q[0];f=q[1]}const g9=prey59(this,u,s9,f,t);if(g9!==0||u.dead)this.step(u,t,g9||s9,g9?SA(u,g9):f);')
rep(A,'if(s.hp<=0)return this.finish(this.open59?"They got you":','if(s.hp<=0&&!this.net63?.fell())return this.finish(this.open59?"They got you":')
rep(A,'this.next=this.time+interval;this.spawn(s,false)}','this.next=this.time+interval;this.spawn(this.net63?.around()||s,false)}')
rep(A,'if(!u.infected)continue;if(u.fallAge>3||','if(!u.infected)continue;if(this.net63&&f>18)for(const q of this.net63.B||=this.net63.bodies())f=Math.min(f,SA(u,q));if(u.fallAge>3||')
rep(A,'if(s!==n.brothers.me)bite59(this,t,s);else','if(s.peer63)this.net63.bite(t,s);else if(s!==n.brothers.me)bite59(this,t,s);else')
rep(A,'if(t.dead||this.over)return;t.eat59=0;','if(t.dead||this.over||this.net63?.hit(this,t,e,s,meta,kind))return;t.eat59=0;')
rep(A,'const mult=(headshot?1.75:1)*(this.swarm35&&this.bus27.overdrive>0?2:1);','const mult=meta.by63?1:(headshot?1.75:1)*(this.swarm35&&this.bus27.overdrive>0?2:1);')
rep(A,'const dmg=s*mult;\n    t.hp-=dmg;','const dmg=s*mult;\n    t.hp-=dmg;if(t.hp<=0)this.net63?.kill(t,e,meta);')
rep(A,'saved59(this,t,meta);kcal59(this,t,headshot,meta,kind);t.dead=true;','meta.by63||(saved59(this,t,meta),kcal59(this,t,headshot,meta,kind));t.dead=true;')
rep(A,'kill74(this,t,headshot,meta);break64(this,t,meta);\n      if(t.bloater35&&meta?.how!=="bloater")','meta.by63||kill74(this,t,headshot,meta);break64(this,t,meta);\n      if(t.bloater35&&meta?.how!=="bloater"&&!meta.by63)')
rep(A,'this.waveTarget=10+w*5+Math.floor(w*w*.4);','this.waveTarget=Math.round((10+w*5+Math.floor(w*w*.4))*(this.r.net63?.k()||1));')
rep(A,'onKill(z10,headshot){\n    const r=this.r,g=this.g;\n    this.waveKills++;','onKill(z10,headshot){\n    const r=this.r,g=this.g;\n    this.waveKills++;if(z10.by63&&r.net63){if(this.boss===z10)this.boss=null;r.refresh=0;return}')
rep(A,'    // Wave breather countdown\n','    if(r.net63?.follow(this,dt))return;\n')
rep(A,'me=g.brothers.me;this.t59+=dt;this.waveKills=0;','me=g.brothers.me;this.t59+=dt;if(r.net63?.openFollow(this,dt))return;this.waveKills=0;')
rep(A,'if(this.over=true,e&&!this.watch29&&!this.swarm35)try{','if(this.over=true,this.net63?.ended(),e&&!this.watch29&&!this.swarm35)try{')
rep(A,'if(again)again.onclick=()=>{\n','if(again)again.onclick=()=>{if(this.net63?.again())return;\n')
rep(A,'wasted(t="someone"){if(this.G.outbreak?.active)return','wasted(t="someone"){if(this.G.outbreak?.active&&this.G.outbreak.net63?.fell())return;if(this.G.outbreak?.active)return')
rep(A,'let l=e.tiles.ground(a,r,t.y);\n      if(l==null||Math.abs(l-t.y)>5||!e.tiles.bodyClear(a,r,.45))continue;','if(this.net63?.crowd(a,r))continue;let l=e.tiles.ground(a,r,t.y);\n      if(l==null||Math.abs(l-t.y)>5||!e.tiles.bodyClear(a,r,.45))continue;')
rep(A,'P.outbreak.active&&(c.length=1,!P.outbreak.over&&c.push(...P.outbreak.bus27?.rowsWorld||[]))','P.outbreak.active&&(c.length=1,!P.outbreak.over&&c.push(...P.outbreak.bus27?.rowsWorld||[]),P.net63.add(c))')

# ---- robbing a bank together
rep(A,'function bankScore49(j,site,cash,kind){','function bankScore49(j,site,cash,kind){j.G.net63?.crew?.take(site,cash,kind);')
rep(A,"finish();G.hud?.toast?.('Getaway bonus lost',2);return","finish();G.net63?.crew?.over(r,false);G.hud?.toast?.('Getaway bonus lost',2);return")
rep(A,'if(!e){if(curIn?._drill)this.ensureDrillMesh(curIn,false,false);return}','if(!e){if(curIn?._drill&&!this.G.net63?.crew?.drill(curIn))this.ensureDrillMesh(curIn,false,false);return}')
rep(A,'if(t.act==="bankRob")return this.start(e,"window",yZt,t.win),true;','if(t.act==="crew63")return this.G.net63.crew.fix(t);if(t.act==="bankRob")return this.start(e,"window",yZt,t.win),true;')
rep(A,'let i=t.site,n=this.G.time,a=this.job,vs=this.vaultState(i.id);\n    if(a&&a.site===i){','const z63=this.G.net63?.crew?.prompt(t,e);if(z63)return z63;let i=t.site,n=this.G.time,a=this.job,vs=this.vaultState(i.id);\n    if(a&&a.site===i){')
rep(A,'finish();me.cash=Math.round((He(me)+bonus)*100)/100;','finish();me.cash=Math.round((He(me)+bonus)*100)/100;G.net63?.crew?.over(r,true,bonus);')

# the secret key of the online name stays on this phone: never in an exported save
rep(A,'/^greenCounty\\.(errors|perf|gpuFail|lastBench|webgpuReset)/','/^greenCounty\\.(errors|perf|gpuFail|lastBench|webgpuReset|net\\.(secret|url|at))/')
rep(A,'e.startsWith("greenCounty.")&&typeof s=="string"&&localStorage.setItem(e,s);','e.startsWith("greenCounty.")&&!dWt.test(e)&&typeof s=="string"&&localStorage.setItem(e,s);')
# Quick Play, longboard: the bay at Sunset Cove is a little over a metre deep and the start asked for 1.5 m, so it never began
A6=[a for a in('spot.sea-floor<1.5','spot.sea - floor < 1.5') if a in F[A]][0]
rep(A,A6,'spot.sea-floor<(tries>8?1:1.5)')

# the shootout with friends: somebody on top of a container is hit where they stand
rep(A,'d=this.gy,u=i(t,e,K3t','d=r.n63?r.y:this.gy,u=i(t,e,K3t')
rep(A,'this.gy+(e.crouch?.8:1.15)','(e.n63?e.y:this.gy)+(e.crouch?.8:1.15)')

# ---- the Night Bus together (netbus63.js)
rep(A,'const cap=Math.min(S58max(this.S)','const cap=this.net63?this.net63.cap():Math.min(S58max(this.S)')
rep(A,'const s=d+(1-a)*.9;if(s<bs){bs=s;b=u}}','const s=d+(1-a)*.9-(u.pr63||0);if(s<bs){bs=s;b=u}}')
rep(A,'this.got(e.k)}}let ch=false;','this.got(e.k,e)}}let ch=false;')
rep(A,'try{ps.draw(g.people,[],l,dt)}finally{ps.list=pl}','const f63=g.fight28?.net63?g.net63:null,a63=[];f63?.add(a63);if(a63.length)g.combat.beginFrame();try{ps.draw(g.people,a63,l,dt)}finally{ps.list=pl}f63?.hands();')
# the same wrecks and the same steel plates on every phone
rep(A,'const u=(Math.random()-.5)*26,v=(Math.random()<.5?-1:1)*(4+Math.random()*7)','const r63=this.net63?(this.rp63||(this.rp63=[]))[q.i]||(this.rp63[q.i]=rng63(q.i*77+5)):Math.random,u=(r63()-.5)*26,v=(r63()<.5?-1:1)*(4+r63()*7)')
rep(A,'k:Math.random(),side:Math.random()<.5?1:-1});s+=22+Math.random()*30}return W})();','k:R63(),side:R63()<.5?1:-1,h63:R63()});s+=22+R63()*30}return W})();')
rep(A,'this.wk||=(()=>{const W=[],','this.wk||=(()=>{const R63=this.net63?rng63(this.net63.on()?.seed||7):Math.random,W=[],')
rep(A,'(Math.random()-.5)*(w.k<.4?.5:2.4)','((w.h63??Math.random())-.5)*(w.k<.4?.5:2.4)')
rep(A,'const e={x,y,z:w,r:1.4,hold:.4,on:()=>!e.got,','if(this.net63?.pk?.some(k=>Math.hypot(k[0]-x,k[1]-w)<3)){o.removeFromParent();return}const e={o63:o,x,y,z:w,r:1.4,hold:.4,on:()=>!e.got,')
rep(A,'e.got=true;o.removeFromParent();this.plates++;','e.got=true;o.removeFromParent();this.plates++;this.net63?.plate(e);')

# ---- online with a gamepad: invites on the D-pad, Circle closes windows that only have a cross
rep(A,'let m=this.panel();if(m){this.menu(t,m,a,l,h),this.previous=r;return}','let m=this.panel();if(m){this.menu(t,m,a,l,h),this.previous=r;return}if(e.net63?.ui.pad(l,r,A1,yd)){this.previous=r;return}')
rep(A,'(h.find(g=>/^(Back|TV menu|Return to console|Leave|Close|Cancel)$/i','(h.find(g=>g.dataset.x63!=null)||h.find(g=>/^(Back|TV menu|Return to console|Leave|Close|Cancel)$/i')
rep(A,'["D-pad \\u2193","Start a race at a start line"],','["D-pad \\u2193","Start a race at a start line \\xB7 say yes to a friend (\\u2190 no)"],')
