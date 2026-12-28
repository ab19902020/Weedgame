# the silo under the wood at Woodley: its own place, no fade to get in, its camera, its doors
before(A,'var CG=class{constructor(t){this.G=t,this.byKey=new Map,t.tiles.listeners.push(',src('silo72.js')+'\n')
rep(A,'at(t){if(t?.inside==="casino"){','at(t){if(t?.inside==="silo"){let s=this.G.silo72?.at(t);return s||this.G.silo72?.eject(t),s}if(t?.inside==="casino"){')
rep(A,'let u=e.estate?.promptFor?.(i)||','let u=e.silo72?.promptFor(i)||e.estate?.promptFor?.(i)||')
rep(A,'t.act==="casino"?(this.G.casino.play(t.st),true):','t.act==="silo"?(this.G.silo72.act(t),true):t.act==="casino"?(this.G.casino.play(t.st),true):')
rep(A,'if(c){let h=c.site,d=c.plan,[u,f]','if(c?.shot){let q=c.shot(t,e,a.t);q&&q.t<a.t-.01&&(a=q)}else if(c){let h=c.site,d=c.plan,[u,f]')
rep(A,'P.interiors.update(o14),P.breakIns.update(o14)','P.interiors.update(o14),P.silo72?.update(o14),P.breakIns.update(o14)')
rep(A,'P.cockpit?.renderMirror(),P.post?P.post.render():P.renderer.render(P.scene,P.camera),P.frame++,','P.cockpit?.renderMirror(),P.silo72?.before(),P.post?P.post.render():P.renderer.render(P.scene,P.camera),P.silo72?.after(),P.frame++,')
rep(A,'P.arms63=new Arms63(P);','P.arms63=new Arms63(P);P.silo72=new Site72(P);')
rep(A,'casino:["#976339"','silo:["#4d5b3c","M4 9c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 9v9c0 1.700 3.600 3 8 3s8-1.300 8-3V9 M12 12v5l-2.500-2.200 M12 17l2.500-2.200"],casino:["#976339"')
rep(A,'if(o14.interiors?.ready)for(let n of o14.interiors.sites){','{const n=o14.silo72?.mapMark?.();n&&e(n)}if(o14.interiors?.ready)for(let n of o14.interiors.sites){')
# no trees on the lids or in front of the camera
rep(W,'const arena58=(x,z)=>','const silo72clear=(x,z)=>x>-2201&&x<-2168&&z>-3735&&z<-3707||x>-2222&&x<=-2181&&Math.abs(z+3721)<2+(-2181-x)*.75;\nconst arena58=(x,z)=>silo72clear(x,z)||')
F['hud.css']+=src('silo72.css')
# the zombie climb: from the zombie games menu, or from the alarm board on level 50
rep(A,'if(t==="works"||t==="over"){\n      if(e.fight28)return;','if(t==="silo:new"||t==="silo:go"){\n      if(e.fight28)return;\n      const no=e.royale.canStart();\n      if(no||e.localJobs.job||e.localJobs.busy()||s.inside||e.taxis.job||s.swimming)return e.hud.toast(no||"Finish your job and stand outside on foot");\n      e.phone.toggle(false);e.fight28=new Silo72(e,t==="silo:go"?t:"silo");return\n    }\n    if(t==="works"||t==="over"){\n      if(e.fight28)return;')
rep(A,'(this.active?"":open59menu()+lastbus58menu()+works58menu())','(this.active?"":open59menu()+SILO72.silo72menu()+lastbus58menu()+works58menu())')
