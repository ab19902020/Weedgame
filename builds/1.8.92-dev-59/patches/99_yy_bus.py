# Last Bus: the zombie bus game in five real cities
A='app.js'
before(A,'var sD=class{',src('bus58data.js')+'\n'+src('city58.js')+'\n'+src('depot58.js')+'\n'+src('bus58.js')+'\n')
# landmarks and far town must drown in the same fog as the streets
rep(A,'q=Z.fogDensity.mul(d).mul(k),r58=','q=Z.fogDensity.mul(d).mul(Q(z(k),z(1),busFog58)),r58=')
# coloured light of the depots in the town's own light map
rep(A,'$p.needsUpdate=true,Z.lightOrigin.value.set(s,i)}updateNearLights','this.G.fight28?.S?.paint?.(a),$p.needsUpdate=true,Z.lightOrigin.value.set(s,i)}updateNearLights')
