// takes the airliner off from Liverpool and leaves it at a height; pictures through its own camera
window.RES=null;GC.world.s.t=(window.HR||17.5)*3600;const L=[];const T0=performance.now();
if(!GC.flight.active){const q=GC.airports.list.find(a=>a.key==='liverpool'),T=q.A.terminal;const m=GC.brothers.me;m.inside=null;await PUT(T.x,T.z+70,undefined,14000);L.push('put '+(performance.now()-T0|0),[m.x|0,m.y|0,m.z|0].join());
 const f=GC.fleet58;for(let i=0;i<900&&!GC.flight.objOf('sleazy');i++){MY(1/30,false);await PF.wait(30)}const p=f.ports.find(p=>p.key==='liverpool');L.push('port '+JSON.stringify([p.x0|0,p.z|0]),'obj '+!!GC.flight.objOf('sleazy'));GC.flight.board('sleazy',{x:p.x0+60,z:p.z,h:0,y:p.y??GC.tiles.terrain(p.x0+60,p.z)})}
L.push('active '+GC.flight.active,(performance.now()-T0|0)+' ms');window.RES=JSON.stringify(L);return window.RES;
