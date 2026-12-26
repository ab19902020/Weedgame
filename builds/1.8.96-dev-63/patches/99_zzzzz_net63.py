# 1.8.96: online with friends (net63.js, netui63.js, netgame63.js)
import os
A='app.js'
N=src('net63.js').replace('@@NET63@@',os.environ.get('NET63',''))
before(A,'var duty32=null;const calls32=',N+src('netui63.js')+src('netgame63.js'))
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
