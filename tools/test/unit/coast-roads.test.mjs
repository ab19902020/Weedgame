import test from 'node:test';
import assert from 'node:assert/strict';
import {gradeProfile,CoastRoadIndex,dressCoastTile} from '../../../src/coastRoads.js';
test('road grade and fixed endpoints',()=>{const p=Array.from({length:31},(_,i)=>[i*4,24+Math.sin(i*.35)*2,0]);const q=gradeProfile(p,24,24,.14,8);assert.ok(q);assert.equal(q[0][1],24);assert.equal(q.at(-1)[1],24);for(let i=1;i<q.length;i++)assert.ok(Math.abs(q[i][1]-q[i-1][1])<=.561);assert.equal(gradeProfile(p,24,60,.14,8),null);});
test('shared road grading and clear corridor',()=>{const r=new CoastRoadIndex();r.add([[10,20,20],[30,21,20],[50,22,20]],6.4);assert.equal(r.grade(30,20,35),21);assert.equal(r.grade(30,45,35),35);assert.ok(r.clear(30,20,1));assert.equal(r.clear(30,40,1),false);});
test('road ribbons are visible collision surfaces',()=>{const r=new CoastRoadIndex();r.add([[10,20,20],[30,21,20],[50,22,20]],6.4);const p=[],n=[];for(let z=0;z<=256;z+=4)for(let x=0;x<=256;x+=4){p.push(x,21,z);n.push(0,1,0)}const d={key:'0_0',ox:0,oz:0,heights:new Float32Array(4225).fill(21),lc:new Uint8Array(16384),terrain:{position:new Float32Array(p),normal:new Float32Array(n)},trees:new Float32Array([20,21,20,100,100,21,100,100])};dressCoastTile(d,r);assert.ok(d.ground.count>0);assert.ok(d.ground.extra.includes(0));assert.ok(d.ground.extra.includes(1));assert.equal(d.trees.length,4);});

test('coastal turning head has level terrain and clear asphalt',()=>{const r=new CoastRoadIndex();r.addTurn([20,22,20],1,0,8);assert.equal(r.grade(20,20,25),22);assert.ok(r.clear(27,20,0));assert.equal(r.clear(40,20,0),false);});
