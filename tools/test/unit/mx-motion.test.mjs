import test from 'node:test';
import assert from 'node:assert/strict';
import {MX_STATES,mxControl,mxFlight,mxImpact,mxPoseState} from '../../../src/mxMotion.js';
test('12 unique poses; cars unaffected',()=>{assert.equal(new Set(MX_STATES).size,12);const c={throttle:-1};assert.equal(mxControl({model:'sedan'},c),c);});
test('dirt bike: no car handbrake (the rear brake instead); held on the brake it is walked backwards (v1.4.3)',()=>{const c=mxControl({model:'dirtbike'},{throttle:0,brake:0,handbrake:true});assert.equal(c.throttle,0);assert.equal(c.handbrake,false);assert.ok(c.brake>0);
  const r=mxControl({model:'dirtbike'},{throttle:-1,brake:0,handbrake:false});assert.equal(r.throttle,-1);
  const air=mxControl({model:'dirtbike',_mx:{air:true}},{throttle:-1,brake:0});assert.ok(air.throttle>=0,'not in the air');});
test('crest launches and gravity lands without tunnelling',()=>{const v={model:'dirtbike',x:0,z:0,y:0,sp:12};for(let i=0;i<8;i++){v.x+=.6;v.y=mxFlight(v,i*.15,.2,12,.05);}v.x+=.6;v.y=mxFlight(v,1.05,0,12,.05);assert.ok(v._mx.air);for(let i=0;i<100;i++){v.x+=.6;v.y=mxFlight(v,1.05,0,12,.05);assert.ok(v.y>=1.05);}assert.equal(v._mx.air,false);});
test('impact cooldown and recovery state',()=>{const v={model:'dirtbike',sp:10};assert.equal(mxImpact(v,3),false);assert.equal(mxImpact(v,8),true);assert.equal(mxPoseState(v),'crash');assert.equal(mxImpact(v,8),false);v._mx.crash=.8;assert.equal(mxPoseState(v),'recover');});
