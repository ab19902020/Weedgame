# the real trade of each named shop in the four cities (map data) decides its sign, its window poster and the room behind the glass
A='app.js';W='worker.js'
before(W,'const KIN77=[',src('trades77.js'))
rep(W,'d0=!n&&(g0?ie(k0,dt.kind,dt.food):Co(k0,O0))||null,','d0=trd77(!n&&(g0?ie(k0,dt.kind,dt.food):Co(k0,O0))||null,k0),')
before(W,'function cityBrand57(',"const trd77=(b,n)=>{if(!b)return b;const w=trade77(n);if(!w)return b;if(w==='pub'&&!b.pub&&!b.font)b=ie(n,'pub')||b;return{...b,trade:w}};\n")
rep(W,'o.push(f,h,c,u,t.base62[b],y.dy,y.h),s.push(M)}','{const w77=trade77(M);o.push(f,h,c,u,t.base62[b],y.dy,y.h),s.push(w77?M+"\\0\\0"+w77:M)}}')
rep(A,'let[i,n]=t.split("\\0"),a=style76((n?Tdt(+n,i):null)||s$(i,true)||{...KVt,id:300,label:i,font:null}),r=qft(a);','let[i,n,w77]=t.split("\\0"),b77=(n?Tdt(+n,i):null)||s$(i,true)||{...KVt,id:300,label:i,font:null};if(w77==="pub"&&!b77.pub&&!b77.font)b77=kdt(i,"pub")||b77;let a=style76(w77?{...b77,trade:w77}:b77),r=qft(a);')
rep(A,'MM.findIndex(e=>e[0].test(o14.label))','MM.findIndex(e=>e[0].test(o14.trade||o14.label))')
