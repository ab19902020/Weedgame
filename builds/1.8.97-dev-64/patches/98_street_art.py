# Bristol's murals and tags, and the painted quarters of London, Manchester and Liverpool
A='app.js'
before(A,'var HL=class{constructor(t){this.G=t,this.group=new Gt,this.group.name="street art"',src('streetArt58.js'))
rep(A,'P.graffiti=new HL(P);','P.graffiti=new HL(P);P.art58=new StreetArt58(P);')
rep(A,'P.graffiti.update(o14),','P.graffiti.update(o14),P.art58.update(o14),')
