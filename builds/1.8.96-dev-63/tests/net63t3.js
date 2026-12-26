// net63t3.js: friend requests, tags, map, go-to, window pages (bots Zed, Mia)
const g=GC,N=g.net63,R=[];const ok=(n,v,x)=>R.push((v?'ok   ':'FAIL ')+n+(x!==undefined?' · '+(typeof x==='string'?x:JSON.stringify(x)):''));
ok('requests waiting',N.reqs.length,N.reqs);ok('pop-up on screen',!!document.querySelector('#net63hud .pop, #net63pops *, .net63pop'),[...document.querySelectorAll('#net63hud > *')].map(e=>e.className+'|'+e.id+'|'+e.textContent.slice(0,60)));
return R.join('\n')
