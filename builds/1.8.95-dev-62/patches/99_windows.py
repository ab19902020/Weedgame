# Upper-floor windows drawn on the wall instead of built: one flat piece carries a whole run of bays and storeys, and the
# shader sets out every window on it: the opening with its depth, frame, glazing bars, sill and stone surround, with edges
# that stay clean at any distance. A window went from 18 to 38 triangles to a share of two, near and far alike.
# Part 31; x = bay width + 8 x storey height (from 2.4 m, 1/256 m steps); y = seed + 1000 x (half width/.07 + 32 x height/.075 + 1024 x sill/.06)
W='worker.js'
rep(W,'''||!entry&&G57&&top57>lo-.12&&over57(a,b)>lo-.12){rect(a,b,first,end);continue}''','''||!entry&&G57&&top57>lo-.12&&over57(a,b)>lo-.12){rect(a,b,first,end);continue}
   if(!entry&&!show&&!bay&&(lod||j>0)&&w<7.9&&floor>=2.4&&floor<6.39&&a===k*w&&b===k*w+w){
    const low=lo-j*floor,q=(v,s,m,M)=>Math.min(M,Math.max(m,Math.round(v/s))),K=q(hw,.07,1,31)+32*q(hi-lo,.075,1,31)+1024*q(low,.06,0,15)
    let y0=first,y1=end;if(j*floor-y0>.02){rect(a,b,y0,j*floor);y0=j*floor}
    if(y1-(j+1)*floor>low-.1){rect(a,b,(j+1)*floor,y1);y1=(j+1)*floor}
    const p=runs58[runs58.length-1];if(p&&p.j===j&&p.k1===k&&p.K===K)p.k1=k+1;else runs58.push({j,k0:k,k1:k+1,K,w,y0,y1});continue}''')
