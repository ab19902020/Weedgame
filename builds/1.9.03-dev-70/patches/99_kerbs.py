# Straight kerbs, straight backs to the pavements (2.45 m wide, 3.1 m on main roads: the distance is scaled to suit) and
# clean edges to paths. The ground grid says what each 2 m square is; beside it now goes how far that square is from the
# edge of the nearest carriageway (0..199: -2.2 to 3.5 m) or, well away from any road, of the nearest path (201..255: -1 to
# 3.3 m), worked out from the road network itself. The shader draws the edges exactly there. No more texture reads than before.
W='worker.js'
before(W,'function pr(t){L.cut=null;','''function kdist58(D,S,G,st,X,Z,far,hw,sc,U){if(!G)return;const seen=new Set;for(let i=Math.floor((X-5)/32);i<=Math.floor((X+261)/32);i++)for(let j=Math.floor((Z-5)/32);j<=Math.floor((Z+261)/32);j++)for(const q of G.get(i*65536+j)||[]){if(seen.has(q))continue;seen.add(q);
 const o=q*st,x=S[o]-X,z=S[o+2]-Z,dx=S[o+3]-X-x,dz=S[o+5]-Z-z,h=hw(o),l=dx*dx+dz*dz||1e-6,R=h+far,w=sc(o);
 const c0=Math.max(0,Math.floor((Math.min(x,x+dx)-R)/2)),c1=Math.min(127,Math.ceil((Math.max(x,x+dx)+R)/2)),r0=Math.max(0,Math.floor((Math.min(z,z+dz)-R)/2)),r1=Math.min(127,Math.ceil((Math.max(z,z+dz)+R)/2));
 for(let r=r0;r<=r1;r++)for(let k=c0;k<=c1;k++){const px=k*2+1-x,pz=r*2+1-z,t=Math.max(0,Math.min(1,(px*dx+pz*dz)/l)),n=r*128+k;const ex=px-dx*t,ez=pz-dz*t,q5=Math.hypot(ex,ez)||1e-6;let d=q5-h;if(U&&d<2.4){const vx=ex/q5,vz=ez/q5;if(D[n]<2.4&&vx*U[n*3]+vz*U[n*3+1]<-.4)U[n*3+2]=Math.min(U[n*3+2],d+D[n]);if(d<D[n]){U[n*3]=vx;U[n*3+1]=vz}}if(d>1.4&&w<1)d=1.4+(d-1.4)*w;if(d<D[n])D[n]=d}}
 if(U)for(let n=0;n<16384;n++)if(U[n*3+2]<1.5&&D[n]>-.35)D[n]-=(D[n]+.35)*Math.min(1,(1.5-U[n*3+2])/.5)}
function kerb58(X,Z,C5){const D=new Float32Array(16384).fill(9),P=new Float32Array(16384).fill(9),c=L&&L.cut,w=L&&L.walkLines,O=new Uint8Array(16384).fill(255);
 if(c&&c.grid)kdist58(D,c.seg,c.grid,Io,X,Z,4.5,o=>c.seg[o+6],o=>/primary|secondary|trunk/.test(L.classes[L.cls[c.seg[o+7]]])?.617:1,new Float32Array(49152).fill(9));
 if(w&&w.grid)kdist58(P,w.seg,w.grid,8,X,Z,3.6,o=>w.seg[o+6]>=2.5?3:w.seg[o+6],()=>1);
 // paving inside a carriageway's own width is carriageway, as long as it touches some
 if(C5)for(let p=0;p<3;p++){const M=[];for(let n=0;n<16384;n++)if(D[n]<0&&(C5[n]===2||C5[n]===12||C5[n]===17||C5[n]===10)){const k=n&127;if(k&&C5[n-1]===1||k<127&&C5[n+1]===1||n>127&&C5[n-128]===1||n<16256&&C5[n+128]===1)M.push(n)}if(!M.length)break;for(const n of M)C5[n]=1}
 // and just outside it is paving, so that the kerb line always has a square of each to run between
 if(C5){const M=[];for(let r=1;r<127;r++)for(let k=1;k<127;k++){const n=r*128+k;if(C5[n]!==1||!(D[n]>=0&&D[n]<2))continue;let p=0;for(const q of[-1,1,-128,128,-129,-127,127,129]){const v=C5[n+q];if(v===2||v===12||v===17){p=v;break}}if(p)M.push(n,p)}for(let q=0;q<M.length;q+=2)C5[M[q]]=M[q+1]}
 for(let n=0;n<16384;n++)O[n]=D[n]<3.46?Math.max(0,Math.min(199,Math.round(77+D[n]*35))):Math.max(201,Math.min(255,Math.round(201+(P[n]+1)*12.56)));return O}
''')
rep(W,'heights:r,lc:new Uint8Array(i)}','heights:r,lc:LC5=new Uint8Array(i),kd:kerb58(o,s,LC5)}')
before(W,'function kdist58(','let LC5;')
A='app.js'
rep(A,'Wj=new Uint8Array(Xp*Xp),l1=new zs(Wj,Xp,Xp,Ma,Fn)','Wj=new Uint8Array(Xp*Xp*2),l1=new zs(Wj,Xp,Xp,1030,Fn)')
rep(A,'for(let M=0;M<128;M++)Wj.set(l.subarray(M*128,M*128+128),(h+M)*Xp+c);','const l58=new Uint8Array(32768),kd58=t.kd;for(let M=0;M<16384;M++){l58[M*2]=l[M];l58[M*2+1]=kd58?kd58[M]:255}for(let M=0;M<128;M++)Wj.set(l58.subarray(M*256,M*256+256),((h+M)*Xp+c)*2);')
rep(A,'new zs(new Uint8Array(16384),128,128,Ma),{magFilter:Vs,minFilter:Vs}));M.image.data.set(l)','new zs(new Uint8Array(32768),128,128,1030),{magFilter:Vs,minFilter:Vs}));M.image.data.set(l58)')
# the shader: the four squares round a point, read once each; past a tile's outer squares the distance runs on in a straight line
rep(A,'n=ws.xz.div(2).sub(.5),a=le(n),r=Dt(n),l=(rs,ds)=>pe(l1,t.mul(128).add(Gs(a.add(It(rs,ds)),0,127)).add(.5).div(Xp)).r.mul(255),c=l(0,0),h=l(1,0),d=l(0,1),u=l(1,1),',
 '''n=ws.xz.div(2).sub(.5),a=Gs(le(n),0,126),r58=n.sub(a),r=Gs(r58,0,1),l=(rs,ds)=>pe(l1,t.mul(128).add(a.add(It(rs,ds))).add(.5).div(Xp)).rg.mul(255).toVar(),c5=l(0,0),h5=l(1,0),d5=l(0,1),u5=l(1,1),c=c5.r,h=h5.r,d=d5.r,u=u5.r,
 mix58=f=>Q(Q(f(c5),f(h5),r58.x),Q(f(d5),f(u5),r58.x),r58.y),all58=(o,f)=>o(o(f(c5),f(h5)),o(f(d5),f(u5))),
 sd58=mix58(q=>Ve(q.g,199)).sub(77).div(35),pd58=mix58(q=>q.g).sub(201).div(12.56).sub(1),''')
