{
for(const fn of [Udt,Vdt,Odt,Wdt,qdt]){
 try{
 const m=fn()
 console.log(fn.name,m.type,!!m.colorNode)
 }catch(e){console.log(fn.name,e.stack.slice(0,440));process.exitCode=1}
}
if(process.exitCode)throw Error("material")
}
