// Run with Node after game/build.sh, from the repository root.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/../src/audio67.js','utf8')
const app=fs.readFileSync('game/www/app.js','utf8')
assert(app.includes(source.trim()))
assert(!/speechSynthesis|SpeechSynthesisUtterance|android\.speech\.tts/i.test(app))
const dir='game/www/sfx/county67/'
for(const key of 'street rain coast works bus jet drop crowd pass pistol pump rifle impact0 impact1 impact2 impact3'.split(' ')){
 const data=fs.readFileSync(dir+key+'.ogg')
 assert.equal(data.toString('ascii',0,4),'OggS')
 assert(data.includes('vorbis'))
}
let requests=0,starts=0,stops=0,cleaned=0
const ctx={currentTime:1,createBufferSource(){return {connect(){},start(){starts++},stop(){stops++;this.onended()},disconnect(){cleaned++}}},
 createGain(){return {gain:{linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}},connect(){},disconnect(){cleaned++}}},
 async decodeAudioData(url){if(url.includes('bad'))throw Error();return {url}}}
const fetch=async url=>{requests++;return {ok:!url.includes('404'),arrayBuffer:()=>url}}
const a=vm.runInNewContext(source+'\ncountyAudio67',{fetch})
async function check(){
 const owner={},out={}
 a.bed(owner,ctx,'works',out,.2)
 a.stop(owner)
 await a.load(ctx,'works').ready
 assert.equal(starts,0)
 for(let i=0;i<10;i++)a.bed(owner,ctx,'works',out,.2)
 await a.load(ctx,'works').ready
 assert.equal(requests,1);assert.equal(starts,1)
 a.stop(owner);a.stop(owner)
 assert.equal(stops,1);assert.equal(cleaned,2)
 for(const key of ['404','bad']){
  a.bed({},ctx,key,out,.2)
  assert.equal(await a.load(ctx,key).ready,null)
  assert(!a.take(ctx,key))
 }
 assert.equal(requests,3);assert.equal(starts,1)
 for(const [name,key] of Object.entries({ak:'rifle',carbine:'rifle',heavy:'pistol',pistol:'pistol',shotgun:'pump',sawnoff:'pump'})){
  const b=await a.load(ctx,key).ready
  for(let i=1;i<=6;i++)assert.equal(a.shot(owner,ctx,name),i%3?undefined:b)
 }
 for(let i=0;i<4;i++)assert(!a.shot(owner,ctx,'rack'))
 a.bed({},null,'bus',out,.1)
 a.hit(null,'impact0')
 console.log('Audio integration, cache, cancellation, cleanup, fallback and shot rotation OK')
}
check().catch(e=>{console.error(e);process.exitCode=1})
