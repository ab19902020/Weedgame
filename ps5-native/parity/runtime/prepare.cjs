const fs=require('fs')
const source=fs.readFileSync((process.env.RTC_WWW||'../assets/www')+'/app.js','utf8')
const end='fixNet75(d);'
const cache=fs.existsSync('cache/network.json')
let src=source.replace('let T=new HT({antialias:E','let T=new CountyRenderer({antialias:E')
if(cache){
 const start=src.indexOf('let h=Lht(n);Hht(n);'),stop=src.indexOf(end,start)
 if(start<0||stop<0)throw Error('network code mismatch')
 src=src.slice(0,start)+'let u=cityIslands56(s,c),d=restoreNet(u,nD,Yw,jw);'+src.slice(stop+end.length)
 src=src.replace('mD("world/network.bin")','null')
}else src=src.replace(end,end+'cacheNet(d,u);')
for(const [marker,table] of [
 ['this.group.add(M0(m));return this.near','this.D'],
 ['this.C.group.add(M0(m));return m','this.C.D']
]){
 if(src.split(marker).length!==2)throw Error('dev-87 pose binding mismatch')
 src=src.replace(marker,'m.poseTable87='+table+';'+marker)
}
fs.writeFileSync('_app.mjs',src)
