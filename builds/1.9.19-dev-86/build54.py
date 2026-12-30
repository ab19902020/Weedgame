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
        rep(prefix+'"1.9.18"',prefix+'"1.9.19"')
    def before(a,b):rep(a,b+a)
    before('const Citizens85=',(here/'people.js').read_text()+'\n')
    rep("if(q.officer)g.events?.emit?.('copShot',{p:q});else","if(q.officer)Street86.assault(g,q);else")
    rep('c.officer?s.events?.emit?.("copShot",{p:c}):s.brawl','c.officer?Street86.assault(s,c):s.brawl')
    before('if(s==="shot"&&n.how!=="bitten")Survival81.hit','if(s!=="shot"&&Street86.down(this.G,t,i,n))return;')

    rep('t.reactT=6+this.rand()*4,t.reactHeading=s.from,t.reactPose="flee"','t.officer?Street86.recover(this.G,t):(t.reactT=6+this.rand()*4,t.reactHeading=s.from,t.reactPose="flee")')
    before('if(h.wound&&(h.wound.t+=t','if(h.officer&&(h.reactT>0||h.law&&h.mode!=="chase"))Street86.recover(i,h);')
    rep('a.hurt61=0;return true}', 'if(a.officer)Street86.recover(sys.G,a);a.hurt61=0;return true}')
    rep('for(let s of this.foot)s.gone=true','for(let s of this.foot)if(!Street86.release(this,s))s.gone=true')
    rep('if(!y||y.dead||Math.hypot(y.x-t.x,y.z-t.z)<2.5){t.gone=true;return}', 'if(!y||y.dead||Math.hypot(y.x-t.x,y.z-t.z)<2.5){if(Street86.release(this,t))this.foot.splice(this.foot.indexOf(t),1);else t.gone=true;return}')
    rep('if(r>.86)return null;const L=this.L.filter','const L=this.L.filter')
    rep('A[o+3]=0;this.C.D[s.row*W58*4+232]', 'A[o+3]=Street86.morph(s.h,x.own);this.C.D[s.row*W58*4+232]')
    before('rest.y.subAssign(z(1).sub(K(-.088', """const hi86=iH.w.div(25).floor(),mid86=iH.w.div(5).floor().sub(hi86.mul(5)),lo86=iH.w.sub(iH.w.div(5).floor().mul(5));
   const chin86=K(-.19,-.12,p.y).mul(z(1).sub(K(-.105,-.015,p.y))),face86=K(-.18,-.07,p.y).mul(z(1).sub(K(.015,.085,p.y)));
   rest.x.addAssign(p.x.mul(lo86.sub(2)).mul(.046).mul(face86));
   rest.y.addAssign(chin86.mul(mid86.sub(2)).mul(.004));
   rest.z.addAssign(face86.mul(z(1).sub(K(.005,.036,p.x.abs()))).mul(K(.005,.042,p.z)).mul(hi86.sub(2)).mul(.0035));
   """)
    before('const n=pool[Math.floor(R(6)*pool.length)%pool.length]','if(!uni&&!e.role58&&!e.officer&&!e.hiVis&&!e.jog58&&!e.old58)pool=Street86.wardrobe(pool,f,night,R);')
    before('const tone=(R(18)-.5)*.34;', 'if(!uni&&!e.role58&&!e.officer&&!e.staff&&!e.hiVis&&!l.work&&!e.rgDance&&!e.dealer63&&!e.rgStyled&&(!e.story&&!e.previewRole))Street86.dress(s,n,set,no,C.suit.includes(n));')
    rep('!s.old&&R(23)<.24','!s.old&&R(23)<.045')
    before('s.stick=s.walk==="walk_stick";','Street86.gait(s,e);')
    rep('limp:s.R(67)<.12?.5+s.R(68)*.5:0','limp:0')
    rep('sway:.75+s.R(62)*.6+(s.f?.2:0),bob:.8+s.R(63)*.4','sway:.79+s.R(62)*.31+(s.f?.07:0),bob:.86+s.R(63)*.24')
    before('const twist=phase*amount*','Street86.stride(Q,e,s,phase,amount,run);')
    rep('rate=r0<1?r0**.6:r0**.74','rate=r0<1?r0**.76:r0**.83')
    rep('r0/rate))','r0/Math.max(.001,rate)))')
    rep('["knock_down","knock_down1","falling_down"][s.h%3]','(s.h&1?"knock_down":"knock_down1")')
    rep('s.upClip||="stand_up"+(1+s.h%3)','s.upClip||="stand_up3"')
    rep('s.kr=fall>.012?.12:o?.09:.26','s.kr=fall>.012?(s.up?.42:.115):o?.09:.26')
    rep('if(e.arm66)hold66(Q8,P8,s.p.J','if(e.arm66&&fall<=.012&&!e.dead)hold66(Q8,P8,s.p.J')
    before('if(e.arm66&&fall<=.012&&!e.dead)hold66','if(e.react?.type==="down")Street86.collapse(this,s,e);')
    before('if(e.drive58){const w=qv58(Q8,4,0,.07,.09)','if(e.react?.type==="down"&&!e.dead&&!e.rag61&&!e.rise61&&!e.flight65&&e.fall>.05)Street86.ground(X);')
    rep('t.react&&!t.react.dead&&t.react.type==="down"&&r!=="shot"?','t.react&&!t.react.dead&&t.react.type==="down"&&r!=="shot"&&n.by!=="player"?')
    rep('for(const q of police.officers||[])','for(const q of police.foot||police.officers||[])')
    file.write_text(s)
if __name__=='__main__':
    if sys.argv[1]!='--from85':
        subprocess.run([sys.executable,str(here.parent/'1.9.18-dev-85'/'build54.py'),*sys.argv[1:]],check=True)
    upgrade(Path(sys.argv[2])/'app.js')
