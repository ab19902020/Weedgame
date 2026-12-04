import test from 'node:test';
import assert from 'node:assert/strict';
import {MX_LENGTH,MX_ROWS,MX_SITE,mxPoint,mxNearest,mxJump,mxVenue,onMxPlot} from '../../../src/mxCourse.js';
test('closed Woodley circuit with six distinct grid slots',()=>{assert.ok(MX_LENGTH>180&&MX_LENGTH<400);const v=mxVenue();assert.equal(v.grid.length,6);assert.equal(new Set(v.grid.map(p=>p.slice(0,2).join(','))).size,6);assert.equal(v.checkpoints.at(-1),0);assert.ok(v.checkpoints.slice(0,-1).every((p,i,a)=>i===0||p>a[i-1]));});
test('track query and world clearance agree',()=>{for(const p of MX_ROWS){assert.ok(onMxPlot(p.x,p.z));assert.ok(mxNearest(p.x,p.z).d<.001);}assert.equal(onMxPlot(MX_SITE.x+1000,MX_SITE.z),false);const a=mxPoint(0),b=mxPoint(MX_LENGTH);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-6);});
test('smooth ramps with no discontinuity at the finish',()=>{assert.equal(mxJump(0),mxJump(MX_LENGTH));assert.ok(mxJump(12.5)>1);for(let s=0;s<MX_LENGTH;s+=.1){assert.ok(mxJump(s)>=0);assert.ok(Math.abs(mxJump(s+.1)-mxJump(s))<.09);}});
