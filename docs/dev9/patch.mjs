/**
 * Run the County / dev-8 to dev-9 candidate, Node 20+.
 * Run after restoring the dev-8 workspace and before repacking.
 * node docs/dev9/patch.mjs extracted/assets/www/app.js /tmp/county-candidate.mjs
 * Review the printed list of matched patches before promoting the candidate.
 * The input file is never modified. An existing output is never overwritten.
 * Run node --check on the output and rerun the dev-8 suites after staging.
 * Test in a separate workspace. Keep the signing key outside source control.
 * dev-8 uses a compiled game bundle with minifier-specific anchors.
 * This script has been checked against reconstructed excerpts, not a full APK.
 */
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

function figure9(f){
 const t=RM45.tops[f.top],p=RM45.trousers[f.trousers],s=RM45.trainers[f.trainers],h=RM45.hats[f.hat],g=RM45.gear[f.gear]
 const rgb=a=>a?'rgb('+a.join(',')+')':'#444'
 const gold=f.gear==='chain_gld',mask=/bally|shiest/.test(f.hat),wide=t.pat==='puffer'
 let svg='<svg viewBox="0 0 120 210" width="100%" height="178" role="img" aria-label="Full outfit" style="background:radial-gradient(ellipse at 50% 36%,#475668,#152031 78%)">'
 function shape(d,c,a=1){svg+='<path fill="'+c+'" opacity="'+a+'" d="'+d+'"/>'}
 function line(d,c,w=1,a=1){svg+='<path fill="none" stroke-linejoin="round" stroke="'+c+'" stroke-width="'+w+'" opacity="'+a+'" d="'+d+'"/>'}
 svg+='<ellipse cx="60" cy="197" rx="41" ry="5" fill="#050916" opacity=".6"/>'
 shape('M53 30h14v17H53zM24 104l8 1 1 12-5 4-5-7zM96 104l-8 1-1 12 5 4 5-7z','#bb8264')
 shape('M47 18Q47 4 60 5Q73 4 73 18L71 30 64 37H56L49 30Z',mask?'#191e27':'#d39a77')
 shape('M47 19Q43 3 60 3T73 19L69 14 53 13Z','#33281f')
 if(f.hat!=='none'){shape('M45 19Q44 2 60 2T75 19Z',h.col||'#18202c');line('M45 17H75', '#fff',2,.26);if(/cap/.test(f.hat))line('M53 18L80 20',h.col||'#111',4)}
 if(mask)shape('M50 19H70V24H50Z','#d39a77')
 line('M52 21h5m6 0h5','#30221b',1.8)
 for(let a of [1,-1]){
 svg+='<g transform="'+(a===1?'translate(0)':'translate(120) scale(-1 1)')+'">'
 shape('M36 99H61V123L53 179H31L32 147Z',rgb(p.c))
 line('M39 110L35 149 35 173M36 150l13 4M34 166l15 5','#fff',2,.13)
 if(p.pat==='cargo'){shape('M32 126H49V143H31Z','#000',.32);line('M32 130h17','#fff',1,.3)}
 shape('M32 177H52L53 193H16Q14 188 26 185Z',rgb(s.c))
 shape('M17 192H53V197H17Z',rgb(s.sole));line('M22 189L40 191 50 183',rgb(s.c2),3)
 line('M31 181l7 2m-10 0 7 2m-10 0 7 2','#fff',1,.74)
 shape('M45 42L29 49 20 105 35 109 47 69Z',rgb(t.pat==='varsity'||t.pat==='tech2'?t.c2:t.c))
 line('M31 52L23 102','#fff',2,.18)
 if(wide)for(let j=60;j<105;j+=11)line('M'+(38-j*.16)+' '+j+'l13 3','#000',2,.45)
 svg+='</g>'
 }
 shape(wide?'M49 39L29 48 33 107Q60 114 87 107L91 48 71 39Z':'M49 39L34 46 37 108H83L86 46 71 39Z',rgb(t.c))
 shape('M36 50L45 79 42 103 35 103Z M84 50L77 81 80 103 85 103Z','#000',.26)
 if(wide)for(let j=55;j<106;j+=12){line('M34 '+j+'q26 6 52 0','#000',2,.52);line('M34 '+(j+3)+'q26 6 52 0','#fff',1,.2)}
 if(t.pat==='hoodie'){line('M44 98L50 85H70L76 98','#ddd',1,.35);line('M55 46v17M65 46v14','#ddd',1.4)}
 else line('M60 47V107','#ddd',1.3,.63)
 line('M47 39L60 49 73 39',rgb(t.c2),5)
 if(f.gear.includes('chain'))line('M47 41Q60 86 73 41',gold?'#ffcf66':'#dde8f4',2.3)
 if(f.gear.includes('pouch')){line('M36 47L81 94','#080a10',6);shape('M44 66L74 72 71 94 41 88Z','#151923');line('M45 73l26 5','#b4beca',1.6)}
 if(f.gear.includes('watch')){line('M87 106l10-2','#bbb',6);svg+='<circle cx="92" cy="105" r="4" stroke="#eee" fill="#122030"/>'}
 return svg+'</svg>'
}
function watch9(gold){
 const group=new Gt,caseM=new ze({color:gold?0xdba64d:0xbac8d5,metalness:.79,roughness:.25}),dial=new ze({color:0x082238,roughness:.32}),ink=new ze({color:0xffefd3})
 function part(geo,mat,x,y,z,rot=0){const m=new at(geo,mat);m.position.set(x,y,z);m.rotation.z=rot;group.add(m);return m}
 const band=part(new Ds(.032,.006,6,24),caseM,0,0,0);band.rotation.y=Math.PI/2;band.scale.z=1.75
 part(new Xt(.021,.021,.008,32),caseM,0,0,.033).rotation.x=Math.PI/2
 part(new Xt(.018,.018,.002,28),dial,0,0,.038).rotation.x=Math.PI/2
 part(new St(.002,.014,.001),ink,.003,.005,.040,-.55)
 part(new St(.011,.002,.001),ink,-.005,.002,.0405,-.43)
 return group
}
function exit9(B,v){
 const angle=v.heading,rx=-Math.sin(angle),rz=Math.cos(angle)
 for(const side of [1,-1])for(const shift of [0,-.85,.8]){
 let x=v.x+rx*side*(v.def.W/2+.84)+Math.cos(angle)*shift,z=v.z+rz*side*(v.def.W/2+.84)+Math.sin(angle)*shift
 let y=B.G.tiles.ground(x,z,v.y+.5)
 if(!Number.isFinite(y)||Math.abs(y-v.y)>1.45)continue
 const [ax,az]=B.collideCircle(x,z,.48,y)
 if(Math.hypot(ax-x,az-z)>.04)continue
 return {x,z,y,heading:angle+side*Math.PI/2}
 }
 return null
}
function patch9(src,figure,watch,exit){
 let s=src,done=[]
 function change(id,pattern,repl){
 const re=typeof pattern==='string'?new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'):new RegExp(pattern.source,'g')
 const matches=Array.from(s.matchAll(re))
 if(!matches.length&&["stepping","exit","landing","wall clearance","wake","bow","home frames"].includes(id)){if(id==="landing"&&done.includes("exit"))throw Error("Missing exit placement");return}
 if(matches.length!==1)throw Error(id+' matched '+matches.length+' locations. Check dev-8 source before building.')
 s=s.replace(re,typeof repl==='string'?()=>repl:repl);done.push(id)
 }
 change('helpers','var RM45=',figure+'\n'+watch+'\n'+exit+'\nvar RM45=')
 change('reset','put(t){if(Object.hasOwn(my,t))try{localStorage.setItem("county.look40",t)}catch{}','put(t){if(!Object.hasOwn(my,t))return;this.saveFit({...this.fit,gear:"none",hat:"none"},t);')
 change('watch choices','  gear:{\n    none:', '  gear:{\n    watch_steel:{name:"Ocean dial",sub:"Brushed steel",col:"#b3cada"},watch_gold:{name:"Sunset dial",sub:"Champagne gold",col:"#dca657"},\n    none:')
 change('wrist mount','let hm=buildHat45(f.hat),gm=buildGear45(f.gear);',`let hm=buildHat45(f.hat),gm=null;
 t.wrist9=null
 if(f.gear.startsWith("watch_")){
 const hand=t.body?.getObjectByName?.("L_Hand")||t.body?.getObjectByName?.("LeftHand")
 if(hand){t.wrist9=hand;gm=watch9(f.gear==="watch_gold")}
 }else gm=buildGear45(f.gear);`)
 change('wrist motion','let sb=t._sp245||','let sb=t.wrist9||t._sp245||')
 change('cleanup','t.attachKey45=aKey;',`t.attachKey45=aKey;
 for(const old of [t.hat45,t.gear45])if(old){const mats=new Set;old.traverse(m=>{if(m.isMesh){m.geometry?.dispose();mats.add(m.material)}});for(let mat of mats)mat?.dispose?.()}`)
 change('chain','let loop2=new at(new Ds(1,.052,8,32),mCh);',`let loop2=new at(new Ds(1,.031,8,40),mCh);`)
 change('pendant','new Xt(.014,.014,.006,6)','new Xt(.014,.014,.004,24)')
 change('metal','roughness:.14,metalness:.97','roughness:.245,metalness:.79')
 change('quilting','let phase=(y%26)/26,arch=Math.sin(phase*Math.PI);','let phase=((y+4+Math.sin(x*.075)*2.1)%26)/26,arch=Math.sin(phase*Math.PI);')
 change('textile','let rc=top.c[0],gc=top.c[1],bc=top.c[2],spec=0;',`let rc=top.c[0],gc=top.c[1],bc=top.c[2],spec=0;
 const yarn=((x*19+y*31+(x^y)*7)%23)/23-.5;
 fold*=1+yarn*(top.pat==="puffer"?.035:.096);
 if(top.pat==="hoodie"||top.pat==="tech"||top.pat==="tech2")spec=2+Math.max(0,rawL-.8)*8;`)
 change('shoe panels','if(((x>>4)+(y>>4))%2===0&&rawL<.92)','if(rawL<.85||rawL<1.03&&Math.sin(.16*y+.65*Math.cos(.09*x))>.53)')
 change('sole','let isSole=zb<210;','let isSole=zb<210;if(isSole)fold=.91+.09*fold+(zb>201?-.15:0);else fold*=1+.05*Math.sin(.72*y+.13*x);')
 change('full looks',/<div style="height:68px;display:flex;[^`]*?\$\{iconSvg\("trainers",v.sw\[2\].*?<\/div>/,'${figure9(v)}')
 change('part preview',/const sw=`<div style="height:54px;display:grid;.*?<\/div>`;/,'const sw=figure9({...f,[tab]:k});')
 change('classic height',/height:112px;object-fit:contain;background:#374050/,'height:178px;object-fit:contain;background:radial-gradient(ellipse,#475668,#152031)')
 change('stepping',/this\.guard\(["']steps["'],\(\)=>\{(?=.{0,220}\.brothers\.speedNow)/,m=>m+`const g9=this.G;if(g9.flight?.active||g9.drone?.active||g9.parachute?.active||g9.parachute?.state||g9.boat?.cur||["plane","drop"].includes(g9.royale?.state)){this.stepT=.35;return}`)
 change('exit',/if\(Math\.abs\((\w+)\.sp\|\|0\)>\((\w+)\?11:2\)\)\{.{1,190}?Slow down to get out["']\);return\}/,(m,v,b)=>`const moving9=Math.abs(${v}.sp||0)>2,landing9=moving9?exit9(this,${v}):null;if(moving9&&!landing9){this.G.hud.toast("No clear landing beside the vehicle");return}`)
 if(done.includes('exit'))change('landing',/(\w+)\.vehicle=null;(?=.{0,220}Car_Engine_Turning_Off)/,(m,p)=>m+`if(landing9){Object.assign(${p},landing9);this.G.haptics?.rumble?.(.22,.42,135)}`)
 change('wall clearance',/this\.collideCircle\((\w+),(\w+),\.36,(\w+)\)/,(m,x,z,y)=>`this.collideCircle(${x},${z},.405,${y})`)
 change('rim edge','add(bev.mul(.24))','add(bev.mul(.32))')
 change('disc','H(.22,.23,.26).mul(z(.82).add(V(.5,Dt(s.mul(52))).mul(.18)))','H(.27,.28,.30).mul(z(.88).add(V(.5,Dt(s.mul(70))).mul(.12)))')
 change('wake',/1\.15\+(\w+)\*\.3,(\w+)\);(?=.{0,500}1\.3,)/,(m,a,w)=>`1.06+${a}*.35,${w}*(.86+.12*Math.cos(${a}*8)));`)
 change('bow',/1\+(\w+),\.6\*\1\)(?=.{0,115}needsUpdate)/,(m,k)=>`1.08+${k}*1.17,.73*${k})`)
 const door9=/function [\w$]+\(([\w$]+),[\w$]+,[\w$]+,[\w$]+,([\w$]+)=0\)\{(?=[^]{0,590}?if\(\1==="shop"\)\{(?:let|const) [\w$]+=2764081,[\w$]+=13883097)/
 const door=s.match(door9)
 if(door){
 change('door trim',door9,m=>m+'let trim9=Math.abs(Math.imul('+door[2]+'|0,2654435761)>>>12)%5;')
 change('shop frames',/2764081,([\w$]+)=13883097/,(_,metal)=>'[0x233142,0x343638,0x274a41,0x70342c,0x302938][trim9],'+metal+'=[0xc9cdd1,0x9f9787,0xcead72,0xddd5c3,0xbbbcc9][trim9]')
 change('home frames',/15855850,([\w$]+)=13225168,([\w$]+)=([\w$]+)%3===0/,(_,metal,fan,seed)=>'[0xf1f0ea,0xe2ded2,0xdddace,0xede9df,0xd0d1ce][trim9],'+metal+'=[0xc9ccd0,0xc29756,0x848589,0xb8aba0,0x997953][trim9],'+fan+'='+seed+'%3===0')
 }
 change('shop palette','floor:["marble",15328730],wall:["plaster",2238252]', 'floor:["marble",[15328730,0xe8e5dc,0xccc7bd,0xe4daca][style9]],wall:["plaster",[2238252,0x1b3937,0x493734,0x353949][style9]]')
 change('site identity','if(t.jewel){o14.site.doorX=ks(t.doorX', 'if(t.jewel){const style9=Array.from(String(t.id??t.name??"")).reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0)%4;o14.site.doorX=ks(t.doorX')
 change('shop trim','l=13808710;o14.room(a,"shop"','l=[0xd2b646,0xbb9469,0xbecada,0xdcaf88][style9];o14.room(a,"shop"')
 change('clerk uniform','top:e.jewel?1513758:$J(e.name,n)','top:e.jewel?[0x172535,0x273736,0x432838,0x252729][String(e.id).charCodeAt(String(e.id).length-1)%4]:$J(e.name,n)')
 change('witness reactions',/h&&\(f.heading=Math.atan2\(s.z-f.z,s.x-f.x\)\);(?=if\(f.manager)/,`if(h){let delta9=Math.atan2(s.z-f.z,s.x-f.x)-(f.heading||0);f.heading=(f.heading||0)+Math.atan2(Math.sin(delta9),Math.cos(delta9))*(1-Math.exp(-t*6))}`)
 return {s,done}
}
function tests9(s){
 const part=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error(a);return s.slice(i,j)}
 const code=part('var my={','var hS=')+part('var JH=class{','  put(t){')+part('  put(t){','\n};')+'\n};class Phone9{'+part('s_wardrobe40(){','s_homes(){')+'}\nreturn {RM45,JH,Phone9,exit9,my}'
 const {RM45,JH,Phone9,exit9,my}=Function('localStorage',code)({setItem(){},getItem(){}})
 const G={brothers:{me:{}}},O=G.outfits=new JH(G),P=new Phone9;P.G=G
 function ok(x,k){if(!x)throw Error(k)}
 let count=0
 for(const key in RM45.presets){
 O.applyPreset(key)
 for(const [tab,items] of Object.entries({top:RM45.tops,trousers:RM45.trousers,trainers:RM45.trainers,hat:RM45.hats,gear:RM45.gear,presets:RM45.presets})){
 P.wTab45=tab;let html=P.s_wardrobe40()
 ok(!html.includes('NaN')&&html.split('aria-label="Full outfit"').length-1===Object.keys(items).length,tab);count+=Object.keys(items).length
 }
 for(const k in my){O.setPart('gear','chain_gld');O.setPart('hat','bally_blk');O.put(k);ok(O.wear===k&&O.fit.gear==='none'&&O.fit.hat==='none',k)}
 }
 const B={G:{tiles:{ground:()=>0}},collideCircle:(x,z)=>[x,z>0?0:z]},v={x:0,y:0,z:0,heading:0,def:{W:2}}
 ok(exit9(B,v).z<0,'opposite door');B.G.tiles.ground=()=>-15;ok(!exit9(B,v),'unsafe drop')
 return count
}

export function candidate9(input){
 const {s,done}=patch9(input,figure9.toString(),watch9.toString(),exit9.toString())
 const checks=tests9(s)
 const missing=['stepping','exit','landing','wall clearance','wake','bow','shop frames','home frames'].filter(k=>!done.includes(k))
 return {s,done,missing,checks}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [input,output]=process.argv.slice(2)
 if(!input||!output)throw Error('Pass the dev-8 app.js path and a new candidate file path')
 const {s,done,missing,checks}=candidate9(readFileSync(input,'utf8'))
 console.log({done,missing,checks})
 const parser=spawnSync(process.execPath,['--input-type=module','--check'],{input:s,encoding:'utf8',maxBuffer:32*1024*1024})
 if(parser.status!==0)throw Error(parser.error?.message||parser.stderr.slice(-700))
 writeFileSync(output,s,{flag:'wx'})
 if(missing.length){console.error('Incomplete candidate. Review missing matches before building.');process.exitCode=2}
}
