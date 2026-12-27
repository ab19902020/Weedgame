// pictures of the front of new places: IDS; each from across the street at the door
const g=GC,m=g.brothers.me,I=g.interiors;g.renderer.setAnimationLoop(null);{const v=g.brothers.vehicleOf(m);v&&g.traffic.remove(v);m.vehicle=null}m.inside=null;const out=[];
if(typeof HOUR!=='undefined'){g.world.setHour?.(HOUR)}
for(const id of IDS){const s=I.byId.get(id);if(!s){out.push(id+' missing');continue}const d=s.door,h=Math.atan2(-s.ay[1],-s.ay[0]),c=Math.cos(h),n=Math.sin(h),X=d.x+c*7,Z=d.z+n*7;g.teleport(X,Z);const t0=performance.now();let q=0;while(performance.now()-t0<20000){MY(1/30,false);await PF.wait(10);if(!g.tiles.pending.size&&!g._needGround&&++q>30)break}
 if(typeof KEEP==='undefined')AR.clear();if(typeof STEP!=='undefined')for(let i=0;i<STEP;i++)MY(1/30,false);const y=(s.base??m.y),f=s.kind==='house'||s.grow?[9,2.4,4]:[13,2.6,7],E=[d.x+c*f[0]-n*f[2],y+f[1],d.z+n*f[0]+c*f[2]];m.x=X+c*30;await AR.pic(id+' '+(s.name||s.kind)+' '+(s.street||''),E,[d.x,y+1.9,d.z],62);out.push([id,s.name||s.kind,s.kind,(performance.now()-t0|0)+'ms',(d.y??0)-y].join(' '))}
return out.concat(AR.err.slice(0,3))
