const fs=require('fs'),assert=require('assert/strict'),s=fs.readFileSync('updated.mjs','utf8')
const J=eval('('+s.slice(s.indexOf('JHt=class')+4,s.indexOf('},tOt=[["Courtois"')+1)+')')
const j=new J(),m={score:[1,0],goalLog:[{}],last:{},playerName:()=>'Messi',half:1,time:30,duration:45}
let results=[]
const probe=Object.create(j);probe.call43=(...v)=>results.push(v)
function expect(ev,key,change={}){
 probe.describe43(ev,{...m,...change});assert.equal(results.pop()[0],key)
}
expect('Goal','home');expect('Goal','level',{score:[1,1]});expect('Goal','away',{score:[0,1],scoring:1})
expect('Goal','late',{goalLog:[{min:88}]});expect('Goal','cal',{goalLog:[{name:'Calvin'}]})
expect('Goal','volleygoal',{goalLog:[{kind:'Half-volley'}]});expect('Goal','headergoal',{goalLog:[{kind:'Header'}]})
expect('Full time','win');expect('Full time','loss',{score:[0,2]});expect('Full time','draw',{score:[0,0]})
expect('Shot','name1');expect('Kick off','kick');expect('Saved','save')
probe.minute43({...m,score:[0,0]});assert.equal(results.pop()[0],'quiet')
probe.minute43({...m,half:2,time:40});assert.equal(results.pop()[0],'pressure')
const played=[]
global.fetch=async path=>({ok:true,arrayBuffer:()=>path})
const flush=()=>new Promise(resolve=>setImmediate(resolve))
j.ctx={decodeAudioData:path=>({path,duration:2}),createGain:()=>({gain:{},connect(){},disconnect(){}}),createBufferSource:()=>({connect(){},disconnect(){},start(){played.push(this.buffer.path)},stop(){this.stopped=true}})}
;(async()=>{
 j.describe43('Shot',m);j.describe43('Saved',m);await flush();assert.equal(played.length,1);assert.match(played.at(-1),/save_gc/)
 const old=j.live43;j.describe43('Goal',m);await flush();assert(old.stopped);assert.match(played.at(-1),/home_gc/)
 j.live43.onended();await flush();assert.match(played.at(-1),/goal10_gc/)
 j.stop43();j.describe43('Goal',m);j.voice=false;j.stop43();await flush();assert.equal(played.length,3)
 j.voice=true;j.describe43('Goal',m);j.close();await flush();assert.equal(played.length,3);assert.equal(j.memo43.size,0)
 assert(s.includes('if(this.paused)this.audio.stop43()'));assert(s.includes('this.audio.voice||this.audio.stop43()'))
 console.log('PASS event routing, pending requests, priorities, score, mute, pause wiring, exit')
})()
