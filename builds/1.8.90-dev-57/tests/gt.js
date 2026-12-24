// walk in at the shop doors and out again
return await (async()=>{const g=GC.city?.ground58||Object.values(GC).find(v=>v&&v.ground58)?.ground58,m=GC.brothers.me,F=GC.flight,o=[];if(!g)return 'no ground58 '+Object.keys(GC).filter(k=>/city/i.test(k));
const S=()=>`x${m.x.toFixed(1)} y${m.y.toFixed(2)} z${m.z.toFixed(1)}`;m.x=g.out.x;m.z=g.out.z;m.y=0;GC._needGround=true;await Q.frames(4);o.push('outside '+S()+' prompt: '+F.prompt()?.text);F.use();await Q.frames(10);o.push('in '+S()+' terrain '+GC.tiles.terrain(m.x,m.z)?.toFixed(2));await Q.frames(6);o.push('settled '+S());
m.x=g.in.x;m.z=g.in.z;await Q.frames(2);o.push('prompt: '+F.prompt()?.text);F.use();await Q.frames(10);o.push('out '+S()+' terrain '+GC.tiles.terrain(m.x,m.z)?.toFixed(2));return o.join('\n')})()
