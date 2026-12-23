# window heads: a soldier course of bricks or a stone lintel over each window of a house
for f in('worker.js','app.js'):
    rep(f,"    if(entry)continue\n    let d=.125\n","""    if(entry)continue
    if(!show&&cls%32<=2&&!bay&&hi+.24<end&&hw>.3){
     if(seed%5<3)face(point(l-.07,hi,.014),point(r+.07,hi,.014),point(r+.07,hi+.215,.014),point(l-.07,hi+.215,.014),19,[[0,l+9],[0,r+9.14],[.215,r+9.14],[.215,l+9]])
     else rect(l-.11,r+.11,hi,hi+.15,23,.022)
    }
    let d=.125
""")
# brick below, render above on some houses, with a painted band between; warmer, cleaner render colours
i=F['app.js'].index('it=ge(p.equal(1),_e(Ke.brick_red)');j=F['app.js'].index(',st=ge(R.lessThan(Q(z(.45)',i)
old=F['app.js'][i:j]
rep('app.js',old,'i54'+old[2:]+',half54=ge(i54.equal(_e(Ke.render)),z(1),z(0)).mul(ht).mul(V(Ki(a.add(97.3)),.45)),it=ge(half54.mul(V(T.y,yt(n,2.4).mul(1.02))).greaterThan(.5),ge(Ki(a.add(98.1)).lessThan(.6),_e(Ke.brick_red),_e(Ke.brick_dark)),i54)')
rep('app.js','wt=ge(_.lessThan(.32),H(1.14,1.09,.96),ge(_.lessThan(.56),H(1.18,1.16,1.12),ge(_.lessThan(.76),H(1.16,1.08,.9),ge(_.lessThan(.9),H(1.02,1.04,1.05),H(1,1.08,1.12)))))',
 'wt=ge(_.lessThan(.26),H(1.52,1.42,1.2),ge(_.lessThan(.5),H(1.62,1.59,1.5),ge(_.lessThan(.66),H(1.5,1.34,1.04),ge(_.lessThan(.8),H(1.32,1.42,1.32),ge(_.lessThan(.92),H(1.28,1.4,1.5),H(1.52,1.3,1.2))))))')
rep('app.js','const stone67=Ct;','Ct=Q(Ct,H(.74,.72,.66),half54.mul(m(19)).mul(z(1).sub(K(.055,.075,Rt(T.y.sub(yt(n,2.4).mul(1.02)))))));const stone67=Ct;')
