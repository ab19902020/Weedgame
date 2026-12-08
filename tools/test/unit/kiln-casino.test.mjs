import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CasinoSession,GAMES,total} from '../../../src/casinoGames.js';
const floor=JSON.parse(fs.readFileSync(new URL('../../../www/assets/casino/floor.json',import.meta.url)));
test('all 92 game seats connect to the entrance via clear pedestrian aisles',()=>{
  const clear=(x,z)=>Math.abs(x)<30.4&&Math.abs(z)<20.35&&!floor.obstacles.some(([a,b,w,h])=>Math.abs(x-a)<w+.29&&Math.abs(z-b)<h+.29);
  const open=[[0,18]],seen=new Set(['0,18']);
  for(let i=0;i<open.length;i++){const [x,z]=open[i];for(const [a,b] of [[x+.5,z],[x-.5,z],[x,z+.5],[x,z-.5]]){
    const key=[a,b].join(',');if(!seen.has(key)&&clear(a,b)){seen.add(key);open.push([a,b]);}
  }}
  assert.equal(floor.stations.length,92);
  assert.deepEqual(new Set(floor.stations.map(s=>s.kind)),new Set(Object.keys(GAMES)));
  for(const s of floor.stations){assert.ok(clear(s.x,s.z),JSON.stringify(s));assert.ok(open.some(([x,z])=>Math.hypot(x-s.x,z-s.z)<.5));}
});
test('every cabinet and table can settle, and an action cannot pay twice',()=>{
  for(const kind of Object.keys(GAMES)){
    const s=new CasinoSession(()=>.25);let r=s.start(kind,kind==='baccarat'?'Banker':'Red');
    if(!r.done){assert.equal(s.start(kind),null);if(kind==='draw')s.action(1);
      r=s.action(kind==='draw'?'Draw':kind==='poker'?'Play':'Stand');}
    assert.ok(r.done,kind);assert.equal(s.credits,500-r.stake+r.payout);
    assert.equal(s.action('Stand'),null);
  }
});
test('zero pays a straight-up bet and takes an even-money bet',()=>{
  const s=new CasinoSession(()=>0);assert.equal(s.start('roulette','Even').payout,0);
  assert.equal(s.start('roulette',0).payout,360);const balance=s.credits;
  assert.equal(s.start('roulette',37),null);assert.equal(balance,s.credits);
});
test('aces can be soft or hard and held draw cards stay in place',()=>{
  assert.equal(total([12,25,8]),12);
  const s=new CasinoSession(()=>.35),r=s.start('draw'),keep=r.player[2];
  s.action(2);assert.equal(s.action('Draw').player[2],keep);
});


test('each reel bank settles its advertised feature exactly once',()=>{
  for(const [kind,stops,payout,feature] of [
    ['prism',[0,.25,.9],10,'Rainbow scatter'],['corsair',[0,.25,0],50,'Wild compass'],
    ['lunar',[0,0,.3,0],100,'Orbit re-spin'],['orchard',[0,.25,.55],10,'Cherry return']]){
    let calls=0;
    const session=new CasinoSession(()=>calls++<51?0:stops.shift());
    const r=session.start(kind);assert.equal(r.feature,feature);assert.equal(r.payout,payout);
    assert.equal(session.credits,490+payout);assert.equal(stops.length,0);
  }
});

test('stakes scale every payout, and a stake the purse cannot cover is refused',()=>{
  const s=new CasinoSession(()=>0);assert.equal(s.start('roulette',0,25).payout,900);assert.equal(s.credits,500-25+900);
  assert.equal(s.start('roulette','Red',2000),null);assert.equal(s.start('roulette','Red',0),null);assert.equal(s.start('roulette','Red',2.5),null);
  const p=new CasinoSession(()=>.4),r=p.start('poker',undefined,50);assert.equal(r.ante,50);
  const done=p.action('Play');assert.ok(done.done);assert.equal(done.stake,100);assert.equal(p.credits,500-100+done.payout);
});

test('the hall is a compressed, light-baked Blender model with turning roulette wheels',()=>{
  const b=fs.readFileSync(new URL('../../../www/assets/casino/hall.glb',import.meta.url)),j=JSON.parse(b.slice(20,20+b.readUInt32LE(12)));
  assert.ok(j.extensionsUsed.includes('EXT_meshopt_compression'));
  const names=j.nodes.map(n=>n.name);for(const k of [0,1,2])assert.ok(names.includes('kiln_wheel_'+k),'wheel '+k);
  assert.ok(j.meshes.every(m=>m.primitives.every(p=>'COLOR_0' in p.attributes)),'every surface carries baked light');
  for(const m of ['carpet','marble','walnut','silk','brass','goldlight','roulette','blackjack','baccarat','poker'])assert.ok(j.materials.some(x=>x.name===m),m);
  assert.ok(floor.light>0);
  const src=fs.readFileSync(new URL('../../../src/casinoFloor.js',import.meta.url),'utf8');
  assert.match(src,/setMeshoptDecoder\(MeshoptDecoder\)/);assert.match(src,/pmrem\.fromScene/);assert.match(src,/UnrealBloomPass/);
});
