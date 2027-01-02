const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const page=fs.readFileSync(process.argv[2],'utf-8').split('<script>')[1].split('</script>')[0];
const file=fs.openAsBlob(process.argv[3]);
async function test(crypto){
 const el={pick:{},result:{},bar:{},log:{},report:{}};
 vm.runInNewContext(page,{document:{getElementById:id=>el[id]},crypto});
 for(const [s,key] of [['unknown','No recognised'],['RTC failed: load','failed: load'],['native wgpu ready\nCounty loaded\nAudio unavailable -3\nRTC first frame pad -1','No controller'],['native wgpu ready\nCounty loaded\nRTC first frame pad 1','First frame reached']]){
  await el.log.onchange({target:{files:[new Blob([s])]}});
  assert(el.report.textContent.includes(key));
 }
 const f=await file;
 for(const [x,word] of [[new Blob(['x']),'size differs'],[new Blob(['x',f.slice(1)]),'Mismatch'],[f,crypto?'blocks match':'CRC checks passed']]){
  await el.pick.onchange({target:{files:[x]}});
  assert(el.result.textContent.includes(word),el.result.textContent);
 }
 console.log('Passed startup markers, error messages, wrong length, corruption and full read.',el.result.textContent)
}
test(globalThis.crypto).then(()=>test(undefined))
