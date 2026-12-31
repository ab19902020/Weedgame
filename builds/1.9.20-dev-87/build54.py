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
        rep(prefix+'"1.9.19"',prefix+'"1.9.20"')
    def before(a,b):rep(a,b+a)
    before('class Open59 extends Swarm35{',(here/'outbreak.js').read_text()+'\n')
    before('this.open=true;this.wave=1;this.waveKills=0;', 'this.incidents87=new Incidents87(this);')
    rep('this.waveKills=0;this.fires59(dt);','this.waveKills=0;this.fires59(dt);this.incidents87.tick(dt);')
    rep('Math.min(r.lim59-4,4+this.wave*2.6)','this.incidents87.target(r.lim59,this.wave)')
    rep('this.sd59=Math.max(1.1,4.2-this.wave*.4);','this.sd59=this.incidents87.delay(this.wave);')
    rep('const bell28=this.lure28?.until>this.time&&i>2.5&&t.type!==2&&!t.boss35?this.lure28:s;', 'const bell28=this.lure28?.until>this.time&&i>2.5&&t.type!==2&&!t.boss35?this.lure28:(this.open59&&this.bus27?.incidents87?.hear(t,i))||s;')
    rep('const waveBoost=this.swarm35?1+Math.min(.32,(this.bus27.wave-1)*.04):1;', 'const waveBoost=this.swarm35?1+Math.min(.32,(this.bus27.wave-1)*.04)+(this.open59?this.bus27.incidents87?.boost||0:0):1;')
    rep('if(this.combo>=2)sub.push("COMBO x"+mult);if(this.overdrive>0)sub.push("2x DMG "+Math.ceil(this.overdrive)+"s");if(this.crate)sub.push("CRATE "+compass28(p,this.crate));','if(this.combo>=2)sub.push("COMBO x"+mult);if(this.overdrive>0)sub.push("2x DMG "+Math.ceil(this.overdrive)+"s");if(this.crate)sub.push("CRATE "+compass28(p,this.crate));this.incidents87.hud(sub,p);')
    rep('>OUTBREAK  ', '>OUTBREAK  '+"""'+yj(Math.floor(r.time))+'  """)
    before('this.bus27?.clearDrops?.();\n    Object.assign(this,{','this.bus27?.incidents87?.clear();')
    rep('finish(){this.clearDrops();const r=this.r,b=open59best()', 'finish(){this.incidents87.clear();this.clearDrops();const r=this.r,b=open59best()')
    before('c(r.turned59||0,"People turned")','c(this.incidents87.count,"Incidents")+')
    file.write_text(s)
if __name__=='__main__':
    if sys.argv[1]!='--from86':
        subprocess.run([sys.executable,str(here.parent/'1.9.19-dev-86'/'build54.py'),*sys.argv[1:]],check=True)
    upgrade(Path(sys.argv[2])/'app.js')
