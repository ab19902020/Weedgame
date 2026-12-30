import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {WebSocket} from 'ws';
import {serve} from '../server.mjs';
import {setTimeout as delay} from 'node:timers/promises';
const src=readFileSync(new URL('../../game/www/app.js',import.meta.url),'utf8');
const code=src.slice(src.indexOf('var Link63=class'),src.indexOf('// a second G'));
const until=async f=>{for(let i=0;i<200;i++){if(f())return;await delay(15)}assert.fail('timed out: '+f)};
test('shipped client fills a private room, synchronises clocks, relays positions and resumes',async t=>{
 const s=await serve({port:0,max:9}), clients=[];
 t.after(async()=>{for(const x of clients)x.L.end(true);await s.close()});
 const health=()=>fetch('http://127.0.0.1:'+s.port+'/readyz');
 assert.equal((await (await health()).json()).roomSize,8);
 const ctx={WebSocket,URLSearchParams,performance,console,clearInterval,setInterval,setTimeout,clearTimeout,location:{search:'?net=ws://127.0.0.1:'+s.port}};
 vm.runInNewContext(code,ctx);
 for(let i=1;i<=9;i++){
  const b={msgs:[],hello:()=>({t:'hello',v:1,name:'Runner '+i,secret:i.toString(16).padStart(64,'0')}),onMsg(m){this.msgs.push(m);if(m.t==='world')this.room=m},onState(){},onBin(v){this.pos=v.getFloat32(2,true)}};
  clients.push(b);b.L=new ctx.Link63(b);b.L.go();await until(()=>b.L.best.length);
  b.L.say(i===1?{t:'create',pub:0}:{t:'join',room:clients[0].room.code});
  await until(()=>b.room||b.msgs.some(x=>x.k==='full'));
 }
 assert.equal((await health()).status,503);
 assert.equal(clients[7].room.who.length,8);assert.ok(!clients[8].room);
 const a=clients[0],b=clients[1],orig=b.room.you;
 const pos=Buffer.alloc(42);pos[0]=1;pos.writeFloatLE(14,1);a.L.bin(pos);await until(()=>b.pos===14);
 b.L.reply83=performance.now()-17000;b.L.ping();assert.equal(b.L.st,'wait');
 await until(()=>a.msgs.some(m=>m.t==='lag'));b.L.again83();
 await until(()=>b.msgs.filter(m=>m.t==='world').length===2);
 assert.equal(b.room.you,orig);assert.equal(b.room.code,a.room.code);
 b.L.end(true);await delay(25);assert.equal(b.L.st,'off');
});
test('a silent handshake cannot leave the Online menu hanging',()=>{
 const timers=[],ctx={URLSearchParams,performance,location:{search:'?net=ws://localhost'},WebSocket:class{readyState=1;close(){}send(){}},setTimeout:(f,ms)=>timers.push([f,ms]),clearTimeout(){},clearInterval(){}};
 vm.runInNewContext(code,ctx);
 const l=new ctx.Link63({hello:()=>({}),onState(){}});l.go();l.ws.onopen();timers.find(x=>x[1]===12000)[0]();assert.equal(l.st,'wait');assert.equal(l.ws,null);l.end();
});
