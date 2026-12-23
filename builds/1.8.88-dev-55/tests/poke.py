# worker_log.js: the built worker with a hook that lists passages cut and walls still standing in a lane
b='/tmp/claude-0/s/402911906921/scratchpad/'
s=open(b+'game/assets/www/worker.js').read()
assert s.count('cut5=!0;if(Zt===0')==1
s=s.replace('cut5=!0;if(Zt===0','if(!n)(globalThis.log54??=[]).push([+(z+s).toFixed(1),+(E+a).toFixed(1),+(D+s).toFixed(1),+(R+a).toFixed(1),+tt.toFixed(1),+q.toFixed(1),C5.map(c=>c.map(v=>+v.toFixed(2)))]);cut5=!0;if(Zt===0')
h='}}Ht+=O}});if(cut5&&!n)'; assert s.count(h)==1
s=s.replace(h,'''}if(!n&&Zt===0&&L){let mx=0,at=null;for(let k=0;k<=O;k+=.4){const X=z+I*k/O+s,Z=E+T*k/O+a;if(C5.some(c=>k>c[0]-.1&&k<c[1]+.1))continue;for(let v=.35;v<3.2;v+=.25){if(!N5||lane54(N5,X,Z,tt-1.5,q-.6,-v)===null)break;if(v>mx)mx=v,at=[+X.toFixed(1),+Z.toFixed(1)]}}if(mx)(globalThis.poke54??=[]).push([...at,+mx.toFixed(2),!!($e&&$e.get(et)),+(zt.length),+O.toFixed(1),+Mt.toFixed(1)])}}Ht+=O}});if(cut5&&!n)''')
open(b+'qa/worker_log.js','w').write(s)
