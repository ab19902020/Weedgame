// Night Bus for the trailer: wait for LBQ, then TR.* films it (stepping without drawing, own camera or the player's)
const S=LB.S,D0=window.DR0||=S.draw.bind(S);const g=GC;TR.stepF=d=>{S.draw=()=>{};F8(d);S.draw=draw};const draw=(...a)=>{if(TR.cam)TR.set(a[0]);const fp=TR.cam&&TR.hide!==false;const v=[];if(fp){const w=LB.view||LB.gun||LB.w8;for(const c of g.camera.children)if(c.visible){c.visible=false;v.push(c)}}D0(...a);for(const c of v)c.visible=true};S.draw=draw;TR.drawF=d=>F8(d);window.INP={};
TR.zrun=(sec,f)=>{for(let i=0;i<sec*30;i++){LB.p.hp=100;if(f?.(i)===false)break;TR.stepF(1/30)}};
TR.scale(TR.S);
return [Object.keys(LB).join(),'cam children '+g.camera.children.map(c=>c.name||c.type).join(),'player '+[LB.p.x,LB.p.y,LB.p.z,LB.p.yaw].join(),'home '+JSON.stringify(LB.home),'bus '+[LB.b.f.x,LB.b.f.z].join()+' '+Object.keys(LB.b.f).join(),LBS()]
