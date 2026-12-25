// a real round: let them walk in (no drawing until two are close), then photograph what the player sees; nobody is shot
window.ZDONE=0;const S=LB.S,d=S.draw,Z=LB.Z;Z.clear();S.draw=()=>{};let t=0;const p=LB.p;let q=null;const near=()=>LB.live.filter(z=>z.st!=='dig'&&z.hp>0).sort((a,b)=>a.pd-b.pd);
while(t<60){for(let i=0;i<5;i++)F8(1/30);t+=1/6;p.hp=100;const L=near();if(L.length>1&&L[0].pd<4.5&&L[1].pd<8){q=L[0];break}}
S.draw=d;const n0=WG.length;for(let i=0;i<3;i++){const L=near();if(L[0])FACE(L[0]);window.SHOT=1;F8(1/60);window.SHOT=0;await DEV.queue.onSubmittedWorkDone();await new Promise(r=>setTimeout(r,80))}
window.ZDONE=1;return window.ZR=JSON.stringify(['round '+LB.round,'walked '+t.toFixed(1)+' s',near().slice(0,6).map(z=>[z.kind,z.st,+z.pd.toFixed(1)]),'late '+(WG.length-n0),PIPE,GERR.length,LBE.length,GC.quality,Z.stats])
