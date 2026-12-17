from pathlib import Path
import zipfile,json,re
z=zipfile.ZipFile('Run-the-County-1.8.47-dev-14.apk')
s=z.read('assets/www/app.js').decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
rows=[r.split('\t') for r in Path('playlist.tsv').read_text().splitlines()]
gone={f for i,t,f in rows if int(i) in [5,12,23,24,25]}
keep={f for i,t,f in rows}-gone
exclude={'assets/www/radio/'+f for f in gone}
out={}
for dj in ['shart_dj','radio_dj']:
 p='assets/www/data/vo/'+dj+'.json';vo=json.loads(z.read(p))
 ids={l['id'] for l in vo['lines'] if l.get('song','')+'.mp3' in gone}
 vo['lines']=[l for l in vo['lines'] if l['id'] not in ids]
 out[p]=json.dumps(vo).encode()
 base='assets/www/audio/'+dj+'/'
 exclude.update(base+i+'.mp3' for i in ids)
 for k in ['index','lipsync']:
  f=base+k+'.json';d=json.loads(z.read(f))
  out[f]=json.dumps([v for v in d if v not in ids] if isinstance(d,list) else {i:v for i,v in d.items() if i not in ids}).encode()
 print(dj,len(ids))
for f in gone:
 s,n=re.subn('"'+re.escape(f)+r'":\[[^\]]+\],','',s)
 assert n==1
 s=s.replace('"'+f+'",','')
 assert f not in s
out['assets/www/radio/running-county.mp3']=Path('Running the County (Remastered).mp3').read_bytes()
keep.add('running-county.mp3')
rep('var pZ={','var pZ={"running-county.mp3":["Running the County (Remastered)",-15.8],')
rep('tracks:YF(["feel-it.mp3"','tracks:YF(["running-county.mp3","feel-it.mp3"')
rep('name:"Deep House",short:"DEEP HOUSE"','name:"County Nights",short:"NIGHTS"')
rep('tag:"Deep House, all night long",tracks:YF(["national-anthem.mp3","manchester-red.mp3"])','tag:"Nightclub rotation · RG originals",tracks:YF(["rg0.mp3","rg1.mp3","rg3.mp3","rg2.mp3","rg4.mp3","under-my-skin.mp3","still-holding.mp3","running-county.mp3"])')
rep('"manchester-trap.mp3","the-wolves.mp3","rg0.mp3","rg3.mp3"','"manchester-trap.mp3","the-wolves.mp3","rg0.mp3","rg3.mp3","manchester-red.mp3","trap-gold-static-century.mp3","trap-calm-down-remix.mp3"')
rep('this.order[e.id]=gZ(e.tracks.length)','this.reshuffle48(e)')
rep('this.order[t.id]=gZ(t.tracks.length)','this.reshuffle48(t)')
rep('trackOf(t=this.current){let e=bd(t)',Path('radio48.js').read_text()+'trackOf(t=this.current){let e=bd(t)')
rep('if(this.leave(),this.audio.pause(),this.stopAfterFade','if(this.leave(),this.cancel48(),this.audio.pause(),this.stopAfterFade')
rep('t!==this.context&&(this.leave(),this.close(),','t!==this.context&&(this.leave(),this.cancel48(),this.close(),')
rep('fetch(s).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.blob()})','this.req48?.abort();this.remember48();this.req48=new AbortController;fetch(s,{signal:this.req48.signal}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.blob()})')
rep('fetch(s.url).then(n=>','this.req48?.abort();this.remember48();this.req48=new AbortController;fetch(s.url,{signal:this.req48.signal}).then(n=>')
rep('.then(n=>{this.blobUrl&&URL.revokeObjectURL(this.blobUrl)', '.then(n=>{if(e!==this.loadTok||this.link!==t)return;this.blobUrl&&URL.revokeObjectURL(this.blobUrl)')
rep('if(this.link===t){if((t.fails','if(this.link===t&&e===this.loadTok){if((t.fails')
rep('this.opened&&this.refreshProgress(),this.setVolume()', 'this.current!=="off"&&!this.audio.paused&&i>=(this.nextSave48||0)&&this.remember48(),this.opened&&i>=(this.progress48||0)&&(this.progress48=i+200,this.refreshProgress()),(this.current!=="off"||this.stopAfterFade)&&this.setVolume()')
rep('this.button.hidden=!this.context||s,s&&this.opened','this.button.hidden!==(!this.context||s)&&(this.button.hidden=!this.context||s),s&&this.opened')
rep('this.audio.addEventListener("playing",()=>{this.status','this.audio.addEventListener("playing",()=>{this.bad48=0;this.status')
rep(r'this.status="Audio unavailable \u2014 install the radio asset pack",this.refresh()', '''if(!this.context||this.current==="off"||this.manualPause||!this.audio.error||this.source48!==this.loadTok)return;
 if(this.link){this.linkNext();return}
 this.bad48=(this.bad48||0)+1;
 if(this.bad48<Math.min(4,bd(this.current).tracks.length)){this.skip(1);return}
 this.status="Audio unavailable · choose another station";this.refresh()''')
