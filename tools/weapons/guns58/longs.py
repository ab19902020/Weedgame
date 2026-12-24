from pistols import *
def ar_grip(g,z,y,mat='pol',L=92,w=13.4,d=22,rake=.33,n='gun',acc=None):
    ax=(-rake,-math.sqrt(1-rake*rake));at=lambda s,o=0:(z+ax[0]*s-o*ax[1],y+ax[1]*s+o*ax[0]);tl=math.atan2(ax[0],-ax[1])
    S=[(-10,-1,w-1,d-2,3.6),(6,-2,w-.4,d-1.4,3),(18,-1,w,d-.6,3),(30,1.4,w+.4,d+1.4,2.8),(42,-.6,w+.4,d-.2,3),(60,.6,w+.4,d+.8,3),(L-4,1.6,w+.2,d+2.6,3),(L,1.6,w-1.4,d+1.4,3)]
    g.add(n,loft([(at(s,o),a,b,e,tl) for s,o,a,b,e in S],36),mat,.6,1)
    if acc:
        for sx in (1,-1): c=at(48);g.add(n,pin(c[0],c[1],6.4,.9,28,sx*(w+.6)),'brs',.3,1,col=acc)
    g.pts.update(grip=at(42),gripAxis=ax);g.info.update(gw=w,gd=d);return at
def curved_mag(g,top,L,d0,d1,w,curve,rake=0,n='mag',mat='grf',ribs=5,base=9,basemat=None,rounds=2,cal=(5.6,45,22),win=False):
    # an arc of rings from the feed lips down: curve in degrees over its length (forward), the round's radius, length and bullet
    g.node(n,top);R=[];N=10;ang=math.radians(rake);z,y=top;P=[]
    for i in range(N+1):
        s=i/N;P.append(((z,y),d0+(d1-d0)*s,ang));st=L/N;z+=math.sin(ang)*st;y-=math.cos(ang)*st;ang+=math.radians(curve)/N
    def ring(p,kw,kd,add=0): (c,dp,a)=p;return (c,w/2*kw+add,dp/2*kd+add,6,a)
    g.add(n,loft([ring(p,1,1) for p in P],28),mat,.4,1)
    for i in range(ribs):
        s=.32+.56*i/max(1,ribs-1);k=s*N;i0=min(int(k),N-1);f=k-i0;a,b=P[i0],P[i0+1];mz=lambda u:((a[0][0]*(1-u)+b[0][0]*u,a[0][1]*(1-u)+b[0][1]*u),a[1]*(1-u)+b[1]*u,a[2]*(1-u)+b[2]*u);p=mz(f);q=mz(min(1,f+.42*10/N*.5));g.add(n,loft([ring(p,1,1,-.2),ring(p,1,1,.9),ring(q,1,1,.9),ring(q,1,1,-.2)],28),mat,0)
    e=P[-1];(z,y),dp,a=e;g.add(n,loft([((z-math.sin(a)*1,y+math.cos(a)*1),w/2+1.6,dp/2+2,6,a),((z+math.sin(a)*base*.8,y-math.cos(a)*base*.8),w/2+2,dp/2+2.8,6,a),((z+math.sin(a)*base,y-math.cos(a)*base),w/2+.6,dp/2+1.6,6,a)],28),basemat or mat,.6,1)
    r,l,bl=cal
    for i in range(rounds):
        o=lathe([(-l*.52,r*.98),(-l*.5,r*1.03),(-l*.46,r*.9),(-l*.44,r),(l*.22,r*.94),(l*.30,r*.66),(l*.40,r*.64)],0,0,16);b=lathe([(l*.40,r*.62),(l*.40+bl*.45,r*.56),(l*.40+bl*.8,r*.3),(l*.40+bl,.3)],0,0,16)
        for q,m in ((o,'brs'),(b,'cop')): move(q,(1 if i%2 else -1)*(w/2-r-1.6),top[1]+1.5-i*r*1.5,top[0]-l*.10);g.add(n,q,m,0)
    g.info['mag']={'top':top,'ax':(math.sin(math.radians(rake+curve*.5)),-math.cos(math.radians(rake+curve*.5))),'L':L}
def mhole(z0,z1,y,r,k=4): return [(z0,y-r),(z1,y-r)]+[(z1+r*math.sin(math.pi*i/k),y-r*math.cos(math.pi*i/k)) for i in range(1,k)]+[(z1,y+r),(z0,y+r)]+[(z0-r*math.sin(math.pi*i/k),y+r*math.cos(math.pi*i/k)) for i in range(1,k)]
def handguard(g,z0,z1,r,mat='blk',top=None,y=0,slots=True,rails=False,sides=8):
    R=r/math.cos(math.pi/sides);pts=[(R*math.cos(2*math.pi*(i+.5)/sides),y+R*math.sin(2*math.pi*(i+.5)/sides)) for i in range(sides)];o=sect(pts,z0,z1);cs=[]
    if slots:
        z=z0+14
        while z<z1-22:
            for q in range(3): cs.append(rot(side(mhole(z,z+12,y,3.6),90),q*45+(0),(0,y),'Z'))
            z+=26
    cs.append(cyl(z1-60,z1+5,r-3.4,y,0,24));o=cut(o,cs);g.add('gun',o,mat,.6,1)
