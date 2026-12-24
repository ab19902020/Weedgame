# every gun in the game: file, builder, sight. Writes out/<file>.glb and out/<file>.json (measurements in the gun's own units)
import sys,json,time;sys.path.insert(0,'.')
from longs import *
hx=lambda s:tuple((int(s[i:i+2],16)/255)**2.2 for i in (0,2,4))
def knife(name,scale=1.1,kind='combat',acc=None):
    g=Gun(name,scale);g.node('gun');h=0
    if kind=='combat': pr=[(4,13),(118,13),(150,9),(176,-3),(168,-9),(140,-13),(4,-13)];L=176
    elif kind=='tanto': pr=[(4,12),(150,12),(160,8),(176,-2),(150,-13),(4,-13)];L=176
    else: pr=[(4,15),(150,16),(172,13),(205,5),(232,-4),(214,-13),(180,-19),(4,-17)];L=232
    b=side(pr,5);ys=[p[1] for p in pr];lo=min(ys)
    # ground faces: slice the flanks to a bevel along the belly
    for sx in (1,-1):
        w=prism([(sx*2.7,3),(sx*8,3),(sx*8,lo-4),(sx*.25,lo-4),(sx*.25,lo)],-5,L+20,'z');b=cut(b,w)
    b=cut(b,*[prism([(sx*1.5,9),(sx*6,10.5),(sx*6,4.5),(sx*1.5,6)],14,L*.62,'z') for sx in (1,-1)])
    if kind=='combat':
        cs=[]
        for i in range(8): cs.append(side([(16+i*6,10.5),(19+i*6,18),(13+i*6,18)],12))
        b=cut(b,cs)
    g.add('gun',b,'grf' if kind!='bowie' else 'brt',.15,1,ang=20,smooth=20)
    g.add('gun',side([(-3,20),(5,20),(6,-19),(1,-24),(-5,-20)],13),'blk' if kind!='bowie' else 'brs',1.6,3)
    m='dwd' if kind=='bowie' else 'pol';S=[(-3,0,8.4,12.6),(-14,0,9.6,13.4),(-30,-.6,10.2,14.4),(-48,0,9.8,13),(-66,-.6,10.4,14.6),(-86,0,10,13.4),(-104,-.4,10.8,15),(-110,-.4,10,14)]
    o=loft([((z,y),w,d,2.7,math.pi/2) for z,y,w,d in S],30)
    if kind!='bowie': o=cut(o,*[tube(z,z+2.6,30,9.4+0,0,0,30,.1) if False else side([(z,-30),(z+2.4,-30),(z+2.4,-12.6),(z,-12.6)],40) for z in range(-96,-16,8)])
    g.add('gun',o,m,.5,1);g.add('gun',loft([((z,-.4),w,d,2.7,math.pi/2) for z,w,d in ((-109,10.6,14.8),(-120,10.2,14.4),(-123,8.4,12.4))],30),'blk' if kind!='bowie' else 'brs',1,2)
    if kind=='bowie': [g.add('gun',pin(z,0,2.6,20.8),'brs',.3,1) for z in (-28,-62,-92)]
    if acc: g.add('gun',box(-8,-5,-13.4,13.4,20.4),'blk',.6,1,col=acc)
    g.pts=dict(grip=(-60,0),gripAxis=(-1,0),blade=(L*.7,0),muzzle=(L,0));g.info.update(kind='knife',gw=10,gd=13.6,bore=0);return g
