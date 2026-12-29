"""Apply to a copy of the Drive dev-79 app.js only."""
from pathlib import Path
import sys

def patch(s):
    def sub(old,new,n=1):
        nonlocal s
        if s.count(old)!=n:
            raise ValueError('Unexpected dev-79 marker: '+old[:72])
        s=s.replace(old,new)
    for marker in ['var bht="1.9.12"', 'AS="1.9.12"', 'version:"1.9.12"', 'class WaterRace79 {']:
        if marker not in s: raise ValueError('Requires unmodified Drive dev-79: '+marker)
    source=Path(__file__).with_name('tour.js').read_text()
    sub('class WaterRace79 {',source+'\nclass WaterRace79 {')
    sub('P.waterRace79=new WaterRace79(P);','CountyTour80.install(WaterRace79);P.waterRace79=new WaterRace79(P);')
    sub("['wr_thames_ski','🌊", "['wr_tour80','Water Tour','Season standings, entry fees and pink slips'],['wr_thames_ski','🌊")
    sub("if(id&&id.startsWith('wr_'))", "if(id==='wr_tour80')return g.waterRace79.tour80();if(id&&id.startsWith('wr_'))")
    sub('this.state = "racing";\n        this.flashBanner("GO!!"', 'if (!this.begin80()) return;\n        this.state = "racing";\n        this.flashBanner("GO!!"')
    sub('const tints = [null, 0xe63946','const tints = [this.entry80 ? CountyTour80.colours[this.entry80.title] : null, 0xe63946')
    sub('ch.material = ch.material.clone();\n            ch.material.color.lerp','ch.material = ch.material.clone();\n            (bObj.racePaint80 ??= []).push(ch.material);\n            ch.material.color.lerp')
    sub('if (b.obj) this.G.scene.remove(b.obj);\n        B.boats.splice','if (b.obj) this.G.scene.remove(b.obj);\n        b.racePaint80?.forEach(m=>m.dispose());\n        B.boats.splice')
    sub('if (r.player) this.finishPlayer();','if (r.player) this.flag80=true;',2)
    sub('// Update live HUD\n      if (this.hud && me)', '''if(this.flag80){this.flag80=false;this.finishPlayer();return}
      if (this.hud && me)''')
    sub('const turnSlow = Math.abs(err) > 0.7 ? 0.68 : 1.0;', '''const ahead=this.gates[(r.gate+1)%this.gates.length];
    const corner=Math.abs(Math.sin((Math.atan2(ahead.z-gt.z,ahead.x-gt.x)-ang)*.5));
    const remaining=Math.hypot(tx-b.x,tz-b.z);
    const speed=Math.hypot(b.vx,b.vz);
    const turnSlow=Math.abs(err)>.7?.68:1-.43*corner*k3(1-remaining/(speed*2+24),0,1);
    if(remaining>145&&Math.abs(err)<.1&&b.boostT<=0&&this.time>=(r.nextBoost80??(5+r.idx))){
      b.boostT=1.15;r.nextBoost80=this.time+14+r.idx;
    }''')
    sub('const steer = k3(err * 2.1, -1, 1);\n    // Gentle rubber-banding', '''let avoid=0;
    for(const other of this.racers){
      if(other===r||other.finTime!=null)continue;
      const x=other.boat.x-b.x,z=other.boat.z-b.z;
      const front=x*Math.cos(b.h)+z*Math.sin(b.h),side=z*Math.cos(b.h)-x*Math.sin(b.h);
      if(front>0&&front<16&&Math.abs(side)<4)avoid-=(Math.sign(side)||1)*(1-front/16)*.65;
    }
    const steer = k3(err * 2.1+avoid, -1, 1);
    // Gentle rubber-banding''')
    sub('b.x += (tx - b.x) * Math.min(1, dt * 1.4);\n      b.z += (tz - b.z) * Math.min(1, dt * 1.4);','''const depth=a=>this.G.boat.depth(b.x+Math.cos(a)*10,b.z+Math.sin(a)*10);
      const side=depth(b.h+.85)>depth(b.h-.85)?1:-1;
      this.G.boat.drive(b,dt,{gas:.35,brake:.2,steer:side});
      return;''')
    sub('(me.passed % this.gates.length + 1) + "/" + this.gates.length','(me.gate||this.gates.length) + "/" + (this.gates.length-(this.course.mode==="river"?1:0))')
    sub('const target = c.mode === "sea"', 'const target = c.start80 ?? (c.mode === "sea"')
    sub(': c.anchors[0];', ': c.anchors[0]);')
    sub('const ready = G.tiles.terrain(target.x, target.z)', 'const ready = (c.points80 && tries>=5) || G.tiles.terrain(target.x, target.z)')
    sub('const pts = this.buildCoursePoints(c);','const pts = c.points80 || this.buildCoursePoints(c);')
    sub('const target = this.course.mode === "sea"', 'const target = this.course.return80 ?? (this.course.mode === "sea"')
    sub(': this.course.anchors[0];', ': this.course.anchors[0]);')
    sub('const gy = this.G.tiles.ground?.(target.x, target.z, 30)', 'this.G._needGround=true; const gy = target.y ?? this.G.tiles.ground?.(target.x, target.z, 30)')
    return s

if __name__=='__main__':
    src,dst=map(Path,sys.argv[1:])
    result=patch(src.read_text())
    with dst.open('x') as f:f.write(result)
