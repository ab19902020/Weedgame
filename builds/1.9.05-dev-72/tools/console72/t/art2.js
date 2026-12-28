const save=async(n,fn)=>{const u=await p.evaluate(fn);require('fs').writeFileSync('/tmp/claude-0/art_'+n+'.png',Buffer.from(u.split(',')[1],'base64'));console.log('#',n,u.length)};
await launch('foot');await p.evaluate(()=>{window.SHOT=(cam,sh)=>{const g=S.game,G=g.G;const w=G.cv.width,h=G.cv.height;G.cv.width=1600;G.cv.height=900;G.shadow(...sh);G.view(cam,[0,0,1,1],g.t);const u=G.cv.toDataURL('image/png');G.cv.width=w;G.cv.height=h;return u};
window.SCN=(ven,cam)=>{const g=S.game;g.o.ven=ven;g.o.home=0;g.o.away=4;g.side={t:0};g.go();RUN(200);const M=g.men,B=g.ball;for(const m of M){m.vx=m.vz=0;m.sp=0;m.ki=m.sl=m.dv=m.dn=m.ce=m.hold=0;m.fa=undefined;m.y=0}
const P=(i,x,z,h,o)=>Object.assign(M[i],{x,z,h,...o});P(4,12.2,1.2,-.12,{ki:.13,sp:6,ph:1.2});B.own=null;B.x=13.7;B.z=.72;B.y=.55;P(8,14.6,3.4,-1.9,{sl:.35,sp:7});P(9,7.4,-3.4,.1,{sp:6,ph:.8});P(3,6.2,4.8,.05,{sp:6.4,ph:2.2});P(2,8.6,-6.4,.2,{sp:5.4,ph:3.9});P(7,9.8,-5.2,.3,{sp:5.8,ph:5});P(1,.5,.5,0,{sp:4,ph:1});P(6,2.4,-1.4,0,{sp:4,ph:4});P(5,18.9,-.35,Math.PI,{dv:.42,dd:-1,dy:1.3,y:.45});P(0,-18,0,0,{});
for(const m of M)m.tall=1;g.rv=.6;g.st='play';const o=g.G.view.bind(g.G),os=g.G.shadow.bind(g.G);g.G.view=()=>{};g.G.shadow=()=>{};g.draw(.001);delete g.G.view;delete g.G.shadow;g.M.ring.c=0;return SHOT(cam,[12,0,0,17])}});

await save('footA',()=>SCN(0,{e:[7.6,1.35,3.4],t:[15.2,1.5,-1.6],fov:50}));
await save('footB',()=>SCN(1,{e:[8.9,.9,3.3],t:[15.2,1.35,-1.4],fov:52}));
await save('footC',()=>SCN(2,{e:[8.9,.9,3.3],t:[15.2,1.35,-1.4],fov:52}));
