# (dev-67) the open-world outbreak: the whole street panics, each in their own way, and a bitten owner's dog turns as well
before(A,'function folk59(P,dt,info){',src('zdog88.js')+'\n'+src('panic88.js')+'\n')
# the dogs count with the dead for whoever runs, shoots or looks round; people with a part in the panic are left to it
rep(A,'const p=L[i];if(p.infected)continue;if(p.turn59){if(O.time>p.turn59)rise59(O,p,i);continue}','const p=L[i];if(p.infected)continue;if(p.turn59){if(O.time>p.turn59)rise59(O,p,i);continue}')
rep(A,'cop59(O,p,Z,dt)}brave66(O,L,Z,dt);\n if((O.ft59=(O.ft59||0)-dt)<0){O.ft59=.2;fear59(O,L,Z)}}','cop59(O,p,ZD,dt)}brave66(O,L,ZD,dt);\n if((O.ft59=(O.ft59||0)-dt)<0){O.ft59=.2;fear59(O,L,ZD)}if(O.open59)feed88(O,dt);panic88At(O,L,ZD,dt)}')
rep(A,'for(const z of Z)if(!z.dead)O.zn59++;\n if(O.over||P.phone?.open||O.bus27?.panel)return;\n','for(const z of Z)if(!z.dead)O.zn59++;const dg=dogs88(O);O.dogs88n=dg.length;const ZD=dg.length?Z.concat(dg.filter(d=>!d.down88)):Z;\n if(O.over||P.phone?.open||O.bus27?.panel)return;\n')
rep(A,'p.turn59||p.driverOf||p.arm66||p.get66)continue;let z=null,bd=(p.fear59?20:13)**2;','p.turn59||p.driverOf||p.arm66||p.get66||p.pn88?.hold)continue;let z=null,bd=(p.fear59?20:13)**2;')
rep(A,'if(d<9&&(first||Math.random()<.02)&&N>(O.cry59||0)','if(!p.pn88&&d<9&&(first||Math.random()<.02)&&N>(O.cry59||0)')
rep(A,'infected64(z,c);strain68(z,c);G8.peds.queueRemove?.(p);','turnDogs88(O,p);infected64(z,c);strain68(z,c);G8.peds.queueRemove?.(p);')
# somebody with a dog is a little more likely to be the one who was bitten an hour ago
rep(A,'const s=Math.abs(d-34)+Math.random()*26;if(s<bs){bs=s;b=p}}if(!b)return false;down59(O,b,b.heading||0);b.turn59=O.time+1.5','const s=Math.abs(d-34)+Math.random()*26-(D8&&D8.get(p.id)?22:0);if(s<bs){bs=s;b=p}}if(!b)return false;down59(O,b,b.heading||0);b.turn59=O.time+1.5')
rep(A,'function seed59(O){const G8=O.G,me=G8.brothers.me;','function seed59(O){const G8=O.G,me=G8.brothers.me,D8=dogs88(O).length<3?G8.wildlife?.sim?.dogs:null;')
# aim: a dog is low
rep(A,'const d=SA(z,p),y=z.y+(z.crawling?.4:1.32);','const d=SA(z,p),y=z.y+(z.z88?.36:z.crawling?.4:1.32);')
rep(A,'y:i.y+(i.dead?.3:e.lock&&e.lockHead?1.62:1.25)','y:i.y+(i.dead?.3:i.z88?.38:e.lock&&e.lockHead?1.62:1.25)')
rep(A,'let d=c.y+(c.dead?.3:r.lock&&r.lockHead?1.62:1.25);','let d=c.y+(c.dead?.3:c.z88?.38:r.lock&&r.lockHead?1.62:1.25);')
rep(A,'m?.length&&(g=g.concat(m));for(let x of g){if(x.dead||x.gone||x.alpha<.5)continue;','m?.length&&(g=g.concat(m));if(s.outbreak?.active){const D8=dogs88(s.outbreak);if(D8.length)g=g.concat(D8)}for(let x of g){if(x.dead||x.gone||x.alpha<.5)continue;')
rep(A,'f.gone||!i.peds.list.includes(f)&&!i.emergency?.actors?.includes(f)','f.gone||!f.z88&&!i.peds.list.includes(f)&&!i.emergency?.actors?.includes(f)')
rep(A,'if(t.dead||this.over||this.net63?.hit(this,t,e,s,meta,kind))return;t.eat59=0;','if(t.z88){if(!t.dead)dogHit88(this,t,e,s,meta);return}if(t.dead||this.over||this.net63?.hit(this,t,e,s,meta,kind))return;t.eat59=0;')
# the dogs themselves
rep(A,'dog(t,e){let s=t.owner,i=this.W;if(!s||s.gone){t.gone=true;return}','dog(t,e){if(t.z88)return zdog88(this,t,e);let s=t.owner,i=this.W;if(!s||s.gone){t.gone=true;return}if(s.turn59&&P.outbreak?.active)return grief88(this,t,e);')
rep(A,'if(!r.id||r.officer||r.gone||(i.add(r.id),this.dogs.has(r.id)))continue;','if(!r.id||r.officer||r.gone||r.infected||(i.add(r.id),this.dogs.has(r.id)))continue;')
rep(A,'r.key==="dog"&&(r.owner.gone||!i.has(r.owner.id))&&(r.gone=true)','r.key==="dog"&&!r.z88&&(!r.owner||r.owner.gone||!i.has(r.owner.id))&&(r.gone=true)')
rep(A,'if(c>d&&!l.site&&!l.owner||','if(c>d&&!l.site&&!l.owner&&!l.z88||')
rep(A,'!l.site&&!l.owner&&!l.leaving&&this.t-l.born>l.life','!l.site&&!l.owner&&!l.z88&&!l.leaving&&this.t-l.born>l.life')
rep(A,'E.plain=c.plain,E.ref=c,c.dead)','E.plain=c.plain,E.ref=c,c.dead||c.down88)')
rep(A,'t.key==="dog"&&this.sim.say?.(t,"yelp",1),this.G.events','t.key==="dog"&&this.sim.say?.(t,"yelp",1),t.z88?dogDead88(t.z88,t,a):this.G.events')
rep(A,'this.dogMove(t,A,e),t.mode=0,u&&','this.dogMove(t,A,e),t.mode=0,u&&')
# the first one to go down may well be somebody with a dog
rep(A,'const s=Math.abs(d-19)+(g.camInfo?.visible?.(p.x,p.y+1,p.z,1)?0:12);if(s<bs){bs=s;b=p}}if(!b)return false;','const s=Math.abs(d-19)+(g.camInfo?.visible?.(p.x,p.y+1,p.z,1)?0:12)-(g.wildlife?.sim?.dogs.get(p.id)?15:0);if(s<bs){bs=s;b=p}}if(!b)return false;')

# blood on the ground mirrored the whole bright sky, even between tall houses, and turned pale pink: it reflects only a little now
rep(A,'n.opacityNode=_.mul(c).mul(.94),','n.opacityNode=_.mul(c).mul(.94),n.aoNode=z(.3),')

# fright jumped from every runner to all people within 12 m, also to those who freeze, pray, film or hold a door
rep(A,'for(let e of this.list)if(!(e.reactT>0||e.dead||e.officer||','for(let e of this.list)if(!(e.reactT>0||e.pn88?.hold||e.dead||e.officer||')
