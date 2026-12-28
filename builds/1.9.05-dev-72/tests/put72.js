// PUT(x,z,y) : sets the man down anywhere and waits for the ground
window.PUT=async(x,z,y,ms=16000)=>{const g=GC,m=g.brothers.me,v=g.brothers.vehicleOf(m);v&&g.traffic.remove(v);m.vehicle=null;m.inside=null;m.x=x;m.z=z;m.y=y??0;g._needGround=true;const t=performance.now();let q=0;while(performance.now()-t<ms){MY(1/30,false);m.x=x;m.z=z;await PF.wait(8);if(!g.tiles.pending.size&&g.tiles.ground(x,z)!=null&&++q>12)break}m.y=g.tiles.ground(x,z)??m.y;return performance.now()-t|0};
return 1
