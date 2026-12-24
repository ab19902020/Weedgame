// helpers for the airliners: Q.prt(key) puts the player by an airport; Q.jet(key,port) lines one up on the runway
Q.prt=async(k,dx=0,dz=70)=>{const q=GC.airports.list.find(a=>a.key===k),T=q.A.terminal;Q.go(T.x+dx,T.z+dz,Math.PI/2);await Q.wait(()=>GC.airports.list.find(a=>a.key===k).g,30000);await Q.wait(()=>GC.fleet58.slots.filter(s=>s.port===k).every(s=>s.m),20000);return[T.x,q.A.y,T.z,q.A.apron.z0,q.A.apron.z1,q.A.runway.z0]};
Q.jet=async(k,port='liverpool')=>{const f=GC.fleet58,q=f.ports.find(p=>p.key===port);if(GC.flight.active)GC.flight.end();await Q.wait(()=>GC.flight.objOf(k),20000);return GC.flight.board(k,{x:q.x0+60,z:q.z,h:0,y:q.y??GC.tiles.terrain(q.x0+60,q.z)})};
// flies the plane by itself: in(p) = {pitch,roll,yaw,throttle,brake}; s seconds in small steps, without waiting for the screen
Q.fly=(s,f)=>{const F=GC.flight,H=GC.flightHud;for(let i=0;i<s*30&&F.active;i++){const o={pitch:0,roll:0,yaw:0,throttle:1,brake:0,look:{},...f(F.st,F)};GC.time=(GC.time||0)+1/30;F.fly(1/30,o);H.throttle=o.throttle}return F.active?[F.type,'v',F.st.v.length().toFixed(0),'agl',F.agl.toFixed(0),'gnd',F.st.onGround].join(' '):'ended'};
Q.full=()=>{const p=GC.post;if(p&&!p._fx){p._fx=p.setScale;p.setScale(1);p.setScale=()=>{}}};
Q.nose=s=>Math.asin(Math.max(-1,Math.min(1,2*(s.q.x*s.q.y+s.q.z*s.q.w))));
Q.up=(deg,vr=60)=>s=>({pitch:s.onGround&&s.v.length()<vr?0:Math.max(-.6,Math.min(.6,(deg/57.3-Q.nose(s))*4))});
