import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
let s=fs.readFileSync('extracted/assets/www/app.js','utf8')
const part=(a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error(a);return s.slice(i,j)}
let defs=part('Os={evsaloon',',Ba={ready'),spec=part('ra={hatch:', ';for(let o14 in ra)')
let {Os,vK,wYt,trim9Cabin}=Function('St','Hl','XM','MK','KM','XN','$M','var Ept=70,wK=.37,'+spec+';for(let m in ra)if(ra[m].inherit)ra[m]={...ra[ra[m].inherit],...ra[m]};var '+defs+';'+part('function Cmt(','var ue={plastic:')+part('var ue={plastic:',',Rmt=')+';'+part('function Ls(',',qN=')+';'+part('var ZM=[{top:', 'function MYt(')+';return {Os,vK,wYt,trim9Cabin}')(THREE.BoxGeometry,RoundedBoxGeometry,new THREE.Vector3(1,1,1),new THREE.Vector3(),new THREE.Matrix4(),new THREE.Quaternion(),new THREE.Euler())
let rows=0,count=0,peak=0
for(let [key,d] of Object.entries(Os)){
 if(d.wheels===2||d.prop||/^(bus|f1|kart|backhoe)/.test(key))continue
 let m=vK(key,d),palette=wYt(key,d,m),tris=0
 trim9Cabin({add(g,k,col){assert(Number.isFinite(k)&&Number.isFinite(col),key);assert(g.attributes.position.array.every(Number.isFinite),key);tris+=(g.index||g.attributes.position).count/3;g.dispose()}},m,palette)
 count++;if(m.rear)rows++;peak=Math.max(peak,tris)
}
assert.equal(rows,34);console.log({count,rows,peak})
const crate=Function('Gt','vt','Qt','St','at','wa','Cc','Zt','Pt','const Ot=2;return ({'+part('crateMesh(){','syncCrates(t){').replace('detail9(g){',',detail9(g){')+'})')(THREE.Group,THREE.MeshStandardMaterial,THREE.MeshBasicMaterial,THREE.BoxGeometry,THREE.Mesh,THREE.RingGeometry,THREE.IcosahedronGeometry,THREE.BufferGeometry,THREE.Float32BufferAttribute)
crate.G={THREE};let a=crate.crateMesh(),b=crate.crateMesh();assert.equal(a.children.at(-1).geometry,b.children.at(-1).geometry);console.log('Crates',a.children.length)
const {assist,canUseWindow,aimingFromCar,floorAccess,bedAt,jumpOut}=Function(part('const county9=','function countyReady(').replace('return {assist,','return {aimingFromCar,assist,')+part('function pane9(','function Zgt(')+s.slice(s.indexOf('function Zgt('),s.indexOf('function ',s.indexOf('function Zgt(')+12))+';return {...county9,jumpOut:Zgt}')()



const ok=(v,msg)=>{if(!v)throw Error(msg)};
const P={W:8,D:6,exit:{x:1.1,y:.8},levels:[{cols:[[3,0,3,6]]}],stairs:[],levelAt:()=>0,items:[],collide:(x,y)=>[x,y]};
ok(!floorAccess(P).has(5,2,0),'sealed room');
P.levels[0].cols=[[3,0,3,2],[3,2.9,3,6]];
ok(floorAccess(P).has(5,2,0),'open door');
P.levels[0].cols=[[3,0,3,2],[3,2.55,3,6]];
ok(!floorAccess(P).has(5,2,0),'too narrow for player');
P.levels.push({cols:[]});
ok(!floorAccess(P).has(4,4,1),'no stairs');
P.stairs=[{lv:0,dir:'y',x0:1,x1:2,y0:1.5,y1:4.5,up:1}];
ok(floorAccess(P).has(4,4,1),'landing');
P.items=[{lv:0,type:'bed2',x:4,y:4,w:1,d:2,rot:Math.PI/2}];
ok(bedAt(P,4.85,4,0)&&!bedAt(P,4,4.85,0),'rotated bed');
const car={def:{W:2,wheels:4},x:4,y:0,z:0,heading:0,sp:12};
const G={net:{nearest:()=>({e:0,s:4,y:0,d:0,dx:1,dz:0}),width:[7],len:[100],at:(h,s)=>[s,0,0,1,0]},traffic:{list:[car]},controller:{padAim:true},brothers:{active:0},combat:{weapon:()=>({key:'uzi'})}};
ok(aimingFromCar(G,car),'compact weapon');
ok(!canUseWindow(car,{key:'rpg',launcher:true,hold:'pistol'}),'heavy weapon');
ok(!canUseWindow(car,{key:'ak'}),'rifle');
const ctl={throttle:0,brake:0,steer:0};
assist(G,car,ctl,.03);
ok(ctl.steer<0&&ctl.throttle>0,'left lane');
ctl.steer=.6;assist(G,car,ctl,.03);ok(ctl.steer===.6&&!car.aimCruise,'manual override');
G.traffic.list.push({x:10,z:0,y:0});
ctl.steer=0;ctl.throttle=0;assist(G,car,ctl,.03);ok(ctl.brake>.4&&ctl.throttle===0,'traffic braking');
let sound=0,pane=0,shards=0;
const w={x:0,z:1,sill:1,top:2,w:1,nx:0,nz:1,site:{},opening:{removePane9(){pane++}}};
const g={brothers:{me:{},vel:{},cam:{}},breakables:{sound(){sound++},debris:{burst(k,n){if(k==='glass')shards+=n}}}};
jumpOut(g,{},w);jumpOut(g,{},w);
ok(sound===1&&pane===1&&w.opening.broken9&&shards===56,'single pane removal and glass burst');

console.log('Vehicle assist, weapons, stairs, collision, glass passed')
