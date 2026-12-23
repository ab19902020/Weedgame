// br57.cjs NET : every bridge between the islands: length, steepest grade, the roads at each end; and whether a car can drive from the county to every city and back
const v8=require('v8'),fs=require('fs');const {msg:M,names}=v8.deserialize(fs.readFileSync(process.argv[2]));const N=M.nodes?.length,E=M.ea.length,ea=M.ea,eb=M.eb,fl=M.flags,cl=M.classes;
const at=new Map;const put=(n,e)=>{const l=at.get(n);l?l.push(e):at.set(n,[e])};for(let e=0;e<E;e++){if(M.dead?.[e])continue;put(ea[e],e);put(eb[e],e)}
const P=(e,k)=>{const o=(M.pstart[e]+k)*3;return[M.pts[o],M.pts[o+1],M.pts[o+2]]};
const isB=n=>/ (Foot)?[Bb]ridge$/.test(n);let first=E-60;
const out=[];for(let e=first;e<E;e++){if(!isB(names[e]))continue;const n=M.pcount[e];if(n<9)continue;let L=0,g=0,top=0;for(let i=1;i<n;i++){const a=P(e,i-1),b=P(e,i),d=Math.hypot(b[0]-a[0],b[2]-a[2]);L+=d;g=Math.max(g,Math.abs(b[1]-a[1])/d);top=Math.max(top,b[1])}
 const j=nd=>(at.get(nd)||[]).filter(q=>q!==e).map(q=>`${names[q]||'?'} (${cl[M.cls[q]]}${fl[q]&1?' 1-way':''} ${M.width[q].toFixed(0)}m)`).join(' + ')||'NOTHING';const a=P(e,0),b=P(e,n-1);
 console.log(`${names[e]}: ${Math.round(L)} m, steepest ${(g*100).toFixed(1)}%, top ${top.toFixed(1)}\n   ${a.map(Math.round)}  ${j(ea[e])}\n   ${b.map(Math.round)}  ${j(eb[e])}`)}
// reach by car
const out1=new Map,add=(m,a,b)=>{const l=m.get(a);l?l.push(b):m.set(a,[b])},inn=new Map;for(let e=0;e<E;e++){if(M.dead?.[e]||!(fl[e]&16)||fl[e]&128)continue;add(out1,ea[e],eb[e]);add(inn,eb[e],ea[e]);if(!(fl[e]&1)){add(out1,eb[e],ea[e]);add(inn,ea[e],eb[e])}}
let s=-1,bd=1e9;for(let e=0;e<E;e++)if(!M.dead?.[e]&&fl[e]&16&&cl[M.cls[e]]==='primary'){const p=P(e,0),d=Math.hypot(p[0],p[2]);if(d<bd){bd=d;s=ea[e]}}
const flood=m=>{const S=new Set([s]),q=[s];while(q.length)for(const v of m.get(q.pop())||[])if(!S.has(v)){S.add(v);q.push(v)}return S};const F=flood(out1),B=flood(inn);
const isl=(x,z)=>{const i=Math.floor(x/256),j=Math.floor(z/256);for(const q of[['london',-34,-49,24,-24],['london',-22,-50,-13,-50],['bristol',-61,-31,-40,-10],['liverpool',-52,-59,-35,-32],['manchester',-24,-71,8,-51],['manchester',-12,-50,8,-50]])if(i>=q[1]&&i<=q[3]&&j>=q[2]&&j<=q[4])return q[0];return'county'};
const c={};const lost={};for(let e=0;e<E;e++){if(M.dead?.[e]||!(fl[e]&16)||fl[e]&128)continue;const p=P(e,0),k=isl(p[0],p[2]);c[k]||=[0,0];const ok=F.has(ea[e])&&B.has(eb[e]);const l=(()=>{let L=0;for(let i=1;i<M.pcount[e];i++){const a=P(e,i-1),b=P(e,i);L+=Math.hypot(a[0]-b[0],a[2]-b[2])}return L})();c[k][ok?0:1]+=l;if(!ok&&l>250)(lost[k]||=[]).push([Math.round(l),names[e],Math.round(p[0]),Math.round(p[2])])}
for(const k in c)console.log(k,'km of road joined both ways',(c[k][0]/1e3).toFixed(1),'not joined',(c[k][1]/1e3).toFixed(1));for(const k in lost)console.log('  cut off in',k,lost[k].sort((a,b)=>b[0]-a[0]).slice(0,8).map(v=>v.join(' ')).join(' | '));