def rpg(name,scale=1.0):
    g=Gun(name,scale);g.node('gun')
    g.add('gun',lathe([(-520,58),(-505,56),(-440,33),(-428,27),(-300,24),(-292,22),(420,22),(424,25),(450,25),(452,21),(452,19),(400,19),(399.9,.01)],0,0,36),'odg',.4,1)
    g.add('gun',lathe([(-519,54),(-512,54),(-450,24),(-449.9,.01)][::1],0,0,36),'hol',0)
    g.add('gun',lathe([(-150,25),(-140,35),(130,35),(142,25)],0,0,32),'wood',.8,2);[g.add('gun',lathe([(z,35.6),(z+10,35.6)],0,0,32),'blk',.8,1) for z in (-128,108)]
    ar_grip(g,24,-26,'dwd',96,15,21,.24);guard(g,'gun',38,84,-24,-58,10,4,'blk');trigger(g,58,-22,24);g.add('gun',box(6,96,-34,-18,26),'blk',2,2)
    g.add('gun',loft([((z,y),w,d,3.6,t) for z,y,w,d,t in ((-86,-26,13,16,-.2),(-90,-60,13.4,17,-.2),(-104,-116,13,18,-.2))],30),'dwd',1,2)
    g.add('gun',side([(150,20),(240,20),(236,34),(154,34)],22),'blk',2,2);g.add('gun',box(-14,34,20,58,8,22),'blk',2,2);g.add('gun',lathe([(-52,13),(-46,17),(48,17),(56,20),(96,20),(97,17),(90,17),(89.9,.01)],78,26,28),'blk',.6,1);g.add('gun',lathe([(96,17),(96.5,17)],78,26,28),'hol',0)
    fs=cut(side([(330,22),(344,22),(342,64),(332,64)],16),box(300,360,42,54,10));g.add('gun',fs,'blk',.8,1);rs=cut(side([(-40,22),(-26,22),(-28,64),(-38,64)],16),box(-60,0,46,54,5));g.add('gun',rs,'blk',.8,1)
    g.node('rocket',(452,0));g.add('rocket',lathe([(440,18),(470,18),(478,26),(500,40),(560,42.5),(600,40),(690,17),(700,12),(712,12),(722,6),(726,5)],0,0,40),'odg',0);g.add('rocket',lathe([(556,43),(566,43)],0,0,40),'wht',0,col=hx('c8b23a'));g.add('rocket',lathe([(698,12.6),(712,12.6),(724,6.4),(727,5)],0,0,24),'brt',0)
    g.pts.update(fore=(-95,-70),muzzle=(452,0),butt=(-450,0),sight=(-33,50),front=(337,50),tail=(-520,0));g.info.update(kind='rpg',forer=15,gw=15,gd=21,bore=0);return g
def grenade(name,scale=1.0,sticky=False):
    g=Gun(name,scale);g.node('gun')
    if not sticky:
        g.add('gun',lathe([(-34,6),(-32,16),(-22,26),(-6,31.5),(8,31),(22,25),(30,14),(32,9)],0,0,30,'y'),'odg',0);g.add('gun',lathe([(-1.4,32.4),(1.4,32.4)],0,0,30,'y'),'odg',0)
        g.add('gun',lathe([(30,9.5),(44,9.5),(46,7)],0,0,18,'y'),'brt',.6,1);g.node('lever',(8,44));l=side([(-8,47),(12,49),(24,40),(34,16),(35,-14),(32,-14),(30,14),(21,37),(10,45),(-8,44)],12);g.add('lever',l,'grf',.8,1)
        g.node('pin',(0,41));g.add('pin',lathe([(-14,1.2),(16,1.2)],41,0,10,'x',0),'brt',0)
        bm=bmesh.new();R=[]
        for i in range(24):
            a=2*math.pi*i/24;ring=[]
            for j in range(8): b=2*math.pi*j/8;rr=11+1.2*math.cos(b);ring.append(bm.verts.new((16+1.2*math.sin(b),41-11+rr*math.cos(a),rr*math.sin(a))))
            R.append(ring)
        for i in range(24):
            for j in range(8): bm.faces.new((R[i][j],R[(i+1)%24][j],R[(i+1)%24][(j+1)%8],R[i][(j+1)%8]))
        from gunkit import _obj
        g.add('pin',_obj(bm),'brt',0);r=31
    else:
        g.add('gun',lathe([(-14,30),(-12,35),(6,37),(12,33),(14,22),(17,20),(20,12)],0,0,36,'y'),'odg',.4,1);g.add('gun',lathe([(-19,33),(-13,34)],0,0,36,'y'),'rub',0);g.add('gun',lathe([(19,6),(23,6),(24,4)],0,0,20,'y'),'red',0);[g.add('gun',lathe([(-8,3.4),(8,3.4)],0,34*math.cos(a),12,'y',34*math.sin(a)),'brt',0) for a in np.arange(0,6.2,1.0472)];r=34
    g.pts=dict(grip=(0,0),gripAxis=(0,-1),muzzle=(30,30));g.info.update(kind='throw',gw=r,gd=r,bore=0);return g
