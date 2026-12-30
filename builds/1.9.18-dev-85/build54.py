from pathlib import Path
import subprocess,sys
here=Path(__file__).resolve().parent
def upgrade(file):
    s=file.read_text()
    def rep(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:95],s.count(a))
        s=s.replace(a,b)
    for prefix in ['var bht=', 'AS=', 'version:']:
        rep(prefix+'"1.9.17"',prefix+'"1.9.18"')
    rep('const People80=',(here/'neighbours.js').read_text()+'\nconst People80=')
    def before(a,b):rep(a,b+a)
    before('let a=i.world.cur.rain;for(let h of this.list){if(h._rk==null','Citizens85.tick(this,t,e);')
    before('const desired=target*(t.yield80>t.t?.59:1);','target=Citizens85.pace(t,target);')
    before('f<c&&(c=Math.max(.01,f),h=0,d=null)','f=Math.min(f,Citizens85.stop(t,e)),')
    before('if(near&&e.life58?.speaker80)People80.social(Q8,e,s,dt);','if(near&&fall<=.012&&!s.stickHead)Citizens85.pose(Q8,e,s,dt,this.now);')
    rep('let L=e.look58||0;const me=P.brothers?.me;if(!L&&me','let L=e.look58||Citizens85.look(e);const me=P.brothers?.me;if(!L&&Citizens85.notice(e,s,this.now)&&me')
    before('if(g>.02)turn58(Q,HD58','if(!o.pas&&g<.02)turn58(Q,HD58,ax58(0,1,0,Math.max(-.32,Math.min(.32,(o.turn||0)*.24))));')
    before('let l=Math.hypot(e-t.x,s-t.z),c=r.route&&','if(a&&(!r.route||r.route.how==="go")){const v=Citizens85.flank(this,t,e,s);e=v[0];s=v[1]}')
    rep('const value=2.35*Math.cos(da)','const value=2.35*Math.cos(da)-Citizens85.crowd(p,nx,nz)')
    file.write_text(s)
if __name__=='__main__':
    if sys.argv[1]!='--from84':
        subprocess.run([sys.executable,str(here.parent/'1.9.17-dev-84'/'build54.py'),*sys.argv[1:]],check=True)
    upgrade(Path(sys.argv[2])/'app.js')
