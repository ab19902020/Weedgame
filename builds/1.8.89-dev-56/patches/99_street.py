# street life: rows, fights, chats, drunks, dancers, bag snatchers, picnics and kickabouts (street58.js)
A='app.js'
before(A,'function kft(o14){o14.geo.setIndex(null)',src('street58.js'))
rep(A,'P.barks=new aG(P);','P.barks=new aG(P);P.street58=new Street58(P);P.kick58=new Kick58(P);')
rep(A,'P.buses.update(o14,P.focus,$o),P.barks.update(o14),','P.buses.update(o14,P.focus,$o),P.barks.update(o14),life58(o14),')
# what people do when they stop in a park
rep(A,'i.pose=!i.jog&&this.rand()<.3?"phone":"idle"),i.tgt=null;return}','i.pose=!i.jog&&this.rand()<.3?"phone":"idle",t.idle58=i.pose==="idle"?parkDo58(t,i):null),i.tgt=null;return}t.idle58=null;')
