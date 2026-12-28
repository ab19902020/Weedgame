const C=__ev('compose92'),K=__ev('CL92'),b8=__ev('body8');K.cache?.clear();let t=performance.now(),o={S:K.S};const g=b8(TT);
let busy=0,n=0;const f={top:'puffer_blk',trousers:'cargo_blk',trainers:'af1_wht'};await C(f,g,1024);o.idle=Math.round(performance.now()-t);
K.cache.clear();let on=true;const loop=()=>{if(!on)return;const e=performance.now()+26;while(performance.now()<e);n++;requestAnimationFrame(loop)};requestAnimationFrame(loop);t=performance.now();await C(f,g,1024);on=false;o.busyFrames=Math.round(performance.now()-t);o.n=n;return JSON.stringify(o)
