// (dev-68) The cities' hand-made buildings, drawn for what they are worth on the screen. Their triangles are welded and packed,
// sorted by how thick the thing is they belong to, and what would be thinner than a pixel is left out; the ones far away are
// drawn a whole neighbourhood at a time.
const CLS90=[9,3,1.5,.9,.55,.35,.22,.14,.09,.05,0],FAR90=5,CELL90=640;
// how thick the thing is that each triangle belongs to: triangles that carry on smoothly into each other are one thing (a wall, a shaft, a dome)
function thick90(p,nn,id,n){const F=new Int32Array(n);for(let i=0;i<n;i++)F[i]=i;const find=i=>{while(F[i]!==i)i=F[i]=F[F[i]];return i};
 let S=16;while(S<n*6)S*=2;const K=new Float64Array(S).fill(-1),V=new Int32Array(S),M=S-1;
 for(let t=0;t<n;t++)for(let e=0;e<3;e++){let a=id[t*3+e],b=id[t*3+(e+1)%3];if(a===b)continue;if(a>b){const c=a;a=b;b=c}const k=a*4194304+b;let h=(Math.imul(a,73856093)^Math.imul(b,19349663))&M;while(K[h]!==-1&&K[h]!==k)h=h+1&M;if(K[h]===-1){K[h]=k;V[h]=t}else{const u=V[h],i=t*9,j=u*9;if(nn[i]*nn[j]+nn[i+1]*nn[j+1]+nn[i+2]*nn[j+2]>.55){const x=find(t),y=find(u);if(x!==y)F[x]=y}}}
 const A=new Float32Array(n),B=new Float32Array(n*6);for(let i=0;i<n;i++){B[i*6]=B[i*6+1]=B[i*6+2]=1e9;B[i*6+3]=B[i*6+4]=B[i*6+5]=-1e9}
 for(let t=0;t<n;t++){const r=find(t),i=t*9,ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];A[r]+=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2;for(let v=0;v<3;v++)for(let c=0;c<3;c++){const q=p[i+v*3+c],o=r*6+c;if(q<B[o])B[o]=q;if(q>B[o+3])B[o+3]=q}}
 const T=new Float32Array(n);for(let t=0;t<n;t++){const r=find(t),o=r*6;T[t]=A[r]/(Math.hypot(B[o+3]-B[o],B[o+4]-B[o+1],B[o+5]-B[o+2])||1)}return T}
function pack90(k){const{p,nn,uv,c,l,f}=k,N=p.length/3,n=N/3,id=new Int32Array(N);
 // the same place is the same number; at each place the corners that are alike in everything are one corner
 let S=16;while(S<N*2)S*=2;const H=new Int32Array(S).fill(-1),M=S-1,next=new Int32Array(N).fill(-1),to=new Int32Array(N);let nv=0;const keep=new Int32Array(N);
 for(let i=0;i<N;i++){const a=i*3,x=Math.round(p[a]*100),y=Math.round(p[a+1]*100),z8=Math.round(p[a+2]*100);let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z8,83492791))&M,j;while((j=H[h])!==-1&&(Math.round(p[j*3]*100)!==x||Math.round(p[j*3+1]*100)!==y||Math.round(p[j*3+2]*100)!==z8))h=h+1&M;
  if(j===-1){H[h]=i;id[i]=i;to[i]=nv;keep[nv++]=i;continue}id[i]=j;let q=j,last=j,ok=-1;for(;q!==-1;last=q,q=next[q]){const b=q*3;if(Math.abs(nn[a]-nn[b])<.002&&Math.abs(nn[a+1]-nn[b+1])<.002&&Math.abs(nn[a+2]-nn[b+2])<.002&&uv[i*2]===uv[q*2]&&uv[i*2+1]===uv[q*2+1]&&c[a]===c[b]&&c[a+1]===c[b+1]&&c[a+2]===c[b+2]&&l[i]===l[q]&&f[i]===f[q]){ok=q;break}}
  if(ok>=0)to[i]=to[ok];else{next[last]=i;to[i]=nv;keep[nv++]=i}}
 const T=thick90(p,nn,id,n),C=CLS90.length,cnt=new Int32Array(C),cl=new Uint8Array(n);for(let t=0;t<n;t++){let q=0;while(T[t]<CLS90[q])q++;cl[t]=q;cnt[q]++}
 const at=new Int32Array(C),cum=[];let s=0;for(let q=0;q<C;q++){at[q]=s;s+=cnt[q];cum.push(s*3)}
 // corners in the order they are first drawn
 const I=nv>65535?new Uint32Array(N):new Uint16Array(N);for(let t=0;t<n;t++){const o=at[cl[t]]++*3;I[o]=to[t*3];I[o+1]=to[t*3+1];I[o+2]=to[t*3+2]}
 const nw=new Int32Array(nv).fill(-1),od=new Int32Array(nv);let m=0;for(let i=0;i<N;i++){const v=I[i];if(nw[v]<0){od[m]=v;nw[v]=m++}I[i]=nw[v]}
 const P9=new Float32Array(nv*3),N9=new Int16Array(nv*4),U9=new Float32Array(nv*2),C9=new Uint16Array(nv*4),L9=new Float32Array(nv),F9=new Float32Array(nv),b=v=>Math.round(Math.min(1,Math.max(0,v))*65535);
 for(let v=0;v<nv;v++){const i=keep[od[v]],a=i*3;P9[v*3]=p[a];P9[v*3+1]=p[a+1];P9[v*3+2]=p[a+2];for(let e=0;e<3;e++){N9[v*4+e]=Math.round(nn[a+e]*32767);C9[v*4+e]=b(c[a+e])}C9[v*4+3]=65535;U9[v*2]=uv[i*2];U9[v*2+1]=uv[i*2+1];L9[v]=l[i];F9[v]=f[i]}
 return geo90({P9,N9,U9,C9,L9,F9,I},cum)}
