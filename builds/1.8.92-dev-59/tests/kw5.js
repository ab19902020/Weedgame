// seven frames of a blow at real cadence, from the side he looks at
const L=WK,p=L.p,cv=GC.renderer.domElement,raf=()=>new Promise(r=>requestAnimationFrame(r));p.hp=9999;for(const q of [...L.live])q.x+=60;L.knife9=KK;await L.knLoad(KK);INP={};delete L.S.draw;for(let k=0;k<30;k++){await raf();F8(1/30)}
const c=document.createElement('canvas');c.width=1920;c.height=864;const x=c.getContext('2d');let i=0;
for(const [n,f] of [[0,PI0],[1,PI0]]){L.knN=n-1;L.S.scale=1;const q=L.foe('stray',p.x-Math.sin(p.yaw)*D0,p.z-Math.cos(p.yaw)*D0,p.yaw+f,{y:p.y});q.hp=400;for(let k=0;k<2;k++){await raf();F8(1/30)}INP={tap:{kick:1}};
for(let k=0;k<12;k++){await raf();F8(1/30);L.S.scale=1;if([4,6,7,9].includes(k)){x.drawImage(cv,240,0,480,432,(i%4)*480,(i>>2)*432,480,432);i++}}q.x+=60}
window.LAG=c.toDataURL('image/jpeg',.9);return 1
