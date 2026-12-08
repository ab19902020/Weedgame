import test from 'node:test';import assert from 'node:assert/strict';
import {coastSection} from '../../../src/coastProfile.js';
import {encodeDepth,decodeDepth,coastDepthAt} from '../../../src/coastDepth.js';
const P={sea:12,width:380,base:380,inland:62,rocky:0,fine:.5,crag:.5};
test('tide line and offshore shelf',()=>{assert.equal(coastSection({...P,shore:0}).y,12);assert.ok(coastSection({...P,shore:.01}).y-12<.06);assert.ok(coastSection({...P,shore:-100}).y<11);assert.ok(coastSection({...P,shore:-1000}).y<0);});
test('steep rock face and sandy cove',()=>{const r={...P,rocky:1};assert.ok(coastSection({...r,shore:50}).y>coastSection({...P,shore:50}).y+10);assert.ok(coastSection({...r,cove:1,shore:50}).y<coastSection({...r,shore:50}).y-8);});
test('depth encoding',()=>{for(let d=-2;d<=20;d+=.15)assert.ok(Math.abs(decodeDepth(encodeDepth(d))-d)<.045);});
test('actual terrain depth and inland mask',()=>{const tiles={tiles:new Map([['0_0',{data:{heights:new Float32Array(4225).fill(10)}}]])},island={seaY:12,hasLand:x=>x===1};assert.deepEqual(coastDepthAt(tiles,island,40,40),[2,0]);assert.deepEqual(coastDepthAt(tiles,island,300,40),[-2,255]);assert.deepEqual(coastDepthAt(tiles,island,1000,40),[20,0,1]);});   // (v1.6.1: flagged unknown, for the grid to shelve)
test('a named cove under tall cliffs keeps its shingle down at the sea, not on a terrace',()=>{const c={...P,rocky:1,cove:1,inland:72,width:470,base:450};for(const shore of [20,60,120,200]){const y=coastSection({...c,shore}).y,s=coastSection({...c,rocky:0,cove:0,shore}).y;assert.ok(y<s+1.5,`${shore} m up the beach: ${y.toFixed(1)} against the sand's ${s.toFixed(1)}`);}});
