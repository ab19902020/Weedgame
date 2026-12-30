const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8')
const span=(a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)}
let now=10000,tries=0,backs=0,warn=0;
const k='greenCounty.sandbox.v1',fresh='greenCounty.fresh.sandbox.v1'
const mem=new Map([[k,'before'],['greenCounty.mode','dev']])
const storage={getItem:key=>mem.get(key)??null,removeItem:key=>mem.delete(key),setItem(key,v){tries++;if(v==='no space')throw Error();mem.set(key,v)}}
const ctx={localStorage:storage,SV63:k,iJ:k,slot63:(key,m)=>m==='fresh'?key.replace('greenCounty.','greenCounty.fresh.'):key,NG63:'greenCounty.newGame',dWt:/^greenCounty\.net\.secret/,performance:{now:()=>now},fZ:()=>backs++,Wk(){},console:{error(){}},gd:{clear:{}},Book:{save:()=>warn++}}
vm.runInNewContext(span('function valid916','async function Y1t')+';'+span('var UI=class{constructor(t){this.G=t,this.taken','function nJ(')+span('const Rescue916=','var RM45=')+';this.R=Rescue916;'+span('function frame916','P.renderer.setAnimationLoop(frame916'),ctx)
const good={brothers:[{x:12,y:0,z:7}],vehicles:[]}
assert(ctx.valid916(good))
for(const q of [null,{}, {brothers:[]},{brothers:[null]},{...good,taken:4},{...good,vehicles:[{}]},{...good,active:-1},{brothers:[{x:null,z:0}]}])assert(!ctx.valid916(q))
assert(!ctx.world916({seg:null}))
const json=JSON.stringify(good)
assert.throws(()=>ctx.import916({keys:{[k]:json,[fresh]:'{}'}},storage));assert.equal(mem.get(k),'before')
assert.throws(()=>ctx.import916({keys:{[k]:json,'greenCounty.settings':'no space'}},storage));assert.equal(mem.get(k),'before')
ctx.import916({keys:{[fresh]:json,'greenCounty.net.secret':'blocked'}},storage)
assert.equal(mem.get('greenCounty.mode'),'fresh');assert.equal(mem.has('greenCounty.net.secret'),false)
const G={hud:{toast(){warn++}}},save=new ctx.UI(G);save.collect=()=>good;tries=0
storage.setItem=()=>{tries++;throw Error('full')}
for(let i=0;i<600;i++){save.tick();now+=16}
assert.equal(tries,1);assert.equal(backs,1);assert.equal(warn,1)
now+=31000;save.tick();assert.equal(tries,2);assert.equal(backs,1)
G._needGround=true;assert.equal(save.now(),false);assert.equal(tries,2)
const v={x:0,z:0,y:0,heading:0,def:{L:4,W:2}},B={G:{traffic:{list:[v]},tiles:{ground:()=>0,bodyClear:(x,z)=>z<0}},collideCircle:(x,z)=>[x,z]}
assert(ctx.exit9(B,v).z<0)
B.G.traffic.list.push({...v,z:-2});assert.equal(ctx.exit9(B,v),null)
B.G.tiles.bodyClear=()=>true;B.G.tiles.ground=()=>NaN;assert.equal(ctx.exit9(B,v),null)
const m={x:100,y:-80,z:120};Object.assign(B,{me:m,vel:{x:4,z:6},cam:{},vehicleOf:()=>null})
Object.assign(B.G,{brothers:B,_needGround:true,tiles:{terrain:()=>null},net:{nearest:()=>null},hud:{toast(){}}})
ctx.R.ground(B.G,23,{x:1,z:2,h:0});assert.equal(m.x,1);assert.equal(B.vel.z,0)
let shown=0;const buttons=[{style:{},focus(){}},{style:{}}]
ctx.document={createElement:()=>({style:{},querySelectorAll:()=>buttons,showModal(){shown++},remove(){}}),body:{append(){}}}
const frame=ctx.frame916({save},()=>{throw Error('simulated')})
frame();frame();assert.equal(shown,0);frame();frame();assert.equal(shown,1);assert.equal(save.wiped,true);buttons[0].onclick();assert(!save.wiped)
const foot=s.slice(s.indexOf('class Game{',s.indexOf('class Man{constructor(g,t,i,q)')))
vm.runInNewContext('this.Foot='+foot.slice(0,foot.indexOf('\n}\n')+2),ctx)
const F=Object.create(ctx.Foot.prototype);F.b={};F.o={home:2};F.save();assert.equal(F.b.opt.home,2);assert.equal(typeof F.keeperSave916,'function')
assert(!s.includes('letp=f.v'));assert(!s.includes('quiet||this.say'))
console.log('PASS damaged saves, import rollback, full storage, safe exits, missing terrain, paused error loop and football settings')
ctx.rnd=()=>0;F.ball={};const keeper={D:1};F.keeperSave916(keeper,4);assert.equal(F.ball.own,keeper)
const traffic=span('this.voices.forEach((h,d)=>{let f=c[d];','this.setPos(h.p,f.x,f.y+.6,f.z)')
const pair=vm.runInNewContext('"use strict";(function(c){let pair;'+traffic+'pair=[p,m]});return pair})')
assert.deepEqual([...pair.call({voices:[{}]},[{sp:-8,model:"bus2"}])],[8,true])
const radio=span('n.vehicle&&(this.radioT-=t)<=0&&','}}};var n$t=')
let called=0
vm.runInNewContext('"use strict";(function(n,t){'+radio+'})').call({radioT:0,say(){called++}},{vehicle:"car"},.05)
assert.equal(called,1)
console.log("PASS live audio callbacks and goalkeeper possession")
