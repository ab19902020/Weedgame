# Last Bus: the zombie bus game in five real cities
A='app.js'
before(A,'var sD=class{','\n'.join(src(n+'.js') for n in ['bus58data','city58','depot58','bus58','busprops58','lastbus58'])+'\n')
# landmarks and far town must drown in the same fog as the streets
rep(A,'q=Z.fogDensity.mul(d).mul(k),r58=','q=Z.fogDensity.mul(d).mul(Q(z(k),z(1),busFog58)),r58=')
# coloured light of the depots in the town's own light map
rep(A,'$p.needsUpdate=true,Z.lightOrigin.value.set(s,i)}updateNearLights','this.G.fight28?.S?.paint?.(a),$p.needsUpdate=true,Z.lightOrigin.value.set(s,i)}updateNearLights')
# the phone page: five cities to choose from
rep(A,'(this.active?"":works58menu())','(this.active?"":lastbus58menu()+works58menu())')
rep(A,'if(t==="works"||t==="over"){','''if(typeof t==="string"&&t.startsWith("bus:")&&CITY58[t.slice(4)]){
      if(e.fight28)return;
      const no=e.royale.canStart();
      if(no||e.localJobs.job||e.localJobs.busy()||s.inside||e.taxis.job||s.swimming)return e.hud.toast(no||"Finish your job and stand outside on foot");
      e.phone.toggle(false);e.fight28=new LastBus58(e,t.slice(4));return
    }
    if(t==="works"||t==="over"){''')
F['hud.css']+='''
#phone .lastbus58card{background:linear-gradient(90deg,#0b0402f0 4%,#0b0402b0 40%,#0b040220 78%),url(lastbus58.webp) 62% 60%/118% auto,#2a0f05;color:#fff1da;border-radius:18px}
#phone .lastbus58card span{color:#ffd9ae;display:block;max-width:82%}
#phone .lb58{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 18px}
#phone .lb58 button{font:inherit;text-align:left;color:#fff4e2;background:#1a0c06;border:0;border-radius:12px;padding:12px 14px 13px;box-shadow:inset 0 0 0 1px #ffffff14,inset 0 -3px 0 var(--n)}
#phone .lb58 button:first-child{grid-column:1/-1}
#phone .lb58 b{display:block;font-size:17px;font-weight:600}
#phone .lb58 i{display:block;font-style:normal;font-size:12.5px;opacity:.72;margin-top:2px}
'''
