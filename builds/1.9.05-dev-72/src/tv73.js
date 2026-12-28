// ---- sit down and play: the PlayStack 5 on the living room TV ----
function play73(T){const G=T.G;if(G.stack72)return true;let S9=null;
 const shut=()=>{const s=G.stack72;G.stack72=null;try{s?.bye()}catch(e){console.warn(e)}G.input?.pressed?.clear?.();G.input?.keys?.clear?.();G.input?.takeLook?.();T.panel&&(T.panel.style.visibility="")};
 try{S9=new Stack72({audio:{ctx:G.audio?.ctx},name:G.brothers?.me?.short||"Cal",base:"",time:()=>{const m=Math.floor((G.world?.s?.t||0)/60)%1440;return String(m/60|0).padStart(2,"0")+":"+String(m%60).padStart(2,"0")},
  web:n=>{shut();T.game(n)},leave:()=>{shut();T.seated&&T.menu()}});G.stack72=S9;T.panel&&(T.panel.style.visibility="hidden");S9.on();return true}
 catch(e){console.warn("PlayStack",e);shut();document.getElementById("stack72")?.remove();return false}}
