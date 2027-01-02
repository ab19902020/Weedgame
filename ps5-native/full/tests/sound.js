// Plays known sounds and compares what comes out: TEST=sound.js ../county '' 9
(async()=>{
 const x=new AudioContext(),wait=s=>new Promise(r=>setTimeout(r,s*1000)),ok=(n,v)=>print((v?'pass ':'FAIL ')+n)
 const an=x.createAnalyser();an.connect(x.destination)
 const peak=()=>{const a=new Uint8Array(2048);an.getByteTimeDomainData(a);return Math.max(...a)/128-1}
 const loud=()=>{const a=new Uint8Array(1024);an.getByteFrequencyData(a);return a.indexOf(Math.max(...a))*48000/2048}
 const o=x.createOscillator(),g=x.createGain();let over=false;o.frequency.value=1000;g.gain.value=.5;o.connect(g).connect(an);o.onended=()=>over=true;o.start();o.stop(x.currentTime+.5)
 await wait(.25);ok('tone level '+peak().toFixed(2),Math.abs(peak()-.5)<.03);ok('tone pitch '+loud(),Math.abs(loud()-1000)<30);await wait(.5);ok('ended',over);ok('silence',peak()<.01)
 const t=x.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+1);await wait(.5);ok('ramp '+g.gain.value.toFixed(2),Math.abs(g.gain.value-.5)<.06);g.gain.setTargetAtTime(0,x.currentTime,.05);await wait(.6);
 g.gain.cancelScheduledValues(x.currentTime);g.gain.setValueAtTime(1,x.currentTime);g.gain.setTargetAtTime(0,x.currentTime,.1);await wait(.1);ok('target '+g.gain.value.toFixed(2),g.gain.value>.2&&g.gain.value<.5);await wait(1);ok('target ends '+g.gain.value.toExponential(1),g.gain.value<1e-3)
 for(const f of ['audio/arms63/rdg_sold2.ogg','audio/barks/liv_hit_f01.opus']){const b=await x.decodeAudioData(await(await fetch(f)).arrayBuffer());let p=0;for(const v of b.getChannelData(0))p=Math.max(p,Math.abs(v));ok(f+' '+b.duration.toFixed(2)+' s peak '+p.toFixed(2),b.duration>.2&&p>.1&&p<=1.5)}
 const f=x.createBiquadFilter(),s=x.createBufferSource(),b=x.createBuffer(1,48000,48000),d=b.getChannelData(0);for(let i=0;i<48000;i++)d[i]=Math.sin(i*2*Math.PI*6000/48000);s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=600;s.connect(f).connect(an);s.start();await wait(.3);ok('lowpass '+peak().toFixed(3),peak()<.03);f.type='highpass';await wait(.3);ok('highpass '+peak().toFixed(2),peak()>.9);s.stop();await wait(.1)
 const p=x.createPanner(),c=x.createConstantSource();p.refDistance=2;p.distanceModel='inverse';p.setPosition(0,0,-10);c.connect(p).connect(an);c.start();await wait(.2);ok('distance '+peak().toFixed(3),Math.abs(peak()-.2*Math.SQRT1_2)<.02);c.stop()
 const m=new Audio(song);m.volume=.5;const ev=[];for(const e of ['loadedmetadata','playing','ended'])m.addEventListener(e,()=>ev.push(e));await m.play();await wait(.5);ok('player at '+m.currentTime.toFixed(2)+' of '+m.duration.toFixed(1)+' '+ev,Math.abs(m.currentTime-.5)<.15);m.currentTime=m.duration-.3;await wait(.7);ok('player ended '+ev,m.ended)
 print('sound '+auSpent())
})().catch(e=>print('FAIL '+e+e.stack))
