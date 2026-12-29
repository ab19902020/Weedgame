// Node simulation. Stub only the browser and world, run real race lifecycle and menu callbacks.
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/check.cjs','utf8');
const body=source.split('page.evaluate(()=>{')[1].split(' }));')[0];
const js=require('node:child_process').execFileSync('python3',[__dirname+'/fixture.py',process.argv[2]],{encoding:'utf8'});
let active;
class Element {
  constructor(){this.style={};this.nodes={};this.classList={toggle(){}}}
  querySelector(q){return this.nodes[q]??=new Element()}
  addEventListener(){}
  append(){}
  click(){this.onclick()}
  before(){}
  showModal(){active=this}
  close(){this.onclose()}
  remove(){if(active===this)active=null}
}
const storage=new Map();
const ctx={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  document:{body:new Element(),createElement:()=>new Element(),querySelector:q=>active.querySelector(q.split(' ')[1])},
  addEventListener(){},setInterval:()=>1,clearInterval(){}};
ctx.window=ctx;
console.log(vm.runInNewContext(js+'\n(()=>{'+body+'})()',ctx).replace('Chromium','Node simulation'));