def m_brake(g,z,L,r,n='gun',y=0,mat='blk'):
    o=lathe([(z-4,r*.8),(z,r),(z+L,r),(z+L,r*.45),(z+L-20,r*.45),(z+L-20.1,.01)],y,0,28);cs=[]
    k=z+10
    while k<z+L-9: cs+=[box(k,k+5,y-3.6,y+3.6,60),box(k,k+5,y+2,y+60,7)];k+=10
    g.add(n,cut(o,cs),mat,.4,1);return z+L
def ar(name,scale=1.35,hg=(168,330),bl=420,mag=(30,150),stock='tele',rec='blk',fur='smo',acc=None,sup=0,topr=True,opt=None,long=0):
    g=Gun(name,scale);g.node('gun')
    # upper: rounded tube with the rail; lower: the profile with its magazine well
    up=sect(sym([(9,17),(13.5,13),(15,6),(15,-8),(12,-13)]),-62,150);up=cut(up,side([(78,-5),(126,-5),(126,9),(78,9)],14,-14));g.add('gun',up,rec,1,2)
    g.add('gun',cyl(-70,-60,13.2,0,0,32),rec,.6,1)
    lo=side([(-62,-12),(150,-12),(150,-18),(140,-22),(139,-70),(132,-74),(78,-68),(76,-34),(66,-34),(18,-34),(6,-40),(-8,-40),(-26,-34),(-40,-24),(-62,-20)],23);g.add('gun',lo,rec,1.3,2)
    g.add('gun',side([(142,-22),(144,-70),(134,-76),(76,-70),(74,-60),(138,-62)],26),rec,1.6,2)      # flared well
    guard(g,'gun',19,66,-32,-62,11,4,rec)
    for z,y in ((-34,-16),(122,-16),(28,-25),(6,-25)): g.add('gun',pin(z,y,3.1,24.6),'drk',.4,1)
    g.add('gun',side([(6,-19),(20,-17),(22,-20),(8,-26)],2.4,12.8),rec,.7,1);g.add('gun',pin(70,-30,4.4,27.6,20),rec,.7,1);g.add('gun',side([(66,-12),(80,-12),(80,-24),(70,-24)],3,12.4),rec,.8,1)
    g.add('gun',side([(74,10),(130,10),(130,12.4),(74,12.4)],2,-15.4),rec,.4,1);g.add('gun',cyl(56,72,6,2,-13.5,20),rec,.8,1)                        # port cover hinge, forward assist
    rail(g,'gun',-60,(hg[1]-4 if topr else 148),15.5,21,rec)
    handguard(g,150,hg[1],22,fur if fur!='smo' else 'blk',y=-1,slots=True)
    g.add('gun',lathe([(148,17),(156,17.4),(158,15)],0,0,30),rec,.4,1)
    g.add('gun',lathe([(150,9.5),(bl-60,9),(bl-58,8),(bl,8)],0,0,24),'drk',0);zm=m_brake(g,bl,42,10.6)
    if sup: zm=suppressor(g,'gun',bl+2,sup,19,0)
    # bolt carrier seen through the port, charging handle
    g.node('bolt');b=cyl(-30,124,9.4,1,0,24);b=cut(b,box(92,104,2,20,8));g.add('bolt',b,'brt',.5,1);g.info['bolt']=62
    g.node('charge');g.add('charge',side([(-66,11.6),(20,11.6),(20,15),(-66,15)],9),rec,.5,1);g.add('charge',side([(-76,10.6),(-64,10.6),(-62,16.4),(-76,16.4)],36),rec,1.2,2);g.info['charge']=58
    at=ar_grip(g,-6,-34,'pol',acc=acc);trigger(g,38,-30,24)
    g.add('gun',cyl(-200,-62,14.8,-1,0,30),'drk',.5,1)
    if stock=='tele':
        s=side([(-262,20),(-110,18),(-106,10),(-108,-16),(-140,-20),(-196,-34),(-236,-96),(-262,-100)],36);s=cut(s,side([(-232,-24),(-206,-36),(-240,-82),(-244,-40)],60));g.add('gun',s,fur,4,3);g.add('gun',side([(-272,20),(-258,22),(-258,-102),(-268,-100)],38),'rub',2.4,2);bz=-272
    elif stock=='fixed':
        g.add('gun',loft([((z,y),w,d,3.4,math.pi/2) for z,y,w,d in ((-62,-2,17,19),(-110,-8,17,24),(-180,-22,18,40),(-268,-34,19,60))],30),fur,1,2);g.add('gun',loft([((z,-34),w,d,3.4,math.pi/2) for z,w,d in ((-266,19.4,61),(-280,19,60))],30),'rub',1.4,2);g.add('gun',side([(-240,20),(-140,18),(-138,32),(-234,34)],26),fur,3,2);bz=-280
    curved_mag(g,(109,-20),mag[1],58,60,23,mag[0]*.55,-2,mat='grf' if not acc else 'pol',base=10,basemat='pol',cal=(4.6,44,14))
    if acc:
        g.add('gun',box(160,hg[1]-8,-2,2,46.4),'blk',.6,1,col=acc)
    g.pts.update(fore=((hg[0]+hg[1])/2+10,-23),muzzle=(zm,0),butt=(bz,-22),sight=(-20,38),eject=(102,2),rack=(-68,14),tail=(-62,0));g.info.update(kind='ar',forer=22,rail=20.7,bore=0,ejectDir=(-1,.35,-.1));g.zm=zm;return g
