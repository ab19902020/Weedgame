AR.F=TR.F=[];const f=GC.fight28,p=f.p,D=f.S.D;f.go(2,true);await Z8.wait(30);p.max=1e6;p.hp=1e6;p.inv=1e9;
Z8.land(39,15.5,0,0,0,.02);await Z8.wait(40);f.rush(16,10,.7,{at:.05});await Z8.wait(150);
const hide=()=>f.S.scene.traverse(m=>{if(/^(Arms|gun)/.test(m.name))m.visible=false});let k=null;const cv=()=>{hide()};
const old=f.S.scene.onBeforeRender;f.S.scene.onBeforeRender=()=>hide();
for(const[n,u,v,tu,tv,pi]of[['a up the stairs',14,3,0,-1,.32],['b across',16,-4,0,2,.12],['c down',15,3.4,0,2,-.42],['d deck',22,0,18,14,.05]]){Z8.land(39,u,v,tu,tv,pi);await Z8.wait(4);await Z8.pic(n,2)}
f.S.scene.onBeforeRender=old;return JSON.stringify([f.live.map(q=>q.kind+' '+q.st+' '+q.pd?.toFixed(0)),ERRS.slice(0,3)])
