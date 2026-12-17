restore48(){
 const src=QA.get("resume48",null);
 if(src?.v!==1)return;
 for(const station of hc){
  const id=station.id,r=src.stations?.[id],files=station.tracks.map(t=>t[1]);
  if(!Array.isArray(r?.queue)||!files.length)continue;
  const queue=[...new Set([...r.queue.filter(f=>files.includes(f)),...files])];
  this.order[id]=queue.map(f=>files.indexOf(f));
  const j=queue.indexOf(r.track);
  this.pos[id]={index:Math.max(0,j),time:j>=0&&Number.isFinite(r.time)?Math.max(0,r.time):0,joined:true};
 }
 for(const key of ["recentLinks","recentNews"])if(Array.isArray(src[key]))this[key]=src[key].filter(x=>typeof x==="string").slice(-40);
 if(Number.isInteger(src.since))this.songsSinceNews=src.since;
 for(const [k,v] of Object.entries(src.homes||{}))if(k.startsWith("home:")&&bd(v))this.devices.set(k,v)
}
remember48(){
 if(this.current!=="off")this.savePosition();
 const stations={},homes={};
 for(const st of hc){
  const id=st.id,p=this.pos[id];
  if(!p?.joined||!st.tracks.length)continue;
  stations[id]={track:this.trackOf(id)[1],time:p.time,queue:this.order[id].map(i=>st.tracks[i][1])};
 }
 for(const [k,v] of this.devices)if(k.startsWith("home:"))homes[k]=v;
 QA.set("resume48",{v:1,stations,homes,recentLinks:this.recentLinks,recentNews:this.recentNews,since:this.songsSinceNews});
 this.nextSave48=performance.now()+4000
}
reshuffle48(st){
 const old=this.order[st.id],last=old[old.length-1],next=gZ(st.tracks.length);
 if(next.length>1&&next[0]===last)[next[0],next[1]]=[next[1],next[0]];
 this.order[st.id]=next;
 for(let i=0;i<next.length;i++)this.durs.delete(st.id+":"+i)
}
cancel48(){this.loadTok=(this.loadTok||0)+1;this.req48?.abort();this.req48=null}
