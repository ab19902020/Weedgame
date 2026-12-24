from gunkit import *
BY=20                                  # the bore above the gun's origin (as the old models had it: 0.017 x 1.2)
def mag_pistol(g,top,ax,w,d,L,n='mag',mat='blk',base='pol',rounds=1,lip=6,basew=None,baseh=9,toe=7):
    # a box magazine along the grip: top (z,y) at the feed lips, ax the way down the grip (unit z,y)
    t=math.atan2(ax[0],-ax[1])        # lean of the grip from straight down
    def at(s): return (top[0]+ax[0]*s,top[1]+ax[1]*s)
    g.node(n,top);tl=t
    body=loft([(at(s),w/2,d/2,5,tl) for s in (4,L)],28);cs=[]
    for k in range(5):
        c=at(24+k*(L-40)/5);cs.append(pin(c[0]-d*.18*math.cos(t),c[1],1.5,w+4,8))
    g.add(n,cut(body,cs),mat,.4,1)
    g.add(n,loft([(at(s),w/2*k,d/2*k2,5,tl) for s,k,k2 in ((-1,.72,.94),(5,1,1))],28),mat,.3,1)
    for i in range(rounds+1):
        c=at(-1.5+i*3);o=lathe([(-13,4.4),(-12,4.9),(4,4.8),(4.4,4.55),(9,4.1),(13,2.4),(14.6,.6)],0,0,18);o=rot(o,math.degrees(t)*.15,(0,0));move(o,(1 if i%2 else -1)*(w/2-6.6)*(1 if i else 0),c[1]+1,c[0]+1);
        g.add(n,o,'brs',0)
    bw=(basew or w+4)/2
    g.add(n,loft([(at(L-1),bw,d/2+1.5,5,tl),(at(L+baseh*.7),bw,d/2+2.2,5,tl),(at(L+baseh),bw-1.4,d/2+1,5,tl)],28),base,.8,2)
    g.info['mag']={'top':top,'ax':ax,'L':L}
def trigger(g,z,y,h=22,mat='blk',safety=False,w=7):
    g.node('trigger',(z,y));o=side([(z-3.2,y+3),(z+3.4,y+3),(z+3.2,y-4),(z+1.6,y-10),(z+2.4,y-16),(z+5.6,y-h),(z+2.6,y-h-1),(z-1.4,y-16.5),(z-2.4,y-10),(z-2.6,y-4)],w);g.add('trigger',o,mat,1.2,3)
    if safety: g.add('trigger',side([(z-.6,y-6),(z+3.6,y-7),(z+2.9,y-15),(z-.4,y-15)],2.4),mat,.6,2)
def guard(g,n,z0,z1,y0,y1,w=11,t=4.2,mat='blk',hook=False,frontlean=0):
    # trigger guard: a rounded loop from z0 (at the grip) to z1 (front), hanging y0 down to y1
    def rr(a,b,c,d,r,k=6):
        P=[]
        for (cx,cy,s) in ((b-r,d+r,-90),(b-r,c,0),):
            pass
        P=[(a,c),(a,d+r)];P+=[(a+r-r*math.cos(math.radians(90*i/k)),d+r-r*math.sin(math.radians(90*i/k))) for i in range(1,k+1)]
        P+=[(b-r+r*math.sin(math.radians(90*i/k)),d+r-r*math.cos(math.radians(90*i/k))) for i in range(0,k+1)];P+=[(b+frontlean,c)];return P
    o=side(rr(z0-t,z1+t,y0,y1-t,13),w);h=side(rr(z0,z1,y0+4,y1,10),w+4);o=cut(o,h);g.add(n,o,mat,1.1,2)
    if hook: g.add(n,box(z1+t-1.5,z1+t+1.6,y1-t+3,y1+10,w-2),mat,.8,1)