A=dict(jade=hx('49b28c'),opal=hx('b9c9e8'),cobalt=hx('3f6fe0'),amber=hx('e09a35'),coral=hx('e8674f'))
C={
 'glock_19':(lambda n:beretta(n),{'iron':.40}),'pistol_04':(lambda n:m1911(n),{'iron':.40}),
 'county_hush':(lambda n:striker(n,sup=118,acc=A['jade']),{'iron':.40}),'county_nova':(lambda n:m1911(n,frame='brt',slide='stl',grip='rub',acc=A['opal'],comp=1,silver=True),{'o':'reddot','at':(35.6,-26)}),
 'rg49_flick':(lambda n:striker(n,mag=132,acc=hx('54cdc3'),auto=True,comp=1),{'o':'reddot','at':(34,-30)}),'rg49_crown':(lambda n:m1911(n,zf=134,frame='brt',slide='blu',acc=hx('d8a24c'),silver=True),{'iron':.40}),
 'rg49_kite':(lambda n:striker(n,zf=80,mag=78,short=12,acc=hx('d45b45'),frame='tan'),{'iron':.40}),'rg49_rook':(lambda n:m1911(n,frame='grf',slide='blk',grip='pol',acc=hx('89a899'),sup=126,railed=True),{'o':'reddot','at':(35.6,-26)}),
 'smg_01':(lambda n:uzi(n),{'iron':.36}),'rg49_wasp':(lambda n:uzi(n,bl=178,mag=112,acc=hx('fac04c'),stock=False,short=44),{'o':'reddot','at':(34.2,-20)}),'rg49_metro':(lambda n:uzi(n,bl=310,mag=150,rec='grf',acc=hx('c36f48')),{'o':'tube','at':(34.2,10)}),
 'smg_02':(lambda n:mp5(n,sup=170),{'o':'holo','at':(28.6,30)}),'county_surge':(lambda n:mp5(n,mag=(26,172),acc=A['cobalt'],rec='blu'),{'o':'tube','at':(28.6,40)}),'rg49_flux':(lambda n:mp5(n,mag=(6,196),bl=330,hg=(130,280),acc=hx('6996ee')),{'o':'holo','at':(28.6,34)}),'rg49_silk':(lambda n:mp5(n,mag=(20,140),sup=230,acc=hx('bf86dc'),stock=False),{'o':'holo','at':(28.6,30)}),
 'assault_rifle_01':(lambda n:ar(n),{'o':'holo','at':(20.7,26)}),'county_aurora':(lambda n:ar(n,acc=A['amber'],rec='grf'),{'o':'acog','at':(20.7,60)}),'rg49_warden':(lambda n:ar(n,fur='odg',bl=440,hg=(168,350),acc=hx('788961')),{'o':'tube','at':(20.7,46)}),
 'rg49_fen':(lambda n:ar(n,stock='fixed',fur='tan',bl=500,hg=(168,372),mag=(14,104),acc=hx('5fb1b6')),{'o':'acog','at':(20.7,60)}),'rg49_onyx':(lambda n:ar(n,stock='fixed',fur='smo',bl=560,hg=(168,400),mag=(6,112),acc=hx('7a90b3'),rec='grf'),{'o':'scope','at':(20.7,60)}),
 'akm':(lambda n:ak(n),{'iron':.45}),'rg49_blaze':(lambda n:ak(n,bl=540,drum=True,fur='smo',acc=hx('b75047')),{'o':'tube','at':(26.7,70)}),
 'mossberg_590a1':(lambda n:pump(n),{'iron':.47}),'county_comet':(lambda n:pump(n,bl=430,tubeL=390,fur='wood',acc=A['coral']),{'iron':.47}),'rg49_forge':(lambda n:pump(n,bl=540,tubeL=500,acc=hx('bd6337'),ribbed=True),{'o':'tube','at':(22.7,40)}),'rg49_gauntlet':(lambda n:pump(n,bl=500,tubeL=400,fur='odg',acc=hx('d9bb76'),slug=True),{'o':'tube','at':(22.7,40)}),
 'shotgun_sawed_off':(lambda n:sxs(n),{'iron':.36}),'rg49_badger':(lambda n:sxs(n,bl=205,rec='grf',fur='dwd',acc=hx('6cae9a')),{'iron':.36}),
 'sniper_rifle_02':(lambda n:bolt_rifle(n),{'o':'scope','at':(19.8,60)}),'rg49_atlas':(lambda n:bolt_rifle(n,bl=640,fur='tan',mag=62,acc=hx('b9b8b0')),{'o':'scope','at':(19.8,60)}),
 'combat_knife':(lambda n:knife(n),{}),'rg49_shade':(lambda n:knife(n,kind='tanto',acc=hx('6c91e8')),{}),'rg49_thorn':(lambda n:knife(n,kind='bowie',acc=hx('ca865b')),{}),
 'county_launcher':(lambda n:rpg(n),{'iron':.30}),'frag58':(lambda n:grenade(n),{}),'sticky58':(lambda n:grenade(n,sticky=True),{})}
