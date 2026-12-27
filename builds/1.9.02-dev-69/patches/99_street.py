# street life: rows, fights, chats, drunks, dancers, bag snatchers, picnics and kickabouts (street58.js)
A='app.js'
before(A,'function kft(o14){o14.geo.setIndex(null)',src('street58.js'))
rep(A,'P.barks=new aG(P);','P.barks=new aG(P);P.street58=new Street58(P);P.kick58=new Kick58(P);')
rep(A,'P.buses.update(o14,P.focus,$o),P.barks.update(o14),','P.buses.update(o14,P.focus,$o),P.barks.update(o14),life58(o14),')
# what people do when they stop in a park
rep(A,'i.pose=!i.jog&&this.rand()<.3?"phone":"idle"),i.tgt=null;return}','i.pose=!i.jog&&this.rand()<.3?"phone":"idle",t.idle58=i.pose==="idle"?parkDo58(t,i):null),i.tgt=null;return}t.idle58=null;')
# paths across grass count as park paths (the path itself is drawn as path, so parks never had visitors), and parks draw a crowd
rep(A,'(u===7||u===13||u===16)&&i.push(h)','(u===7||u===13||u===16||(u===10||u===2||u===5||u===0)&&green58(this.G.tiles,d))&&(i.push(h),s.push(h,h,h,h,h))')
rep(A,'this._parkEdges?.includes(c)&&this.rand()<.45','this._parkEdges?.includes(c)&&this.rand()<.72')
# looked at again now and then: right after arriving somewhere the ground isn't loaded yet
rep(A,'!this._ef||Math.hypot(this._ef.x-e.x','!this._ef||(this._ef.t=(this._ef.t||0)+t)>10||Math.hypot(this._ef.x-e.x')