def suppressor(g,n,z,L,r,y=BY,mat='blk'):
    pts=[(z-6,r*.62),(z,r*.62),(z+.5,r-1.2),(z+2,r)];k=z+12
    while k<z+L-14: pts+=[(k,r),(k+.6,r-.9),(k+3,r-.9),(k+3.6,r)];k+=15
    pts+=[(z+L-2,r),(z+L,r-1.6)];g.add(n,lathe(pts+[(z+L,5),(z+L-24,5),(z+L-24.1,.001)],y,0,36),mat,0);return z+L
def rail(g,n,z0,z1,y,w=21,mat='blk',h=5.2,x=0,rotd=0):
    # picatinny: the dovetail section, slotted across every 10 mm
    s=sym([(w*.36,0),(w*.36,h*.35),(w/2,h*.55),(w/2,h*.72),(w*.36,h)]);o=sect([(a,y+b) for a,b in s],z0,z1);cs=[];z=z0+4.8
    while z<z1-6: cs.append(box(z,z+5.2,y+h*.42,y+h*2,w+4));z+=10
    o=cut(o,cs)
    if rotd: rot(o,rotd,(0,BY if n!='gun0' else 0),'Z')
    g.add(n,o,mat,.35,1)
def beretta(name,scale=1.2,zf=108,mag=108,frame='blk',slide='blk',grip='pol',acc=None,muzzle=None,sup=0,comp=0,railed=False,silver=False):
    g=Gun(name,scale);zr=-70
    # -- slide: a solid breech block, open on top over the barrel, a ring round the muzzle end
    prof=sym([(8.5,35.2),(11.6,33.6),(13.4,30),(14,24),(14,8.5),(12.4,7.5)])
    s=sect(prof,zr,zf)
    s=cut(s,box(-8,zf-20,18.5,60,18.6),box(-8,zf-20,26.5,60,40),box(zr-5,zf+5,-5,14.5,19))
    s=cut(s,side([(zf-22,26.5),(zf+4,26.5),(zf+4,60),(zf-6,60)],60) if False else side([(-9.5,60),(-9.5,34),(-7.8,26.4),(-6,26.4),(-6,60)],60))
    s=cut(s,side([(zf-3,40),(zf+4,40),(zf+4,30)],60),side([(zf-9,4),(zf+4,4),(zf+4,14)],60))
    s=grooves(s,-66,-44,3.3,11.5,29,28,.9,-7)
    s=cut(s,box(-44,-16,24.4,25,3,14.6),box(-44,-16,24.4,25,3,-14.6))
    g.node('slide',(0,0));g.add('slide',s,slide,.55,2)
    g.add('slide',box(-9,3,19.5,26.2,3,-9.4),'drk',.4,1)          # extractor
    # sights: notch behind, blade in front, three dots
    r=side([(-66,34),(-56,34),(-57.5,40.6),(-64,41.4),(-66,41.4)],17);r=cut(r,box(-70,-50,37.4,50,3.7));g.add('slide',r,'blk',.4,1)
    for x in (4.9,-4.9): g.add('slide',lathe([(-66.4,1.15),(-65.8,1.15)],38.9,x,14),'wht',0)
    g.add('slide',side([(zf-14,33),(zf-4,33),(zf-7.5,40.8),(zf-11.5,40.8)],3.4),'blk',.3,1);g.add('slide',lathe([(zf-12.3,1.2),(zf-11.5,1.2)],38.7,0,14),'tri',0)
    # safety levers, pivot drum
    for x in (15.4,-15.4):
        g.add('slide',pin(-52,26,5,2.6,20,x),slide,.4,1);l=side([(-54,28.5),(-50,28.8),(-37,23.2),(-37.5,19.8),(-52,22.5)],2.6,x);g.add('slide',l,slide,.7,2)
    g.info['slide']=44
    # -- barrel and the locking block, all inside the slide's window
    b=lathe([(-14,8.6),(16,8.6),(17,7.9),(26,7.9),(zf+11,7.5),(zf+13,6.6),(zf+13,5),(zf-12,4.6),(zf-12.1,.001)],BY,0,32);g.node('barrel',(0,0));g.add('barrel',b,'drk',0);g.add('barrel',box(-14,14,17,28.4,15.2),'drk',1.2,2)
    zm=zf+13
    # -- frame: dust cover, guard, grip
    fr=side([(zr-3,14),(zf-24,14),(zf-24,6),(zf-30,-7),(44,-10.5),(40,-13),(-8,-13),(-16,-20),(-61,-20),(-70,-10),(-80,2),(-83,9),(-79,12.5)],25.5);g.node('gun',(0,0));fr=cut(fr,box(-80,zf-30,9.5,60,20));g.add('gun',fr,frame,1.1,2)
    if railed: rail(g,'gun',34,zf-26,-16,20,frame)
    guard(g,'gun',-14,30,-10,-37,10.5,4.2,frame,True)
    ax=(-.30,-.954);T=(-36,-14)
    at=lambda s,o=0:(T[0]+ax[0]*s+o*.954,T[1]+ax[1]*s-o*.30)
    tl=math.atan2(ax[0],-ax[1])
    grp=loft([(at(-8,0),12.5,23,4,tl),(at(6,-1),12.5,23.5,4,tl),(at(20,-1.5),12.7,23.5,4,tl),(at(50,.5),12.7,25,4,tl),(at(78,1),12.7,25.6,4,tl),(at(94,1),12.7,26.5,4,tl)],36)
    g.add('gun',grp,frame,.8,2)
    for sx in (1,-1):
        p=loft([(at(s,o),w,d,3.2,tl) for s,o,w,d in ((2,-2,3.4,15),(7,-2,5.2,18.5),(20,-2,5.6,19.4),(50,0,6,21),(76,.5,5.8,21.6),(87,.5,5.2,21.5),(90,.5,3.6,20))],28);move(p,sx*11.8);g.add('gun',p,grip,.4,1)
        for s in (14,78): c=at(s,-1);g.add('gun',pin(c[0],c[1],3,1.4,16,sx*(17.6)),'brt',.3,1)
        if acc: c=at(47,0);g.add('gun',pin(c[0],c[1],7,.9,28,sx*17.9),'brs',.3,1,col=acc)
    # controls: slide stop, takedown lever, magazine catch, pins
    g.add('gun',side([(-34,13.5),(8,13.5),(11,9),(6,5.5),(-22,7),(-33,9.2)],2.4,13.8),frame,.7,2);g.add('gun',box(-33,-25,9.5,14.5,5,14.6),frame,.8,2)
    g.add('gun',side([(20,11.5),(34,10.5),(35,5),(22,3.5)],2.6,13.4),frame,.8,2);g.add('gun',pin(27,7.4,3.2,29),'drk',.4,1)
    g.add('gun',pin(-17,-22,4,29.5,20),frame,.7,2);g.add('gun',pin(-2,-4,2,26.4),'drk',.3,1)
    # hammer: a ring with a spur
    g.node('hammer',(-74,9));h=side([(-77,6),(-71,6),(-70,13),(-73.5,20),(-76,27),(-83,30.5),(-89,29),(-90,24),(-85,20),(-80.5,14)],8);h=cut(h,pin(-83.4,24.6,2.7,20));g.add('hammer',h,'blk',1,2);g.info['hammer']=-42
    trigger(g,9,-6,24,'blk')
    mag_pistol(g,at(-14,0),ax,21.5,34,mag,rounds=2,base=frame if frame!='blk' else 'pol')
    if comp:
        c=sect([(x,y+BY) for x,y in sym([(8,15),(13,12),(14,-4),(12,-12)])],zf+1,zf+34);c=cut(c,cyl(zf-5,zf+60,5.5,BY),box(zf+8,zf+14,28,60,14),box(zf+20,zf+26,28,60,14));g.add('barrel',c,'stl' if silver else 'blk',.7,2);zm=zf+34
    if sup: g.add('barrel',lathe([(zf+6,8.6),(zf+15,8.6)],BY,0,24),'drk',.3,1);zm=suppressor(g,'barrel',zf+14,sup,15)
    g.pts=dict(grip=at(38,0),gripAxis=ax,muzzle=(zm,BY),sight=(-61,41.2),front=(zf-9,41.2),rack=(-52,24),eject=(2,31),tail=(-82,8));g.info.update(kind='pistol',gw=17.5,gd=25,bore=BY,ejectDir=(-.55,.8,-.15));return g
