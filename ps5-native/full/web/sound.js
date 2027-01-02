// The browser's sound objects over the native mixer
import {EventTarget,Event} from './tree.js'
const G=globalThis,GAIN=1,BUFFER=2,OSC=3,BIQUAD=4,PANNER=5,STEREO=6,CONV=7,COMP=8,SHAPER=9,DELAY=10,ANALYSER=11,MEDIA=12,CONSTANT=13
const waves=['sine','square','sawtooth','triangle'],filters=['lowpass','highpass','bandpass','lowshelf','highshelf','peaking','notch','allpass'],falls=['linear','inverse','exponential']
const num=(v,w)=>{v=+v;if(!Number.isFinite(v))throw new TypeError(`The provided ${w||'value'} is non-finite.`);return v}
const time=t=>{t=num(t,'time');if(t<0)throw new RangeError('The time provided must be non-negative');return t}
class AudioParam{
 constructor(n,k,d){this._n=n;this._k=k;this.defaultValue=d;this.minValue=-3.4028235e38;this.maxValue=3.4028235e38}
 get value(){return auParam(this._n,this._k,6)}set value(v){auParam(this._n,this._k,4,num(v))}
 setValueAtTime(v,t){auParam(this._n,this._k,0,num(v),time(t));return this}
 linearRampToValueAtTime(v,t){auParam(this._n,this._k,1,num(v),time(t));return this}
 exponentialRampToValueAtTime(v,t){if(!num(v))throw new RangeError('The float target value provided (0) should not be in the range');auParam(this._n,this._k,2,+v,time(t));return this}
 setTargetAtTime(v,t,c){auParam(this._n,this._k,3,num(v),time(t),num(c));return this}
 setValueCurveAtTime(a,t,d){for(let i=0;i<a.length;i++)auParam(this._n,this._k,i?1:0,num(a[i]),t+d*i/Math.max(1,a.length-1));return this}
 cancelScheduledValues(t){auParam(this._n,this._k,5,0,time(t));return this}
 cancelAndHoldAtTime(t){auParam(this._n,this._k,7,0,time(t));return this}
}
class AudioNode extends EventTarget{
 constructor(x,type,names='',n){super();this.context=x;this._n=n||auNode(x.destination._n,type);this.numberOfInputs=1;this.numberOfOutputs=1;this.channelCount=2;this.channelCountMode='max';this.channelInterpretation='speakers';if(names)names.split(' ').forEach((p,i)=>this[p]=new AudioParam(this._n,i,auParam(this._n,i,6)))}
 connect(d){if(d instanceof AudioParam){auLink(this._n,d._n,d._k);return}if(!(d instanceof AudioNode))throw new TypeError('connect needs an AudioNode');auLink(this._n,d._n);return d}
 disconnect(d){d===undefined?auUnlink(this._n):d instanceof AudioParam?auUnlink(this._n,d._n,d._k):auUnlink(this._n,d._n)}
}
const prop=(C,name,k,d,list)=>Object.defineProperty(C.prototype,name,{get(){const v=this['_'+name];return v===undefined?d:v},set(v){if(list){const i=list.indexOf(v);if(i<0)return;auSet(this._n,k,i)}else auSet(this._n,k,num(v));this['_'+name]=v},configurable:true})
const live=new Map()
class Scheduled extends AudioNode{
 start(w=0,o=0,d){if(this._begun)throw new DOMException('cannot call start more than once','InvalidStateError');this._begun=true;auStart(this._n,time(w),num(o),d);live.set(auId(this._n),this)}
 stop(w=0){if(!this._begun)throw new DOMException('cannot call stop without calling start first','InvalidStateError');auStop(this._n,time(w))}
 _over(){const e=new Event('ended');this.dispatchEvent(e)}
}
class GainNode extends AudioNode{constructor(x,o){super(x,GAIN,'gain');if(o?.gain!=null)this.gain.value=o.gain}}
class AudioBufferSourceNode extends Scheduled{constructor(x,o){super(x,BUFFER,'playbackRate detune');this._b=null;this._l=false;if(o?.buffer)this.buffer=o.buffer}get buffer(){return this._b}set buffer(b){this._b=b;auBuffer(this._n,b?b._s:null)}get loop(){return this._l}set loop(v){this._l=!!v;auSet(this._n,-2,v?1:0)}}
prop(AudioBufferSourceNode,'loopStart',-3,0);prop(AudioBufferSourceNode,'loopEnd',-4,0)
class PeriodicWave{constructor(x,o){this.real=new Float32Array(o.real);this.imag=new Float32Array(o.imag)}}
class OscillatorNode extends Scheduled{constructor(x){super(x,OSC,'frequency detune')}setPeriodicWave(w){this._type='custom';auCurve(this._n,w.real,w.imag)}}
prop(OscillatorNode,'type',-1,'sine',waves)
class ConstantSourceNode extends Scheduled{constructor(x){super(x,CONSTANT,'offset')}}
class BiquadFilterNode extends AudioNode{constructor(x){super(x,BIQUAD,'frequency detune Q gain')}}
prop(BiquadFilterNode,'type',-1,'lowpass',filters)
class PannerNode extends AudioNode{constructor(x,o){super(x,PANNER,'positionX positionY positionZ orientationX orientationY orientationZ');this.panningModel='equalpower';if(o)for(const k in o)if(k in this)this[k] instanceof AudioParam?this[k].value=o[k]:this[k]=o[k]}
 setPosition(x,y,z){this.positionX.value=x;this.positionY.value=y;this.positionZ.value=z}setOrientation(x,y,z){this.orientationX.value=x;this.orientationY.value=y;this.orientationZ.value=z}}
