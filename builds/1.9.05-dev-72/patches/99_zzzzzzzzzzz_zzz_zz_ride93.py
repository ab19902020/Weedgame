# his own hands on every handlebar and in the kart, in first person and from outside
before(A,'var CG=class{constructor(t){this.G=t,this.byKey=new Map,t.tiles.listeners.push(',src('ride93.js')+'\n')
rep(A,'B.seat&&this.cockpit?.seatCamera(B,this._g,this._m))','B.seat&&this.cockpit?.seatCamera(B,this._g,this._m),B.model==="kart"&&barArms93(this,B,this._m)),B.camInside&&j.wheels===2&&B.seat&&this.cockpit&&(this.cockpit.seatCamera(B,this._g,this._m),B.player&&barArms93(this,B,this._m))')
rep(A,'t.seat=null;let m=d?t.model==="dirtbike"?1.64:1.46','if(d&&bikeCam93(this,t,e))return;t.seat=null;let m=d?t.model==="dirtbike"?1.64:1.46')
rep(A,'(t.car77?-.254:-.2)*(t.scale||1)).addScaledVector(i,t.car77?-.028:.03)','(t.drop??(t.car77?-.254:-.2))*(t.scale||1)).addScaledVector(i,t.push??(t.car77?-.028:.03))')
rep(A,'l.mxBike?qut(u,l,s)&&(u.extra=true):d.hero&&this.onHero?.(u,l,s)!==false&&(u.extra=true)','l.mxBike?qut(u,l,s)&&(u.extra=true):d.hero&&this.onHero?.(u,l,s)!==false&&(u.extra=true),d.hero&&(l.ridingId||l.sits93)&&ride93(u,l,s)&&(u.extra=true)')
rep(A,'t.head.visible=!e.camInside,','t.head.visible=!e.camInside,own93(t,e),')
rep(A,'if(d&&d.def?.wheels===2&&!d.camInside&&!e.firstPerson){let p=R9(d.model)','u.sits93&&(!d||d.camInside||!sit93(d))&&sitOut93(u);if(d&&sit93(d)&&!d.camInside&&!e.firstPerson)sitIn93(u,d);else if(d&&d.def?.wheels===2&&!d.camInside&&!e.firstPerson){let p=R9(d.model)')
rep(A,'ridePose(v){const a=this.a;if(v.def.wheels!==2){a.visible=false;a.ridingId=null;return}','ridePose(v){const a=this.a;if(v.def.wheels!==2){a.ridingId=null;if(sitIn93(a,v)){a.visible=a.visible&&!this.lost&&!v.hidden;return}sitOut93(a);a.visible=false;return}sitOut93(a);')
rep(A,'const a=this.a;a.ridingId=null;a.bank=0;a.helmet=false;','const a=this.a;sitOut93(a);a.ridingId=null;a.bank=0;a.helmet=false;')
rep(A,' else seat64(C,b,t)\n',' else if(t.model==="kart"){C.x=-.30+T.x;C.y=.87+T.y;C.dip=2.75;C.lock=.23}\n else seat64(C,b,t)\n')
# he is seen behind the glass of the car he drives, with a wheel in his hands
rep(A,'function visibleCab81(v){\n return civil71(v)','function visibleCab81(v){\n return civil71(v)||mine93(v)')
rep(A,"  if(!civil71(v)&&!occupant81(v))return true\n","  if(mine93(v)){if(a.wh93)return true;this.part(this.rim,0x17191c,x+.48,y-.365,z,1,1,1,0,Math.PI/2,-.29);this.part(B,0x282c32,x+.48,y-.365,z,.07,.074,.298,a.turn81);return true}\n  if(!civil71(v)&&!occupant81(v))return true\n")
rep(A,'const steering=Math.max(-.58,Math.min(.58,(v.steerVis||0)*1.5','const steering=Math.max(-.58,Math.min(.58,(v.player?v.steer||0:v.steerVis||0)*1.5')
# his own helmet is on his own head in the F1 car
rep(A,"if(!mount||v.hidden||!v._bm||v.player&&v.camInside||count>=20)continue","if(!mount||v.hidden||!v._bm||!f1man93(v)||count>=20)continue")
# the e-scooter: taller stem, and he stands a little nearer to it (his own, friends' and other riders')
rep(A,'if(o14.wheels===2)return MZ(t==="dirtbike",false,t);','if(o14.wheels===2)return tall93(MZ(t==="dirtbike",false,t),t);')
rep(A,'x=m?-.12:0','x=m?-.06:0',2)
rep(A,'escooter:{stand:true,deck:.2,hx:-.12}','escooter:{stand:true,deck:.2,hx:-.06}')
# models that bring their own seats and wheel: he and the traffic's drivers sit at that wheel, ours stays away
rep(A,'return v.seated71={person81:look.citizen','return v.seated71=seatAt93(v,{person81:look.citizen')
rep(A,"look,phase:seed()*6.28,style:id%5,hp:100,trim:id%3===0?0x423936:0x20252c}","look,phase:seed()*6.28,style:id%5,hp:100,trim:id%3===0?0x423936:0x20252c})")
rep(A,"  for(const side of [-z,z]){\n   this.part(this.chair,trim","  if(!a.wh93)for(const side of [-z,z]){\n   this.part(this.chair,trim")
rep(A,"  this.part(B,0x1c2025,a.wind-.2,a.belt-.13,0,.34,.15","  if(!a.wh93){const d93=DASH93[v.model];this.part(this.dash,0x1c2025,a.wind-.24+(d93?.[0]||0),a.belt-.15+(d93?.[1]||0),0,.40,.21,v.def.W*(v.def.pack?.60:.74))}if(0)this.part(B,0x1c2025,a.wind-.2,a.belt-.13,0,.34,.15")
rep(A,"this.chair=batch(chair58(),150);","this.chair=batch(chair58(),150);this.dash=batch(dash93(),72);")
rep(A,"this.parts=[this.round,this.box,this.rim,this.chair]","this.parts=[this.round,this.box,this.rim,this.chair,this.dash]")
rep(A,"   if(range>784)return true\n   if(!new58)","   if(range>784||a.wh93)return true\n   if(!new58)")
rep(A,"o.turn=a.turn81;o.sag=pas?0:a.sag81;","o.turn=a.turn81;o.sag=pas?0:a.sag81;o.wh=!pas&&a.wh93?[a.wh93[0]-a.x,a.wh93[1]-a.y,a.wh93[3],a.wh93[4],a.wh93[5]]:null;")
rep(A,"const r=.15,t=o.turn,w=(sd,a)=>{","const r=.15,t=o.turn,W=o.wh,w=(sd,a)=>{if(W){const q=sd*W[4]-t*.8,c=Math.cos(q)*W[2],k=Math.sin(q)*W[2];return at(k,W[1]+c*Math.cos(W[3])+.01-.12*g,W[0]+c*Math.sin(W[3])-.07-.03*g)}")
# at the wheel he keeps his back against the seat: the clip was made for benches, where he leans on his knees
rep(A,'if(e.pose==="seated"&&t.actions.sit)return{clip:"sit",scale:1};','if(e.pose==="seated"&&t.actions.sit){if(e.sits93)t.actions.sit.time=SITT93;return{clip:"sit",scale:e.sits93?0:1}}')
# the Renegade's windscreen: a pale reflection was painted on its picture and stayed as a grey patch in the glass
rep(A,'u=s?.pack==="renegade"?V(yt(yt(c.x,c.y),c.z),.075).mul(','u=s?.pack==="renegade"?yt(V(yt(yt(c.x,c.y),c.z),.075),V(Qs.x.sub(Qs.y.mul(-1.224).add(Qs.z.mul(Qs.z).mul(-.267)).add(2.538)).abs(),.05).mul(V(1.2,Qs.y)).mul(V(Qs.y,1.67)).mul(V(Qs.z.abs(),.6))).mul(')
# he walked in first person and then got on a bike, in a car, on a boat or a board: the walking view stayed "on", his body stayed hidden and a grey stand-in rode for him
rep(A,'r?this.drive(t,e,r):s.parachute?.control(t,e)?this.offFoot():!s.boat?.control(t,e)&&!s.boards?.control(t,e)&&this.walk(t,e)','r?(out93(this),this.drive(t,e,r)):s.parachute?.control(t,e)?this.offFoot():s.boat?.control(t,e)||s.boards?.control(t,e)?out93(this):this.walk(t,e)')