def m1911(name,scale=1.25,zf=112,mag=100,frame='blu',slide='blu',grip='dwd',acc=None,sup=0,comp=0,railed=False,silver=False):
    g=Gun(name,scale);zr=-72
    prof=sym([(3.5,35.6),(8,34),(11,30.4),(11.8,26),(11.8,8.5),(11,7.8)])
    s=sect(prof,zr,zf);s=cut(s,box(zr+22,zf+5,-5,13,16),cyl(zf-30,zf+5,8.1,BY))
    s=cut(s,side([(-14,60),(-14,24),(-10,20.5),(22,20.5),(26,24),(26,60)],14,-10.8))   # ejection port, right side
    s=grooves(s,-68,-42,2.9,11,28,23.6,.8,-12)
    if silver or acc: s=grooves(s,64,84,3.4,11,28,23.6,.7,-12)
    g.node('slide',(0,0));g.add('slide',s,slide,.55,2)
    r=side([(-68,34),(-54,34),(-55.5,40.8),(-65,42),(-68,42)],18);r=cut(r,box(-75,-50,37.8,50,3.7));g.add('slide',r,'blk',.5,2)
    for x in (4.9,-4.9): g.add('slide',lathe([(-68.4,1.15),(-67.8,1.15)],39.3,x,14),'wht',0)
    g.add('slide',side([(zf-20,34),(zf-6,34),(zf-10,41.4),(zf-13.4,41.4)],3.3),'blk',.35,1);g.add('slide',lathe([(zf-14,1.2),(zf-13.3,1.2)],39.3,0,14),'tri',0)
    g.info['slide']=46
    g.node('barrel',(0,0));g.add('barrel',lathe([(-16,8),(26,8),(27,7.3),(zf+3,7.3),(zf+4,6.4),(zf+4,5.6),(zf-14,5.6),(zf-14.1,.001)],BY,0,32),'stl',0);g.add('barrel',box(-15,24,16,29.6,13.6),'stl',1,2);g.add('gun0' if False else 'barrel',tube(zf-10,zf+1.6,9.6,7.5,BY,0,30),'drk',.4,1)
    zm=zf+4
    fr=side([(zr-4,13.5),(zf-26,13.5),(zf-26,2),(zf-32,-3),(40,-4),(34,-10),(-8,-11),(-14,-20),(-60,-20),(-66,-8),(-74,0),(-88,2),(-93,6.5),(-88,9),(-80,9.5)],22);fr=cut(fr,box(-70,zf-30,9,60,17));g.node('gun',(0,0));g.add('gun',fr,frame,1.2,3)
    if railed: rail(g,'gun',38,zf-28,-9,20,frame)
    g.add('gun',cyl(zf-60,zf-3,6.2,7.2,0,24),frame,.4,1)
    guard(g,'gun',-12,28,-8,-34,9,4,frame)
    ax=(-.29,-.957);T=(-35,-14);at=lambda s,o=0:(T[0]+ax[0]*s+o*.957,T[1]+ax[1]*s-o*.29);tl=math.atan2(ax[0],-ax[1])
    g.add('gun',loft([(at(-8),10.6,24,4.5,tl),(at(10),10.6,23.4,4.5,tl),(at(40,0),10.6,24.2,4.5,tl),(at(84,0),10.6,25.4,4.5,tl)],36),frame,.7,2)
    for i in range(12): c=at(26+i*4.6,24.0);g.add('gun',rot(box(c[0]-1.6,c[0]+.6,c[1]-1.1,c[1]+1.1,14),17,c),frame,.5,1)     # front strap checkering
    for sx in (1,-1):
        p=loft([(at(s,-1.5),w,d,3,tl) for s,w,d in ((4,3,13),(8,5,16.6),(24,6,17.6),(60,6.2,18.4),(78,5.6,18.6),(83,3.8,17))],28);move(p,sx*9.4);g.add('gun',p,grip,.4,1)
        for s in (13,74): c=at(s,-1.5);g.add('gun',pin(c[0],c[1],3.4,1.6,16,sx*15.4),'brt',.3,1)
        if acc: c=at(44,-1.5);g.add('gun',pin(c[0],c[1],6.4,.9,28,sx*15.8),'brs',.3,1,col=acc)
        g.add('gun',side([(-72,12.6),(-50,11.4),(-46,8),(-52,6.2),(-70,7.4)],2.8,sx*12.6),frame,.8,2)
    g.add('gun',side([(-32,12.8),(30,12.8),(31,8.4),(24,6),(-20,7.6),(-31,8.6)],2.4,12),frame,.7,2);g.add('gun',pin(-14,-19,3.8,26,20),frame,.7,2);g.add('gun',pin(27,10,2.8,25),'drk',.4,1)
    g.node('hammer',(-76,8));h=side([(-79,5),(-73,5),(-72,14),(-75,20),(-79,25),(-88,29.5),(-93,28.6),(-92,25.4),(-85,20),(-82,12)],7.4);g.add('hammer',cut(h,pin(-81.6,19.6,2.2,20)),'blk',.9,2);g.info['hammer']=-46
    trigger(g,10,-5,22,'brt' if silver else 'blk')
    mag_pistol(g,at(-15),ax,14,34,mag,rounds=0,base='pol',basew=20,baseh=8,mat='stl')
    if comp:
        c=sect([(x,y+BY) for x,y in sym([(8,14.6),(11.4,11),(11.6,-6),(9,-12)])],zf+2,zf+30);c=cut(c,cyl(zf-5,zf+60,6,BY),box(zf+8,zf+13,28,60,12),box(zf+18,zf+23,28,60,12));g.add('barrel',c,'stl',.7,2);zm=zf+30
    if sup: zm=suppressor(g,'barrel',zf+6,sup,16)
    g.pts=dict(grip=at(38),gripAxis=ax,muzzle=(zm,BY),sight=(-63,41.8),front=(zf-11,41.8),rack=(-54,24),eject=(6,29),tail=(-90,5));g.info.update(kind='pistol',gw=15.5,gd=24,bore=BY,ejectDir=(-.85,.5,-.15));return g
