// Prints a great many results; the interpreter and the compiled functions must print the same.
const out=[];const say=(...a)=>print(a.map(x=>{try{return typeof x==='symbol'?'sym':Object.is(x,-0)?'-0':typeof x==='bigint'?x+'n':typeof x==='object'&&x?JSON.stringify(x,(k,v)=>typeof v==='bigint'?v+'n':v===undefined?'undef':v):String(x)}catch(e){return '!'+e.message}}).join(' '))
const tryIt=(n,f)=>{try{say(n,f())}catch(e){say(n,'threw',e&&e.name,e&&e.message)}}
// every operator on every pair of awkward values
const log=[];const vals=()=>[0,-0,1,-1,2.5,-2.5,NaN,Infinity,-Infinity,2147483647,-2147483648,4294967296,1e21,9e18,-9.3e18,1e300,'','0','5','abc','1e3',' 7 ',true,false,null,undefined,[],[3],[1,2],{},10n,-3n,123456789012345678901234567890n,Symbol.iterator,{valueOf(){log.push('v');return 7}},{toString(){log.push('s');return 'str'}},{valueOf(){throw new RangeError('no')}},function f(){}]
const ops={
 add:(a,b)=>a+b,sub:(a,b)=>a-b,mul:(a,b)=>a*b,div:(a,b)=>a/b,mod:(a,b)=>a%b,pow:(a,b)=>a**b,and:(a,b)=>a&b,or:(a,b)=>a|b,xor:(a,b)=>a^b,shl:(a,b)=>a<<b,sar:(a,b)=>a>>b,shr:(a,b)=>a>>>b,
 lt:(a,b)=>a<b,lte:(a,b)=>a<=b,gt:(a,b)=>a>b,gte:(a,b)=>a>=b,eq:(a,b)=>a==b,ne:(a,b)=>a!=b,seq:(a,b)=>a===b,sne:(a,b)=>a!==b,
 nand:(a,b)=>a&&b,nor:(a,b)=>a||b,nn:(a,b)=>a??b,not2:(a,b)=>!a===!b,cond:(a,b)=>a<b?a:b,
 addk:(a,b)=>a+1.5-b*2,mulk:(a,b)=>a*.5+b*.25,divk:(a,b)=>(a/3)*b-1,half:(a,b)=>.5<a?b<1.5:b>=a*.5,int:(a,b)=>(a|0)+(b>>>0),mixed:(a,b)=>(a*1.5>b)+(1.5+b),
 grow:(a,b)=>{let s=a;s+=b;s+=b;return s},inc:(a,b)=>{let x=a,y=b;x++;--y;const z=x++ + ++y;return [x,y,z].map(String).join()},neg:(a,b)=>-a*+b,bnot:(a,b)=>~a+~b,
 typ:(a,b)=>typeof a+typeof b+(typeof a==='undefined')+(typeof b==='function'),idx:(a,b)=>[10,20,30][a]+'/'+'hello'[b],
 sw:(a,b)=>{switch(a){case 0:return 'z';case '5':return 'five';case b:return 'same';case null:case undefined:return 'nil';default:return 'd'}}}
