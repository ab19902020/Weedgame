# Straight kerbs. The ground grid says which 2 m square is tarmac; beside it now goes how far each square is from the
# edge of the nearest carriageway (worked out from the road network itself), and the shader draws the edge exactly there.
W='worker.js'
before(W,'function pr(t){L.cut=null;','''function kerb58(X,Z){const D=new Float32Array(16384).fill(9),c=L&&L.cut;if(c&&c.grid){const S=c.seg,seen=new Set;for(let i=Math.floor((X-4)/$t);i<=Math.floor((X+260)/$t);i++)for(let j=Math.floor((Z-4)/$t);j<=Math.floor((Z+260)/$t);j++)for(const q of c.grid.get(i*65536+j)||[]){if(seen.has(q))continue;seen.add(q);
 const o=q*Io,x=S[o]-X,z=S[o+2]-Z,dx=S[o+3]-X-x,dz=S[o+5]-Z-z,h=S[o+6],l=dx*dx+dz*dz||1e-6,R=h+3.6;
 const c0=Math.max(0,Math.floor((Math.min(x,x+dx)-R)/2)),c1=Math.min(127,Math.ceil((Math.max(x,x+dx)+R)/2)),r0=Math.max(0,Math.floor((Math.min(z,z+dz)-R)/2)),r1=Math.min(127,Math.ceil((Math.max(z,z+dz)+R)/2));
 for(let r=r0;r<=r1;r++)for(let k=c0;k<=c1;k++){const px=k*2+1-x,pz=r*2+1-z,t=Math.max(0,Math.min(1,(px*dx+pz*dz)/l)),d=Math.hypot(px-dx*t,pz-dz*t)-h,n=r*128+k;if(d<D[n])D[n]=d}}}
 const O=new Uint8Array(16384);for(let n=0;n<16384;n++)O[n]=Math.max(0,Math.min(255,Math.round(128+D[n]*36)));return O}
''')
rep(W,'heights:r,lc:new Uint8Array(i)}','heights:r,lc:new Uint8Array(i),kd:kerb58(o,s)}')
A='app.js'
rep(A,'Wj=new Uint8Array(Xp*Xp),l1=new zs(Wj,Xp,Xp,Ma,Fn)','Wj=new Uint8Array(Xp*Xp*2),l1=new zs(Wj,Xp,Xp,1030,Fn)')
rep(A,'for(let M=0;M<128;M++)Wj.set(l.subarray(M*128,M*128+128),(h+M)*Xp+c);','const l58=new Uint8Array(32768),kd58=t.kd;for(let M=0;M<16384;M++){l58[M*2]=l[M];l58[M*2+1]=kd58?kd58[M]:255}for(let M=0;M<128;M++)Wj.set(l58.subarray(M*256,M*256+256),((h+M)*Xp+c)*2);')
rep(A,'new zs(new Uint8Array(16384),128,128,Ma),{magFilter:Vs,minFilter:Vs}));M.image.data.set(l)','new zs(new Uint8Array(32768),128,128,1030),{magFilter:Vs,minFilter:Vs}));M.image.data.set(l58)')
# the shader: the four squares round a point, read once each; past a tile's outer squares the distance runs on in a straight line
rep(A,'n=ws.xz.div(2).sub(.5),a=le(n),r=Dt(n),l=(rs,ds)=>pe(l1,t.mul(128).add(Gs(a.add(It(rs,ds)),0,127)).add(.5).div(Xp)).r.mul(255),c=l(0,0),h=l(1,0),d=l(0,1),u=l(1,1),',
 'n=ws.xz.div(2).sub(.5),a=Gs(le(n),0,126),r58=n.sub(a),r=Gs(r58,0,1),l=(rs,ds)=>pe(l1,t.mul(128).add(a.add(It(rs,ds))).add(.5).div(Xp)).rg.mul(255).toVar(),c5=l(0,0),h5=l(1,0),d5=l(0,1),u5=l(1,1),c=c5.r,h=h5.r,d=d5.r,u=u5.r,sd58=Q(Q(c5.g,h5.g,r58.x),Q(d5.g,u5.g,r58.x),r58.y).sub(128).div(36),')
rep(A,'''hd58=i(B0),
 B=ge(hd58.lessThan(.5),B0,ge(aP58.lessThan(.5).or(aA58.greaterThan(.5)).and(aA58.greaterThan(.01)),z(1),ge(as58(B0).greaterThan(.5).and(aP58.greaterThan(.5)),aP58,B0))),''','''hd58=i(B0),nt58=q=>Q(q,z(-1),as58(q)),mx58=yt(yt(nt58(c),nt58(h)),yt(nt58(d),nt58(u))),pv5=V(.5,aP58),
 in58=sd58.add(Js(e.xz,1/2.3).r.sub(.5).mul(.5).mul(z(1).sub(pv5))),
 B=ge(aA58.lessThan(.004).or(mx58.lessThan(-.5)),B0,ge(in58.lessThan(0),z(1),ge(pv5.greaterThan(.5),aP58,ge(as58(B0).greaterThan(.5),mx58,B0)))),''')
rep(A,'''kw58=ka(aA58).mul(1.2).add(.001),kb58=z(1).sub(K(.045,kw58.add(.06),Rt(aA58.sub(.56)))).mul(z(.07).div(yt(kw58,.07))).mul(hd58).mul(V(.5,aP58)).mul(K(.02,.2,aA58)).mul(z(1).sub(K(.8,.98,aA58))),''',
 '''kw58=ka(sd58).add(.001),kb58=z(1).sub(K(.07,yt(kw58,.02).add(.07),Rt(sd58.sub(.07)))).mul(z(.15).div(yt(kw58,.15))).mul(pv5).mul(V(.004,aA58)),''')
