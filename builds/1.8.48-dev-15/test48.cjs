'use strict';
const fs=require("fs"),assert=require("assert"),src=fs.readFileSync("app.js","utf8"),localStorage={getItem(k){return this[k]},setItem(k,v){this[k]=v}},window=new EventTarget,document=new EventTarget,addEventListener=()=>{},fetch=async()=>({ok:true,blob:async()=>new Blob(['test']),json:async()=>[]});
class Audio extends EventTarget{paused=true;readyState=1;duration=220;currentTime=0;pause(){this.paused=true}async play(){this.paused=false}}
const {jF,hc}=eval(src.slice(src.indexOf('var pZ={'),src.indexOf('var Xb={look',src.indexOf('var pZ={')))+';({jF,hc})');
for(let k of ['buildUi','refresh','announce','close','setVolume'])jF.prototype[k]=()=>{}
let radio=()=>Object.assign(new jF({}),{now:{classList:{remove(){}}}}),done=async r=>{await new Promise(setImmediate);r.audio.currentTime=0;r.audio.dispatchEvent(new Event('loadedmetadata'))};
(async()=>{
const songs=new Set;
for(let st of hc.filter(t=>t.kind==="MUSIC")){
 st.tracks.forEach(t=>songs.add(t[1]));
 let a=radio();a.setContext('car:1');a.tune(st.id);a.skip(1);await done(a);
 let f=a.trackOf()[1];a.audio.currentTime=77.25;a.remember48();
 let b=radio();b.setContext('car:1');await done(b);assert.equal(b.current,st.id);assert.equal(b.trackOf()[1],f);assert.equal(b.audio.currentTime,77.25);assert.deepEqual(a.order[st.id],b.order[st.id]);
 for(let i=0;i<200;i++){let old=b.order[st.id].at(-1);b.reshuffle48(st);assert.notEqual(old,b.order[st.id][0])}
 console.log(st.name,st.tracks.length,'OK')
}
assert.equal(songs.size,22);
let r=radio();r.setContext('car:2');r.tune('trap');r.tune('remix');r.tune('off');await new Promise(setImmediate);assert(!r.audio.src);console.log('Rapid switching OK');fs.writeFileSync('songs.json',JSON.stringify([...songs]))
})().catch(e=>{console.error(e);process.exit(1)})
