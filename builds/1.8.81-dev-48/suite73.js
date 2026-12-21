{
const ok=(x,k)=>{if(!x)throw Error(k)}
const calBytes=disk73.readFileSync("assets/www/characters/cal.glb")
const asset=await new os().parseAsync(calBytes.buffer.slice(calBytes.byteOffset,calBytes.byteOffset+calBytes.length),'')
const game={people:{rigs:{load(){},templates:new Map([['cal',asset]])}}}
const scene=ZHt(game),match=new IHt('team',0,2,()=>{})
for(let i=0;i<120&&!game.xiData.parts;i++)await new Promise(r=>setTimeout(r,20))
ok(game.xiData.parts,"missing squad")
let drawn=0
function frame(v,m=match){
 scene.render(m,v,1/60,"GCO   0 – 0   ATL   00:00")
 scene.scene.updateMatrixWorld(true)
 let n=0,tri=0,kit=0
 scene.scene.traverse(o=>{
  if(!o.geometry||!o.visible)return
  const a=o.geometry.getAttribute('position')
  if(a?.array.some(v=>!Number.isFinite(v)))throw Error('bad position')
  if(o.isInstancedMesh)ok(o.count<=o.instanceMatrix.count,'overflow '+o.count+' / '+o.instanceMatrix.count)
  if(o.isSkinnedMesh){n++;if(o.material.map?.image?.width===2048)kit++}
  if(o.isMesh&&o.count!==0)tri++
 })
 ok(n===22&&kit===22,'kits '+kit+' n '+n)
 ok(Number.isFinite(scene.camera.matrix.elements.reduce((a,b)=>a+b,0)),'camera')
 drawn=tri
}
for(const mode of ['team','solo','watch']){
 const m=new IHt(mode,0,2,()=>{})
 for(let v=0;v<4;v++){
  m.tick(1/60,{x:1,z:0})
  frame(v,m)
 }
}
match.goal=2;match.scorer=match.owner
frame(0)
console.log("PASS match scene, 22 detailed kit rigs, team / solo / watch, 4 views, goal. Mesh objects",drawn)
}
{
 const ok=(v,label)=>{if(!v)throw Error(label)}
 let started=[],calls=[],active=new Set,decode=0
 const param=()=>({value:0,events:[],cancelScheduledValues(t){this.events=this.events.filter(e=>e[1]<t)},setTargetAtTime(...e){this.events.push(e)},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
 const node=()=>({gain:param(),frequency:param(),pan:param(),playbackRate:param(),connect(n){return n},disconnect(){},start(){started.push(this);if(this.loop)active.add(this)},stop(){active.delete(this)}})
 const mix={on:true,bus:{dry:node(),ambDry:node(),dialogue:node()}}
 const audio73=new JHt(mix)
 const ctx=mix.ctx={state:'running',currentTime:1,destination:node(),sampleRate:24000,createStereoPanner:node,createGain:node,createOscillator:node,createBufferSource:node,createBuffer(n,length,rate){const a=new Float32Array(length);return{duration:length/rate,length,sampleRate:rate,getChannelData(){return a}}},async decodeAudioData(buf){
  decode++
  const crowd=String.fromCharCode(...new Uint8Array(buf,0,4))==='OggS'
  return this.createBuffer(1,24000*(crowd?8:3),24000)
 }}
 const m=new IHt('team',0,2,()=>{})
 const save=globalThis.fetch;globalThis.fetch=u=>{calls.push(u);return save(u)}
 audio73.event('Kick off',m)
 await audio73.crowd.ready;await new Promise(r=>setTimeout(r,20))
 ok(active.size===4&&audio73.live43&&audio73.crowd.duck<1&&calls.includes('sfx/pack/crowd.ogg'),'kick')
 audio73.live43.onended()
 ok(!audio73.live43&&audio73.crowd.duck===1,'speech')
 const cues=Object.values(audio73.bank43).flat()
 for(const [key] of cues)ok(!key.startsWith('analyst')&&disk73.existsSync('assets/www/audio/gantry/'+key+'.mp3'),'cue '+key)
 ctx.currentTime=5;audio73.voice=false;audio73.stop43();audio73.event('Goal',m)
 ok(!audio73.live43&&audio73.crowd.roar.gain.events.some(row=>row[0]>2),'independent cheers')
 audio73.crowd.pause(true);ok(audio73.crowd.level===.1,'pause');audio73.crowd.pause(false)
 ctx.currentTime=11;audio73.voice=true;audio73.event('Saved',m);await new Promise(r=>setTimeout(r,20))
 ok(audio73.live43,'save');audio73.live43.onended()
 await new Promise(r=>setTimeout(r,20))
 ok(!audio73.live43&&!calls.some(v=>v.includes('analyst')),'second voice')
 audio73.close();ok(!active.size,'closed')
 const late=new JHt(mix);late.close();await late.crowd.ready;ok(!active.size,'late start')
 globalThis.fetch=async()=>({ok:false})
 const fallback=new JHt(mix);await fallback.crowd.ready;ok(active.size===2,'fallback');fallback.close()
 globalThis.fetch=save
 console.log('PASS',cues.length,'primary files, late context, crowd, kick, goal without voice, pause, ducking, saves, no analyst, teardown, fallback')
}
