import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three/webgpu';
import { Gore } from '../../../src/gore.js';
import { Combat } from '../../../src/combat.js';

const point = new Vector3(0,1.65,0), direction = new Vector3(1,0,0);
const weapons = { pistol:{key:'pistol',damage:30}, shotgun:{key:'shotgun',pellets:8,damage:16}, sniper:{key:'sniper',damage:90} };
function effects() {
  const events = [];
  const gore = Object.assign(Object.create(Gore.prototype), {
    G:{tiles:{ground:()=>0}}, drop(){},
    hit(p,at,dir,o) { events.push(['burst',o]); }, wound(p,at,dir,o) { events.push(['mark',o]); }
  });
  return {gore,events};
}
test('small rounds leave small marks and a close shotgun head hit can upgrade a later pellet once', () => {
  const {gore,events}=effects(), ped={};
  const hit=(weapon,zone,distance,repeat=false)=>gore.bullet(ped,point,direction,{weapon,zone,distance,lethal:true},repeat);
  hit(weapons.pistol,'head',2);
  assert.ok(!ped.headLost);
  hit(weapons.shotgun,'torso',2);
  assert.ok(events[0][1].markScale < events[1][1].markScale);
  hit(weapons.shotgun,'head',2,true);
  assert.equal(ped.headLost,true);
  hit(weapons.shotgun,'head',2,true);
  assert.deepEqual(events.map(e=>e[0]),['burst','burst','burst','mark']);
  assert.equal(events.filter(e=>e[1].sever).length,1);
});
test('distant pellets and nonlethal hits preserve the head, a fatal sniper headshot removes it',()=>{
  const {gore}=effects(), ped={};
  for(const [weapon,lethal,distance] of [[weapons.shotgun,true,20],[weapons.sniper,false,20]])
    gore.bullet(ped,point,direction,{weapon,zone:'head',distance,lethal});
  assert.ok(!ped.headLost);
  gore.bullet(ped,point,direction,{weapon:weapons.sniper,zone:'head',distance:20,lethal:true});
  assert.equal(ped.headLost,true);
});
test('two separate pistol shots in the same tick each play an impact',()=>{
  const {gore,events}=effects(), ped={x:0,y:0,z:0,heading:0};
  const combat={G:{peds:{hurt(){}},gore,time:1}};
  const hit={kind:'ped',ped,p:point,t:4,head:false};
  for(let i=0;i<2;i++) Combat.prototype.impact.call(combat,hit,direction,weapons.pistol);
  assert.deepEqual(events.map(e=>e[0]),['burst','burst']);
});

test('the head volume scales with the NPC, follows a settled fall, and clears after destruction',()=>{
  const ped={x:0,y:0,z:0,look:{h:0.9}}, combat={G:{peds:{list:[ped]},traffic:{list:[]},tiles:{ground:()=>0,insideBuilding:()=>false}}};
  const shoot=(x,y,z,dx,dy,dz)=>Combat.prototype.trace.call(combat,new Vector3(x,y,z),new Vector3(dx,dy,dz),10,0);
  assert.equal(shoot(-2,1.65*0.9,0,1,0,0).head,true);
  assert.equal(shoot(-2,1.2*0.9,0,1,0,0).head,false);
  Object.assign(ped,{dead:true,fall:1,react:{t:2,dir:0,back:1}});
  assert.equal(shoot(1.65*0.9,0.15*0.9,-2,0,0,1).head,true);
  ped.headLost=true;
  assert.equal(shoot(1.65*0.9,0.15*0.9,-2,0,0,1).kind,'none');
});

test('blunt, blade and ground strikes emit bounded sprays at distinct contact heights',()=>{
  const testMove=move=>{
    const drops=[], wounds=[];
    const gore=Object.assign(Object.create(Gore.prototype),{G:{tiles:{ground:()=>0}},findWall:()=>null,
      drop(...args){drops.push(args)},wound(p,at,d,o){wounds.push({at,d,o})}});
    gore.melee({x:0,y:0,z:0},0,move);
    return {drops,w:wounds[0]};
  };
  const jab=testMove({name:'jab'}), heavy=testMove({name:'overhand',heavy:true});
  const left=testMove({name:'blade',side:-1}), right=testMove({name:'blade',side:1}), stamp=testMove({stamp:true});
  assert.ok(jab.drops.length<heavy.drops.length && heavy.drops.length<left.drops.length && left.drops.length<=25);
  assert.equal(jab.w.o.zone,'head');
  assert.ok(stamp.w.at.y < left.w.at.y && left.w.at.y < jab.w.at.y);
  assert.ok(left.w.d.z < 0 && right.w.d.z > 0);
});