for(const n in ops){const f=ops[n],A=vals(),B=vals();for(let i=0;i<A.length;i++){const row=[];for(let j=0;j<B.length;j++){let r;try{const v=f(A[i],B[j]);r=Object.is(v,-0)?'-0':typeof v==='symbol'?'sym':typeof v==='bigint'?v+'n':typeof v==='object'&&v?'o'+Object.prototype.toString.call(v):typeof v==='function'?'fn':String(v)}catch(e){r='!'+e.name+':'+e.message}row.push(r)}say(n,i,row.join('|'),log.splice(0).join(''))}}
// control flow: finally, nested loops, labels, iterators closed early
class It{constructor(n,log,bad){this.n=n;this.i=0;this.log=log;this.bad=bad}[Symbol.iterator](){return this}next(){if(this.bad===this.i)throw Error('next '+this.i);return this.i<this.n?{value:this.i++,done:false}:{value:undefined,done:true}}return(){this.log.push('closed '+this.i);return {}}}
function flow(k){const l=[];outer:for(let i=0;i<4;i++){try{for(const x of new It(5,l,k===7?2:-1)){l.push(i+':'+x);try{if(x===1&&k===0)break;if(x===2&&k===1)continue outer;if(x===2&&k===2)break outer;if(x===3&&k===3)return l.concat('ret').join();if(x===1&&k===4)throw Error('mid');if(x===2&&k===5)continue;l.push('.')}finally{l.push('f');if(k===6&&x===3)break outer}}}catch(e){l.push('c '+e.message);if(i===2)throw Error(l.join())}finally{l.push('F'+i);if(k===8&&i===1)return l.join()+'!'}}return l.join()}
for(let k=0;k<9;k++)tryIt('flow'+k,()=>flow(k))
function nest(n){try{try{if(n===1)throw 'a';if(n===2)return 'r2'}catch(e){if(n===1)throw e+'b'}finally{if(n===3)return 'f3';if(n===2)try{throw 1}catch{}}return 'end'}catch(e){return 'outer '+e}finally{if(n===4)throw Error('fin4')}}
for(let k=0;k<5;k++)tryIt('nest'+k,()=>nest(k))
// closures, fresh loop variables, TDZ
function clos(){const a=[];for(let i=0;i<3;i++){a.push(()=>i++);if(i===1)i+=0}let s=0;for(var j=0;j<3;j++){const k=j*2;a.push(()=>k+j)}for(const f of a)s=s*10+f();for(const f of a)s=s*7+f();return s}
tryIt('clos',clos)
function tdz(k){if(k===0){x;let x=1}if(k===1){const f=()=>y;f();let y=2}if(k===2){for(let i=0;i<3;i++){if(i===1)return z(i);let q=i;function z(a){return q+a}}}if(k===3){z3=5;let z3}if(k===4){let a=a+1}if(k===5){switch(2){case 1:let w=1;case 2:return w}}if(k===6){const c=1;c=2}return 'ok'}
for(let k=0;k<8;k++)tryIt('tdz'+k,()=>tdz(k))
// arguments
function ar(a,b=2,...r){a=a??'none';return [a,b,r.length,arguments.length].join()}
tryIt('args',()=>[ar(),ar(1),ar(1,3,4,5),ar(undefined,undefined,1)].join(';'))
function wr(a,b){const f=()=>a+b;a+=1;b='x'+b;return f()+a+b}tryIt('wr',()=>wr(1,2)+wr('q'))
function sw2(a,b){[a,b]=[b,a];const t=a;a=b;b=t;return a+':'+b}tryIt('swap',()=>sw2(1,2))
function keep(a){const b=a;a=5;const c=b;let d=b;d=d;return b+a+c+d}tryIt('keep',()=>keep('k'))
function order(o){let i=0;const r=i++ + i++*o.a+(i=10)+i;return r+[i++,i++,++i].join()}tryIt('order',()=>order({a:3}))
function held(s){let x=s;const r=x+(x='new')+x;const q=[x,x='z',x];return r+q}tryIt('held',()=>held('old'))
// classes, accessors, statics, private members, super, new.target
class A{#p=1;static n=0;static #c=5;constructor(x){this.x=x;A.n++;this.t=new.target.name}get d(){return this.x*2}set d(v){this.x=v/2}m(a){return 'A'+a+this.#p}bump(){this.#p+=2;return this.#p++}static has(o){return #p in o}static s(){return A.#c+=1}}
class B extends A{constructor(x,y){super(x+1);this.y=y}m(a){return 'B'+super.m(a)}get d(){return super.d+1}set d(v){super.d=v*2}}
class C0 extends B{z=3;w=this.x}
class Bad extends A{constructor(){}}
class Bad2 extends A{constructor(){return 5}}
tryIt('class',()=>{const r=[];for(let i=0;i<5;i++){const a=new A(i),b=new B(i,'y'),c=new C0(i*2,i);a.d=9;b.d=3;r.push(a.x,b.x,a.d,b.d,a.m(i),b.m(i),c.w,c.z,c.t,a.bump(),a.bump(),A.has(b),A.has({}),A.s())}return r.concat(A.n).join()})
tryIt('bad',()=>new Bad);tryIt('bad2',()=>new Bad2);tryIt('noNew',()=>A());tryIt('notFn',()=>{const o={};o.f()});tryIt('notFn2',()=>(void 0)());tryIt('undef',()=>{let o;return o.a.b});tryIt('undef2',()=>{let o=null;o.a=1});tryIt('newnot',()=>new (1))
// caches: same code over many shapes, later changes to prototypes, deletion, freezing, proxies
function gx(o){return o.x}function sx(o,v){o.x=v;return o}function gl(o){return o.length}
tryIt('shapes',()=>{const P={x:'px'},os=[{x:1},{y:1,x:2},Object.create(P),Object.create({}),{get x(){return 'get'}},[1,2],'str',5,new Proxy({},{get:(t,k)=>'proxy '+String(k)}),Object.create(Object.create(P)),new Float32Array(3),()=>1]
 const r=[];for(let k=0;k<4;k++){for(const o of os)r.push(gx(o));if(k===0)P.x='changed';if(k===1)delete P.x;if(k===2){Object.prototype.x='op'}}
 delete Object.prototype.x;for(const o of os)r.push(gx(o));return r.join()})
tryIt('sets',()=>{const r=[],log=[];const mk=[()=>({}),()=>({a:1}),()=>Object.freeze({x:0}),()=>Object.create({set x(v){log.push('set '+v)}}),()=>Object.create(Object.freeze({x:1})),()=>[1],()=>Object.preventExtensions({}),()=>({x:1,y:2}),()=>new Proxy({},{set(t,k,v){t[k]=v+1;return true}})]
 for(let k=0;k<4;k++)for(const m of mk){const o=m();try{sx(o,k);o.q=1;r.push(Object.keys(o).join('')+o.x)}catch(e){r.push(e.message)}}return r.join()+log})
tryIt('sets2',()=>{'use strict';const r=[];for(let k=0;k<6;k++){const a={};a.a=k;a.b=k+1;if(k===3)Object.defineProperty(Object.prototype,'c',{set(v){r.push('trap'+v)},configurable:true});a.c=k+2;r.push(Object.keys(a).join(''));if(k===4)delete Object.prototype.c}return r.join()})
tryIt('delProp',()=>{const r=[];for(let k=0;k<4;k++){const o={a:1,b:2,c:3};if(k&1)delete o.b;r.push(o.a,o.b,o.c);o.b=9;r.push(Object.keys(o).join(''));}return r.join()})
tryIt('protoSwap',()=>{const o={};const a={v:1},b={v:2};const g=q=>q.v;const r=[];for(let k=0;k<4;k++){Object.setPrototypeOf(o,k&1?a:b);r.push(g(o));a.v+=10}return r.join()})
tryIt('len',()=>{const f=()=>1,a=[1,2,3];a.length=1;return [gl('héllo'),gl(a),gl(new Uint8Array(7)),gl({length:'q'}),gl(f),gl(5),gl(class{static length=4})].join()})
function el(o,i){return o[i]}function pel(o,i,v){o[i]=v;return o}
tryIt('els',()=>{const r=[],os=[[1,,3],new Float32Array([1.5,2.5]),new Uint8ClampedArray([1,300]),new Int8Array([-5,200]),new Uint32Array([4e9]),new BigInt64Array([5n]),new Float64Array([NaN,-0]),'hey',{0:'zero','1.5':'f',a:'A','-1':'m'},(function(){return arguments})(7,8)];for(const o of os)for(const i of [0,1,2,-1,1.5,'0','a','length',NaN,-0,4294967295,null])r.push(String(el(o,i)));return r.join()})
tryIt('pels',()=>{const r=[];for(const mk of [()=>[1,2],()=>[],()=>new Float32Array(2),()=>new Uint8Array(2),()=>new Uint8ClampedArray(2),()=>new Int16Array(2),()=>({}),()=>Object.freeze([1]),()=>new Float64Array(2)])for(const i of [0,1,2,5,-1,1.5,'0','a'])for(const v of [7,300.7,'12',true,undefined])try{r.push(Object.entries(pel(mk(),i,v)).join(':'))}catch(e){r.push(e.message)}return r.join('|')})
// destructuring, spread, rest, templates, optional chaining, generators used from compiled code
function des({a,b:{c=5,...r}={},...rest},[x,,y=9,...z]){return JSON.stringify([a,c,r,rest,x,y,z])}
tryIt('des',()=>des({a:1,b:{d:2,e:3},f:4},[1,2,undefined,4,5])+des({},'ab'));tryIt('des2',()=>des(null,[]));tryIt('des3',()=>des({},5))
function*gen(n){for(let i=0;i<n;i++){const s=yield i;if(s)i+=s}return 'done'}
tryIt('gen',()=>{const g=gen(9);return [...gen(3),g.next().value,g.next(3).value,Math.max(...gen(5)),`${[...gen(2)]}-${{}}`].join()})
tryIt('opt',()=>{const o={a:{b(){return this.c},c:4}},n=null;return [o?.a?.b(),n?.a.b.c,o.x?.(),o.a?.['c'],n??'d'].join()})
tryIt('spread',()=>{const f=(...a)=>a.length+a.join('');return f(...[1,2],...'ab',3)+JSON.stringify({...{a:1,b:2},b:3,...null,...'hi'})+[...[1,,2]].length})
tryIt('tag',()=>((s,...v)=>s.raw.join('_')+v)`a${1}\n${2}c`)
tryIt('forin',()=>{const r=[];for(const k in {a:1,b:2,__proto__:{c:3}})r.push(k);for(const k in [5,6])r.push(typeof k+k);for(const k in null);for(const k in 'xy')r.push(k);return r.join()})
tryIt('forinbreak',()=>{const r=[];a:for(const k in {a:1,b:2,c:3})for(const q of [1,2,3]){if(q===2)continue a;if(k==='c')break a;r.push(k+q)}return r.join()})
tryIt('del',()=>{const o={a:1,b:2},r=[delete o.a,delete o.zz,'a' in o,'b' in o,o instanceof Object,[] instanceof Array];try{delete Object.freeze([1])[0]}catch(e){r.push(e.message)}try{5 in 5}catch(e){r.push(e.message)}return r.join()})
tryIt('inst',()=>({}) instanceof 5)
tryIt('logic',()=>{let a=null,b=1,o={};a??=5;b&&=7;o.x||=3;o.x??=4;let c=0;c||=b;return [a,b,o.x,c].join()})
tryIt('comma',()=>{let i=0;for(let a=0,b=10;a<b;a+=2,b--)i+=a*b;do{i--}while(i>20);while(true){if(++i>25)break}return i})
tryIt('named',()=>{const f=function(){},g=()=>{},o={h(){},['k'+1]:()=>1,get z(){return 1}};return [f.name,g.name,o.h.name,o.k1.name,(class Q{}).name].join()})
tryIt('re',()=>['aXbX'.replace(/x/gi,m=>m+1),/(\d+)-(?<y>\w)/.exec('12-z').groups.y].join())
// errors carry the right line
function thrower(a){
 const b=a+1
 return b.c.d
}
const lines=e=>e.stack.split('\n').slice(0,3).map(l=>l.trim()).join('<')
try{thrower(1)}catch(e){say('stack',lines(e))}
try{[1].map(x=>x.y.z)}catch(e){say('stack2',lines(e))}
try{(()=>{const q=1;
 throw new Error('here')})()}catch(e){say('stack3',lines(e))}
function deep(n){return n?deep(n-1)+1:0}tryIt('deep',()=>deep(900));tryIt('forever',()=>{const f=()=>f()+1;try{f()}catch(e){return e.name+e.message}})
// numbers: long sums, typed results through loops
tryIt('nbody',()=>{const p=new Float32Array(30),v=new Float64Array(30);for(let i=0;i<30;i++)p[i]=Math.sin(i)*10;for(let t=0;t<50;t++)for(let i=0;i<30;i+=3){let fx=0,fy=0,fz=0;for(let j=0;j<30;j+=3)if(i!==j){const dx=p[j]-p[i],dy=p[j+1]-p[i+1],dz=p[j+2]-p[i+2],d=dx*dx+dy*dy+dz*dz+.01,s=1/(d*Math.sqrt(d));fx+=dx*s;fy+=dy*s;fz+=dz*s}v[i]+=fx*.01;v[i+1]+=fy*.01;v[i+2]+=fz*.01;p[i]+=v[i]*.01;p[i+1]+=v[i+1]*.01;p[i+2]+=v[i+2]*.01}return [...p,...v].reduce((a,b)=>a+b,0)})
tryIt('hash',()=>{let h=2166136261;for(let i=0;i<5000;i++){h^=i&255;h=Math.imul(h,16777619);h+=h<<13;h^=h>>>7}return h>>>0})
tryIt('over',()=>{let a=2147483600,b=-2147483600,m=46340;for(let i=0;i<100;i++){a+=1;b-=1;m+=1}return [a,b,m*m,-m*m*m,a*b,a|0,1/(-0*1),0*-1,-(a-a)].join()})
tryIt('math',()=>[Math.min(1,'2'),Math.max(),Math.min(NaN,1),Math.max(0,-0),1/Math.min(0,-0),Math.floor(-.5),Math.round(2.5),Math.atan2(1,2),Math.hypot(3,4),Math.abs('-4'),Math.max(1,2,3),Math.floor(),Math.pow(2,.5),Math.trunc(1e12+.5)].join())
tryIt('strs',()=>{let s='';for(let i=0;i<300;i++){s+=i%7;if(i%50===0){const t=s;s+='|';if(t.length+1!==s.length)throw 1}}let u='';for(const c of s)u=c+u;return u.length+u.slice(0,40)})
// constructors that add properties in different orders while collecting garbage
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}add(o){this.x+=o.x;this.y+=o.y;this.z+=o.z;return this}clone(){return new this.constructor(this.x,this.y,this.z)}}
class V4 extends V3{constructor(...a){super(...a);this.w=1;if(a.length>1)this.extra=a}}
tryIt('vecs',()=>{const r=new V3;for(let i=0;i<3000;i++){const a=new V3(i,i*.5,1),b=i%3?a.clone():new V4(i);b.add(a);r.add(b);if(i%500===0)b.self=b}return JSON.stringify(r)+Object.keys(new V4(1,2)).join()})
tryIt('getter order',()=>{const l=[];const o={get a(){l.push('a');return 1},get b(){l.push('b');return {get c(){l.push('c');return 2}}}};const v=o.a+o.b.c*o.a;o.zz=l.length;return v+l.join('')+o.zz})
let shared={n:1};function swapOut(o){shared={n:o.n+1};return shared.n}tryIt('shared',()=>{let t=0;for(let i=0;i<50;i++)t+=shared.n+swapOut(shared)+shared.n;return t})
tryIt('bag',()=>{const m=new Map,s=new Set;for(let i=0;i<200;i++){m.set('k'+i%50,(m.get('k'+i%50)??0)+i);s.add(i%13)}let t=0;for(const [k,v] of m)t+=v*k.length;s.forEach(x=>t+=x);return t+[...m.keys()].length})
// many kinds of object through one place: accessors, primitives, changes in between
function rd(o){return o.tag}function call0(o){return o.at(0)}
tryIt('mega',()=>{const r=[],os=[];class G{get tag(){return 'G'+this.n}}class H extends G{}for(let i=0;i<60;i++){const o=i%5===0?new H:i%5===1?{get tag(){return 'own'+this.n}}:i%5===2?Object.create({tag:'up'+i}):i%5===3?{tag:i}:{};o.n=i;for(let k=0;k<i%7;k++)o['p'+i%11+k]=k;os.push(o)}
 for(let t=0;t<5;t++){for(const o of os)r.push(rd(o));r.push(rd('s'),rd(5),rd(1.5),rd(true),rd([]),rd(()=>1));if(t===0)Object.defineProperty(G.prototype,'tag',{get(){return 'new'+this.n},configurable:true});if(t===1)String.prototype.tag='S',Number.prototype.tag='N';if(t===2)delete H.prototype.__proto__.tag;if(t===3)Object.defineProperty(Object.prototype,'tag',{get(){return typeof this},configurable:true})}
 delete String.prototype.tag;delete Number.prototype.tag;delete Object.prototype.tag;for(const o of os)r.push(rd(o));return r.join()})
tryIt('prim',()=>['abc'.at(1),'a,b'.split(',').length,(5).toFixed(2),(2.5).toString(),true.toString(),'x'['length'],'xyz'.slice(1),'q'.constructor.name,(7).nothing,10n.toString()].join())
tryIt('get throws',()=>{const o={get a(){throw Error('in getter')}};const r=[];for(let i=0;i<3;i++)try{o.a}catch(e){r.push(e.message)}return r.join()})
tryIt('call0',()=>{const r=[];for(let i=0;i<3;i++)for(const o of ['str',[7],new Float32Array([1.5]),{at:x=>x+i},new Uint8Array([9])])r.push(call0(o));return r.join()})
tryIt('wrong this',()=>{const g=Object.getOwnPropertyDescriptor(Map.prototype,'size').get;const r=[];for(let i=0;i<3;i++)try{r.push(Object.create(Map.prototype).size)}catch(e){r.push(e.message)}r.push(new Map([[1,2]]).size);return r.join()})
