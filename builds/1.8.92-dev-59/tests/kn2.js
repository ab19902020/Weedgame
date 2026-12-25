// the knife in Night Bus: people walk up, he stabs them one after the other
const S=Q.sheet(5,560,315),p=LB.p,L=LB,R=[];L.left=0;for(const q of[...L.live])q.quiet=true;L.live.length=0;if(window.KK){await L.knLoad(KK);L.knife9=KK}
p.max=p.hp=9999;const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);p.pitch=0;STEP(4);
window.PIC&&await PIC(S);for(let n=0;n<(window.KN||3);n++){L.foe(['stray','lad','patient'][n%3]in L.Z.K?'stray':L.Z.kinds[n%Math.min(3,L.Z.kinds.length)],p.x-Math.sin(p.yaw)*1.75,p.z-Math.cos(p.yaw)*1.75,p.yaw+Math.PI,{y:p.y});const q=L.live[L.live.length-1];if(!q){R.push('no foe');continue}
 STEP(3);const h0=q.hp,pt=L.pts;STEP(1,{tap:{kick:1}});await SNAP(S,(L.kn9?.n||'-')+' '+(L.kn9?.t||0).toFixed(2)+' hp '+Math.round(q.hp));for(let k=0;k<6;k++){STEP(1);await SNAP(S,(L.kn9?.n||'-')+' '+(L.kn9?.t||0).toFixed(2)+' hp '+Math.round(q.hp)+(q.dead?' dead':''))}
 STEP(14);R.push([q.kind,Math.round(h0),'->',Math.round(q.hp),q.dead,'pts',L.pts-pt,'weapon',L.B.weapon,'kn9',!!L.kn9].join(' '));await SNAP(S,'after')}
window.RR=R;return S.url()
