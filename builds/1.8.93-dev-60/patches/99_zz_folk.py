# The open-world outbreak keeps the town's people: they run, get bitten, and get up again as infected
A='app.js'
before(A,'var sD=class{',src('folk59.js')+'\n')
rep(A,'P.outbreak.active?(P.outbreak.update(o14),horde58(P,o14)):','P.outbreak.active?(folk59(P,o14,$o),P.outbreak.update(o14),P.outbreak.active&&!P.outbreak.over&&cal59(P.outbreak,o14),horde58(P,o14)):')
# nobody is cleared away any more, and the cars keep running
rep(A,'e.phone.toggle(false),e.peds.list.length=0,e.peds.hold=true,e.traffic.hold=true,\n    e.world.setHour(18),e.world.force("mist"),s.hp=100;','e.phone.toggle(false);for(let q=e.peds.list.length;q--;)if(e.peds.list[q].infected)e.peds.list.splice(q,1);this.turned59=this.saved59=this.taken59=0;this.zn59=0;if(!this.open59){e.world.setHour(18);e.world.force("mist")}s.hp=100;')
rep(A,'this.bus27=new Swarm35(this);','this.bus27=this.open59?new Open59(this):new Swarm35(this);')
rep(A,'    this.swarm35=t==="swarm";\n','    this.open59=t==="open";this.swarm35=t==="swarm"||this.open59;\n')
# the loop over everyone: people are left alone, the infected choose their prey
rep(A,'if(!u.infected||u.fallAge>3||(!u.boss35&&(f>67||i.length>cap&&f>18&&!e.camInfo?.visible?.(u.x,u.y+1,u.z,1)))){','if(!u.infected)continue;if(u.fallAge>3||(!u.boss35&&(f>(this.open59?100:67)||this.zn59>(this.open59?this.lim59:cap)&&f>18&&!e.camInfo?.visible?.(u.x,u.y+1,u.z,1)))){')
rep(A,'this.step(u,t,s,f);\n','const g9=prey59(this,u,s,f,t);if(g9!==0||u.dead)this.step(u,t,g9||s,g9?SA(u,g9):f);\n')
rep(A,'(this.bus27.gap<=0&&aliveCount<cap&&','(this.bus27.gap<=0&&aliveCount<(this.open59?this.bus27.want:cap)&&')
rep(A,':(i.length<cap);',':(this.zn59<cap);')
rep(A,'a&&this.immune<=0&&n.tiles.bodyClear((t.x+s.x)/2,(t.z+s.z)/2,.17)){\n        this.damagePlayer(','a&&(s!==n.brothers.me||this.immune<=0)&&n.tiles.bodyClear((t.x+s.x)/2,(t.z+s.z)/2,.17)){\n        if(s!==n.brothers.me)bite59(this,t,s);else this.damagePlayer(')
rep(A,'if(t.dead||this.over)return;\n    const headshot','if(t.dead||this.over)return;t.eat59=0;\n    const headshot')
rep(A,'    if(t.hp<=0){\n      t.dead=true;t.fallT=3;t.how58=meta?.how;','    if(t.hp<=0&&(meta?.by==="police"||meta?.by==="traffic")){t.dead=true;t.fallT=3;t.how58=meta.how;break64(this,t,meta);return}\n    if(t.hp<=0){\n      saved59(this,t,meta);kcal59(this,t,headshot,meta,kind);t.dead=true;t.fallT=3;t.how58=meta?.how;')
# cars other than yours run them over as well; a bitten body is not a case for the ambulance
rep(A,'if(!v.player)continue;\n   a.cool64=.5;','if(!v.player&&speed<4)continue;\n   a.cool64=.5;')
rep(A,'speed>=6?Math.max(999,a.hp):speed*5,{by:"player",how:"car"','speed>=6?Math.max(999,a.hp):speed*5,{by:v.player?"player":"traffic",how:"car"')
rep(A,'onKilled({p:t,how:e}){e==="car"','onKilled({p:t,how:e}){e==="bitten"||this.G.outbreak?.active||e==="car"')
rep(A,'let A=e.outbreak?.active?0:Math.min(1,e.peds.list','let A=Math.min(1,e.peds.list')
# the page on the phone, and the words at the end
rep(A,'(this.active?"":lastbus58menu()+works58menu())','(this.active?"":open59menu()+lastbus58menu()+works58menu())')
rep(A,'(this.swarm35?"Endless Swarm \\xB7 Wave "','(this.open59?"Outbreak \\xB7 "+(this.turned59||0)+" turned \\xB7 "+this.bus27.score.toLocaleString()+" pts":this.swarm35?"Endless Swarm \\xB7 Wave "')
rep(A,'this.finish(this.swarm35?"Overrun','this.finish(this.open59?"They got you":this.swarm35?"Overrun')
rep(A,'"OUTBREAK &nbsp; / &nbsp; ENDLESS SWARM"','(this.open59?"OUTBREAK &nbsp; / &nbsp; OPEN WORLD":"OUTBREAK &nbsp; / &nbsp; ENDLESS SWARM")')
rep(A,'>Fight Swarm Again<',">'+(this.open59?'Go again':'Fight Swarm Again')+'<")
F['hud.css']+="""
#phone .open59card{background:linear-gradient(90deg,#070303f2 4%,#070303a8 45%,#07030330 82%),url(open59.webp) 60% 50%/cover,#1c0503;color:#ffe7df;border-radius:18px}
#phone .open59card span{color:#f3b9a8;display:block;max-width:76%}
"""
# after people they are quicker on their feet than after you
rep(A,'baseSpd=t.crawling?.66:pace68(t,e,i,baseSpd);','baseSpd=t.crawling?.66:pace68(t,e,i,baseSpd);if(t.prey59&&!t.crawling)baseSpd=Math.max(baseSpd,[2.9,4.4,2.5][t.type]||0);')
# the town keeps going: buses, voices, what people do with their hands, birds
rep(A,'P.outbreak.active?(P.gore.update(o14),P.fightFx.update(o14)):','P.outbreak.active?(P.gore.update(o14),P.fightFx.update(o14),P.buses.update(o14,P.focus,$o),P.barks.update(o14),tick59(P,o14),life58(o14),P.wildlife.update(o14)):')
rep(A,'a||(P.outbreak.active||(P.neighbourhood.update(o14),P.emergency.update(o14)),','a||(P.neighbourhood.update(o14),P.outbreak.active||P.emergency.update(o14),')
rep(A,'.filter(l=>!l.dead&&!l.officer&&!l.impact&&!l.fallT&&l.reactPose!=="flee"','.filter(l=>!l.dead&&!l.infected&&!l.officer&&!l.impact&&!l.fallT&&l.reactPose!=="flee"')
F['hud.css']+="""
@media (max-width:1100px){#lastLightHud.swarmHud{min-width:0;left:calc(50% - 96px);width:min(380px,40vw);padding:6px 12px}#lastLightHud.swarmHud .swSub{font-size:10.5px;letter-spacing:.02em}}
"""
# the slow-motion button sat on top of the objective line
F['hud.css']+="""
body:not(.d58on) #bSpecial{left:calc(max(14px,env(safe-area-inset-left)) + 186px)}
"""
