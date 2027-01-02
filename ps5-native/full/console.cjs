// The game as a console title: always played with a controller, nothing on the screen to touch, and the developer menu reached from the menus.
// The buttons for thumbs stay in the page, hidden, because the game's "All buttons" list (hold Share) is made from them.
module.exports=src=>{
 const put=(from,to)=>{if(src.split(from).length!==2)throw Error('dev-87 console mismatch: '+from.slice(0,70));src=src.replace(from,()=>to)}
 // Controller layout and controller wording from the first frame, and also while the controller sleeps
 put('let t=!!this.G.padActive&&(this.G.padInputT||0)>=this.lastTouch;','let t=true;')
 put('e.padActive=!!a;','e.padActive=true;')
 put('this.how=matchMedia?.("(pointer: coarse)").matches?"touch":"keys"','this.how="pad"')
 // Settings that only mean something on a touch screen
 put('of Object.entries(Vmt)){','of Object.entries(Vmt)){if(M==="steering"||M==="buttons")continue;')
 put('for(let[M,v,E,T,k,S]of spt){','for(let[M,v,E,T,k,S]of spt){if(M==="look")continue;')
 put(' Touch: the on-screen buttons.</p>','</p>')
 // Developer: a page of its own in the settings, an entry in the pause menu, and one in the list on hold Share
 put('<button data-go="settings">Settings</button>','<button data-go="settings">Settings</button>\'+(mode63()==="dev"?\'<button data-go="dev14">Developer menu</button>\':\'\')+\'')
 put('if(v==="settings"||v==="controls"){w(v);return}','if(v==="settings"||v==="controls"){w(v);return}if(v==="dev14"){this.close();t.toggleDev(true);return}')
 put('h.textContent="Game";p.className="prefNote";',`h.textContent="Developer mode";p.className="prefNote";for(const e of [h,p,b])e.dataset.rg="dev14";
  const open=document.createElement("button"),note=document.createElement("p");open.dataset.rg=note.dataset.rg="dev14";note.className="prefNote";open.textContent="Open the developer menu";
  note.textContent="Cars, weapons, money, weather, time, places, missions and graphics tests. L1 and R1 change the page, ○ closes it.";open.onclick=()=>{menu.close();menu.hud.toggleDev(true)};`)
 put('b.onclick=()=>go63(G,o,!peek63(o));c.append(h,p,b)}','b.onclick=()=>go63(G,o,!peek63(o));c.append(h);if(m==="dev")c.append(open,note);c.append(p,b)}')
 put("const groups=['Display','Driving','Controls','Audio','Saves'];","const groups=['Display','Driving','Controls','Audio','Saves','Developer'];")
 put('let slot=key?(/^vol/.test(key)?3:','let slot=key?(key==="dev14"?5:/^vol/.test(key)?3:')
 put("(e.key==='ArrowRight'?1:4))%5;","(e.key==='ArrowRight'?1:5))%6;")
 put('["Next camera",()=>this.cam(G,G.controller,[])]);','["Next camera",()=>this.cam(G,G.controller,[])]);if(mode63()==="dev")X.push(["Developer menu",()=>H.toggleDev(true)]);')
 // L1 and R1 change the page in every panel with pages, as they already did in the developer menu
 put('e===r.el("dev")&&(i(fm)||i(Zb))&&r.devMenu.step(i(fm)?-1:1);','e===r.el("dev")&&(i(fm)||i(Zb))&&r.devMenu.step(i(fm)?-1:1);if(e!==r.el("dev")&&(i(fm)||i(Zb))){const bar=[...e.querySelectorAll(".rgTabs,[role=tablist]")].find(b=>b.offsetWidth),all=bar?[...bar.querySelectorAll("button")].filter(b=>b.offsetWidth):[];if(all.length>1){const at=all.findIndex(b=>b.getAttribute("aria-pressed")==="true"||b.getAttribute("aria-selected")==="true"||b.classList.contains("on")),to=all[(at+(i(fm)?-1:1)+all.length)%all.length];to.click();this.focus(to);a.haptics?.tick()}}')
 // Words about phones and browsers in the developer menu. The console always draws through its own WebGL2, so there is no renderer to choose
 put('u("Renderer",[d(()=>t.backend==="WebGPU"?"WebGPU \\u2713 \\xB7 use WebGL2":"WebGL2 \\u2713 \\xB7 try WebGPU",()=>t.backend==="WebGPU"?t.useWebGL():t.retryWebGPU(),"quick-backend","webgpu webgl renderer")]),','')
 put(',d(t.backend==="WebGPU"?"Use WebGL2":"Retry WebGPU",()=>t.backend==="WebGPU"?t.useWebGL():t.retryWebGPU(),"backend","webgpu webgl")]',']')
 put(',...t.backend!=="WebGPU"&&W2t()?["WebGPU fell back: "+W2t()]:[]]',']')
 put('"Tap a vehicle to"','"Choose a vehicle to"')
 put('Lab \\xB7 compare on this phone','Lab \\xB7 compare on this console')
 put('Not run yet: tap below (about','Not run yet: press the button below (about')
 put('Tap to edit · photo or presets','Change your character')
 put('Use a photo of yourself or 19 presets','Start from one of 19 faces')
 return src}
