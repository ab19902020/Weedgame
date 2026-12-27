# the bank vault door is round turned steel now
A='app.js'
_t=F[A];_a=_t.index('vaultdoor:(o14,t,e)=>{');_b=_t.index('depositboxes:(o14,t,e)=>{',_a)
if _t.count('vaultdoor:(o14,t,e)=>{')!=1 or _b-_a>4000:raise SystemExit('vaultdoor moved')
F[A]=_t[:_a]+'vaultdoor:(o14,t,e)=>vault79(o14,t,e),'+_t[_b:]
before(A,'function buildVault49(entry){',src('vault79.js'))
# the thermal drill stands in front of the door, beside the wheel, with its sparks at the tip of the bit
rep(A,'g.position.set(s.vault.x,1.26,s.vault.y-.32);','g.position.set(s.vault.x+.62,1.2,s.vault.y-.74);')
rep(A,'this.I.toWorld(e.site,vb.x,vb.y-.28);','this.I.toWorld(e.site,vb.x+.62,vb.y-.32);')
rep(A,'wx,e.IN.floor0+1.28,wz,0,1.2,0,2.2);','wx,e.IN.floor0+1.2,wz,0,1.2,0,2.2);')
_t=F[A];_a=_t.index('let frame=new at(new St(.42,.32,.26),mBody);g.add(frame);');_b=_t.index('let scr=at(new St(.16,.1,.02),mScreen)'.replace('=at','=new at'),_a)
if _b-_a>1500:raise SystemExit('drill moved')
F[A]=_t[:_a]+'let bit=drill79(g,mBody,mSteel);\n      '+_t[_b:]
rep(A,'scr.position.set(0,.12,-.135);g.add(scr);','scr.scale.set(1,.9,.5);scr.position.set(0,.02,-.267);g.add(scr);')