function geo90(D,cum){const g=new Zt;g.setAttribute('position',new ee(D.P9,3));g.setAttribute('normal',new ee(D.N9,4,true));g.setAttribute('uv',new ee(D.U9,2));g.setAttribute('color',new ee(D.C9,4,true));g.setAttribute('lay',new ee(D.L9,1));g.setAttribute('flood',new ee(D.F9,1));g.setIndex(new ee(D.I,1));g.computeBoundingSphere();if(cum)g.userData.cum90=cum;return g}
// what is thinner than a pixel at that distance is not drawn (w: metres a pixel covers there)
function cut90lod(g,w){const c=g.userData.cum90;if(!c)return;let q=0;while(q<CLS90.length-1&&CLS90[q]>w)q++;const n=c[q];if(g.drawRange.count!==n)g.setDrawRange(0,n)}
// a neighbourhood in one piece: from every building in it what is thick enough to be seen from afar
function merge90(L,x,z){let nv=0,ni=0;const W=[];for(const g of L){const G=g.children[0].geometry,c=G.userData.cum90,n=c[FAR90],I=G.index.array;let m=0;for(let i=0;i<n;i++)if(I[i]>=m)m=I[i]+1;W.push([g,G,c,m,nv]);nv+=m;ni+=n}if(!ni)return null;
 const D={P9:new Float32Array(nv*3),N9:new Int16Array(nv*4),U9:new Float32Array(nv*2),C9:new Uint16Array(nv*4),L9:new Float32Array(nv),F9:new Float32Array(nv),I:nv>65535?new Uint32Array(ni):new Uint16Array(ni)};
 for(const[g,G,,m,v]of W){const A=G.attributes,q=g.position,P9=A.position.array;for(let i=0;i<m;i++){D.P9[(v+i)*3]=P9[i*3]+q.x-x;D.P9[(v+i)*3+1]=P9[i*3+1]+q.y;D.P9[(v+i)*3+2]=P9[i*3+2]+q.z-z}for(const[k,a,s]of[['N9',A.normal,4],['U9',A.uv,2],['C9',A.color,4],['L9',A.lay,1],['F9',A.flood,1]])D[k].set(a.array.subarray(0,m*s),v*s)}
 // thick things of every building first, so that this too can stop at a pixel
 const cum=[];let o=0;for(let q=0;q<CLS90.length;q++){if(q<=FAR90)for(const[,G,c,,v]of W){const I=G.index.array;for(let i=q?c[q-1]:0;i<c[q];i++)D.I[o++]=I[i]+v}cum.push(o)}
 const m=new at(geo90(D,cum),cityMat56());m.position.set(x,0,z);m.name='city far';m.receiveShadow=true;return m}
// every .4 s: which of a city's buildings are drawn, how, and which neighbourhoods stand in for them
function show90(P,s,sh){const f=P.camera.position,px=1.9/Math.max(.2,P.camera.projectionMatrix.elements[5])/Math.max(480,P.renderer.domElement.height)*.62;
 const far=(d,r)=>r/Math.max(1,d)<px*2.2;
 for(const g of s.items){const u=g.userData,D=Math.hypot(u.x-f.x,u.z-f.z,(g.position.y+u.r*.4-f.y)*.7),d=D-u.r;u.d90=d;g.visible=(u.vol?d<1700:d<6000)&&!far(D,u.r);const cs=sh&&d<130,m=g.children[0];for(const e of g.children)if(e.castShadow!==cs)e.castShadow=cs;m.visible=true;if(m.geometry.userData.cum90)cut90lod(m.geometry,Math.max(0,d-20)*px)}
 // once the city stands: its neighbourhoods, one at a time
 if(!s.todo.length&&s.p){if(!s.far90){s.far90=new Map;for(const g of s.items){const G=g.children[0]?.geometry;if(!G?.userData.cum90||g.userData.r>260||g.rotation.y)continue;const k=Math.floor(g.userData.x/CELL90)+'_'+Math.floor(g.userData.z/CELL90)+(g.userData.vol?'v':'');let c=s.far90.get(k);if(!c)s.far90.set(k,c={L:[],m:null});c.L.push(g)}for(const[k,c]of s.far90)if(c.L.length<2)s.far90.delete(k)}
  let made=0;for(const c of s.far90.values()){let near=1e9,any=false;for(const g of c.L){near=Math.min(near,g.userData.d90);any||=g.visible}const on=any&&near>620;if(on&&!c.m&&!made){made=1;let x=0,z=0;for(const g of c.L){x+=g.userData.x;z+=g.userData.z}x=Math.round(x/c.L.length);z=Math.round(z/c.L.length);c.m=merge90(c.L,x,z)||false;if(c.m)s.g.add(c.m)}if(c.m){c.m.visible=on;if(on){cut90lod(c.m.geometry,near*px);for(const g of c.L)g.children[0].visible=false}}}}}