prop(PannerNode,'distanceModel',-1,'inverse',falls);['refDistance','maxDistance','rolloffFactor','coneInnerAngle','coneOuterAngle','coneOuterGain'].forEach((n,i)=>prop(PannerNode,n,i,[1,10000,1,360,360,0][i]))
class StereoPannerNode extends AudioNode{constructor(x){super(x,STEREO,'pan')}}
class ConvolverNode extends AudioNode{constructor(x){super(x,CONV);this.normalize=true;this._b=null}get buffer(){return this._b}set buffer(b){this._b=b;auBuffer(this._n,b?b._s:null,this.normalize)}}
class DynamicsCompressorNode extends AudioNode{constructor(x){super(x,COMP,'threshold knee ratio attack release')}get reduction(){return auGet(this._n,7)}}
class WaveShaperNode extends AudioNode{constructor(x){super(x,SHAPER);this._c=null;this.oversample='none'}get curve(){return this._c}set curve(v){this._c=v;auCurve(this._n,v?new Float32Array(v):null)}}
class DelayNode extends AudioNode{constructor(x,m=1){super(x,DELAY,'delayTime');auSet(this._n,0,m)}}
class AnalyserNode extends AudioNode{constructor(x){super(x,ANALYSER)}get frequencyBinCount(){return this.fftSize/2}getByteFrequencyData(a){auWave(this._n,a,0)}getByteTimeDomainData(a){auWave(this._n,a,1)}getFloatTimeDomainData(a){const b=new Uint8Array(a.length);auWave(this._n,b,1);for(let i=0;i<a.length;i++)a[i]=b[i]/128-1}}
['fftSize','minDecibels','maxDecibels','smoothingTimeConstant'].forEach((n,i)=>prop(AnalyserNode,n,i,[2048,-100,-30,.8][i]))
class AudioBuffer{
 constructor(o,r){r||=auSample(o.numberOfChannels||1,o.length,o.sampleRate);this._s=r[0];this._d=r.slice(1).map(b=>new Float32Array(b));this.length=this._d[0].length;this.numberOfChannels=this._d.length;this.sampleRate=o.sampleRate;this.duration=this.length/this.sampleRate}
 getChannelData(i){return this._d[i]}
 copyToChannel(s,c,at=0){this._d[c].set(s.subarray(0,this.length-at),at)}
 copyFromChannel(d,c,at=0){d.set(this._d[c].subarray(at,at+d.length))}
}
class MediaElementAudioSourceNode extends AudioNode{constructor(x,m){super(x,GAIN,'');this.mediaElement=m;m._route(this)}}
class AudioListener{constructor(n){'positionX positionY positionZ forwardX forwardY forwardZ upX upY upZ'.split(' ').forEach((p,i)=>this[p]=new AudioParam(n,i,0))}
 setPosition(x,y,z){this.positionX.value=x;this.positionY.value=y;this.positionZ.value=z}
 setOrientation(a,b,c,x,y,z){this.forwardX.value=a;this.forwardY.value=b;this.forwardZ.value=c;this.upX.value=x;this.upY.value=y;this.upZ.value=z}}
