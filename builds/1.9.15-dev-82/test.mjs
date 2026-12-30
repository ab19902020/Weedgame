import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {SCALP} from '../../game/www/maker/src/hair/styles.js';
import {details82,sculpt82} from '../../game/www/maker/src/core/sculpt82.js';
import {consensus82} from '../../game/www/maker/src/photo/consensus82.js';
const read=n=>gunzipSync(fs.readFileSync(new URL('../../game/www/maker/pack/assets/human.'+n+'.gz',import.meta.url)));
const meta=JSON.parse(read('json')),b=read('bin'),template=new Float32Array(b.buffer,b.byteOffset,meta.nHead*3);
const face=Object.fromEntries(Object.keys(details82).map(k=>[k,0]));
const H={template,meta,nHead:meta.nHead,rest:template.slice(),sliders:{face}};
sculpt82(H);assert.deepEqual(H.rest,template);
for(const k in face){
 face[k]=1;H.rest.set(template);sculpt82(H);
 const motion=Math.max(...H.rest.map((x,i)=>Math.abs(x-template[i])));
 assert(motion>.0001&&motion<.006,k+' '+motion);face[k]=0;
}
const views=[10,10.2,9.8,10,80].map(x=>({p:new Float32Array([x,40]),s:new Float32Array([1])}));
const {q,sd}=consensus82(views,448);assert(Math.abs(q[0]-10)<.1&&sd[0]>0);
for(const [id,s] of Object.entries(SCALP))if(id.endsWith('82'))assert(s.len.every(n=>n>0&&n<1)&&s.K>=4&&s.adv>0);
assert.equal(Object.keys(SCALP).filter(k=>k.endsWith('82')).length,14);
console.log('PASS 15 local sculpt controls on real head, unchanged neutral mesh, five-view outlier suppression and 14 hairstyles');
