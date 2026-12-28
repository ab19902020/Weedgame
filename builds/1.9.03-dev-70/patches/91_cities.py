# the city islands join the county's: land, sea, roads, map, place names
A='app.js'
before(A,'async function V1t(','''// (dev-57) on a city island, and the tone of that city's paving: Liverpool pale and warm, Manchester cool, London buff York stone, Bristol grey-pink Pennant
const inCity57=e=>V(e.z,-5888).mul(V(e.x,6400)).max(V(e.x,-9984).mul(V(e.z,-2816))),tint57=e=>Q(Q(H(1.06,1,.9),H(.93,.965,1),V(e.z,-12864)),Q(H(1.03,1,.95),H(1.02,.955,.94),V(-7936,e.z)),V(e.x,-8704));
'''+src('cities56.js')+'\n'+src('cityKit56.js')+src('lod90.js')+src('cityLiverpool56.js')+src('cityManchester56.js')+src('cityLondon57.js')+src('cityBristol57.js')+src('river57.js')+src('oldTrafford58.js')+'\n'+src('cityWorld56.js')+src('cityBridges56.js')+src('cityAirport56.js')+src('cityFar56.js')+'\n')
rep(A,'let u=new PF(s,c);U1t(d,u),Xdt(d,u,LF,oo);','let u=cityIslands56(s,c);U1t(d,roadLand56(u)),Xdt(d,u,LF,oo);bridges56(d,u,s);')
rep(A,'j.signAtlas=new pF,','u.tiles56=j,j.signAtlas=new pF,')
rep(A,'t.drawImage(I,u.x0+F*b,u.z0+N*b,b+1/d,b+1/d)}let E=','t.drawImage(I,u.x0+F*b,u.z0+N*b,b+1/d,b+1/d)}cityMap56(t,c.manifest,f,m,p,A,d)||(l=false);let E=')
# a bridge over open sea has no tile under it: the deck is still ground
rep(A,'vehicleGround(t,e,s){let i=this.tileAt(t,e);if(!i)return null;','vehicleGround(t,e,s){let i=this.tileAt(t,e);if(!i){let d=this.net?.decks?this.net.decks(t,e,this._vDecks||=[]):[],b=null;for(let q of d)q<(s??1e9)+1.6&&(b==null||q>b)&&(b=q);return b}')
# place names
rep(A,'core:/town centre|Woodley|Wokingham/.test(o14.name),','core:/town centre|Woodley|Wokingham/.test(o14.name)||!!o14.city&&o14.kind==="district"&&o14.r<950,')
rep(A,'let i=P.districtAt(o14,t);if(!i)return"Green County";let n=Math.hypot(o14-i.x,t-i.z)/i.r;return n<1.25?i.name:n<4?"near "+i.name:"Green County"}','let i=P.districtAt(o14,t),cy=P.island?.cityAt?.(o14,t);if(cy&&P.island.isSea(o14,t))return{london:"River Thames",liverpool:"River Mersey",bristol:"River Avon",manchester:"The Irwell Sound"}[cy.key]||cy.name+" waterfront";if(!cy&&t<-2816&&!P.island.countyTile(o14,t))return"The Narrows";if(!i)return"Green County";let n=Math.hypot(o14-i.x,t-i.z)/i.r;return n<1.25?i.name:n<4?"near "+i.name:cy?cy.name:"Green County"}')
rep(A,'P.landmarks=new QG(P);','P.landmarks=new QG(P);P.cityWorld=new CityWorld56(P);P.bridges=new Bridges56(P);P.cityFar=new CityFars56(P);')
rep(A,'P.atmos.updateNearLights(P.camera.position),!a){P.landmarks.update(),','P.atmos.updateNearLights(P.camera.position),P.cityWorld.update(o14),P.bridges.update(),P.cityFar.update(o14),P.airports?.update(o14),!a){P.landmarks.update(),')
rep(A,'P.airfield=new IP(P);P.flight=new UP(P);','P.airfield=new IP(P);P.flight=new UP(P);P.airports=new CityAirports56(P);')
# cars drive over open water where a bridge carries them
rep(A,'!this.G.tiles.tileAt(t.x,t.z)&&(','!(this.G.tiles.on56??this.G.tiles.tileAt).call(this.G.tiles,t.x,t.z)&&(',2)
rep(A,'if(this.G.tiles.vehicleGround&&!this.G.tiles.tileAt(t.x,t.z)){','if(this.G.tiles.vehicleGround&&!(this.G.tiles.on56??this.G.tiles.tileAt).call(this.G.tiles,t.x,t.z)){')
# the developer's travel list
rep(A,'u("Airfield",[d("Loddon Vale Airfield','u("Cities",[["Liverpool \\xB7 Pier Head",-12084,-10600],["Liverpool \\xB7 Albert Dock",-11804,-9910],["Liverpool \\xB7 Lime Street",-10904,-10780],["Liverpool \\xB7 Anfield",-9754,-13180],["Liverpool airport",-10574,-8690],["Manchester \\xB7 Piccadilly Gardens",-1650,-15666],["Manchester \\xB7 St Peter\'s Square",-2300,-15366],["Manchester \\xB7 Deansgate",-2550,-15116],["Manchester \\xB7 Old Trafford",-5100,-13666],["Manchester airport",-2060,-13456],["London \\xB7 Westminster",-4344,-8675],["London \\xB7 Trafalgar Square",-4594,-9425],["London \\xB7 Buckingham Palace",-5444,-8675],["London \\xB7 Tower Bridge",-994,-9725],["London \\xB7 London Bridge",-1794,-9175],["London \\xB7 St Paul\'s",-2550,-10200],["London \\xB7 King\'s Cross",-4344,-12000],["London \\xB7 South Kensington",-7694,-8225],["London \\xB7 Battersea",-5694,-6675],["London \\xB7 Canary Wharf",2906,-9225],["London airport",-2674,-7830],["Bristol \\xB7 Harbourside",-12450,-4840],["Bristol \\xB7 Clifton",-14100,-5500],["Bristol \\xB7 Temple Meads",-11400,-4730],["Bristol \\xB7 Stokes Croft",-11900,-6280],["Bristol \\xB7 Cabot Circus",-11600,-5680],["Bristol airport",-12100,-3270]].map(([q,x,z])=>d(q,()=>{this.toggle(false),t.teleport(x,z)},"city-"+lg(q),"city island liverpool manchester london bristol"))),u("Airfield",[d("Loddon Vale Airfield')
# out over the bay the view reaches the other islands
rep(A,'Math.round(Math.min(2600,Math.max(380,3.2/Math.max(1e-5,P.U.fogDensity.value)))/20)*20','Math.round(Math.min((P.camera.position.z<-4300||P.camera.position.x<-9300)?7600:2600,Math.max(380,((P.camera.position.z<-4300||P.camera.position.x<-9300)?11:3.2)/Math.max(1e-5,P.U.fogDensity.value)))/20)*20')
# town-centre paving in the cities is grey stone, not the county's buff flags: Liverpool pale and a little warm, Manchester cooler
rep(A,'jt=Q(jt,jt.mul(Q(z(.68),z(1.06),Ct)),V(1.5,B).mul(V(B,2.5)));','jt=Q(jt,jt.mul(Q(z(.68),z(1.06),Ct)),V(1.5,B).mul(V(B,2.5)));{const pv56=V(1.5,B).mul(V(B,3.5)).mul(inCity57(e)),sl56=le(e.xz.div(It(.6,.9))),hs56=Dt(kt($t(sl56,It(12.9898,78.233))).mul(43758.5453)),tn56=tint57(e);jt=Q(jt,tn56.mul(zD(jt).mul(.62).add(.13)).mul(hs56.mul(.16).add(.92)),pv56.mul(.9))}')
# and the same for the paved squares, setts and footpaths laid over the ground
rep(A,'let D=ID(e),F=z(1).sub(D),N=Z.wet.mul(F),I=Js(e.xz,1/9).a','{const pv56=i.add(r).add(l).add(n).min(1).mul(inCity57(e)),sl56=le(e.xz.div(It(.6,.9))),hs56=Dt(kt($t(sl56,It(12.9898,78.233))).mul(43758.5453)),tn56=tint57(e);g=Q(g,tn56.mul(zD(g).mul(.62).add(.12)).mul(hs56.mul(.16).add(.92)).mul(Q(z(1),z(.86),r)),pv56.mul(.9))}let D=ID(e),F=z(1).sub(D),N=Z.wet.mul(F),I=Js(e.xz,1/9).a')
# city buses
rep(A,'this.timer=2,this.rand=Em(31);let e=t.net,s=new Map;','this.timer=2,this.rand=Em(31);let e=t.net,s=new Map;cityRoutes56(e);')
# Liverpool's wheelie bins are purple
rep(A,'H(.56,.34,.86),H(.11,.31,.09))','H(.56,.34,.86),ge(t.lessThan(22.5),H(.11,.31,.09),H(.21,.055,.3)))')

