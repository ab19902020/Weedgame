from pathlib import Path
import sys,hashlib
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from patch import patch

def build(src):
    s=patch(src)
    def rep(a,b):
        nonlocal s
        if s.count(a)!=1:raise ValueError((s.count(a),a))
        s=s.replace(a,b)
    def span(a,b,text):
        i=s.index(a);j=s.index(b,i)
        rep(s[i:j],text)
    code='\n'.join((root/f).read_text() for f in ('road.js','people.js','park.js'))
    rep('const WATER_COURSES79 = {',code+'\nconst WATER_COURSES79 = {')
    rep("['wr_tour80',","['roadCup80','County Championship','City circuits, street races and pink slips'],['wr_tour80',")
    rep("if(id==='wr_tour80')","if(id==='roadCup80')return Roads80.open(g);if(id==='wr_tour80')")
    rep('kart:!!h,full:!h},!h&&!l&&','kart:!!h,full:!h},Roads80.grid(this),!h&&!l&&')
    rep('const me=g.brothers.me,each=Math.min(o.stake,He(me))','const me=g.brothers.me,each=s.tour80&&readBet80(R)?0:Math.min(o.stake,He(me))'.replace('readBet80(R)','s.slip80'))
    rep('r.tour80=true;R.entry80=null','r.tour80=true;r.slip80=p.bet;R.entry80=null')
    rep('if(o.stake&&!each)g.hud','if(o.stake&&!each&&!s.slip80)g.hud')
    rep('finish74(this,e,{place:a,','Roads80.finish(this,n),finish74(this,e,{place:a,')
    rep('end(t){let e=this.G,s=this.race;if(s){if(s.pit83)','end(t){let e=this.G,s=this.race;if(s){if(s.tour80)Roads80.finish(this,[]);if(s.pit83)')
    rep('racing.hud.results(r)','racing.hud.results(r);if(r.note80)racing.G.hud.toast(r.note80,6)')
    rep("['skate_radical','Sonning", """['bay_street','Freight Yard','Street rails and raised pads'],['bay_flow','Twin Tide','Pump lines and quarter pipes'],['bay_plaza','Civic Plaza','Banks, ledges and transfer rails'],['skate_radical','Sonning""")
    rep("const park=id==='skate_radical',","""if(id.startsWith('bay_')){Bay80.select(g,id.slice(4));id='skate_radical'}
 else if(id==='skate_radical')Bay80.select(g,null)
 const park=id==='skate_radical',""")
    rep('let h=this.y;for(let d of this.pieces)', 'if(this.layout80)return this.y+Bay80.height(Bay80.layouts[this.layout80],s,i);let h=this.y;for(let d of this.pieces)')
    rep('n.add(this.slabMesh());let a=new os;', 'n.add(this.slabMesh());if(this.layout80)return Bay80.add(this,n);let a=new os;')
    rep('a.load(`props/skatepark/${r.id}.glb`,u=>{if(!this.built)return;', 'a.load(`props/skatepark/${r.id}.glb`,u=>{if(!this.built||this.group!==n)return;')
    rep('e.fillText("SONNING BAY",256,60)','e.fillText((Bay80.labels[this.layout80]||"Sonning Bay").toUpperCase(),256,60)')
    rep('this.group.traverse(t=>{t.isMesh&&t.geometry.dispose()}),this.group=null,this.built=false)', 'this.group.traverse(t=>{if(t.isMesh){t.geometry.dispose();if(this.layout80){t.material?.map?.dispose?.();t.material?.dispose?.()}}}),this.group=null,this.built=false)')
    rep('Skate: stick to push and steer, Jump to ollie, Crouch in the air for a kickflip, Hit for a shove-it','Jump to pop • Air: Crouch flips, Hit shoves, combine for varials. Add left/right or Run. Hold Crouch to load a jump.')
    span(' if(r.trick&&!r.trick.combo84',' if((e.consume("jump")|e.consume("brake"))&&r.vy',' Bay80.flick(r,d,b,flip75,shove75);\n')
    rep('const rate75=(3.5/(1+.094*r.v))','r.coil80=Sn((r.coil80||0)+t*(e.held.has("crouch")?2.6:-5),0,1);const rate75=(4.15/(1+.085*r.v))')
    rep('Sn(x*3.35,-1.86,1.86)','Sn(x*3.9,-2.25,2.25)')
    rep('t.vy=4.46+Math.min(.85,t.v*.101)','t.vy=4.55+1.17*(t.coil80||0)+Math.min(.92,t.v*.11)')
    rep('t.vert=false,t.trick=null,t.spinLeft=0,this.clip("board_ollie"','t.vert=false,t.trick=null,t.coil80=0,t.spinLeft=0,this.clip("board_ollie"')
    span(' const trick75=r.trick.kind','}let u=this.cur;u.x=r.x',' Bay80.deck(r,f)')
    rep('u.pitch=r.pitch,u.roll=r.roll+r.flip','u.pitch=r.pitch+(r.end80||0),u.roll=r.roll+r.flip')
    rep('e.trick=null,e.flip=0,e.shove=0,this.clip','e.trick=null,e.flip=e.shove=e.end80=e.lift80=0,this.clip')
    rep('r.vy<.5&&l?.built){let S=l.grindNear(r.x,r.z,r.y,.42,.45)','r.vy<.5&&l?.built&&(!r.trick||r.trick.t>=r.trick.dur*.86)&&!(r.noRail80>s.time)){let S=l.grindNear(r.x,r.z,r.y,.54,.38)')
    rep('e.grind={l:s,t:t.t,dir:i,time:0}', 'e.trick&&this.award(e.trick.kind+" to rail",e.trick.pts);e.flip=e.shove=e.end80=e.lift80=0;e.grind={l:s,t:t.t,dir:i,time:0,balance:0}')
    rep('n.time+=t,i.v=Math.max(1.4,i.v-.9*t)','n.time+=t;n.balance+=t*(.92*n.balance+.58*Math.sin(4*n.time)+1.44*(e.axis().x||0));i.roll=n.balance*.26;if(Math.abs(n.balance)>1.18)return this.bail("rail");i.v=Math.max(1.4,i.v-.9*t)')
    rep('i.grind=null,i.air=true,i.airT=.2','i.grind=null,i.noRail80=r.time+.24,i.air=true,i.airT=.2')
    rep('P.parachute.rig(o14,t,o14.arms),s};','P.parachute.rig(o14,t,o14.arms),Bay80.rig(P,o14,t)||s};')
    rep(' // hips low enough for both feet to reach',' People80.gait(Q,P8,e,s,dt,phase,moving,run);\n // hips low enough for both feet to reach')
    rep('v:walk?1.4:0,loop:0','v:walk?(clip===d.run?3.6:1.4):0,loop:0')
    rep('if(e.chatMouth||e.mouth)turn58','if(near&&e.life58?.speaker80)People80.social(Q8,e,s,dt);if(e.chatMouth||e.mouth)turn58')
    rep('const st=Math.min(d,v*dt),ux=dx/d,uz=dz/d,Q8=this.G.peds','''if(v<2.2){
 const target=Math.min(v,Math.sqrt(4.8*Math.max(0,d-stop+.02)));
 v=p.approach80=(p.approach80??Math.min(p.speedNow||.2,v))+(target-(p.approach80??Math.min(p.speedNow||.2,v)))*(-Math.expm1(-dt*7))}
 const st=Math.min(d,v*dt),ux=dx/d,uz=dz/d,Q8=this.G.peds''')
    rep('if(d<stop){p.speedNow=0;p.stuck58=0;return true}', 'if(d<stop){p.speedNow=p.gaitSpeed=p.approach80=0;p.stuck58=0;return true}')
    rep('p.life58=null;p.idle58=null;p.act58=null;p.fight58=false;p.angry58=false;', 'p.approach80=null;p.life58=null;p.idle58=null;p.act58=null;p.fight58=false;p.angry58=false;')
    rep('t.sceneZ-t.z,t.sceneX-t.x),Math.min(1,e*6)','t.sceneZ-t.z,t.sceneX-t.x),-Math.expm1(-e*5.25)')
    rep('if((s.say-=dt)<0){s.say=this.r(4,8);this.say(this.pick(s.p),"chat");if(Math.random()<.3)this.once(this.pick(s.p),"agree")}', 'People80.chat(this,s,dt);')
    rep('this.face(a,b.x,b.z);this.face(b,a.x,a.z);if(c&&s.cAt)this.face(c,(a.x+b.x)/2,(a.z+b.z)/2);if(!s.waved','if(!s.waved')
    rep('s.hi?1.05:1.15,dt','s.hi?1.12:1.24+((a.id+"").length%4)*.045,dt')
    rep('b.x+dx/l*.02,nz=b.z+dz/l*.02','b.x+dx/l*Math.min(.04,dt*.88),nz=b.z+dz/l*Math.min(.04,dt*.88)')
    rep('walk(t,e,s){let i=this.net,n=t.h>>1,a=i.len[n]', 'walk(t,e,s){const x80=t.x,z80=t.z;let i=this.net,n=t.h>>1,a=i.len[n]')
    rep('t.lat01==null&&(t.lat01=.08+this.rand()', '''l=People80.pace(t,l,e);t.lat01==null&&(t.lat01=.08+this.rand()''')
    rep('this.ground(t,e),t.speedNow=l,t.phase=(t.phase+l*e*3.6)%(Math.PI*2),t.pose=t.umb', 'this.ground(t,e),People80.step(t,x80,z80,e,l),t.pose=t.umb')
    rep('const old61=i.t;i.t=Math.min(1,i.t+n*e/i.len)', 'const x80=t.x,z80=t.z;const old61=i.t;n=People80.pace(t,n*(.82+.18*Math.abs(2*i.t-1)),e);i.t=Math.min(1,i.t+n*e/i.len)')
    rep('t.speedNow=n,t.phase=(t.phase+n*e*3.6)%6.283,t.pose=t.umb', 'People80.step(t,x80,z80,e,n),t.pose=t.umb')
    rep('h.speed>d.speed+.05&&Math.abs(d.s-h.s)<2.5&&c(h,f,','if(d.s-h.s<1.38&&h.speed>=d.speed-.05)h.yield80=h.t+.38;h.speed>d.speed+.05&&Math.abs(d.s-h.s)<2.5&&c(h,f,')
    rep('u=r<=l?-1:1;c(t,n,r+u*.22)', 'u=r<=l?-1:1;t.pass80=t.t+.58;e.pass80=e.t+.58;c(t,n,r+u*.22)')
    rep('let y=e*(t.wallT>t.t?1.1:.25)/this.latSpan(n)', 'let y=e*(t.wallT>t.t?1.1:t.pass80>t.t?.73:.25)/this.latSpan(n)')
    for v in ['var bht=','AS=','version:']:rep(v+'"1.9.12"',v+'"1.9.13"')
    return s
if __name__=='__main__':
    src,dst=map(Path,sys.argv[1:]);dst.write_text(build(src.read_text()))
