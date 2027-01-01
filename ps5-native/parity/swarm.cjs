// Build the standalone dev-87 Swarm controller directly from the original release.
const fs=require('fs'),path=require('path')
module.exports=function extract(app){
 const slice=(a,b)=>{
  const i=app.indexOf(a),j=app.indexOf(b,i+a.length)
  if(i<0||j<0)throw Error("missing dev-87 markers "+a+" / "+b)
  return app.slice(i,j)
 }
 const functions=['variant29','infected64','strain68','pace68','stride68','tumble65','stagger64','alarm29','intercept74','spot28','iOt']
 const code=functions.map(name=>{
  const i=app.indexOf('function '+name+'(')
  if(i<0)throw Error('missing '+name)
  let j=app.indexOf('{',i),level=1
  while(level&&++j<app.length)level+=Number(app[j]==='{')-Number(app[j]==='}')
  if(level)throw Error('invalid '+name)
  return app.slice(i,j+1)
 })
 code.push(slice('const swarmWeapons35=[','\nclass '+app.split('class Swarm35{')[1].split('\nclass ')[1].split('{')[0]+'{'))
 code.push('class CountySwarmRun {',slice('  spawn(t,isBoss=false){','  update(t){'),
  'advance(t,s,aliveCount){const cap=iOt(this.G,this.bus27.wave,true);',
  slice('    const canSpawn=this.swarm35','\n  }'),' }}')
 code.push(fs.readFileSync(path.join(__dirname,'swarm.js'),'utf8'))
 const src=code.join('\n')
 new Function(src)
 return src
}
