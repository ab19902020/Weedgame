window.STF=null;const g=GC;if(g.fight28?.leave)try{g.fight28.leave()}catch(e){console.error(e)}
window.WK=g.fight28=new Works58(g,window.WMODE||"story");const f0=WK.frame.bind(WK);WK.frame=()=>{};for(let i=0;i<1500&&!WK.ready&&!WK.closed;i++)await new Promise(r=>setTimeout(r,100));
window.F8=f0;window.INP={};WK.in.read=()=>{const t=INP.tap||{};const o={mx:0,mz:0,run:false,lx:0,ly:0,fire:false,aim:false,use:false,...INP,tap:t};INP.tap={};INP.lx=INP.ly=0;return o};
// go on by n steps of 1/30 s without drawing, then one picture
const dr=WK.S.draw.bind(WK.S);window.STEP=(n,inp)=>{if(inp)INP=inp;WK.S.draw=()=>{};for(let i=0;i<n;i++)f0(1/30);WK.S.draw=dr;WK.S.scale=1;dr();return[WK.p.x,WK.p.z,WK.p.hp,WK.live.length,WK.stat.kills,WK.at8].map(x=>+(+x).toFixed(2))};
return [WK.ready,WK.closed]
