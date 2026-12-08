import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import {Ladders} from '../../../src/ladders.js';
import {Parkour} from '../../../src/parkour.js';
import {Tiles} from '../../../src/tiles.js';
import {planTownInfill} from '../../../src/streetDressing.js';

test('gravity waits for streamed support and resumes over a real drop',()=>{
  const pk=new Parkour({}),me={y:12};
  pk.air=true; pk.vy=-2; pk.peak=12;
  for(let i=0;i<100;i++)pk.vertical(me,null,1/60);
  assert.equal(me.y,12);
  assert.equal(pk.vy,-2);
  pk.vertical(me,0,1/60);
  assert.ok(me.y<12);
});

test('pavement from an adjoining tile supports feet over a bare tile',()=>{
  const here={ix:1,iz:0,lod:0,data:{ox:256,oz:0}};
  const next={ix:0,iz:0,lod:0,data:{ox:0,oz:0,ground:{
    position:new Float32Array([250,5,0,265,5,0,265,5,10]),
    extra:new Float32Array([1,1,1])}}};
  const world={tileAt:()=>here,terrain:()=>0,landcover:()=>0,net:{decks:()=>[]},
    byNum:new Map([[100003,here],[0,next]])};
  assert.equal(Tiles.prototype.ground.call(world,260,2,5.3),5);
});

test('paired infill roofs share a storey count and a runnable alley gap',()=>{
  const lc=new Uint8Array(128*128).fill(17);
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    if(i%32===0)lc[j*128+i]=3;
    else if(j%32===0)lc[j*128+i]=1;
  }
  let pairs=0;
  for(let i=0;i<100;i++){
    const {buildings}=planTownInfill(lc,i*256,0);
    for(let j=0;j<buildings.length;j++)if(buildings[j].alley){
      const a=buildings[j],b=buildings[j+1];
      assert.ok(b.paired);assert.equal(a.lv,b.lv);
      assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-(a.w+b.w)/2-1.8)<0.001);pairs++;
    }
  }
  assert.ok(pairs>0);
});

test('running jump lands on the opposite shop and walking off lands on the alley',()=>{
  const me={x:0,z:0,y:7,heading:0},actor={},speed=5.4,dt=1/60;
  const G={brothers:{me,vel:{x:speed,z:0},active:0,actor:[actor]},traffic:{list:[]},tiles:{
    buildingsNear(x,z,r,visit){
      for(const [a,b] of [[-7,0],[1.8,7]])visit([a,-3,b,-3,b,3,a,3],0,4,7,0);
    }, ground:()=>0
  }};
  const pk=new Parkour(G);
  assert.equal(pk.jump(),true);
  let frames=0;
  do {
    me.x+=speed*dt;
    pk.vertical(me,pk.floor(me.x,0,me.y),dt);
  } while(pk.air && ++frames<100);
  assert.ok(me.x>1.8 && me.x<7);
  assert.equal(me.y,7);
  me.x=8;
  for(let i=0;i<100;i++)pk.vertical(me,pk.floor(me.x,0,me.y),dt);
  assert.equal(me.y,0);
});

test('ladder faces point outwards and streamed replacements release the old ladder',()=>{
  const scene=new THREE.Scene(), tiles={tiles:new Map(),listeners:[],
    insideBuilding:()=>null,ground:()=>12};
  const ladders=new Ladders({scene,tiles});
  for(const P of [[0,0,8,0,8,6,0,6],[0,0,0,6,8,6,8,0]]){
    const tile={key:'0_0',lod:0,col:{P,col:[0,4,19,12],meta:[6,3,0,0,0,0,6,0,7]}};
    ladders.onLoad(tile);
    assert.equal(ladders.count,1);
    const geo=scene.children[0].geometry, tri=geo.index.array;
    const pt=i=>new THREE.Vector3().fromBufferAttribute(geo.attributes.position,i);
    for(let i=0;i<tri.length;i+=3){
      const a=pt(tri[i]),b=pt(tri[i+1]),c=pt(tri[i+2]);
      const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,tri[i]);
      assert.ok(b.sub(a).cross(c.sub(a)).dot(normal)>0);
    }
    ladders.onLoad({key:tile.key,lod:1});
    assert.equal(scene.children.length,0);assert.equal(ladders.count,0);
  }
});