def ak(name,scale=1.35,bl=470,mag=(40,200),drum=False,rec='blk',fur='wood',acc=None,fold=False):
    g=Gun(name,scale);g.node('gun')
    g.add('gun',side([(-70,-26),(178,-26),(180,-4),(176,8),(-66,8),(-72,-4)],30),rec,1.4,2)
    cv=sect(sym([(6,23),(11.5,20),(14.4,14),(14.6,6)]),-68,118);cv=topgrooves(cv,-40,96,22,23.4,60,1.1,.28);cv=cut(cv,side([(58,0),(124,0),(124,16),(58,16)],10,-16));g.add('gun',cv,rec,1,2)
    for z in (-52,-30,64,92,160): g.add('gun',pin(z,-18,2.8,31.4),'drk',.5,1)
    g.add('gun',side([(10,0),(56,3),(58,-3),(20,-14),(8,-12)],2.6,-16.2),rec,.8,2);g.add('gun',side([(30,-9),(62,-20),(60,-23),(28,-13)],4,-18),rec,1,2)   # selector
    g.add('gun',side([(70,-26),(152,-26),(148,-34),(74,-34)],27),rec,1.2,2);g.add('gun',side([(66,-28),(75,-28),(70,-48),(64,-46)],9),rec,1.2,2)
    guard(g,'gun',18,62,-24,-56,9,3.6,rec)
    # sight block, gas tube, barrel, front sight, slanted brake
    g.add('gun',side([(116,4),(168,4),(168,24),(150,31),(126,31),(116,22)],24),rec,1.4,2);sl=side([(122,31),(168,35),(168,38),(122,36.4)],11);g.add('gun',cut(sl,box(118,126,33.6,50,2.6)),rec,.5,1);g.add('gun',side([(120,31),(126,31),(126,40),(120,40)],14) if False else cut(side([(120,32),(125,32),(125,41),(120,41)],14),box(110,130,37,50,2.4)),rec,.4,1)
    g.add('gun',cyl(170,352,8.4,0,0,26),'drk',.4,1);g.add('gun',cyl(330,bl,7.4,0,0,26),'drk',.4,1);g.add('gun',cyl(166,352,9.2,21,0,26),rec,.5,1)
    g.add('gun',side([(340,-8),(368,-8),(372,10),(362,30),(344,31),(340,24)],19),rec,1.6,2)
    fs=side([(bl-34,-10),(bl-12,-10),(bl-12,8),(bl-18,30),(bl-28,30),(bl-34,8)],16);g.add('gun',fs,rec,1.4,2);ears=side([(bl-29,28),(bl-17,28),(bl-19,46),(bl-27,46)],16);ears=cut(ears,box(bl-40,bl,32,60,10));g.add('gun',ears,rec,.8,2);g.add('gun',cyl(bl-24.4,bl-21.6,1.5,37,0,12) if False else lathe([(30,1.4),(41,1.1)],bl-23,0,12,'y') if False else box(bl-24.4,bl-21.8,28,41,2.4),rec,.3,1)
    b=lathe([(bl-2,10),(bl+30,10),(bl+30,6),(bl+4,6),(bl+3.9,.01)],0,0,26);b=cut(b,side([(bl+18,-20),(bl+40,-20),(bl+40,20),(bl+34,20)],60));g.add('gun',b,rec,.5,1);zm=bl+30
    g.add('gun',cyl(200,bl-20,2.2,-12.5,0,10),'drk',.3,1)   # cleaning rod
    fr='wood' if fur=='wood' else fur
    lo=loft([((z,y),w,d,4,math.pi/2) for z,y,w,d in ((178,-7,18,15),(186,-9,20.5,17.5),(236,-10,22,19),(290,-10,21,18),(334,-8,18.6,15.6),(338,-8,17,14))],34);g.add('gun',lo,fr,.6,2)
    up=loft([((z,y),w,d,3.6,math.pi/2) for z,y,w,d in ((180,21,13,10),(186,22,15,12.6),(300,22,14.4,12),(306,21,12.4,10))],30);g.add('gun',up,fr,.6,2)
    if fur!='wood': rail(g,'gun',188,300,33,20,rec)
    rail(g,'gun',-50,112,21.5,20,rec) if fur!='wood' else None
    # carrier with its handle
    g.node('bolt');g.add('bolt',box(20,118,2,17,20),'brt',2,2);h=lathe([(-15,4),(-28,4.6),(-37,4.4),(-39,2.6)],9,0,16,'x',104);g.add('bolt',h,'brt',.3,1);g.info['bolt']=70
    at=ar_grip(g,-8,-26,'pol' if fur!='wood' else 'dwd',90,14,20,.31,acc=acc);trigger(g,38,-24,24)
    st=loft([((z,y),w,d,3.6,math.pi/2) for z,y,w,d in ((-66,-10,14,17),(-84,-11,15.6,19),(-140,-19,17.4,27),(-230,-40,19.6,47),(-292,-54,20.6,60))],34);g.add('gun',st,fr,.7,2);g.add('gun',loft([((z,-54),w,d,3.6,math.pi/2) for z,w,d in ((-290,20.9,60.6),(-298,20.4,59))],34),'drk',.7,1)
    if drum:
        g.node('mag',(108,-22));g.add('mag',side([(80,-20),(136,-20),(140,-70),(78,-70)],25),'grf',1,2)
        for x,k in ((0,1),):
            d=lathe([(-29,30),(-27,58),(-24,61),(24,61),(27,58),(29,30)],-112,0,44,'x',112);g.add('mag',d,'grf',.6,1)
        for i in range(8): a=math.pi*2*i/8;
        for sx in (1,-1): g.add('mag',pin(112,-112,17,4,30,sx*29),'blk',.8,2);[g.add('mag',rot(box(108,116,-164,-134,3,sx*28.6),i*45,(112,-112)),'blk',.7,1) for i in range(8)]
        o=lathe([(-23,5.4),(8,5),(14,3.8),(17,3.7)],0,0,16);move(o,-3,-18,108);g.add('mag',o,'brs',0);g.info['mag']={'top':(108,-22),'ax':(0,-1),'L':150,'drum':True}
    else: curved_mag(g,(108,-20),mag[1],60,66,25,mag[0],4,mat='grf' if not acc else 'blk',ribs=4,base=7,cal=(5.6,39,17))
    if acc: g.add('gun',box(196,326,-12,-8,44.6),'blk',.6,1,col=acc)
    g.pts.update(fore=(255,-29),muzzle=(zm,0),butt=(-298,-52),sight=(122,39.4),front=(bl-23,39.4),eject=(88,12),rack=(104,9),rackx=-34,tail=(-68,0));g.info.update(kind='ak',forer=21,rail=26.7 if fur!='wood' else None,bore=0,ejectDir=(-.9,.55,.1));return g
