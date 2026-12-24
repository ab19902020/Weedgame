# the new people at the wheel and beside it; far walkers step less often; the old crowd's pictures only load when a club or an outbreak needs them
A='app.js'
before(A,'function kft(o14){o14.geo.setIndex(null)',src('seat58.js'))
rep(A,'if(range<32*32&&this.driver81?.draw(a,base,glance,a.turn81,dip,a.sag81)){\n   this.part(B,0x25282d,x+.081+.06*a.sag81,y-.393,z+.014,.013,.476,.042,-.69,0,.13-.19*a.sag81)','const new58=PPL58?.seat(v,a,base,X,Y,range)\n  if(new58||range<32*32&&this.driver81?.draw(a,base,glance,a.turn81,dip,a.sag81)){\n   if(range>784)return true\n   if(!new58)this.part(B,0x25282d,x+.081+.06*a.sag81,y-.393,z+.014,.013,.476,.042,-.69,0,.13-.19*a.sag81)')
rep(A,'pause61(this,h,a)||this.walk(h,t,a)','pause61(this,h,a)||step58(this,h,t,a)')
rep(A,'this.citShadow=[],CVt().then(s=>{','this.citShadow=[],this.old58=()=>{this.old58=null;CVt().then(s=>{')
rep(A,'this.citShadow=this.cit.map(()=>false))}),this.blobs=null','this.citShadow=this.cit.map(()=>false))})},this.blobs=null')
rep(A,'if(c58&&c58.can(M)&&c58.take(M,T,k))continue;','if(c58&&c58.can(M)&&c58.take(M,T,k))continue;if(c58&&this.old58&&(M.infected||M.rgDance||M.look?.citizen>=14||T<3600&&M.id!=="brother0"))this.old58();')
# the dashboard stays inside the car instead of poking out through the doors
rep(A,'this.part(B,0x1c2025,a.wind-.16,a.belt-.105,0,.41,.17,v.def.W*.79)','this.part(B,0x1c2025,a.wind-.2,a.belt-.13,0,.34,.15,v.def.W*(v.def.pack?.54:.74))')
# shaped seats instead of a box with a ball on top, and both sides of a car's body drawn so its far side is there through the glass
rep(A,'this.m=new $s;this.col=new Lt;this.parts=[this.round,this.box,this.rim]','this.chair=batch(chair58(),150);this.m=new $s;this.col=new Lt;this.parts=[this.round,this.box,this.rim,this.chair]')
rep(A,'''   this.part(B,trim,x-.21,y-.45,side,.13,.63,.46,0,0,.13)
   this.part(R,trim,x-.24,y-.044,side,.16,.245,.285)''','''   this.part(this.chair,trim,x-.23,y-.46,side,1,1,1)''')
rep(A,'let s=gpt(Cpt);this.mat=s;','let s=gpt(Cpt);s.side=Ot;this.mat=s;')
rep(A,'this.meshes[x.name]=this.make(b,v,this.shadowsOn,C)','x.name==="renegade"&&(C.side=Ot);this.meshes[x.name]=this.make(b,v,this.shadowsOn,C)')
# dark trim on the inside of the body, and the Renegade's windows cut out by its own texture (its model has no separate glass)
rep(A,'Ps=Q(Ps,H(.045,.052,.062),Vn),t.colorNode=Ps;','Ps=Q(Ps,H(.045,.052,.062),Vn);const in58=$.frontFacing.select(z(0),z(1));Ps=Q(Ps,H(.03,.031,.034),in58);t.colorNode=Ps;')
rep(A,'d=Te("iState","vec4"),u=V(.5,l).mul(V(l,1.5)),f=V(1.5,l)','d=Te("iState","vec4"),u=s?.pack==="renegade"?V(yt(yt(c.x,c.y),c.z),.075).mul(V(1.02,Qs.y)).mul(V(Qs.y,1.79)).mul(V(Qs.x,1.12)):V(.5,l).mul(V(l,1.5)),f=V(1.5,l)')
rep(A,'r.colorNode=O.mul(Sa(de));','r.colorNode=(s?.pack==="renegade"?Q(O,H(.03,.031,.034),$.frontFacing.select(z(0),z(1))):O).mul(Sa(de));')
# a stopped car keeps the footing it found, and a far one checks every fourth frame, instead of five ground checks a frame for every car
rep(A,'if(t.near&&this.tiles?.vehicleGround){let R=Number.isFinite(t.y)&&Math.abs(t.y-p)<1.5?t.y:p,','const g58=t.g58||={x:1e9,z:0,k:0,m:0,v:0,e:0},q58=(t.x-g58.x)**2+(t.z-g58.z)**2,f58=P.brothers?.me;g58.k++;if(t.near&&(q58<9e-4&&g58.k<45||g58.k<4&&q58<4&&f58&&(t.x-f58.x)**2+(t.z-f58.z)**2>3025)){M=p+g58.m;v=g58.v;E=g58.e}else if(t.near&&this.tiles?.vehicleGround){let R=Number.isFinite(t.y)&&Math.abs(t.y-p)<1.5?t.y:p,')
rep(A,'E=Math.max(-.22,Math.min(.22,Math.atan2(O-Y,W*2))),M=Math.max(M,(O+Y)*.5))}}}let T=Number.isFinite(t.y)','E=Math.max(-.22,Math.min(.22,Math.atan2(O-Y,W*2))),M=Math.max(M,(O+Y)*.5))}}g58.x=t.x;g58.z=t.z;g58.k=0;g58.m=M-p;g58.v=v;g58.e=E}let T=Number.isFinite(t.y)')
# from the driver's seat the inner side of the two-sided body is left out again, or it covers the windscreen
rep(A,'t.maskNode=countyMask().and(n3(Ja,8).mul(Mh).lessThan(.5));','t.maskNode=countyMask().and(n3(Ja,8).mul(Mh).lessThan(.5)).and(n3(Ja,7).mul($.frontFacing.select(z(0),z(1))).lessThan(.5));')
rep(A,'.lessThan(.5).and(countyMask()).and(n3(R,8).mul(x).lessThan(.5));','.lessThan(.5).and(countyMask()).and(n3(R,8).mul(x).lessThan(.5)).and(s?.pack==="renegade"?dt.mul($.frontFacing.select(z(0),z(1))).lessThan(.5):s?.pack==="police"?dt.mul(V(1.09,Qs.y)).lessThan(.5):true);')
