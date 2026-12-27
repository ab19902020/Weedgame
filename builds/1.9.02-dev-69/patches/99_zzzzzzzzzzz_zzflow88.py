# (dev-67) traffic that keeps moving: a car can also wait for another one by a rule of the junction (give way, no room behind the
# junction), not only because it is close behind it. Those were never seen as a ring, so two cars could wait for each other for ever
# and the whole street queued up behind them
s=F[A];a=s.index('function reserve71(sys,v,node,occ){');b=s.index('function busCap71(sys){',a);seg=s[a:b]
assert seg.count('return true')==5,seg.count('return true')
seg=seg.replace('return true','return v.why88=q,true')
seg=seg.replace('if(next==null||v.siren||v.atStop||round)return false','if(next==null||v.siren||v.atStop||round||v.go58>sys.clock)return false',1)
seg=seg.replace(' let distance=0,room=v.len+2.1',' if(v.go58>(P.traffic?.clock||0))return false\n let distance=0,room=v.len+2.1',1)
assert seg.count('go58')==2
F[A]=s[:a]+seg+s[b:]
rep(A,'let f=1e9,p=r-t.s,m=t.route[t.ri+1];if(m!=null&&p<36)','let f=1e9,p=r-t.s,m=t.route[t.ri+1];t.why88=null;if(m!=null&&p<36)')
rep(A,'path.push(v);v=v.leadObj}','path.push(v);v=v.why88||v.leadObj}')
rep(A,'if(i<0||v?.leadObj==null)continue;const ring=path.slice(i)','if(i<0||(v?.why88||v?.leadObj)==null)continue;const ring=path.slice(i)')
rep(A,'const go=by.reverse().find(q=>q.spLead)||by[0]','const go=by.reverse().find(q=>q.spLead||q.why88)||by[0]')
# one that has stood for over a minute where nobody looks (and is not at a red light) makes room
rep(A,'if((T.tie58=(T.tie58||0)-dt)>0)return;T.tie58=1;P.fn58||={exitBlocked71,reserve71};','if((T.tie58=(T.tie58||0)-dt)>0)return;T.tie58=1;P.fn58||={exitBlocked71,reserve71};{let n=0;for(const t of T.list.slice()){if(n>2)break;if(t.kind==="traffic"&&t.wait>70&&!t.parked&&!t.player&&!t.driven&&!t.owner&&!t.siren&&!t.mission&&!t.persistent&&!t.life86&&!t.cars88&&!t.hidden&&!P.peds?.info?.visible(t.x,(t.y||0)+1,t.z,4)){T.remove(t);n++}}}')
# the driver who brings your car does not sit out every red light
rep(A,'let A=n.stopAt.get(t.h);if(A&&!(t.siren||t.run86))','let A=n.stopAt.get(t.h);if(A&&!(t.siren||t.run86||t.skip88>this.clock))')