def pump(name,scale=1.35,bl=470,rec='blk',fur='smo',acc=None,tubeL=430,ribbed=False,slug=False):
    g=Gun(name,scale);g.node('gun')
    r=side([(-66,-16),(-60,-26),(120,-27),(132,-20),(134,14),(126,18),(-30,18),(-56,8),(-66,-4)],31);r=cut(r,side([(40,-4),(108,-4),(108,13),(40,13)],14,-16),side([(26,-40),(112,-40),(112,-24),(26,-24)],17));g.add('gun',r,rec,2.6,3)
    g.add('gun',tube(130,bl,11.6,9.2,5,0,32),'drk',.5,1);g.add('gun',lathe([(130,13),(tubeL-8,13),(tubeL-7,14),(tubeL+6,14),(tubeL+9,11),(tubeL+10,5)],-19,0,30),rec,.3,1)
    g.add('gun',box(bl-60,bl-48,-20,6,8) if tubeL>bl-70 else box(tubeL-30,tubeL-18,-19,5,10),rec,1,2)
    if ribbed or slug: rail(g,'gun',-20,120,17.5,20,rec)
    else: g.add('gun',cut(box(140,bl-8,17,20.6,7),*[box(z,z+16,10,19,20) for z in range(150,int(bl)-30,26)]),rec,.3,1)
    g.add('gun',box(bl-22,bl-12,15,24,5),rec,.8,1);g.add('gun',lathe([(bl-22.6,2),(bl-12,2)],26,0,14),'tri',0)
    if not (ribbed or slug): rs=side([(-28,17),(-8,17),(-10,25),(-26,25)],14);g.add('gun',cut(rs,box(-40,0,21.6,40,3.4)),rec,.6,1)
    guard(g,'gun',-14,34,-24,-54,10,4,rec);trigger(g,14,-22,24)
    g.add('gun',pin(44,-16,2.8,32),'drk',.4,1);g.add('gun',pin(-20,-16,2.8,32),'drk',.4,1);g.add('gun',pin(-20,-30,4,12,16),rec,.5,1)
    # shells in a carrier on the left side
    for i in range(4 if not slug else 5):
        z=-14+i*24;g.node('gun');g.add('gun',lathe([(-24,10.6),(-23,11),(-17,11),(-16.6,10.1),(33,10.1),(35,8.4)],0,25.5,18,'y',z),'shl' if not slug else 'odg',0);g.add('gun',lathe([(-24.4,10.8),(-23,11.2),(-14,11.2),(-13.8,10.2)],0,25.5,18,'y',z),'brs',0)
    g.add('gun',box(-26,(94 if not slug else 106),-10,6,5,15.6),'pol',.8,1);g.add('gun',box(-26,(94 if not slug else 106),-7,2,2.6,36),'pol',.6,1)
    # the bolt behind the port, the fore-end on its bars
    g.node('bolt');g.add('bolt',box(34,112,-3,12,22),'brt',1.6,2);g.info['bolt']=62
    g.node('pump');p=sect([(x,y-19) for x,y in sym([(10,18.5),(18.5,14),(21,2),(20,-10),(12,-18.6)])],206,322);p=cut(p,cyl(200,330,13.2,-19));p=grooves(p,216,314,9,-36,-6,41,1.7);p=topgrooves(p,216,314,9,-37.6+0,60,-1.6) if False else p;g.add('pump',p,fur if fur!='wood' else 'wood',1.4,2)
    for sx in (1,-1): g.add('pump',box(112,212,-14,-8,2.4,sx*12.4),'drk',.5,1)
    g.info['pump']=82
    if fur=='wood':
        st=loft([((z,y),w,d,3.2,math.pi/2) for z,y,w,d in ((-56,-8,14,17),(-84,-18,13.4,17),(-112,-30,14,20),(-150,-36,16,30),(-240,-46,18.6,46),(-300,-54,19.6,60))],34);g.add('gun',st,'wood',.6,2);bz=-312;ax=(-.72,-.69);g.pts.update(grip=(-80,-17),gripAxis=ax);g.info.update(gw=13.6,gd=18)
        by=-54
    else:
        at=ar_grip(g,-46,-22,'pol',92,14,20,.42,acc=acc);st=side([(-60,12),(-60,-22),(-120,-26),(-200,-46),(-290,-93),(-299,-92),(-299,6),(-292,10)],36);st=cut(st,side([(-190,-14),(-130,-12),(-140,-20),(-190,-34)],60));g.add('gun',st,fur,5,3);bz=-312;by=-42
    g.add('gun',loft([((z,by),w,d,3.4,math.pi/2) for z,w,d in ((-296,18.6,52),(-312,18.4,53))],30),'rub',1.4,2)
    if acc: g.add('pump',box(222,306,-22,-18,43),'blk',.6,1,col=acc)
    # a loose shell for the hand that loads it
    g.node('shell',(0,0));g.add('shell',lathe([(-34,10.6),(-33,11),(-27,11),(-26.6,10.1),(30,10.1),(32,8.4)],0,0,20),'shl' if not slug else 'odg',0);g.add('shell',lathe([(-34.2,10.8),(-33,11.2),(-16,11.2),(-15.8,10.2)],0,0,20),'brs',0)
    g.pts.update(fore=(264,-39),muzzle=(bl,5),butt=(bz,by),sight=(-18,28 if not(ribbed or slug) else 30),front=(bl-17,28),eject=(74,4),load=(66,-34),tail=(-60,0));g.info.update(kind='pump',forer=20,rail=22.7 if (ribbed or slug) else 18,bore=5,ejectDir=(-1,.3,-.1),shell=True);return g
