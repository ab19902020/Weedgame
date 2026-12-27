// scene helpers for the trailer
{const g=GC,T=TR,m=()=>g.brothers.me;
T.free=()=>{T.clean=false;g.traffic.density=1;const M=m(),w=g.brothers.vehicleOf(M);w&&g.traffic.remove(w);M.vehicle=null;M.inside=null;g.wanted.clear?.();g.wanted.level=0;M.hp=100};
if(!window._od){const D=g.carDyn;window._od=D.drive.bind(D);D.drive=(v,t,c)=>_od(v,t,T.pilot&&v===T.pilotV?T.pilot(v,t,c):g.racing.race?.state==='racing'&&v===g.racing.race.me.v&&g.racing.race.me.done==null&&!T.noAI?(g.racing.ai(g.racing.race.me)||c):c)}
T.wx=async(h,w='clear',s=T.S||.5)=>{g.world.force?.(w);for(let i=0;i<(w==='rain'||w==='storm'?1000:400);i++){MY(1/30,false);if(i%40===0)await PF.wait(2)}await T.hour(h);T.scale(s)};
// a race with my car driven by the game's own driver, taken to second t0
T.dim=on=>g.scene.traverse(o=>{if(o.geometry?.attributes?.sk||o.geometry?.attributes?.hp)o.layers.mask=on?0:1});T.clean=false;T.sweep=()=>{if(!T.clean)return;const R=g.racing.race,keep=new Set((R?.racers||[]).map(r=>r.v));for(const v of [...g.traffic.list])if(v.kind!=='parked'&&!keep.has(v)&&!v.player&&!/^police-t/.test(v.id)&&!v.meet67)g.traffic.remove(v)};
T.race=async(id,model,o={})=>{const R=g.racing;g.raceLine='off';if(R.race)R.end('done');T.free();while(R.city62!==99)R.update(.016);const V=R.find(id);await T.go(V.X[V.start],V.Z[V.start]);R.quickStart(id,model);let q=0;while(!R.race&&q++<900){MY(1/30,false);await PF.wait(8)}const s=R.race;if(!s)throw Error('no race '+id);T.s=s;if(o.clear!==false){TR.clean=true;g.traffic.density=0}if(o.paint!=null){s.me.v.paint=o.paint;if(s.me.v.custom){s.me.v.custom={...s.me.v.custom,paint:o.paint}}}Object.assign(s.me,{grip:1.04,skill:1.05,brakeG:.95,aggr:.6,slip:0,formP:0,formW:.1,pace:o.pace||1,lat:0,latT:0});if(o.hour!=null)await T.wx(o.hour,o.w);await T.to(o.t0??-3);return s};
T.to=async t=>{const s=T.s;let n=0,q=0;while(s.t<t&&q++<9000&&g.racing.race===s){if(q%4===0)T.sweep();MY(1/30,false);m().hp=100;if(++n%8===0){let w=0;while(g.tiles.pending.size&&w++<300)await PF.wait(4)}else if(n%30===0)await PF.wait(0)}await T.tiles(6000)};
// camera fixed to a vehicle: f forward, l right, u up; h follows the heading with some lag
T.on=(v,e,a,fov=45,o={})=>{let h=null,ye=null;const f=typeof e==='function'?e:()=>e,k=typeof a==='function'?a:()=>a;return(t,dt)=>{const H=v.heading;if(h==null){h=H;ye=v.y}let d=Math.atan2(Math.sin(H-h),Math.cos(H-h));h+=d*Math.min(1,dt*(o.lag??9));ye+=((v.y||0)-ye)*Math.min(1,dt*10);const c=Math.cos(h),s=Math.sin(h),P=([F,L,U])=>[v.x+c*F-s*L,ye+U,v.z+s*F+c*L],w=T.hand(t,o.shake??.6),E=P(f(t)),A=P(k(t));let gy=g.tiles.ground(E[0],E[2],E[1]+1);if(gy!=null&&E[1]<gy+.18)E[1]=gy+.18;return{e:[E[0]+w[0],E[1]+w[1],E[2]+w[2]],a:A,fov:typeof fov==='function'?fov(t):fov,roll:o.roll?.(t)??0}}};
// a camera standing in the street, following something
T.still=(e,a,fov=40,o={})=>(t,dt)=>{const w=T.hand(t,o.shake??.5),E=typeof e==='function'?e(t):e,A=typeof a==='function'?a(t):a;return{e:[E[0]+w[0],E[1]+w[1],E[2]+w[2]],a:A,fov:typeof fov==='function'?fov(t):fov,roll:o.roll||0}};
// point on a race track ahead of the car, set beside the road
T.ahead=(p,m,side=0,up=1)=>{const V=p.line||T.s.V;let i=p.i,d=0;while(d<m){const j=(i+1)%V.n;d+=Math.hypot(V.X[j]-V.X[i],V.Z[j]-V.Z[i]);i=j}const j=(i+1)%V.n,h=Math.atan2(V.Z[j]-V.Z[i],V.X[j]-V.X[i]);return[V.X[i]-Math.sin(h)*side,V.Y[i]+up,V.Z[i]+Math.cos(h)*side,h]};
T.fpv=async(sec,name,o={})=>{T.cam=null;return T.rec(name,sec,{...o,cam:()=>null})};
}
{const T=TR,g=GC;T.walk=(h,run=false)=>{g.brothers.cam.yaw=h+Math.PI;T._w={h,run}};
T.put=(x,z,h)=>{const M=g.brothers.me;M.x=x;M.z=z;M.y=g.tiles.ground(x,z,(M.y||0)+3)??M.y;if(h!=null)M.heading=h};
T.car=(model,x,z,h,paint=0xff5a00)=>g.traffic.add({id:'tr'+Math.random().toString(36).slice(2,7),kind:'parked',model,paint,x,y:g.tiles.ground(x,z)??0,z,heading:h,parked:true,free:true});
// a shot of people or things standing: orbit
T.orbit=(c,r,h,a0,a1,sec,fov=40,ah=0)=>t=>{const k=t/sec,a=a0+(a1-a0)*k,w=T.hand(t,.5);return{e:[c[0]+Math.cos(a)*r+w[0],c[1]+h+w[1],c[2]+Math.sin(a)*r+w[2]],a:[c[0],c[1]+ah,c[2]],fov}};
}
;{const T=TR,g=GC,I=g.interiors;T.enter=async(id,hour)=>{T.free();const M=g.brothers.me,s=I.byId.get(id),d=s.door,h=Math.atan2(-s.ay[1],-s.ay[0]);if(I.at(M)?.site!==s){await T.go(d.x+Math.cos(h)*2,d.z+Math.sin(h)*2);I.enter(s);await T.wait(1)}if(hour!=null)await T.hour(hour);T.scale(T.S);const b=I.at(M);T.b=b;T.W=(x,y,u=0)=>{const[a,c]=I.toWorld(s,x,y);return[a,b.floor0+u,c]};T.at=(x,y,x2,y2)=>{const[a,,c]=T.W(x,y);M.x=a;M.z=c;M.y=b.floor0;if(x2!=null){const[q,,w]=T.W(x2,y2);M.heading=Math.atan2(w-c,q-a)}};return b};
T.gun=k=>{const M=g.brothers.me;(M.owned||=[]);if(!M.owned.includes(k))M.owned.push(k);g.combat.select(k)};
T.dolly=(e0,e1,a0,a1,sec,fov=40,sh=.5)=>t=>{const k=T.E(t/sec)*.5+t/sec*.5,w=T.hand(t,sh);const e=T.mix(e0,e1,k);return{e:[e[0]+w[0],e[1]+w[1],e[2]+w[2]],a:T.mix(a0,a1,k),fov}};
}
;{const T=TR,g=GC;T.fire=(on)=>{const i=g.input;if(on){i.held.add('hit');i.pressed.add('hit')}else i.held.delete('hit')};
T.face=(x,y,z,k=1)=>{const M=g.brothers.me,c=g.brothers.cam,h=Math.atan2(z-M.z,x-M.x),d=Math.atan2(Math.sin(h-M.heading),Math.cos(h-M.heading));M.heading+=d*k;const w=h+Math.PI,e=Math.atan2(Math.sin(w-c.yaw),Math.cos(w-c.yaw));c.yaw+=e*k;const p=Math.atan2(y-(M.y+1.6),Math.hypot(x-M.x,z-M.z));c.pitch+=((T.ps||1)*p-c.pitch)*k};
// cars that follow the line my car has driven, d metres behind and l beside it
T.tail=(M,L)=>{const H=[];return()=>{H.push([M.x,M.z,M.heading,M.y]);for(const q of L){let k=H.length-1,d=0;while(k>0&&d<q.d){d+=Math.hypot(H[k][0]-H[k-1][0],H[k][1]-H[k-1][1]);k--}const p=H[k],ex=Math.max(0,q.d-d),c=Math.cos(p[2]),s=Math.sin(p[2]),l=q.l+(q.w||0)*Math.sin(H.length*.05+q.d);const x=p[0]-c*ex-s*l,z=p[1]-s*ex+c*l,v=q.v;Object.assign(v,{x,z,y:g.tiles.ground(x,z,p[3]+2)??p[3],heading:p[2],hidden:false,sp:M.sp,v:Math.abs(M.sp||0),siren:!q.r,loud:!q.r,lights:true});if(v.ph){v.ph.vx=M.ph?.vx||0;v.ph.vz=M.ph?.vz||0}}}};
T.rival=(M,o)=>o.map((q,i)=>({...q,r:1,v:g.traffic.add({id:'police-tr'+i+Math.random().toString(36).slice(2,5),kind:'police',model:q.m,paint:q.c,x:M.x,y:M.y,z:M.z,heading:M.heading,persistent:true,siren:false,loud:false,status:'patrol'})}));
T.pol=(M,o)=>o.map((q,i)=>({...q,v:g.traffic.add({id:'police-t'+i+Math.random().toString(36).slice(2,5),kind:'police',model:q.m||'police',paint:15921906,x:M.x,y:M.y,z:M.z,heading:M.heading,persistent:true,siren:true,loud:true,status:'patrol'})}));
}return 1