# the map: one sea blue near and far, and a city's quarter without the city's name after it
rep(A,'["#92cdd6","#22506c"]','["#8dcfe2","#22506c"]')
rep(A,'this.places=(t.manifest.districts||[]).map(e=>({...e,rank:','this.places=(t.manifest.districts||[]).map(e=>({...e,name:e.name.replace(/ \\((Liverpool|Manchester|London|Bristol)\\)$/,""),rank:')

# a city's road heights were settled when it was built, with its railways, trams and canals: the county's levelling leaves them alone
rep(A,'function Pht(o14,t=null){','function Pht(o14,t=null,cs56=null){')
rep(A,'Pht(d,a),crossings66(d)','Pht(d,a,s.cities),crossings66(d)')
rep(A,'for(let X=0;X<i;X++){if(!(h[X]&8)||!(h[X]&16))continue;let nt=l[X],tt=c[X],it=Math.min(18,Math.max(4,d[X]*.5));',
 'const N56=new Uint8Array(n);if(o14.lift&&cs56?.length){const p0=l[cs56[0].net[0]];for(const q of cs56)for(let X=q.net[0];X<q.net[1];X++){N56[a[X]]=N56[r[X]]=1;if(h[X]&8)continue;for(let k=0;k<c[X];k++){const p=l[X]+k;W[p]=e[p*3+1];M[p]=e[p*3+1]-o14.lift[p-p0]/100}}}for(let X=0;X<i;X++){if(!(h[X]&8)||!(h[X]&16))continue;let nt=l[X],tt=c[X],it=Math.min(18,Math.max(4,d[X]*.5));')