class AudioContext extends EventTarget{
 constructor(o){super();AudioContext.used||=!!o;const [d,l,pad]=auContext();this.pad=new AudioNode(this,0,'',pad);this.destination=new AudioNode(this,0,'',d);this.destination.maxChannelCount=2;this.listener=new AudioListener(l);this.sampleRate=48000;this.baseLatency=.0107;this.outputLatency=.02;this.state='running';auRun(d,true)}
 get currentTime(){return auTime(this.destination._n)}
 async _to(s){if(this.state==='closed'||this.state===s)return;this.state=s;auRun(this.destination._n,s==='running');await null;this.dispatchEvent(new Event('statechange'))}
 resume(){return this._to('running')}suspend(){return this._to('suspended')}close(){return this._to('closed')}
 createGain(){return new GainNode(this)}createBufferSource(){return new AudioBufferSourceNode(this)}createOscillator(){return new OscillatorNode(this)}createConstantSource(){return new ConstantSourceNode(this)}createBiquadFilter(){return new BiquadFilterNode(this)}createPanner(){return new PannerNode(this)}createStereoPanner(){return new StereoPannerNode(this)}createConvolver(){return new ConvolverNode(this)}createDynamicsCompressor(){return new DynamicsCompressorNode(this)}createWaveShaper(){return new WaveShaperNode(this)}createDelay(m){return new DelayNode(this,m)}createAnalyser(){return new AnalyserNode(this)}
 createPeriodicWave(real,imag){return new PeriodicWave(this,{real,imag})}createBuffer(c,n,r){return new AudioBuffer({numberOfChannels:c,length:Math.floor(n),sampleRate:r})}createMediaElementSource(m){return new MediaElementAudioSourceNode(this,m)}createMediaStreamSource(){throw new DOMException('no microphone','NotSupportedError')}
 decodeAudioData(b,ok,no){return new Promise((res,rej)=>decodeSound(b,(r,rate)=>{if(r){const a=new AudioBuffer({sampleRate:rate},r);ok?.(a);res(a)}else{const e=new DOMException('Unable to decode audio data','EncodingError');no?.(e);rej(e)}}))}
}
// A player with nothing else in the graph has a context of its own
let own;const room=()=>own||=new AudioContext
class Audio extends EventTarget{
 constructor(src){super();this._n=auNode(room().destination._n,MEDIA);auLink(this._n,room().destination._n);this.paused=true;this.ended=false;this.readyState=0;this.networkState=0;this.error=null;this.duration=NaN;this.preload='auto';this.crossOrigin=null;this._v=1;this._m=false;this._r=1;this._at=0;this._turn=0;this.style={};this.dataset={};if(src)this.src=src}
 _route(n){auUnlink(this._n);const m=auNode(n._n,MEDIA);this._n2=m;this._pipe=n;if(this._data){const t=this.currentTime;auLoad(m,this._data);auMedia(m,2,t)}auMedia(this._n,1,0);this._n=m;auLink(m,n._n);this._tell()}
 _say(t){this.dispatchEvent(new Event(t))}
 _tell(){if(this.readyState)auMedia(this._n,3,this._m?0:this._v),auMedia(this._n,4,this._r),auMedia(this._n,5,this._loop?1:0),auMedia(this._n,1,this.paused?0:1)}
 get src(){return this._src||''}set src(v){this._src=String(v);this.load()}
 get currentSrc(){return this.src}setAttribute(k,v){this[k]=v}removeAttribute(k){if(k==='src'){this._src='';this.load()}}getAttribute(k){return this[k]??null}remove(){}canPlayType(t){return /ogg|opus|mpeg|mp3|wav/.test(t)?'probably':''}
 load(){const turn=++this._turn;if(this.readyState)auMedia(this._n,1,0);live.delete(auId(this._n));this.readyState=0;this.ended=false;this.error=null;this.duration=NaN;this._at=0;this._data=null;if(!this._src){this.paused=true;return}this.networkState=2;this._wait=fetch(this._src).then(r=>{if(!r.ok)throw new Error('missing');return r.arrayBuffer()}).then(b=>{if(turn!==this._turn)return;const s=auLoad(this._n,b);if(s==null)throw new Error('format');this._data=b;this.duration=s;this.readyState=4;this.networkState=1;if(this._at)auMedia(this._n,2,this._at);this._say('durationchange');this._say('loadedmetadata');this._say('loadeddata');this._say('canplay');this._say('canplaythrough');this._tell();if(!this.paused)this._go()}).catch(e=>{if(turn!==this._turn)return;this.error={code:4,message:String(e.message||e)};this.networkState=3;this._say('error');throw e});this._wait.catch(()=>{})}
 _go(){live.set(auId(this._n),this);this._tell();this._say('playing')}
 async play(){const was=this.paused;this.paused=false;if(this.ended){this.ended=false;this.currentTime=0}if(was)this._say('play');if(this.readyState){if(was)this._go()}else{if(!this._src||this.error){this.paused=true;throw new DOMException('no supported source','NotSupportedError')}await this._wait}}
 pause(){if(this.paused)return;this.paused=true;this._tell();live.delete(auId(this._n));this._say('pause')}
 get currentTime(){return this.readyState?auMedia(this._n,0):this._at}set currentTime(t){this._at=num(t);this.ended=false;if(this.readyState){auMedia(this._n,2,this._at);this._say('seeking');later(()=>{this._say('seeked');this._say('timeupdate')})}}
 get volume(){return this._v}set volume(v){v=num(v);if(v<0||v>1)throw new DOMException('volume','IndexSizeError');this._v=v;this._tell()}
 get muted(){return this._m}set muted(v){this._m=!!v;this._tell()}get playbackRate(){return this._r}set playbackRate(v){this._r=num(v);this._tell()}get loop(){return !!this._loop}set loop(v){this._loop=!!v;this._tell()}
 get buffered(){const d=this.duration;return {length:d?1:0,start:()=>0,end:()=>d}}
 _over(){this.paused=true;this.ended=true;this._say('timeupdate');this._say('pause');this._say('ended')}
}
const later=f=>setTimeout(f,0)
let beat=0
// Once a frame: tells the game which sounds have finished
G.soundOver=id=>{const n=live.get(id);if(!n)return false;live.delete(id);n._over();return true}
export function soundTick(){const o=G.framed?null:auEnded();if(o)for(const id of o){const n=live.get(id);if(!n){G.frameSound?.(id);continue}live.delete(id);try{n._over()}catch(e){print('sound: '+e+'\n'+e.stack)}}if(++beat%15===0)for(const n of live.values())if(n instanceof Audio)n._say('timeupdate')}
Object.assign(G,{AudioContext,webkitAudioContext:AudioContext,AudioNode,AudioParam,AudioBuffer,GainNode,AudioBufferSourceNode,OscillatorNode,ConstantSourceNode,BiquadFilterNode,PannerNode,StereoPannerNode,ConvolverNode,DynamicsCompressorNode,WaveShaperNode,DelayNode,AnalyserNode,PeriodicWave,MediaElementAudioSourceNode,AudioListener,Audio,HTMLAudioElement:Audio})
