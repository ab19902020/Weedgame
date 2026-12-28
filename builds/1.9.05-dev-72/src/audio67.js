// Optional non-verbal layers. Original banks retain all dialogue and fallback effects.
const countyAudio67=(()=>{
 const enabled=true
 const buffers=new WeakMap(), beds=new WeakMap(), shots=new WeakMap()
 function load(c,key){
  if(!enabled||!c||c.state==="closed")return
  let bank=buffers.get(c)
  if(!bank)buffers.set(c,bank=new Map())
  if(!bank.has(key)){
   const rec={buffer:null}
   bank.set(key,rec)
   rec.ready=Promise.resolve().then(()=>fetch("sfx/county67/"+key+".ogg"))
    .then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
    .then(data=>c.decodeAudioData(data))
    .then(b=>rec.buffer=b).catch(()=>null)
  }
  return bank.get(key)
 }
 function take(c,key){return load(c,key)?.buffer}
 function play(c,out,b,v,loop){
  const s=c.createBufferSource(), gain=c.createGain(), t=c.currentTime
  s.buffer=b;s.loop=loop
  gain.gain.value=loop?0:v
  if(loop)gain.gain.linearRampToValueAtTime(v,t+.18)
  s.connect(gain);gain.connect(out)
  s.onended=()=>{s.disconnect();gain.disconnect()}
  s.start()
  return {s,gain,c}
 }
 function bed(owner,c,key,out,v){
  if(!enabled||!out||!c||beds.has(owner))return
  const token={}
  beds.set(owner,token)
  load(c,key)?.ready.then(b=>{
   if(b&&beds.get(owner)===token&&c.state!=="closed")token.voice=play(c,out,b,v,true)
  })
 }
 function stop(owner){
  const token=beds.get(owner)
  if(!token)return
  beds.delete(owner)
  if(!token.voice)return
  const {s,gain,c}=token.voice,t=c.currentTime
  gain.gain.cancelScheduledValues(t)
  gain.gain.setTargetAtTime(0,t,.035)
  s.stop(t+.2)
 }
 function hit(a,key){
  const b=take(a?.ctx,key),out=a?.bus?.dry||a?.sfxBus||a?.master
  if(b&&out)play(a.ctx,out,b,.18,false)
 }
 const types=new Map([["pistol","pistol"],["heavy","pistol"],["ak","rifle"],["carbine","rifle"],["shotgun","pump"],["sawnoff","pump"]])
 function shot(owner,c,name){
  const key=types.get(name)
  if(!enabled||!key)return
  let counts=shots.get(owner)
  if(!counts)shots.set(owner,counts=new Map())
  const count=((counts.get(name)||0)+1)%3
  counts.set(name,count)
  if(!count)return take(c,key)
 }
 return {load,take,bed,stop,hit,shot}
})();
