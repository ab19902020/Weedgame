// The road atlas reaches every island. Its limits used to be the edges of the first one, so nothing further north could be shown or tapped.
const ISLES61=G=>{const c=G.manifest?.cities||[],n={london:"London",manchester:"Manchester",liverpool:"Liverpool",bristol:"Bristol"};return[["Reading",-9800,-5800,11800,5400],...["london","manchester","liverpool","bristol"].map(k=>c.find(x=>x.key===k)).filter(Boolean).map(x=>[n[x.key],...x.bounds])]};
function limits61(G){if(BI.ok||!G.manifest?.cities)return;BI.ok=1;for(const c of G.manifest.cities){const m=c.map,b=c.bounds;BI.x0=Math.min(BI.x0,b[0]-900,m.x0);BI.z0=Math.min(BI.z0,b[1]-900,m.z0);BI.x1=Math.max(BI.x1,b[2]+900);BI.z1=Math.max(BI.z1,b[3]+900)}}
const fit61=(u,x0,z0,x1,z1)=>u.glide((x0+x1)/2,(z0+z1)/2+8/Math.min((innerWidth-60)/(x1-x0),(innerHeight-150)/(z1-z0)),Math.max(N9,Math.min(1,(innerWidth-60)/(x1-x0),(innerHeight-150)/(z1-z0))));
// the Islands button: a short row of places to jump to
function isles61(H,on){let e=H.isle61;const u=H.atlasUI,b=H.el("mIsland");
 if(!e){e=H.isle61=document.createElement("div");e.className="isles61 atlasPlaces";e.hidden=true;const s=document.createElement("style");s.textContent="#map .isles61{top:calc(max(10px,env(safe-area-inset-top)) + 54px);right:10px;left:auto;max-width:calc(100vw - 20px);flex-wrap:wrap;justify-content:flex-end}#map .isles61[hidden]{display:none}@media(max-width:700px){#map .isles61{top:122px;left:10px;right:auto;justify-content:flex-start}}";document.head.append(s);H.el("map").append(e);
  for(const ev of["pointerdown","pointerup","click"])e.addEventListener(ev,x=>x.stopPropagation());
  const L=ISLES61(H.G),all=[1/0,1/0,-1/0,-1/0];for(const l of L){all[0]=Math.min(all[0],l[1]);all[1]=Math.min(all[1],l[2]);all[2]=Math.max(all[2],l[3]);all[3]=Math.max(all[3],l[4])}
  for(const l of[["All",...all],...L]){const x=document.createElement("button");x.textContent=l[0];x.onclick=()=>{limits61(H.G);fit61(u,l[1],l[2],l[3],l[4]);isles61(H,false)};e.append(x)}}
 on??=e.hidden;e.hidden=!on;b.setAttribute("aria-pressed",String(!!on));H.drawMap(true)}
// far out, the islands go by their own names
const names61=G=>names61.l||=G.manifest?.cities?ISLES61(G).map(l=>({name:l[0],x:(l[1]+l[3])/2,z:(l[2]+l[4])/2,rank:5,far:1})):[];
