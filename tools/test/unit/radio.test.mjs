import test from 'node:test';import assert from 'node:assert/strict';import {STATIONS,nextTrack,stationFromStick,slotAngle,gainFor,TARGET_LUFS,TALK_LUFS} from '../../../src/radio.js';
test('music stations including Trap Daily, the talk stations and off (the news is between songs)',()=>{const by=id=>STATIONS.find(s=>s.id===id);assert.equal(by('music').tracks.length,25);assert.equal(by('trap').tracks.length,11);assert.ok(by('remix').tracks.length>=4&&by('terrace').tracks.length>=4);assert.equal(by('podcast').tracks.length,1);assert.equal(by('history').tracks.length,4,'Talking History: four episodes');assert.equal(by('news'),undefined);assert.equal(by('off').tracks.length,0);assert.equal(new Set(STATIONS.flatMap(s=>s.tracks.map(t=>t[1]))).size,36);assert.equal(by('blc').tracks.length,5,'BLC Berkshire: five episodes');assert.equal(by('shart').dj,'shart_dj');});
test('every track is in www/radio, with a sensible gain',async()=>{const fs=await import('node:fs');for(const s of STATIONS)for(const [title,file,gain] of s.tracks){assert.ok(fs.existsSync(new URL('../../../www/radio/'+file,import.meta.url)),file);assert.ok(gain>0.3&&gain<1.8,title);}});
test('playlist wraps',()=>{assert.equal(nextTrack(14,15),0);assert.equal(nextTrack(0,15,-1),14);});
test('wheel directions: the stick points at the slot it is nearest',()=>{assert.equal(stationFromStick(0,-1),STATIONS[0].id,'up: the first');assert.equal(stationFromStick(.1,.1),null,'resting: none');
  for(let i=0;i<STATIONS.length;i++){const a=slotAngle(i);assert.equal(stationFromStick(Math.cos(a)*.9,Math.sin(a)*.9),STATIONS[i].id);}});
test('every song is levelled to -14 LUFS from its measured loudness, talk to -16',()=>{for(const s of STATIONS)for(const [title,,gain,lufs] of s.tracks){const out=lufs+20*Math.log10(gain);assert.ok(Math.abs(out-(s.kind==='PODCAST'?TALK_LUFS:TARGET_LUFS))<0.05,title+' '+out.toFixed(2));}
  assert.equal(gainFor(-10.7),0.684);assert.ok(gainFor(-16.6)>1.3,'a quiet song is boosted (past what the media element alone could do)');});import {shuffleOrder,advanceLive,duckFor,SONG_GUESS} from '../../../src/radio.js';
test('the music plays in a shuffled order, every song once a round',()=>{let k=1;const r=()=>((k=k*16807%2147483647)/2147483647);const o=shuffleOrder(15,r);assert.deepEqual([...o].sort((a,b)=>a-b),[...Array(15).keys()]);assert.notDeepEqual(o,[...Array(15).keys()]);});
test('a live station plays on while you are away',()=>{const d=i=>[100,200,300][i];
  assert.deepEqual(advanceLive({index:0,time:50},30,3,d),{index:0,time:80});
  assert.deepEqual(advanceLive({index:0,time:50},100,3,d),{index:1,time:50});
  assert.deepEqual(advanceLive({index:2,time:0},350,3,d),{index:0,time:50},'wraps round the playlist');
  assert.equal(advanceLive({index:0,time:0},SONG_GUESS+5,3,()=>0).index,1,'unknown lengths count as a typical song');});
test('the radio ducks under story lines, calls and cutscenes',()=>{assert.equal(duckFor({}),1);assert.equal(duckFor({story:{vo:{cur:null}}}),1);
  assert.ok(duckFor({story:{vo:{cur:{id:'x'}}}})<0.5);assert.ok(duckFor({story:{vo:{},callState:{ended:false}}})<0.5);assert.equal(duckFor({story:{vo:{},callState:{ended:true}}}),1);assert.ok(duckFor({story:{vo:{},scene:'lastOrders'}})<0.5);});
// v0.93: the files themselves are mastered (tools/audio/master_music.py), so no track needs more than a fraction of a dB at run time
test('every track is mastered to the same loudness: songs -14, talk -16 LUFS, within 1 LU',()=>{for(const s of STATIONS)for(const [title,,gain,lufs] of s.tracks){assert.ok(Math.abs(lufs-(s.kind==='PODCAST'?TALK_LUFS:TARGET_LUFS))<=1,title+' '+lufs);assert.ok(Math.abs(20*Math.log10(gain))<=1,title+' gain '+gain);}});
// v0.93: a home's radio is off when you walk in; a car's picks up where it was
import { startStation } from '../../../src/radio.js';
test('the radio at home starts off; in a car it picks up the last station',()=>{const d=new Map([['home:h1','music'],['car:c1','trap']]);assert.equal(startStation('home:h1',d,'music'),'off');assert.equal(startStation('home:h2',new Map(),'trap'),'off');assert.equal(startStation('car:c1',d,'music'),'trap');assert.equal(startStation('car:c2',d,'trap'),'trap');});
// v0.95: a new game starts on songs not heard lately
import { freshOrder } from '../../../src/radio.js';
test('a new session puts the recently heard songs at the back of the shuffle, oldest first',()=>{const files=['a','b','c','d','e','f'];let k=3;const r=()=>((k=k*16807%2147483647)/2147483647);
  for(let n=0;n<20;n++){const o=freshOrder(files,['e','b'],r).map(i=>files[i]);assert.deepEqual([...o].sort(),[...files].sort());assert.deepEqual(o.slice(-2),['e','b']);}
  const seen=new Set();for(let n=0;n<30;n++)seen.add(freshOrder(files,[],r)[0]);assert.ok(seen.size>=4,'different first songs: '+seen.size);});