def sxs(name,scale=1.55,bl=270,rec='brt',fur='wood',acc=None,short=0):
    # side by side, cut down: the barrels drop on their hinge
    g=Gun(name,scale);g.node('gun')
    g.add('gun',side([(-74,-10),(-60,-22),(26,-24),(36,-16),(36,-6),(4,-6),(4,17),(-40,17),(-66,6)],46),rec,3,3)
    for sx in (1,-1): g.add('gun',side([(-52,-14),(-6,-16),(-2,8),(-44,8)],1.6,sx*23),'stl' if rec!='stl' else 'brt',1.2,1);g.add('gun',pin(18,-13,4.4,1.6,20,sx*23.2),'brt',.5,1)
    g.add('gun',side([(-52,17),(-14,17),(-18,21),(-46,21)],8),rec,1.2,2)
    for sx in (1,-1):
        h=side([(-60,8),(-50,8),(-50,20),(-58,31),(-70,35),(-73,31),(-63,24)],7,sx*10);g.add('gun',h,'drk',1.4,2)
    guard(g,'gun',-44,8,-20,-48,9,3.6,rec);trigger(g,-8,-18,22,'drk');g.add('gun',side([(-26,-16),(-20,-16),(-19,-34),(-22,-35),(-27,-24)],6),'drk',1.1,2)
    st=loft([((z,y),w,d,3,t) for z,y,w,d,t in ((-60,-6,20,17,-1.5),(-82,-10,17,18,-1.3),(-103,-22,15.6,20,-1.0),(-121,-44,15.4,21.4,-.68),(-137,-76,16.6,24,-.46),(-147,-98,17,24.6,-.44))],34);st=st;g.add('gun',st,fur,.8,2)
    g.node('barrels',(18,-13))
    for sx in (1,-1): g.add('barrels',lathe([(5,13.4),(40,12.6),(bl,11.2),(bl,9.4),(bl-60,9.4),(bl-60.1,.01)],4,sx*12.6,30),'blu',.3,1);g.add('barrels',lathe([(4.2,12.6),(5.4,12.6)],4,sx*12.6,24),'brt',0)
    g.add('barrels',box(5,bl-2,6,15.6,9),'blu',.8,1);g.add('barrels',box(5,bl-2,-6,2,8),'blu',.8,1);g.add('barrels',lathe([(bl-10,2.2),(bl-4,1.6)],17.6,0,14),'brs',0)
    fo=loft([((z,y),w,d,3.2,math.pi/2) for z,y,w,d in ((38,-10,21,10),(46,-13,23.6,13.6),(110,-14,24,14.4),(160,-12,22,12),(170,-9,18,8))],34);g.add('barrels',fo,fur,.6,2)
    if acc: g.add('barrels',pin(100,-14,6,.9,26,24.2),'brs',.3,1,col=acc)
    for sx,n in ((1,'shellA'),(-1,'shellB')):
        g.node(n,(4,4));g.add(n,lathe([(4-66,8.6) if False else (4,10.6),(5,11),(9,11),(9.2,10),(64,10),(66,8.4)],4,sx*12.6,20),'shl',0);g.add(n,lathe([(3.6,10.8),(4.6,11.3),(20,11.3),(20.2,10.1)],4,sx*12.6,20),'brs',0)
    g.pts.update(grip=(-116,-38),gripAxis=(-.45,-.893),fore=(108,-29),muzzle=(bl,4),sight=(-34,22),front=(bl-7,20),eject=(4,4),tail=(-66,8));g.info.update(kind='break',forer=23,gw=16,gd=22,bore=4,shell=True,open=34,ejectDir=(-.2,.9,-.5));return g
