import {Rider,solveLeg,animate,layouts,height,tricks,select} from './skate.mjs';
import assert from 'node:assert/strict';
function run(s,sec,u={},hz=60){for(let i=0;i<Math.round(sec*hz);i++)s.step(1/hz,u)}
for(const p of Object.values(layouts)){
 for(let x=-26;x<=26;x+=.125)for(let z=-9;z<=9;z+=.25)assert(height(p,x,z)>=0&&height(p,x,z)<=p.height);
 for(const [a,b,z,h] of p.rails)for(let x=a;x<=b;x+=.1)assert(h>height(p,x,z));
}
for(const hz of [30,60,120])for(const mod of [false,true])for(const flick of ['left','right','up','down','tap',null]){
 const s=new Rider();run(s,.5,{pop:true},hz);run(s,1.2,{flick,mod},hz);
 assert.equal(s.mode,'ride');assert.equal(s.score,tricks[select(flick,mod)][2]);
}
const s=new Rider();s.x=-4;s.speed=6;
run(s,.5,{pop:true});run(s,.87,{grind:true,flick:'left'});assert.equal(s.mode,'grind');
run(s,.8,{});assert(s.score>240);assert.equal(s.mode,'ride');
for(const x of [-.2,0,.2]){
 const {hip,knee,ankle}=solveLeg(x,.75,.45,.44);
 assert(Math.abs(.45*Math.sin(hip)+.44*Math.sin(hip+knee)-x)<1e-6);
 assert(Math.abs(.45*Math.cos(hip)+.44*Math.cos(hip+knee)-.75)<1e-6);
 assert(Math.abs(hip+knee+ankle)<1e-6);
}
const vec=()=>({set(...v){assert(v.slice(0,3).every(Number.isFinite))}});
const bone=()=>({position:vec(),rotation:vec()});
const leg=()=>({upper:bone(),lower:bone(),foot:bone(),upperLength:.45,lowerLength:.45});
const rig={root:bone(),deck:bone(),pelvis:bone(),spine:bone(),height:.89,arms:[bone(),bone()],legs:[leg(),leg()]};
run(s,.5,{pop:true});run(s,.25,{flick:'left'});animate(s,rig);
assert(rig.legs[0].lower.rotation.z<0);
console.log('PASS 3 park profiles, 11 tricks at 30/60/120Hz, rail transfer, leg IK and rig transforms');