rep(A,'for(let X=0;X<n;X++){let nt=Math.max(S[X],O[X],j[X]?-1/0:Y[X]);','for(let X=0;X<n;X++){if(N56[X])continue;let nt=Math.max(S[X],O[X],j[X]?-1/0:Y[X]);')

# traffic all along a long road (the bridges are 2 to 6 km in one piece): it counts in every cell it crosses, not only where it starts
rep(A,'let s=new Map,i=[],n=new Uint8Array(o14.len.length);for(let[c,h]of o14.grid){let d=null;for(let u=0;u<h.length;u+=2){let f=h[u];if(n[f]||(n[f]=1,!(o14.flags[f]&e)))continue;',
 'let s=new Map,i=[],n=new Uint8Array(o14.len.length),long56=new Map;for(let[,h]of o14.grid){let was=new Set;for(let u=0;u<h.length;u+=2)o14.len[h[u]]>600&&!was.has(h[u])&&(was.add(h[u]),long56.set(h[u],(long56.get(h[u])||0)+1))}for(let[c,h]of o14.grid){let d=null,was=new Set;for(let u=0;u<h.length;u+=2){let f=h[u],lg=long56.get(f);if(lg?was.has(f)||(was.add(f),!(o14.flags[f]&e)):n[f]||(n[f]=1,!(o14.flags[f]&e)))continue;')
rep(A,'d.push(f),d.w.push(p*o14.len[f]*Math.min(m,4)*.5)','d.push(f),d.w.push(p*o14.len[f]/(lg||1)*Math.min(m,4)*.5)')
rep(A,'let x=this.rand()*s.len[A];if(s.at(g,x,this.tmp),','let x=this.rand()*s.len[A];for(let k=0;s.len[A]>600&&k<16&&(s.at(g,x,this.tmp),Math.hypot(this.tmp[0]-t.x,this.tmp[2]-t.z)>vm);k++)x=this.rand()*s.len[A];if(s.at(g,x,this.tmp),')