rep(W,''' let first=bottom,G57=null,down57=0
''',''' let first=bottom,G57=null,down57=0;const runs58=[]
''')
rep(W,'''[floor,seed,cls,style*32+wh58])}}
  first=end
 }
''','''[floor,seed,cls,style*32+wh58])}}
  first=end
 }
 if(runs58.length){const M=new Map,out=[];for(const r of runs58){const key=r.k0+'_'+r.k1+'_'+r.K+'_'+r.w,q=M.get(key);if(q&&Math.abs(q.y1-r.y0)<1e-6)q.y1=r.y1;else{out.push(r);M.set(key,r)}}
  const fq=8*Math.min(1023,Math.max(0,Math.round((floor-2.4)*256)));for(const r of out){const A=r.k0*r.w,B=r.k1*r.w,y=r.y0-(r.y0>bottom+.02?.012:0);emit(point(A,y),point(B,y),point(B,r.y1),point(A,r.y1),n,[[A,y],[B,y],[B,r.y1],[A,r.y1]],[r.w+fq,Math.round(seed)%1000+1000*r.K,cls,style*32+31])}}
''')
A='app.js'
rep(A,'let e=Te("bA","vec4"),s=le(e.y.add(.5)),i=le(s.div(1e3)).mul(.25),n=e.x,','let e=Te("bA","vec4").toVarying().setInterpolation("flat"),s=le(e.y.add(.5)),i=le(s.div(1e3)).mul(.25),')
rep(A,'m=dl=>V(dl-.5,h).mul(V(h,dl+.5)),A=V(.5,h).mul(V(h,1.5)),','''w31=V(30.5,h),n=ge(w31.greaterThan(.5),le(e.x.div(8)).div(256).add(2.4),e.x),
 K5=le(s.div(1e3)),k5=le(K5.div(32)),hw5=K5.sub(k5.mul(32)).mul(.07),h5=k5.sub(le(k5.div(32)).mul(32)).mul(.075),lo5=le(K5.div(1024)).mul(.06),W5=yt(e.x.sub(le(e.x.div(8)).mul(8)),.5),
 u5=re(),lx5=u5.x.sub(le(u5.x.div(W5)).add(.5).mul(W5)),ly5=u5.y.sub(le(u5.y.div(n)).mul(n)).sub(lo5),px5=ka(u5.x).max(.0004),py5=ka(u5.y).max(.0004),
 c5=v=>Gs(v,0,1),cov5=(d,hwid,px)=>c5(hwid.sub(d).div(px).add(.5)).mul(Ve(z(1),z(hwid).mul(2).div(px))),box5=(x,y,d)=>c5(hw5.sub(d).sub(Rt(x)).div(px5).add(.5)).mul(c5(Ve(y.sub(d),h5.sub(d).sub(y)).div(py5).add(.5))),
 t5=H(Yn.z.negate(),0,Yn.x),sg5=ge(Uz(u5.x).mul($t(Uz(de),t5)).add(Vz(u5.x).mul($t(Vz(de),t5))).greaterThan(0),z(1),z(-1)),v5=Ie(de.sub(qe)),dp5=z(.11).div(yt($t(v5,Yn).negate(),.12)),
 x25=lx5.add($t(v5,t5).mul(sg5).mul(dp5)),y25=ly5.add(v5.y.mul(dp5)),far5=K(.3,1,yt(px5.div(hw5.mul(2).max(.1)),py5.div(h5.max(.1)))),
 o5=Q(box5(lx5,ly5,z(0)),hw5.mul(2).mul(h5).div(W5.mul(n)),far5),in5=Q(box5(x25,y25,z(0)),z(1),far5),
 era5=V(8.5,p),odd5=a.sub(le(a.div(2)).mul(2)),tri5=a.sub(le(a.div(3)).mul(3)),g5=r.sub(le(r.div(32)).mul(32)),
 bar5=ge(era5.greaterThan(.5),yt(cov5(Rt(y25.sub(h5.mul(.5))),z(.028),py5),ge(tri5.greaterThan(.5),cov5(Rt(x25),z(.016),px5),cov5(Rt(Rt(x25).sub(hw5.mul(.33))),z(.014),px5))),yt(cov5(Rt(x25),z(.026),px5),cov5(Rt(y25.sub(h5).add(.35)),z(.025),py5))),
 fr5=yt(z(1).sub(box5(x25,y25,z(.07))),bar5).mul(z(1).sub(far5)).add(far5.mul(.2)),near5=z(1).sub(far5),
 band5=(X,Y0,Y1)=>c5(X.sub(Rt(lx5)).div(px5).add(.5)).mul(c5(Ve(ly5.sub(Y0),z(Y1).sub(ly5)).div(py5).add(.5))),
 sill5=band5(hw5.add(.06),z(-.085),z(0)).mul(near5),
 sur5=yt(band5(hw5.add(.13),z(0),h5),band5(hw5.add(.2),h5,h5.add(.19))).mul(z(1).sub(box5(lx5,ly5,z(0)))).mul(near5).mul(era5),
 lin5=band5(hw5.add(.11),h5,h5.add(.15)).mul(near5).mul(z(1).sub(era5)).mul(V(g5,2.5)),
 wh5=yt(V(8.5,p).mul(V(p,10.5)),yt(V(11.5,p).mul(V(p,12.5)),V(13.5,p).mul(V(p,14.5)).mul(odd5))),
 X5={20:o5.mul(in5).mul(z(1).sub(fr5)),21:o5.mul(in5).mul(fr5),30:sur5.mul(wh5),23:c5(sill5.add(lin5).add(sur5.mul(z(1).sub(wh5))))},
 rev5=o5.mul(z(1).sub(in5)),sh5=z(1).sub(w31.mul(c5(rev5.mul(.46).add(o5.mul(in5).mul(K(h5.sub(.34),h5,y25)).mul(near5).mul(.36)).add(band5(hw5.add(.08),z(-.2),z(-.085)).mul(near5).mul(.24)).add(band5(hw5.add(.13),h5.add(.19),h5.add(.25)).mul(0)))))
 ;X5[19]=c5(z(1).sub(X5[20]).sub(X5[21]).sub(X5[30]).sub(X5[23]));let m=dl=>{const b=V(dl-.5,h).mul(V(h,dl+.5));return X5[dl]?b.add(w31.mul(X5[dl])):b},A=V(.5,h).mul(V(h,1.5)),''')
rep(A,'t.colorNode=Xe.mul(Sa(k));let G4t=','t.colorNode=Xe.mul(Sa(k)).mul(sh5);let G4t=')
