window.VO=[];const p9=LB.play9.bind(LB);LB.play9=(n,...a)=>{const r=p9(n,...a);VO.push((r?'bank ':'!!NO ')+n);return r};const v8=LB.voice8.bind(LB);LB.voice8=k=>{const o=LB.vo9;v8(k);if(LB.vo9!==o)VO.push('driver '+k)};
const sp=LB.snd.play.bind(LB.snd);LB.snd.play=(n,...a)=>{const r=sp(n,...a);(window.SN||=(window.SN={}))[n]=(SN[n]||0)+1;return r};HEARD.length=0;
for(let k=0;k<14;k++){await BOT(22,{});await new Promise(r=>setTimeout(r,2200))}
return JSON.stringify({round:LB.round,pts:LB.pts,kills:LB.stat?.kills,VO,HEARD,SN,E:LBE.slice(0,4),st:BST})
