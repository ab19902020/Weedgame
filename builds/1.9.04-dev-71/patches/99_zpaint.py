A='app.js'
# the Range Rover's paint: the bodywork is what is perfectly smooth in its own maps, not what is brightest (the shaded lower doors, the bonnet and the tail stayed white)
rep(A,'let rt=K(.42,.7,c).mul(K(.28,.1,h))','let rt=(o14.metalnessMap?K(.1,.26,c).mul(z(1).sub(K(.05,.13,l.y))):K(.42,.7,c)).mul(z(1).sub(K(.1,.28,h)))')
rep(A,'M=w.mul(K(.28,.55,c)),v=V(n.z,y.z)','M=w.mul(K(.28,.55,c)).mul(z(1).sub(K(.45,.7,i1.y))),v=V(n.z,y.z)')
