// every picture planned in all the painted districts: how many, and is any number used twice
const g=GC,Z=[[-11900,-6230,520,820],[-12250,-5530,240,900],[-13100,-3780,620,560],[-11500,-6480,620,620],[-10500,-6580,520,520],[-12500,-5180,1000,260],[-13900,-4300,500,380],[-11300,-4050,600,420],[-893,-11228,560,620],[-3595,-8725,170,850],[-1700,-12300,500,300],[-1300,-15916,380,640],[-1900,-15300,420,220],[-11324,-9520,420,640],[-11900,-10500,300,200]];
const need=new Set,S=window.GS=window.GS||{t:{},p:new Map};for(const[x,z,r]of Z)for(let i=Math.floor((x-r)/256);i<=Math.floor((x+r)/256);i++)for(let j=Math.floor((z-r)/256);j<=Math.floor((z+r)/256);j++)need.add(i+'_'+j);
const isl=x=>x[0];let guard=0;const T0=performance.now();
while(guard++<120&&performance.now()-T0<1.1e6){const left=[...need].filter(k=>!S.t[k]);if(!left.length)break;const[a,b]=left[0].split('_').map(Number);// the next tile and its neighbours
 await TR.go((a+1)*256,(b+1)*256,100);for(let q=0;q<60;q++){MY(1/30,false);await PF.wait(60);const w=[[a,b],[a+1,b],[a,b+1],[a+1,b+1]].filter(([i,j])=>{const t=g.tiles.tiles.get(i+'_'+j);return need.has(i+'_'+j)&&!(t&&t.lod===0&&t.data)});if(!w.length&&q>4)break}
 for(const[k,t]of g.tiles.tiles)if(need.has(k)&&!S.t[k]&&t.lod===0&&t.data){let L;try{L=g.art58.items(t)}catch(e){S.err=e.message;continue}S.t[k]=L.length+1;for(const s of L){const id=s.k+':'+s.s;S.p.set(id,(S.p.get(id)||0)+1)}}
 if(!S.t[left[0]]){S.t[left[0]]=-1}window.PV=[Object.keys(S.t).length+'/'+need.size,S.p.size]}
const by={};let dup=0,tot=0;for(const[k,n]of S.p){const q=k.split(':')[0];by[q]=(by[q]||0)+n;tot+=n;if(n>1)dup+=n-1}
return [JSON.stringify(by),'total '+tot,'same number twice '+dup,'tiles '+Object.keys(S.t).length+' missing '+Object.entries(S.t).filter(e=>e[1]<0).map(e=>e[0]),S.err]