def main(keys):
    for k in keys:
        reset();f,sg=C[k];g=f(k);r=export(g,f'out/{k}.glb');s=1/1000/g.scale;P=g.pts;I=g.info;p3=lambda q,x=0:[round(x*s,5),round(q[1]*s,5),round(q[0]*s,5)]
        D={'kind':I['kind'],'scale':g.scale,'grip':p3(P['grip']),'gripAxis':[0,round(P['gripAxis'][1],4),round(P['gripAxis'][0],4)],'muzzle':p3(P['muzzle'])}
        for n in ('butt','sight','front','tail','load','blade'):
            if n in P: D[n]=p3(P[n])
        if 'rack' in P: D['rack']=p3(P['rack'],P.get('rackx',0))
        if 'eject' in P: D['eject']=p3(P['eject'],-14 if I['kind']!='pistol' else 0);D['ejectDir']=I['ejectDir']
        if 'fore' in P: D['foreS']=p3(P['fore']);D['fore']=[0,round(P['fore'][1]*s+.016,5),round(P['fore'][0]*s,5)];D['foreR']=round(I['forer']*s,5)
        for n in ('gw','gd','slide','bolt','charge','pump'):
            if n in I: D[n]=round(I[n]*s,5)
        for n in ('hammer','open'):
            if n in I: D[n]=I[n]
        if 'mag' in I: m=I['mag'];D['mag']={'top':p3(m['top']),'ax':[0,round(m['ax'][1],4),round(m['ax'][0],4)],'L':round(m['L']*s,5),**({'drum':1} if m.get('drum') else {})}
        if 'trigger' in g.piv: D['trigger']=p3(g.piv['trigger'])
        # aim a little over the top of a shotgun, clear of the hand and the comb
        up={'break':.019,'pump':.0035}.get(I['kind'],0)
        if 'iron' in sg: D['iron']={'y':round(P['sight'][1]*s+up,5),'z':round(P['sight'][0]*s,5),'er':sg['iron']}
        if 'o' in sg: D['opt']={'o':sg['o'],'at':[0,round(sg['at'][0]*s,5),round(sg['at'][1]*s,5)]}
        json.dump(D,open(f'out/{k}.json','w'));print(k,'tris/verts/KB',r,flush=True)
if __name__=='__main__':
    a=[x for x in sys.argv[1:]];n=list(C) if not a or a[0]=='all' else a
    if len(a)==3 and a[0]=='all': n=n[int(a[1])::int(a[2])]
    main(n)