# between two hard surfaces that are neither road nor path the line is smooth too
rep(A,'B0=ge(Rt(i(w).sub(x)).lessThan(.5),w,ge(R.greaterThan(_),C,S)),','''B00=ge(Rt(i(w).sub(x)).lessThan(.5),w,ge(R.greaterThan(_),C,S)),hi58=all58(yt,q=>q.r),
 B0=ge(Ve(Ve(f,p),Ve(m,A)).greaterThan(.5),ge(Q(Q(V(hi58.sub(.5),c),V(hi58.sub(.5),h),r.x),Q(V(hi58.sub(.5),d),V(hi58.sub(.5),u),r.x),r.y).greaterThan(.5),hi58,all58(Ve,q=>q.r)),B00),''')
rep(A,'''hd58=i(B0),
 B=ge(hd58.lessThan(.5),B0,ge(aP58.lessThan(.5).or(aA58.greaterThan(.5)).and(aA58.greaterThan(.01)),z(1),ge(as58(B0).greaterThan(.5).and(aP58.greaterThan(.5)),aP58,B0))),''','''hd58=i(B0),nt58=q=>Q(q,z(-1),as58(q)),mx58=all58(yt,q=>nt58(q.r)),pv5=V(.5,aP58),rg58=Js(e.xz,1/2.1).r.sub(.5),
 in58=sd58.add(rg58.mul(.5).mul(z(1).sub(pv5))),
 B9=ge(aA58.lessThan(.004).or(mx58.lessThan(-.5)),B0,ge(in58.lessThan(0),z(1),ge(pv5.greaterThan(.5),aP58,ge(as58(B0).greaterThan(.5),mx58,B0)))),
 so58=all58(yt,q=>Q(z(-1),q.r,z(1).sub(i(q.r)))),mp58=all58(yt,q=>V(1.5,q.r).mul(V(q.r,2.5))),
 B8=ge(so58.greaterThan(-.5).and(mp58.greaterThan(.5)).and(sd58.greaterThan(1.3)).and(sd58.lessThan(3.42)),ge(sd58.add(rg58.mul(.16)).lessThan(2.45),z(2),so58),B9),
 w58=q=>V(9.5,q).mul(V(q,10.5)),no58=all58(yt,q=>Q(q.r,z(-1),w58(q.r))),
 B=ge(all58(Ve,q=>q.g).greaterThan(200).and(all58(yt,q=>w58(q.r)).greaterThan(.5)).and(no58.greaterThan(-.5)),ge(pd58.add(rg58.mul(Q(z(.06),z(.5),V(-.5,so58)))).lessThan(.36),z(10),ge(w58(B8).greaterThan(.5),no58,B8)),B8),''')