def bolt_rifle(name,scale=1.35,bl=560,fur='odg',rec='blk',acc=None,mag=70,sup=0):
    g=Gun(name,scale);g.node('gun')
    g.add('gun',lathe([(-62,13),(-58,15),(150,15.6),(152,14)],0,0,32),rec,.4,1);g.nodes['gun'][-1]=(cut(g.nodes['gun'][-1][0],side([(40,-3),(112,-3),(112,40),(40,40)],20,-13)),rec,38,None)
    g.add('gun',lathe([(150,14),(190,13.4),(260,11),(bl,9.4)],0,0,30),'drk',0);zm=m_brake(g,bl,54,13.4)
    if sup: zm=suppressor(g,'gun',bl+2,sup,22,0)
    rail(g,'gun',-52,40,14.6,21,rec);rail(g,'gun',112,176,14.6,21,rec)
    # chassis stock with a thumbhole
    s=side([(-60,-2),(188,-2),(322,-4),(326,-16),(316,-30),(180,-36),(146,-44),(70,-44),(64,-30),(20,-30),(4,-34),(-30,-34),(-62,-30),(-110,-34),(-160,-72),(-292,-96),(-302,-92),(-304,6),(-296,12),(-190,14),(-150,2),(-110,0),(-90,4)],42);s=cut(s,side([(-60,-10),(-112,-14),(-128,-28),(-108,-46),(-72,-46),(-58,-34)],80),side([(-200,-30),(-262,-36),(-266,-66),(-214,-58)],80),cyl(-70,330,12.4,2));g.add('gun',s,fur,5,3)
    g.add('gun',side([(-258,14),(-160,12),(-162,24),(-172,28),(-248,30),(-258,26)],34),fur,5,3)
    g.add('gun',loft([((z,-42),w,d,3.6,math.pi/2) for z,w,d in ((-300,20,54),(-318,19.4,55))],30),'rub',1.4,2)
    ar_grip(g,-22,-28,'pol' if fur!='wood' else 'dwd',92,14.6,21,.26,acc=acc)
    guard(g,'gun',8,56,-28,-60,11,4,rec);trigger(g,30,-26,24)
    g.add('gun',side([(196,-34),(320,-28),(320,-33),(196,-39)],16),rec,1.2,1)
    # folded bipod
    for sx in (1,-1): g.add('gun',lathe([(196,5),(300,4.4),(300,6),(310,6)],-38,sx*17,18),rec,.4,1)
    g.add('gun',box(300,322,-44,-28,40),rec,2,2)
    g.node('bolt',(0,0));g.add('bolt',cyl(-94,112,9.4,0,0,26),'brt',.5,1);g.add('bolt',lathe([(-108,7),(-106,9.4),(-92,10.6),(-90,9)],0,0,24),'drk',.3,1)
    h=lathe([(-8,4.4),(-32,3.8),(-46,4)],0,0,16,'x',-46) ;g.add('bolt',rot(h,22,(0,0),'Z') if False else h,'brt',.3,1);g.add('bolt',lathe([(-60,2),(-58,7),(-50,8.4),(-44,6),(-43,3.6)],0,0,20,'x',-46),'blk',.3,1);g.info['bolt']=74
    curved_mag(g,(78,-22),mag,74,74,25,0,0,mat='blk',ribs=0,base=6,cal=(5.8,52,24))
    if acc: g.add('gun',box(200,300,-19,-15,43.4),'blk',.6,1,col=acc)
    g.pts.update(fore=(236,-37),muzzle=(zm,0),butt=(-318,-40),sight=(-20,60),eject=(74,8),rack=(-46,0),rackx=-52,tail=(-94,0));g.info.update(kind='bolt',forer=21,rail=19.8,bore=0,ejectDir=(-.95,.45,-.1));return g
