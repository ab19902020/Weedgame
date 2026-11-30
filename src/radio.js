// One media element, no decoded album in memory (the playing track is held compressed, see load()). Independent per-device tuning,
// shared resume points for the stations. Assets are local to www/radio in the APK.
// Tracks: [title, file in www/radio, gain]. The gains even out the loudness (songs to about -14 LUFS, the talk to -15,
// measured with ffmpeg's EBU R128 meter), so changing track or station doesn't jump in volume.
export const STATIONS=[
  {id:'music',name:'United Road FM',icon:'♫',kind:'MUSIC',tracks:[
    ['The United Road (2026 Studio Remaster)','the-united-road.mp3',0.68],['Feel It','feel-it.mp3',1.22],
    ['Manchester Is Red (UK Trap Remix)','manchester-trap.mp3',0.99],['Red Devil (Take Me Home, United Road)','red-devil.mp3',0.88],
    ['National Anthem','national-anthem.mp3',1.16],['Rashford Is Red (Remix)','rashford-remix.mp3',0.9],
    ['Under My Skin','under-my-skin.mp3',1.2],['Manchester Is Red (Remastered)','manchester-is-red.mp3',0.92],
    ['Magic (Remix)','magic.mp3',1.35],['Oh Ah Cantona','oh-ah-cantona.mp3',1.07],
    ['Still Holding','still-holding.mp3',1.17],['Manchester Red (Remastered)','manchester-red.mp3',0.95],
    ['Red Side Indie Anthem (Remix)','red-side.mp3',0.92],['The Wolves (Remix)','the-wolves.mp3',1.16],
    ['Don\'t Tap the Glass','dont-tap-glass.mp3',1.19]]},
  {id:'podcast',name:'Green County Talk',icon:'◉',kind:'PODCAST',tracks:[['Theo Von – Childhood Stories','theo-von.m4a',1.32]]},
  {id:'off',name:'Radio off',icon:'⏻',kind:'OFF',tracks:[]}
];
export function stationFromStick(x,y){if(Math.hypot(x,y)<.4)return null;return x<-.35?'off':y<0?'music':'podcast';}
export function nextTrack(index,count,dir=1){return count?((index+dir)%count+count)%count:0;}
// a shuffled running order for a music station (v0.61.4): every song once before any comes round again
export function shuffleOrder(n,rand=Math.random){const o=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=Math.floor(rand()*(i+1));[o[i],o[j]]=[o[j],o[i]];}return o;}
// a live station keeps playing while you're away: where it has got to after `elapsed` seconds (durations seen so
// far, else about three and a half minutes a song)
export const SONG_GUESS=210;
export function advanceLive(pos,elapsed,count,durOf){if(!count||!(elapsed>0))return pos;let {index,time}=pos;time+=elapsed;
  for(let n=0;n<200;n++){const d=durOf(index)||SONG_GUESS;if(time<d-1)break;time-=d;index=nextTrack(index,count,1);}
  return {index,time:Math.max(0,time)};}
