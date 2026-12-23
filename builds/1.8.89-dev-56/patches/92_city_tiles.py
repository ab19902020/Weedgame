# city tiles in the worker: tracks without a fitted profile follow the ground, or the bridge they're on
W='worker.js'
rep(W,'paths66=rails66[tile66],add66','paths66=rails66[tile66]||{},add66')
rep(W,'if(R===2){O=paths66[z];E=O.length}','if(R===2){O=paths66[z]||O;E=O.length}')
rep(W,'let line=paths66[~E],bridge','let line=paths66[~E]||R.map(([a,b])=>[a,x(a,b)+.32,b]),bridge')
# no telegraph poles and wires over a city's centre
rep(W,'if(/^(residential|unclassified|living_street)$/.test(I)&&W%5<3){let N=W&1','if(/^(residential|unclassified|living_street)$/.test(I)&&W%5<3&&!(t.iz<-34&&t.core)){let N=W&1')
