# the city islands join the county's: land, sea, roads, map, place names
A='app.js'
before(A,'async function V1t(',src('cities56.js')+'\n'+src('cityKit56.js')+src('cityLiverpool56.js')+src('cityManchester56.js')+src('cityWorld56.js')+src('cityBridges56.js')+src('cityAirport56.js')+src('cityFar56.js')+'\n')
rep(A,'let u=new PF(s,c);U1t(d,u),Xdt(d,u,LF,oo);','let u=cityIslands56(s,c);U1t(d,roadLand56(u)),Xdt(d,u,LF,oo);bridges56(d,u,s);')
rep(A,'j.signAtlas=new pF,','u.tiles56=j,j.signAtlas=new pF,')
rep(A,'t.drawImage(I,u.x0+F*b,u.z0+N*b,b+1/d,b+1/d)}let E=','t.drawImage(I,u.x0+F*b,u.z0+N*b,b+1/d,b+1/d)}cityMap56(t,c.manifest,f,m,p,A,d)||(l=false);let E=')
# a bridge over open sea has no tile under it: the deck is still ground
rep(A,'vehicleGround(t,e,s){let i=this.tileAt(t,e);if(!i)return null;','vehicleGround(t,e,s){let i=this.tileAt(t,e);if(!i){let d=this.net?.decks?this.net.decks(t,e,this._vDecks||=[]):[],b=null;for(let q of d)q<(s??1e9)+1.6&&(b==null||q>b)&&(b=q);return b}')
# place names
rep(A,'core:/town centre|Woodley|Wokingham/.test(o14.name),','core:/town centre|Woodley|Wokingham/.test(o14.name)||!!o14.city&&o14.kind==="district"&&o14.r<950,')
rep(A,'let i=P.districtAt(o14,t);if(!i)return"Green County";let n=Math.hypot(o14-i.x,t-i.z)/i.r;return n<1.25?i.name:n<4?"near "+i.name:"Green County"}','let i=P.districtAt(o14,t),cy=P.island?.cityAt?.(o14,t);if(t<-9000&&!(cy&&P.island.cityLand(cy,o14,t)))return cy?cy.name+" waterfront":"Mersey Bay";if(!i)return"Green County";let n=Math.hypot(o14-i.x,t-i.z)/i.r;return n<1.25?i.name:n<4?"near "+i.name:cy?cy.name:"Green County"}')
rep(A,'P.landmarks=new QG(P);','P.landmarks=new QG(P);P.cityWorld=new CityWorld56(P);P.bridges=new Bridges56(P);P.cityFar=new CityFars56(P);')
rep(A,'P.atmos.updateNearLights(P.camera.position),!a){P.landmarks.update(),','P.atmos.updateNearLights(P.camera.position),P.cityWorld.update(o14),P.bridges.update(),P.cityFar.update(o14),P.airports?.update(o14),!a){P.landmarks.update(),')
rep(A,'P.airfield=new IP(P);P.flight=new UP(P);','P.airfield=new IP(P);P.flight=new UP(P);P.airports=new CityAirports56(P);')
# cars drive over open water where a bridge carries them
rep(A,'!this.G.tiles.tileAt(t.x,t.z)&&(','!(this.G.tiles.on56??this.G.tiles.tileAt).call(this.G.tiles,t.x,t.z)&&(',2)
rep(A,'if(this.G.tiles.vehicleGround&&!this.G.tiles.tileAt(t.x,t.z)){','if(this.G.tiles.vehicleGround&&!(this.G.tiles.on56??this.G.tiles.tileAt).call(this.G.tiles,t.x,t.z)){')
# the developer's travel list
rep(A,'u("Airfield",[d("Loddon Vale Airfield','u("Cities",[["Liverpool \\xB7 Pier Head",-11060,-11880],["Liverpool \\xB7 Albert Dock",-10780,-11190],["Liverpool \\xB7 Lime Street",-9880,-12060],["Liverpool \\xB7 Anfield",-8730,-14460],["Liverpool airport",-9550,-9970],["Manchester \\xB7 Piccadilly Gardens",-1650,-14000],["Manchester \\xB7 St Peter\'s Square",-2300,-13700],["Manchester \\xB7 Deansgate",-2550,-13450],["Manchester \\xB7 Old Trafford",-5100,-12000],["Manchester airport",-2060,-11790]].map(([q,x,z])=>d(q,()=>{this.toggle(false),t.teleport(x,z)},"city-"+lg(q),"city island liverpool manchester"))),u("Airfield",[d("Loddon Vale Airfield')
# out over the bay the view reaches the other islands
rep(A,'Math.round(Math.min(2600,Math.max(380,3.2/Math.max(1e-5,P.U.fogDensity.value)))/20)*20','Math.round(Math.min(P.camera.position.z<-4300?7600:2600,Math.max(380,(P.camera.position.z<-4300?11:3.2)/Math.max(1e-5,P.U.fogDensity.value)))/20)*20')
