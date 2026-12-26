// net63a.js: the game stepping in real time (the shared clock is wall time), for tests with pretend players. RUN.on()/off(), RUN.see(eye,at,opt) one picture
window.NOSUB=1;const g=GC;g.renderer.setAnimationLoop(null);let last=performance.now(),tm=0,busy=false;window.RUN={ms:0,n:0,on(ms=33){clearInterval(tm);last=performance.now();tm=setInterval(()=>{if(busy)return;const t=performance.now(),dt=Math.min(.1,(t-last)/1000);last=t;MY(dt/2,false);MY(dt/2,true);RUN.ms=RUN.ms*.95+(performance.now()-t)*.05;RUN.n++},ms)},off(){clearInterval(tm)},
 async see(e,a,o){busy=true;return await VW(e,a,o)},go(){window.NOSUB=1;busy=false;last=performance.now()}};
window.W8=ms=>new Promise(r=>setTimeout(r,ms));return 1