rep(A,'''kw58=ka(aA58).mul(1.2).add(.001),kb58=z(1).sub(K(.045,kw58.add(.06),Rt(aA58.sub(.56)))).mul(z(.07).div(yt(kw58,.07))).mul(hd58).mul(V(.5,aP58)).mul(K(.02,.2,aA58)).mul(z(1).sub(K(.8,.98,aA58))),''',
 '''kw58=ka(sd58).add(.001),kb58=z(1).sub(K(.07,yt(kw58,.02).add(.07),Rt(sd58.sub(.07)))).mul(z(.15).div(yt(kw58,.15))).mul(pv5).mul(V(.004,aA58)),''')
# city streets: double yellow lines at the kerb, not a white edge line, and clear of crossings and bus stops
rep(W,'if(/motorway|trunk|primary/.test(b)){G(F/2-.25,.15,C,S,1e4,0,0);','const isl5=!/motorway|trunk/.test(b)&&isle57(Math.floor((g[0][0]+e)/256),Math.floor((g[0][2]+n)/256));if(/motorway|trunk|primary/.test(b)&&!isl5){G(F/2-.25,.15,C,S,1e4,0,0);')
rep(W,'if(t.core&&/primary|secondary|tertiary/.test(b))for(let ct of[1,-1])G(ct*(F/2-.25),.08,C,S,1e4,0,1),G(ct*(F/2-.42),.08,C,S,1e4,0,1)',"""if((t.core||isl5)&&/primary|secondary|tertiary/.test(b)){const gaps=[];for(const at of L.cross.get(d)||[]){const h=l[m+at[1]],w=at[2]==="zebra"||at[2]==="signal"?19.5:2;gaps.push([h-w,h+w,0])}for(const[at,nt]of L.bays.get(d)||[])gaps.push([at-25,at+25,nt>0?1:-1]);
 for(const ct of[1,-1]){let a0=C;const Y=(p,q)=>{if(q-p>1.5){G(ct*(F/2-.25),.08,p,q,1e4,0,1);G(ct*(F/2-.42),.08,p,q,1e4,0,1)}};for(const q of gaps.filter(q=>!q[2]||q[2]===ct).sort((x,y)=>x[0]-y[0])){Y(a0,Math.min(S,q[0]));a0=Math.max(a0,q[1])}Y(a0,S)}}""")
# the raised pavements get their kerbstones too: a pale strip 15 cm wide along the top of each edge
rep(W,'It(tt,[jt,a0,Qt],[i0,e0,r0],[i0,Pt,r0],[jt,Jt,Qt],Kt,null,[2])','It(tt,[jt,a0,Qt],[i0,e0,r0],[i0,Pt,r0],[jt,Jt,Qt],Kt,null,[2]);const mx5=(jt+i0)/2,mz5=(Qt+r0)/2,s5=Nt>.4?c(mx5+Kt[0]*.45,mz5+Kt[2]*.45,0)?1:c(mx5-Kt[0]*.45,mz5-Kt[2]*.45,0)?-1:0:0;if(s5){const k5=Yt[c0]*Nt<.01?.12:0,k6=Yt[c0+1]>.9999?.12:0,ux=Ct/Nt,uz=St/Nt;It(tt,[jt,Jt+.024,Qt],[i0,Pt+.024,r0],[i0-Kt[0]*.15*s5-ux*k6,Pt+.024,r0-Kt[2]*.15*s5-uz*k6],[jt-Kt[0]*.15*s5+ux*k5,Jt+.024,Qt-Kt[2]*.15*s5+uz*k5],[0,1,0],null,[2.25])}')
rep(A,'ge(l.greaterThan(.5),H(.86,.78,.72),H(1.12,1.11,1.07))','ge(l.greaterThan(.5),H(.86,.78,.72),ge(V(2.1,t).mul(V(t,2.5)).greaterThan(.5),H(1.95,1.9,1.78),H(1.12,1.11,1.07)))')
