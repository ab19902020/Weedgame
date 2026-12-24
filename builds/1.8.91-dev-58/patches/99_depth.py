# Depth. The haze that hides the edge of the loaded land was made for a county with nothing behind it. A city has its
# own distant land beyond that edge, so there the haze eases to a light veil, and the distant land wears the same veil:
# near hills and streets are never paler than what stands behind them.
A='app.js'
rep(A,'e.fogEdge&&(e.fogEdge.value=this.far?.visible?0:1)','e.fogEdge&&(e.fogEdge.value=this.far?.visible?0:edge58(e))')
before(A,'function haze56(','''const EDGE58=.15;
function edge58(P){const c=P.camera.position,L=P.island?.cities;if(!L)return 1;let d=1e9;for(const q of L){const b=q.box;d=Math.min(d,Math.max(b[0]-c.x,c.x-b[2],b[1]-c.z,c.z-b[3],0))}return EDGE58+(1-EDGE58)*Math.min(1,d/500)}
''')
rep(A,'f=z(1).sub(Cs(q.mul(q).negate())),w=z(1).sub(Cs(d.mul(Z.uwDen).negate())),V0=','r58=(typeof GC!=="undefined"&&GC.tiles?.R1)||860,f=yt(z(1).sub(Cs(q.mul(q).negate())),K(r58*.58,r58*.95,d).mul(.94*EDGE58).mul(Cs(yt(de.y.sub(qe.y).add(3),0).mul(-.006)).mul(.5).add(.5))),w=z(1).sub(Cs(d.mul(Z.uwDen).negate())),V0=')