def uzi(name,scale=1.3,bl=236,mag=132,rec='blk',acc=None,sup=0,stock=True,short=0):
    g=Gun(name,scale);g.node('gun');z1=178-short
    r=sect(sym([(15,29),(20,25),(21,8),(21,-22),(18,-25)]),-104,z1);r=cut(r,side([(44,2),(92,2),(92,20),(44,20)],14,-20),box(20,z1-26,24,40,9));g.add('gun',r,rec,1.3,2)
    for sx in (1,-1):
        for z in (-84,120-short): g.add('gun',box(z,z+34,-14,-8,3,sx*21),rec,1,1);g.add('gun',box(z,z+34,10,14,2.4,sx*21),rec,.9,1)
    g.add('gun',side([(-108,-26),(-102,30),(-96,32),(-96,-28)],42),rec,1.4,2)
    fs=cut(side([(z1-24,27),(z1-8,27),(z1-10,48),(z1-22,48)],22),box(z1-60,z1+20,33,60,13));g.add('gun',fs,rec,1,1);g.add('gun',box(z1-17.6,z1-14.6,27,43,2.6),rec,.4,1);rs=cut(side([(-92,27),(-70,27),(-73,48),(-90,48)],22),box(-120,-50,33,60,13));g.add('gun',rs,rec,1,1);g.add('gun',cut(box(-82,-78,27,43,12),box(-90,-70,37.6,60,3)),rec,.4,1)
    if acc or sup: rail(g,'gun',-60,96,29,20,rec)
    g.add('gun',lathe([(z1-2,16),(z1+3,16),(z1+4,14.6),(z1+15,14.6),(z1+17,12)],0,0,30),rec,.4,1);g.add('gun',tube(z1+10,bl,7.6,4.8,0,0,26),'drk',.4,1);zm=bl
    if sup: zm=suppressor(g,'gun',bl-22,sup,19,0)
    # plastic fore-end and grip; the magazine runs up through the grip
    f=loft([((z,y),w,d,4.4,math.pi/2) for z,y,w,d in ((62,-24,20,13),(68,-30,22,19),(z1-14,-30,22,19),(z1-6,-26,20,14))],32);f=grooves(f,76,z1-18,9,-44,-22,44,1.4);g.add('gun',f,'pol',.8,1)
    ax=(-.07,-.9975);at=lambda s,o=0:(31+ax[0]*s+o,-26+ax[1]*s);tl=math.atan2(ax[0],-ax[1])
    g.add('gun',loft([(at(s,o),w,d,4,tl) for s,o,w,d in ((-6,0,17,25),(8,-1,17.4,25),(20,.6,17.8,26.6),(44,0,17.8,26),(80,.6,17.8,26.6),(88,.6,17,26))],34),'pol',.7,1);g.add('gun',box(2,7,-74,-32,9) if False else side([(3,-32),(8,-32),(6,-78),(2,-78)],10),'blk',1,2)
    if acc:
        for sx in (1,-1): c=at(48);g.add('gun',pin(c[0],c[1],6.4,.9,28,sx*18),'brs',.3,1,col=acc)
    guard(g,'gun',57,98,-24,-54,10,4,rec);trigger(g,72,-23,22)
    if stock:
        for sx in (1,-1): g.add('gun',box(-226,-100,-17,-11,5,sx*13),rec,1.4,2)
        g.add('gun',side([(-236,12),(-226,14),(-224,-70),(-234,-72)],36),rec,2.4,2)
    g.node('bolt');g.add('bolt',box(14,z1-30,-6,20,34),'brt',1.6,1);g.add('bolt',lathe([(24,5),(35,5),(36,9),(41,9),(43,7)],0,0,22,'y',58),'blk',.4,1);g.info['bolt']=62 if short==0 else 48
    g.node('mag',at(0));mg=loft([(at(s),12,17,6,tl) for s in (2,mag)],26);g.add('mag',mg,'grf',.5,1);g.add('mag',loft([(at(mag-1),14,19.4,6,tl),(at(mag+8),14,19.4,6,tl)],26),'pol',.9,2)
    for i in range(2): o=lathe([(-13,4.6),(-12,4.9),(5,4.8),(9,4.2),(13,2.4),(14.6,.6)],0,0,16);move(o,(1 if i else -1)*5,-24-i*4,31);g.add('mag',o,'brs',0)
    g.info['mag']={'top':at(0),'ax':ax,'L':mag}
    g.pts.update(grip=at(44),gripAxis=ax,fore=(116-short*.5,-49),muzzle=(zm,0),sight=(-80,41),front=(z1-16,41),eject=(68,14),rack=(58,40),tail=(-104,0),butt=(-232,-30));g.info.update(kind='uzi',gw=17.8,gd=26,forer=22,rail=34.2 if (acc or sup) else None,bore=0,ejectDir=(-.9,.45,0));return g