def striker(name,scale=1.2,zf=98,mag=94,frame='smo',slide='blk',acc=None,sup=0,comp=0,auto=False,short=0):
    # polymer frame, square slide, no hammer
    g=Gun(name,scale);zr=-68
    prof=sym([(9.4,34),(12.7,31),(12.9,9),(12,8)]);s=sect(prof,zr,zf);s=cut(s,box(zr+20,zf+5,-5,12.6,19),cyl(zf-24,zf+5,8,BY),cyl(zf-10,zf+5,5,11))
    s=cut(s,side([(-12,60),(-12,23),(22,23),(24,25),(24,60)],16,-7));s=grooves(s,-64,-40,4.4,10,31,25.8,.9)
    if acc or auto: s=grooves(s,58,80,4.4,12,31,25.8,.8)
    s=cut(s,side([(zf-14,38),(zf+4,38),(zf+4,28)],40),side([(zf-10,6),(zf+4,6),(zf+4,13)],40))
    g.node('slide',(0,0));g.add('slide',s,slide,.7,2)
    r=side([(-64,33.4),(-54,33.4),(-55,39),(-62,39.8),(-64,39.8)],19);r=cut(r,box(-75,-50,36.4,50,3.8));g.add('slide',r,'blk',.4,1)
    for x in (5,-5): g.add('slide',lathe([(-64.4,1.2),(-63.8,1.2)],37.6,x,14),'wht',0)
    g.add('slide',side([(zf-16,33.4),(zf-7,33.4),(zf-8.5,39.4),(zf-14.6,39.4)],3.7),'blk',.35,1);g.add('slide',lathe([(zf-15,1.25),(zf-14.5,1.25)],37.6,0,14),'tri',0);g.info['slide']=42
    g.node('barrel',(0,0));g.add('barrel',lathe([(-14,8),(22,8),(23,7.2),(zf+2,7.2),(zf+3,6.4),(zf+3,4.8),(zf-14,4.8),(zf-14.1,.001)],BY,0,32),'drk',0);g.add('barrel',box(-12,22,16,33.2,14.6,-1),'drk',.8,2);zm=zf+3
    fr=side([(zr+1,12.8),(zf-6,12.8),(zf-7,2),(zf-12,-7),(38,-8),(33,-12),(-10,-12),(-18,-22),(-62,-22),(-68,-10),(-77,1),(-79,6),(-74,10)],25);fr=cut(fr,box(-64,zf,9,60,18));g.node('gun',(0,0));g.add('gun',fr,frame,1.8,3)
    rail(g,'gun',40,zf-12,-12.5,20,frame);guard(g,'gun',-12,32,-10,-38,11,4.6,frame,True)
    ax=(-.36,-.933);T=(-36,-14);at=lambda s,o=0:(T[0]+ax[0]*s+o*.933,T[1]+ax[1]*s-o*.36);tl=math.atan2(ax[0],-ax[1]);GL=86-short
    S=[(-8,0,13,23,3.6),(6,-2,13.4,23.6,3.2),(16,-1.4,14.2,23.6,3),(24,.2,14.6,25.2,3),(32,-1,14.6,24.4,3),(44,.8,14.8,26.2,3),(54,-.4,14.8,25.4,3),(66,1.4,14.8,27,3),(GL-4,.6,14.6,27,3.2),(GL,.6,15,27.6,3.4)]
    g.add('gun',loft([(at(s,o),w,d,e,tl) for s,o,w,d,e in S],40),'pol',.6,1)
    g.add('gun',side([(-26,12.6),(6,12.6),(8,9),(-8,7.4),(-26,8.4)],2.4,13.2),'blk',.6,2);g.add('gun',pin(-15,-22,4.6,30,20),'pol',.8,2);g.add('gun',pin(21,6,2.2,26.4),'drk',.3,1);g.add('gun',box(16,26,8,12,29),'blk',.6,1)
    if acc:
        for sx in (1,-1): c=at(50);g.add('gun',pin(c[0],c[1],6.6,.9,28,sx*14.7),'brs',.3,1,col=acc)
    trigger(g,8,-5,23,'pol',True,8)
    mag_pistol(g,at(-14),ax,21.5,33,mag,rounds=2,base='pol',baseh=10)
    if comp:
        c=sect([(x,y+BY) for x,y in sym([(9,13.6),(12.4,10.6),(12.4,-8),(10,-10.6)])],zf+1,zf+30);c=cut(c,cyl(zf-5,zf+60,5.4,BY),box(zf+7,zf+12,28,60,14),box(zf+17,zf+22,28,60,14));g.add('barrel',c,'blk',.8,2);zm=zf+30
    if auto: g.add('slide',pin(-58,22,4.4,2.4,18,13.6),'drk',.4,1)
    if sup: zm=suppressor(g,'barrel',zf+4,sup,15)
    g.pts=dict(grip=at(38),gripAxis=ax,muzzle=(zm,BY),sight=(-59,39.6),front=(zf-11,39.6),rack=(-50,22),eject=(4,29),tail=(-77,3));g.info.update(kind='pistol',gw=15,gd=25,bore=BY,ejectDir=(-.8,.6,-.15));return g
