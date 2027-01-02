// Extract the shipped four-wheel dynamics. Refuse incompatible app.js revisions.
const fs=require('node:fs'),path=require('node:path')
const source=fs.readFileSync(path.join(process.argv[2],'app.js'),'utf8')
const hash=require('crypto').createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0').update(source).digest('hex')
if(hash!=='c844895dcd5722bda162fedf7830bf64067ddc54')throw Error('Expected dev-87 app.js')
function part(a,b,at=0){
 const i=source.indexOf(a,at),j=source.indexOf(b,i+a.length)
 if(i<0||j<0)throw Error(a)
 return source.slice(i,j)
}
const base=source.indexOf('sqt=[0,0,0,0],OM=9.81')
const body=[
 'const Os={'+JSON.parse(fs.readFileSync(path.join(process.argv[2],'vehicles/carpack.json'))).cars.map(({name})=>{
   const start=source.indexOf(','+name+':{',source.indexOf('Os={evsaloon:'))
   const item=source.slice(start+1,source.indexOf('}',start)+1)
   if(start<0||!item.includes('pack:"'+name+'"'))throw Error(name)
   return item
 }).join(',')+'};const specs=Object.keys(Os);',
  'const '+part('kht=','function $w(')+';',
 part('function $w(o14,t=.05)','function Bht('),
 part('var Fj=1.6','function Nht('),
 'const '+part('Mht=(o14,t,e)=>','vht=').replace(/,$/,'')+';',
 'const '+part('u3=9.81,kqt=','/* ---- racing (dev-62)'),
 part('function Iqt(','var Gqt='),
 part('function far67(','const GP62='),
 part('function Rut(o14,t){',';',source.indexOf('function Rut(o14,t){'))+';throw Error("Off-road motorcycle input unsupported")}',
 part('function spin45(','function flight30('),
 part('function u$(','function tm('),
 'const '+part('FM=',',qA=[')+';',
 part('const CRD61=','// Loose bodies'),
 part('function cqt(','var hqt=',base),
 'var '+part('sqt=[0,0,0,0],OM=','function c3(',base),
 part('var GZ=1.13','update(t){',base),
 part('surface(t,e){','gather(t,e){',base),
 part('integrate(t,e,s,i,n){','collide(t,e,s,i,n){',base),
 part('finish(t,e,s,i){','};function cqt(',base),
 part('kick(t,e,s,i,n,a,r){','flush(t)',base),
 part('makeLoose(t){','surface(t,e){',base),
 fs.readFileSync(path.join(__dirname,'drive.js'),'utf8').replace('__RACE12__',()=>fs.readFileSync(path.join(__dirname,'race12.js'),'utf8'))
].join('\n')
const code='globalThis.drive10=(()=>{'+body+'\n})()'
if(require.main===module&&process.argv[3])fs.writeFileSync(process.argv[3],'static const char drivingSource[]=R"RTC10('+code+')RTC10";\n')
module.exports=code