def mp5(name,scale=1.3,bl=250,mag=(26,150),rec='blk',acc=None,sup=0,stock=True,hg=(130,236)):
    g=Gun(name,scale);g.node('gun')
    r=sect(sym([(7,24),(12.6,20),(15.6,11),(15.6,-6),(13,-14)]),-112,150);r=cut(r,side([(58,-3),(104,-3),(104,13),(58,13)],12,-15));r=grooves(r,-90,40,130,-1,3,31.4,1.4,0,.9);g.add('gun',r,rec,1.2,2)
    g.add('gun',cyl(148,hg[1]+4,9.2,17,0,24),rec,.5,1)         # cocking tube
    g.add('gun',side([(-96,-10),(134,-10),(134,-20),(118,-26),(116,-44),(76,-42),(74,-30),(-20,-30),(-40,-22),(-96,-20)],29),'smo',2,2)
    guard(g,'gun',22,66,-28,-58,12,4.4,'smo');trigger(g,40,-26,24)
    g.add('gun',side([(0,-15),(16,-13),(18,-17),(4,-22)],2.4,15.4),rec,.8,1);g.add('gun',pin(-2,-16,5,32,20),rec,.6,1)
    ar_grip(g,-4,-28,'pol',90,14.4,22,.27,acc=acc)
    # drum rear sight, hooded front sight
    g.add('gun',lathe([(-9,10),(9,10)],31,0,22,'x',-70),rec,.8,1);g.add('gun',box(-82,-58,20,28,18),rec,1.4,1);ho=lathe([(hg[1]-12,10),(hg[1]-2,10)],31,0,28);ho=cut(ho,cyl(hg[1]-20,hg[1]+5,7.8,31));g.add('gun',ho,rec,.5,1);g.add('gun',box(hg[1]-12,hg[1]-2,12,24,10),rec,1,1);g.add('gun',box(hg[1]-8.4,hg[1]-5.6,22,32,2.2),rec,.3,1)
    if acc or sup or True: rail(g,'gun',-40,98,23.4,20,rec)
    f=loft([((z,y),w,d,3.8,math.pi/2) for z,y,w,d in ((hg[0]-2,-4,18,17),(hg[0]+6,-6,21.6,22),((hg[0]+hg[1])/2,-7,22.6,23.4),(hg[1]-8,-6,21.4,21.6),(hg[1],-4,18,16))],34);f=grooves(f,hg[0]+16,hg[1]-14,8,-24,8,45,1.3);g.add('gun',f,'pol',.8,1)
    g.add('gun',tube(hg[1]-4,bl,8,4.8,0,0,26),'drk',.4,1);zm=bl
    if sup: zm=suppressor(g,'gun',hg[1]+4,sup,20,0)
    if stock:
        for sx in (1,-1): g.add('gun',box(-226,-104,4,10,4.4,sx*14.6),rec,1.2,1)
        g.add('gun',side([(-120,20),(-106,20),(-106,-18),(-120,-18)],34),rec,2,2);g.add('gun',side([(-238,22),(-226,22),(-222,-66),(-234,-70)],34),'rub',3,2)
    g.node('bolt');g.add('bolt',box(40,120,-2,14,22),'brt',1.4,1);g.info['bolt']=46
    g.node('charge',(200,17));h=lathe([(6,4),(30,4.6),(38,4.4),(40,2.6)],17,0,16,'x',214);g.add('charge',rot(h,18,(0,17),'Z') if False else h,'blk',.4,1);g.info['charge']=52
    curved_mag(g,(96,-22),mag[1],38,38,19.6,mag[0],2,mat='grf',ribs=0,base=7,cal=(4.9,19,10))
    if acc: g.add('gun',box(hg[0]+14,hg[1]-14,-12,-8,46),'blk',.6,1,col=acc)
    g.pts.update(fore=((hg[0]+hg[1])/2+4,-30),muzzle=(zm,0),butt=(-234,-24),sight=(-70,38),eject=(82,5),rack=(214,17),rackx=34,tail=(-112,0));g.info.update(kind='mp5',forer=22,rail=28.6,bore=0,ejectDir=(-.95,.4,.05));return g