rep('?"":"PLAYING":e.kind==="OFF"','?"":this.manualPause?"PAUSED":this.link?"ON AIR":"PLAYING":e.kind==="OFF"')
rep('this.el.querySelector(".vol output").textContent=', '''void 0;let queue=this.el.querySelector(".np small"),st=bd(this.current),nextIndex=this.pos[st.id].index+1;
queue.textContent=this.link?"Live radio":st.kind==="MUSIC"&&nextIndex<st.tracks.length?"Next · "+st.tracks[this.order[st.id][nextIndex]][0]:"Now playing";
queue.style.cssText="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;color:#c0ff29";
this.el.querySelector(".vol output").textContent=''')
rep('for(let s of[...oo,...lr.map(i=>({id:"s"+i.id,x:i.cx,z:i.cz,biome:i.biome}))])','for(let s of(this.shore48??=[...oo,...lr.map(i=>({id:"s"+i.id,x:i.cx,z:i.cz,biome:i.biome}))]))')
rep('if(!props?.items?.length||me.inside||P.world.cur.rain>.45)return;', '''if(!props?.items?.length||me.inside||P.world.cur.rain>.45)return;
 if(!props.near48||props.size48!==props.items.length||(props.x48-me.x)**2+(props.z48-me.z)**2>400){
  props.x48=me.x;props.z48=me.z;props.size48=props.items.length;
  props.near48=[];props.items.forEach((q,j)=>{if(q.type.startsWith("chair")&&(q.x-me.x)**2+(q.z-me.z)**2<=115**2)props.near48.push(j)})
 }''')
rep("for(let j=0;j<props.items.length&&count<cap;j++){","for(const j of props.near48){if(count>=cap)break;")
rep('state.player.volume=Math.min(1,(mix?.radio??.75)*(mix?.master??.85)*.89*Math.min(1,state.elapsed*1.7));','''const gain=Math.min(1,(mix?.radio??.75)*(mix?.master??.85)*.89*Math.min(1,state.elapsed*1.7));
 if(Math.abs(state.player.volume-gain)>.002||gain===0&&state.player.volume!==0)state.player.volume=gain;''')
rep('this.recentNews=[],this.chaseWas=0','this.recentNews=[],this.restore48(),this.chaseWas=0')
rep('if(String(o14).startsWith("home:"))return"off"','if(String(o14).startsWith("home:"))return bd(t.get(o14))?t.get(o14):"off"')
rep('this.audio.addEventListener("ended",()=>{this.current!=="off"', '''window.addEventListener("pagehide",()=>this.remember48()),this.audio.addEventListener("pause",()=>{if(this.manualPause)this.remember48()}),this.audio.addEventListener("ended",()=>{this.current!=="off"''')
rep('document.hidden?this.audio.pause():this.context&&!this.manualPause&&this.play()', 'document.hidden?(this.remember48(),this.audio.pause()):this.context&&!this.manualPause&&this.play()')
rep('this.savePosition(),this.leftAt[this.current]', 'this.remember48(),this.leftAt[this.current]')
rep('t&&Number.isFinite(this.audio.currentTime)&&!this.audio.error','t&&this.ready48===this.loadTok&&Number.isFinite(this.audio.currentTime)&&!this.audio.error')
rep('this.audio.addEventListener("loadedmetadata",()=>{let i=this.pos[this.current];','this.audio.addEventListener("loadedmetadata",()=>{if(this.source48!==this.loadTok)return;this.ready48=this.loadTok;let i=this.pos[this.current];')
rep('i===this.loadTok&&(this.audio.src=r,this.fade=', 'i===this.loadTok&&(this.source48=i,this.audio.src=r,this.fade=')
rep('this.link!==t||(this.audio.src=n,','this.link!==t||(this.source48=e,this.audio.src=n,')
a=s.index('e.kind==="MUSIC"&&this.leftAt[t]==null')
b=s.index('this.fade=0,this.fadeTo=t===',a)
s=s[:a]+'''e.tracks.length){this.pos[t].joined=true;this.bad48=0}
if(t==="off")this.remember48();
'''+s[b:]
rep('let song=rgTheme47(t)[3],player=new Audio(),closed=false;', '''const key="club48."+t.id,bookmark=QA.get(key,null);
  let song=Number.isInteger(bookmark?.song)&&bookmark.song>=0&&bookmark.song<5?bookmark.song:rgTheme47(t)[3],player=new Audio(),closed=false;
  let offset=Number.isFinite(bookmark?.time)?Math.max(0,bookmark.time):0,nextMark=0;
  function saveClub(){if(player.readyState>0&&!player.error)QA.set(key,{song,time:player.currentTime})}
  player.onloadedmetadata=()=>{if(offset&&player.duration>offset)player.currentTime=offset;offset=0};
  player.ontimeupdate=()=>{if(!closed&&performance.now()>nextMark){saveClub();nextMark=performance.now()+5000}};
  window.addEventListener('pagehide',saveClub);''')
rep('const visibility=()=>document.hidden?player.pause():resume();','const visibility=()=>document.hidden?(saveClub(),player.pause()):resume();')
rep("close(){closed=true;document.removeEventListener('visibilitychange',visibility)","close(){saveClub();closed=true;window.removeEventListener('pagehide',saveClub);player.onloadedmetadata=player.ontimeupdate=null;document.removeEventListener('visibilitychange',visibility)")
rep("song=(song+(t.club%2?3:2))%5;change()", "song=(song+(t.club%2?3:2))%5;QA.set(key,{song,time:0});change()")
s=s.replace('1.8.47','1.8.48')
Path('app.js').write_text(s)
out['assets/www/app.js']=s.encode()