// how loud the radio plays under everything else: under a story line, a phone call or a cutscene it ducks down
export function duckFor(G){const st=G?.story;if(!st)return 1;return st.vo?.cur||st.callState&&!st.callState.ended||st.scene?0.22:1;}
const store={get(k,d){try{const v=localStorage.getItem('greenCounty.radio.'+k);return v==null?d:JSON.parse(v);}catch{return d;}},set(k,v){try{localStorage.setItem('greenCounty.radio.'+k,JSON.stringify(v));}catch{}}};
export class GameRadio {
  constructor(G){
    this.G=G;this.devices=new Map();this.resume={music:{index:0,time:0},podcast:{index:0,time:0}};
    this.context=null;this.current='off';this.selected='off';this.volume=store.get('volume',.55);this.opened=false;
    // music plays live in a shuffled order; the podcast is picked up where you left it. fade: 0..1 gain ramp
    this.order=shuffleOrder(STATIONS[0].tracks.length);this.durs=new Map();this.fade=0;this.fadeTo=0;this.duck=1;this.last=store.get('last','music');this.leftAt={};
    this.audio=new Audio();this.audio.preload='metadata';this.audio.volume=this.volume;
    this.audio.addEventListener('ended',()=>{if(this.current!=='off')this.skip(1);});
    this.audio.addEventListener('error',()=>{this.status='Audio unavailable — install the radio asset pack';this.refresh();});
    this.audio.addEventListener('timeupdate',()=>this.refreshProgress());
    this.audio.addEventListener('loadedmetadata',()=>{const p=this.resume[this.current];if(p&&Number.isFinite(this.audio.duration))this.durs.set(this.current+':'+p.index,this.audio.duration);if(p&&p.time>0)this.audio.currentTime=Math.min(p.time,Math.max(0,this.audio.duration-.2));this.refreshProgress();});
    const style=document.createElement('style');style.textContent=`
      #gcRadioButton{position:fixed;z-index:35;left:50%;top:12px;transform:translateX(-50%);padding:8px 14px;border:1px solid #ffffff50;border-radius:18px;background:#10151ddd;color:white;font:600 12px system-ui;max-width:38vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:auto}
      #gcRadioWheel{position:fixed;inset:0;z-index:900;display:flex;align-items:center;justify-content:center;background:#070b13a8;pointer-events:auto;touch-action:none;font:14px system-ui;color:#fff}
      #gcRadioWheel[hidden],#gcRadioButton[hidden]{display:none!important}
      #gcRadioWheel .radio-card{width:min(94vw,480px);max-height:94vh;overflow:auto;text-align:center;padding:10px;box-sizing:border-box}
      #gcRadioWheel .radio-ring{width:min(62vw,52vh,280px);aspect-ratio:1;position:relative;margin:7px auto;border-radius:50%;background:conic-gradient(from 0deg,#2d4057 0 120deg,#182938 120deg 240deg,#263348 240deg 360deg);border:2px solid #a6b8c877;box-shadow:0 0 40px #0008}
      #gcRadioWheel .station{position:absolute;display:grid;justify-items:center;gap:3px;width:42%;padding:8px 3px;background:#101720da;border:1px solid #ffffff50;border-radius:13px;color:white;font:600 11px system-ui;transform:translate(-50%,-50%)}
      #gcRadioWheel .station strong{font-size:26px}#gcRadioWheel .station.on{background:#e7b958;color:#18202b;border-color:#fff}
      #gcRadioWheel .centre{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:11px;max-width:37%;color:#e8edf3}
      #gcRadioWheel .radio-transport{display:flex;justify-content:center;gap:7px;margin:8px 0;flex-wrap:wrap}
      #gcRadioWheel .radio-transport button,#gcRadioWheel .radio-close{background:#25364a;color:white;border:1px solid #ffffff40;border-radius:8px;padding:9px 13px;font:600 12px system-ui}
      #gcRadioWheel progress{width:80%;height:5px;accent-color:#e7b958}#gcRadioWheel .radio-meta{font-size:12px;color:#b6c3d2;margin:5px}
      #gcRadioNow{position:fixed;z-index:34;left:max(14px,env(safe-area-inset-left));bottom:max(128px,calc(env(safe-area-inset-bottom) + 118px));display:flex;gap:9px;align-items:center;max-width:min(62vw,340px);padding:7px 12px 7px 8px;border-radius:12px;background:#0d1219d9;border-left:3px solid #e7b958;color:#fff;font:12px system-ui;pointer-events:none;opacity:0;transform:translateX(-12px);transition:opacity .35s,transform .35s}
      #gcRadioNow.show{opacity:1;transform:none}#gcRadioNow i{font-style:normal;font-size:20px;width:30px;height:30px;display:grid;place-items:center;border-radius:8px;background:#e7b958;color:#18202b}
      #gcRadioNow small{display:block;font:800 9px system-ui;letter-spacing:.12em;text-transform:uppercase;color:#e7b958}#gcRadioNow b{display:block;font:600 13px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      body.racing #gcRadioNow,body.story-cine #gcRadioNow{display:none}
      #gcRadioWheel .radio-time{font:600 11px ui-monospace,monospace;color:#b6c3d2}
      #gcRadioWheel h2{font-size:18px;margin:2px}#gcRadioWheel .radio-track{min-height:2em;font-weight:600}#gcRadioWheel label{display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px}
      `;document.head.append(style);
    this.now=document.createElement('div');this.now.id='gcRadioNow';document.body.append(this.now);
    this.button=document.createElement('button');this.button.id='gcRadioButton';this.button.hidden=true;this.button.textContent='♫ Radio';this.button.onclick=()=>this.toggle();document.body.append(this.button);
    this.el=document.createElement('div');this.el.id='gcRadioWheel';this.el.hidden=true;this.el.setAttribute('role','dialog');this.el.setAttribute('aria-label','Radio station wheel');
    this.el.innerHTML=`<div class="radio-card"><h2>GREEN COUNTY RADIO</h2><div class="radio-ring"><button class="station" data-id="music" style="left:69%;top:21%"><strong>♫</strong>United Road FM</button><button class="station" data-id="podcast" style="left:69%;top:79%"><strong>◉</strong>Green County Talk</button><button class="station" data-id="off" style="left:17%;top:50%"><strong>⏻</strong>Off</button><span class="centre">SELECT STATION</span></div><div class="radio-track"></div><progress max="1" value="0"></progress><div class="radio-time"></div><div class="radio-meta"></div><div class="radio-transport"><button data-action="prev">⏮ Previous</button><button data-action="pause">Pause / play</button><button data-action="next">Next ⏭</button></div><label>Volume <input type="range" min="0" max="1" step=".05" value=".55"></label><div class="radio-meta">D-pad / right stick • Cross select • Circle close • [ ] change station</div><button class="radio-close">Close</button></div>`;
    this.el.querySelectorAll('.station').forEach(b=>b.onclick=()=>this.tune(b.dataset.id));
    this.el.querySelector('[data-action=prev]').onclick=()=>this.skip(-1);
    this.el.querySelector('[data-action=next]').onclick=()=>this.skip(1);
    this.el.querySelector('[data-action=pause]').onclick=()=>this.pauseToggle();
    this.el.querySelector('.radio-close').onclick=()=>this.close();
    const vol=this.el.querySelector('input');vol.value=String(this.volume);vol.oninput=e=>{this.volume=Number(e.target.value);store.set('volume',this.volume);this.setVolume();};
    document.body.append(this.el);
    addEventListener('keydown',e=>{if(e.repeat)return;const typing=e.target.closest?.('input,textarea,select');if(e.code==='KeyU'&&!typing){e.preventDefault();this.toggle();}else if((e.code==='BracketLeft'||e.code==='BracketRight')&&!typing&&this.context&&!this.blocked){e.preventDefault();this.cycle(e.code==='BracketRight'?1:-1);}else if(this.opened&&e.code==='Escape'){this.close();}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.audio.pause();}else if(this.context&&!this.manualPause)this.play();});
  }
  device(){const me=this.G.brothers?.me;if(!me)return null;if(me.vehicle){const v=this.G.brothers.vehicleOf(me);return v&&v.def?.wheels!==2?'car:'+v.id:null;}
    const IN=this.G.interiors?.at(me);return IN?.plan?.items?.some(i=>i.type==='radio')?'home:'+IN.site.id:null;}
  savePosition(){const p=this.resume[this.current];if(p&&Number.isFinite(this.audio.currentTime)&&!this.audio.error&&this.audio.readyState>0)p.time=this.audio.currentTime;}
  setContext(key){if(key===this.context)return;this.savePosition();if(this.current!=='off')this.leftAt[this.current]=performance.now();this.close();
    // (leaving the car: the sound fades out over a moment rather than stopping dead)
    if(!key&&!this.audio.paused){this.fadeTo=0;this.stopAfterFade=true;}else this.audio.pause();
    this.context=key;this.manualPause=false;this.current='off';if(key){this.stopAfterFade=false;const id=this.devices.get(key)||this.last||'off';this.tune(id);}else this.refresh();}
  update(){this.setContext(this.device());const blocked=!this.G.hud.menu.el.hidden||!this.G.hud.el('map').hidden||!this.G.hud.el('dev').hidden||this.G.hud.wheelOpen||this.G.interiors?.homeTV?.seated||this.G.interiors?.games?.open||document.hidden;
    this.blocked=blocked;this.button.hidden=!this.context||blocked;if(blocked&&this.opened)this.close();
    if(this.context?.startsWith('home:')){const me=this.G.brothers.me,IN=this.G.interiors.at(me),it=IN?.plan.items.find(i=>i.type==='radio');if(it){const [x,z]=this.G.interiors.toLocal(IN.site,me.x,me.z);this.attenuation=Math.max(.12,1-Math.hypot(x-it.x,z-it.y)/13);}}else this.attenuation=1;
    const dt=Math.min(.1,Math.max(0,(performance.now()-(this._t||performance.now()))/1000));this._t=performance.now();
    this.fade+=Math.sign(this.fadeTo-this.fade)*Math.min(Math.abs(this.fadeTo-this.fade),dt/(this.fadeTo>this.fade?.7:.45));
    if(this.stopAfterFade&&this.fade<=0.001){this.audio.pause();this.stopAfterFade=false;}
    const d=duckFor(this.G);this.duck+=(d-this.duck)*Math.min(1,dt*(d<this.duck?8:2));
    if(this.nowT>0&&(this.nowT-=dt)<=0)this.now.classList.remove('show');
    if(this.opened)this.refreshProgress();
    this.setVolume();
  }
  setVolume(){const s=STATIONS.find(s=>s.id===this.current),p=this.resume[this.current],t=s&&p?s.tracks[this.trackIndex(s.id,p.index)]:null;this.audio.volume=Math.max(0,Math.min(1,this.volume*(this.attenuation??1)*(t?.[2]??1)*this.fade*this.duck));}
  // the next or previous station without opening the wheel ([ and ] while driving)
  cycle(dir){const ids=STATIONS.map(s=>s.id),i=Math.max(0,ids.indexOf(this.current));this.tune(ids[nextTrack(i,ids.length,dir)]);}
  toggle(){if(this.opened)this.close();else if(!this.blocked&&this.device()){this.setContext(this.device());this.opened=true;this.selected=this.current;this.el.hidden=false;this.G.input.release();this.G.input.keys.clear();this.G.input.held.clear();this.G.input.pressed.clear();this.refresh();}}
  close(){if(this.opened){this.G.input.release();this.G.input.pressed.clear();this.G.input.keys.clear();this.G.input.held.clear();}this.opened=false;this.el.hidden=true;}
  select(id){if(STATIONS.some(s=>s.id===id)){this.selected=id;this.refresh();}}
  step(dir){const i=STATIONS.findIndex(s=>s.id===this.selected);this.select(STATIONS[nextTrack(i,STATIONS.length,dir)].id);}
  tune(id){if(!this.context||!STATIONS.some(s=>s.id===id))return;if(id===this.current&&id!=='off'){this.manualPause=false;this.play();this.refresh();return;}this.savePosition();if(this.current!=='off')this.leftAt[this.current]=performance.now();this.audio.pause();this.stopAfterFade=false;this.current=id;this.selected=id;this.devices.set(this.context,id);this.last=id;store.set('last',id);this.manualPause=false;this.status='';
    if(id==='music'){const p=this.resume.music,away=this.leftAt.music!=null?(performance.now()-this.leftAt.music)/1000:Math.random()*SONG_GUESS;Object.assign(p,advanceLive(p,away,STATIONS[0].tracks.length,i=>this.durs.get('music:'+i)));}
    this.fade=0;this.fadeTo=id==='off'?0:1;if(id!=='off')this.load();this.refresh();}
  // The phone's asset server (Main.java) can't serve part of a file, and a media element can't seek in a file served
  // whole: each track is read into memory first (a few MB; compressed, not decoded) and played from there, so
  // resuming part-way through and the podcast's back-30-seconds work. Missing files fall back to the plain URL, which
  // fails into the "install the radio asset pack" message.
  load(){const s=STATIONS.find(s=>s.id===this.current),p=this.resume[this.current];if(!s?.tracks.length||!p)return;
    const f=s.tracks[this.trackIndex(s.id,p.index)][1],file=f.includes('.')?f:f+'.m4a',url='radio/'+file,tok=this.loadTok=(this.loadTok||0)+1;
    const type=file.endsWith('.mp3')?'audio/mpeg':'audio/mp4';
    const start=src=>{if(tok!==this.loadTok)return;this.audio.src=src;this.fade=Math.min(this.fade,.05);this.fadeTo=1;this.setVolume();this.play();this.announce();};
    fetch(url).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.blob();}).then(b=>{if(tok!==this.loadTok)return;if(this.blobUrl)URL.revokeObjectURL(this.blobUrl);this.blobUrl=URL.createObjectURL(b.type===type?b:new Blob([b],{type}));start(this.blobUrl);}).catch(()=>start(url));}
  // the music station's running order is shuffled: its p.index counts along the order
  trackIndex(id,i){return id==='music'?this.order[i%this.order.length]:i;}
  play(){if(this.current==='off'||!this.context||this.manualPause||document.hidden)return;this.audio.play().catch(()=>{this.status='Press Play to start audio';this.refresh();});}
  pauseToggle(){if(this.current==='off')return;if(this.audio.paused){this.manualPause=false;this.play();}else{this.manualPause=true;this.audio.pause();}this.refresh();}
  skip(dir){const s=STATIONS.find(s=>s.id===this.current),p=this.resume[this.current];if(!s?.tracks.length||!p)return;
    if(s.id==='podcast'&&dir<0&&this.audio.readyState>0){this.audio.currentTime=Math.max(0,this.audio.currentTime-30);return;}
    p.index=nextTrack(p.index,s.tracks.length,dir);p.time=0;if(s.id==='music'&&p.index===0&&dir>0)this.order=shuffleOrder(s.tracks.length);this.manualPause=false;this.status='';this.load();this.refresh();}
  refresh(){const s=STATIONS.find(s=>s.id===this.current),p=this.resume[this.current];this.button.textContent=s.id==='off'?'♫ Radio':'♫ '+s.name;
    this.el.querySelectorAll('.station').forEach(b=>{b.classList.toggle('on',b.dataset.id===this.selected);b.setAttribute('aria-pressed',String(b.dataset.id===this.current));});
    this.el.querySelector('.radio-track').textContent=p?s.tracks[this.trackIndex(s.id,p.index)][0]:'Radio off';
    this.el.querySelector('.radio-meta').textContent=this.status||s.kind+(p?' • '+(p.index+1)+' / '+s.tracks.length:'');this.refreshProgress();}
  // a card with the station and song, for a few seconds when a song starts or you get in
  announce(){const s=STATIONS.find(s=>s.id===this.current),p=this.resume[this.current];if(!s||!p||!s.tracks.length)return;
    this.now.innerHTML=`<i>${s.icon}</i><div><small>${s.name}</small><b></b></div>`;this.now.querySelector('b').textContent=s.tracks[this.trackIndex(s.id,p.index)][0];
    this.now.classList.add('show');this.nowT=4.5;}
  refreshProgress(){const tm=this.el.querySelector('.radio-time'),a=this.audio,f=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
    if(tm)tm.textContent=this.current!=='off'&&Number.isFinite(a.duration)&&a.duration>0?f(a.currentTime)+' / '+f(a.duration):'';
    this.el.querySelector('progress').value=this.current!=='off'&&Number.isFinite(this.audio.duration)&&this.audio.duration>0?this.audio.currentTime/this.audio.duration:0;}
}
