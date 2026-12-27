// shop counter, sliders, typing, set-up of an unknown pad
const R={},g=GC,me=g.brothers.me,pd=__ev('pad89');PX.make();await PX.wait(100);
let n=0;g.interiors.bankJobs.counter.show({title:"Test shop",sub:"",near:()=>true,stats:()=>["On you £5"],rows:()=>[1,2,3,4].map(i=>({label:"Row "+i,sub:"",price:i,act:()=>{n=i;return""}}))});
await PX.wait(60);await PX.press(13,50);await PX.press(0,50);R.row=n;R.f=document.activeElement?.textContent?.slice(0,20);await PX.press(1,60);await PX.wait(80);R.counterShut=!document.getElementById("counterPanel");
// a slider in the settings
g.hud.menu.open();await PX.wait(60);[...g.hud.menu.el.querySelectorAll("button")].find(b=>b.dataset.go==="settings").click();await PX.wait(60);const s=g.hud.menu.el.querySelector("input[type=range]");
for(let e=s;e&&e!==g.hud.menu.el;e=e.parentElement)if(e.hidden)R.hid=e.className;R.vis=!!s.offsetWidth;if(!s.offsetWidth){[...g.hud.menu.el.querySelectorAll(".preferences button")].find(b=>/controls/i.test(b.textContent))?.click();await PX.wait(60);R.vis2=!!s.offsetWidth}
const v0=s.value;g.controller.focus(s);await PX.press(15,50);await PX.wait(40);R.slider=[v0,s.value];await PX.press(14,50);
const q=[...g.hud.menu.el.querySelectorAll("button")].find(b=>/buttons, names/.test(b.textContent));R.btn=!!q?.offsetWidth;g.controller.focus(q);await PX.press(0,50);await PX.wait(80);R.page=!!document.getElementById("set89");await PX.press(1,50);await PX.wait(60);R.pageShut=!document.getElementById("set89");R.menuStill=!g.hud.menu.el.hidden;g.hud.menu.close();
// typing
const i=document.createElement("input");i.maxLength=5;i.style="position:fixed;left:40%;top:40%;z-index:99";const b=document.createElement("div");b.dataset.pad="menu";b.append(i);document.body.append(b);await PX.wait(60);let ev=0;i.addEventListener("input",()=>ev++);
g.controller.focus(i);await PX.press(0,50);await PX.wait(60);R.kb=!!document.getElementById("kb89");R.k0=document.activeElement?.dataset?.c;await PX.press(0,50);await PX.press(15,50);await PX.press(0,50);await PX.wait(40);R.typed=i.value;R.ev=ev;await PX.press(1,50);await PX.wait(60);R.kbShut=!document.getElementById("kb89");R.back=document.activeElement===i;b.remove();
return R;
