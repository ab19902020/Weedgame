# ground floors, doorcases, ledges and cornices that go with src/front80.js
A='app.js';W='worker.js'
before(W,'function wall67(emit,',src('wall81.js'))
# windows: every whole bay is drawn by the wall itself, also on the ground floor and beside the door
rep(W,"let floors=Math.max(1,Math.min(48,Math.floor((height+.28)/floor)))","const k81=kind81(fin58,cls,seed);let floors=Math.max(1,Math.min(48,Math.floor((height+.28)/floor)))")
rep(W,'''  const w=len/bays
  for(let k=0;k<bays;k++){
   let a=k*w,b=a+w,entry=doorHere&&door>=a&&(door<b||k===bays-1)
   if(doorHere){
    if(!entry){if(b<=door)b=Math.min(b,door-J54);else a=Math.max(a,door+J54)}
    else{a=Math.max(0,Math.min(a,door-J54));b=Math.min(len,Math.max(b,door+J54))}
   }
   if(b<=a)continue
''','''  const cells=[],W81=len/bays
  if(doorHere&&!show&&!bay){
   const row=(s,e)=>{const L=e-s;if(L<=.0001)return;const N=Math.min(40,Math.max(1,Math.round(L/W81))),w=L/N;for(let k=0;k<N;k++)cells.push({a:s+k*w,b:k===N-1?e:s+(k+1)*w,w,s,k,run:true,blank:L<1.15})}
   const d0=Math.max(0,door-J54),d1=Math.min(len,door+J54);row(0,d0);cells.push({a:d0,b:d1,entry:true,w:d1-d0,s:d0,k:0});row(d1,len)
  }else for(let k=0;k<bays;k++){
   let a=k*W81,b=a+W81,entry=doorHere&&door>=a&&(door<b||k===bays-1)
   if(doorHere){
    if(!entry){if(b<=door)b=Math.min(b,door-J54);else a=Math.max(a,door+J54)}
    else{a=Math.max(0,Math.min(a,door-J54));b=Math.min(len,Math.max(b,door+J54))}
   }
   cells.push({a,b,entry,w:W81,s:0,k,run:a===k*W81&&b===k*W81+W81})
  }
  for(const{a,b,entry,w,s,k,run,blank}of cells){
   if(b<=a)continue
   if(blank){rect(a,b,first,end);continue}
''')
rep(W,'if(!entry&&!show&&!bay&&(lod||j>0)&&w<7.9&&floor>=2.4&&floor<6.39&&a===k*w&&b===k*w+w){','if(!entry&&!show&&!bay&&w<7.9&&floor>=2.4&&floor<6.39&&run){')
rep(W,'if(p&&p.j===j&&p.k1===k&&p.K===K)p.k1=k+1;else runs58.push({j,k0:k,k1:k+1,K,w,y0,y1});continue}','if(p&&p.j===j&&p.s===s&&p.k1===k&&p.K===K)p.k1=k+1;else runs58.push({j,s,k0:k,k1:k+1,K,w,y0,y1});continue}')
rep(W,"const key=r.k0+'_'+r.k1+'_'+r.K+'_'+r.w,","const key=r.s+'_'+r.k0+'_'+r.k1+'_'+r.K+'_'+r.w,")
rep(W,'emit(point(A,y),point(B,y),point(B,r.y1),point(A,r.y1),n,[[A,y],[B,y],[B,r.y1],[A,r.y1]],','emit(point(r.s+A,y),point(r.s+B,y),point(r.s+B,r.y1),point(r.s+A,r.y1),n,[[A,y],[B,y],[B,r.y1],[A,r.y1]],')
# what is left as real geometry: a recess with walls of its own, then the frame
rep(W,'const depth=entry?-.135:bay?-.055:-.107,trim=Math.min(.084,hw*.17)','const depth=entry?-.17:bay?-.055:show?-.12:era58_?-.175:-.105,trim=bay?Math.min(.06,hw*.17):Math.min(entry?.06:show?.05:.045,hw*.17)')
rep(W,'''    surround(outer,inner,show?26:21)
   }''','''    if(bay)surround(outer,inner,21)
    else{
     const I81=[floor,seed,cls,style*32+19],q=(A,B,n,u)=>emit(A[0],A[1],B[1],B[0],n,u,I81),P=point,d=depth
     q([P(l,lo),P(l,hi)],[P(l,lo,d),P(l,hi,d)],[dx,0,dz],[[l,lo],[l,hi],[l-d,hi],[l-d,lo]]);q([P(r,lo),P(r,hi)],[P(r,lo,d),P(r,hi,d)],[-dx,0,-dz],[[r,lo],[r,hi],[r+d,hi],[r+d,lo]])
     q([P(l,hi),P(r,hi)],[P(l,hi,d),P(r,hi,d)],[0,-1,0],[[l,hi],[r,hi],[r,hi-d],[l,hi-d]]);if(!entry)q([P(l,lo),P(r,lo)],[P(l,lo,d),P(r,lo,d)],[0,1,0],[[l,lo],[r,lo],[r,lo+d],[l,lo+d]])
     surround(ring(l,r,lo,hi,d),inner,show?26:21)
    }
   }''')
# glazing bars and stonework of the few windows left as geometry
s=F[W];i=s.index("if(!entry&&era58_&&!show&&hw>.3){const mh=(lo+hi)/2;");j=s.index("else if(!entry&&hw>.44){",i)
F[W]=s[:i]+'''if(!entry&&era58_&&!show&&hw>.3){const X0=l+trim,X1=r-trim,Y0=lo+trim,Y1=hi-trim,K=k81,bar=(n,m)=>{for(let q=1;q<n;q++){const u=l+(r-l)*q/n;rect(u-.0125,u+.0125,Y0,Y1,21,depth+.014)}for(let q=1;q<m;q++){const v=lo+(hi-lo)*q/m;rect(X0,X1,v-.0125,v+.0125,21,depth+.016)}};if(K.iron)bar(4,5);else{if(K.six)bar(3,4);else if(K.two)bar(2,1);const v=(lo+hi)/2;rect(X0,X1,v-.024,v+.024,21,depth+.03)}
     if(K.A)face(point(l-.015,hi,.012),point(r+.015,hi,.012),point(r+.14,hi+.3,.012),point(l-.14,hi+.3,.012),19,[[0,l+9],[0,r+9.14],[.3,r+9.14],[.3,l+9]]);if(K.B)rect(l-.13,r+.13,hi,hi+.27,23,.022)
     if(K.C){rect(l-.15,l,lo,hi+.15,23,.03);rect(r,r+.15,lo,hi+.15,23,.03);rect(l,r,hi,hi+.15,23,.03);rect(l-.07,l,lo,hi+.07,23,.05);rect(r,r+.07,lo,hi+.07,23,.05);rect(l,r,hi,hi+.07,23,.05)}
     if(K.D||K.A&&K.q3>=.6)face(point(mid-.085,hi,.045),point(mid+.085,hi,.045),point(mid+.15,hi+.32,.045),point(mid-.15,hi+.32,.045),23,null)}'''+s[j:]
rep(W,"    if(entry)continue\n",'''    if(entry&&era58_&&!show&&!pair54&&hi+.55<end){
     // a doorcase: pilasters, an entablature and a hood with a real underside
     const T=hi+.05,E=T+.24;for(const[p,q]of[[l-.24,l-.05],[r+.05,r+.24]]){rect(p,q,lo,T,23,.06);rect(p-.025,q+.025,lo,lo+.16,23,.085);rect(p-.03,q+.03,T-.07,T,23,.09)}
     rect(l-.27,r+.27,T,E,23,.08)
     const I=[floor,seed,cls,style*32+23],o=.36;emit(point(l-.3,E,.08),point(r+.3,E,.08),point(r+.36,E+.07,o),point(l-.36,E+.07,o),[nx*.3,-1,nz*.3],null,I);rect(l-.36,r+.36,E+.07,E+.15,23,o);emit(point(l-.36,E+.15,o),point(r+.36,E+.15,o),point(r+.36,E+.19,0),point(l-.36,E+.19,0),[0,1,0],null,I)
     for(const[u,k]of[[l-.36,-1],[r+.36,1]])emit(point(u,E+.07,0),point(u,E+.07,o),point(u,E+.15,o),point(u,E+.17,0),[dx*k,0,dz*k],null,I)
    }
    if(entry)continue
''')
# ledges between the floors and the cornice: frieze with dentils, a sloped underside, a front edge, and round the corners
s=F[W];i=s.index("  if(era58_&&!lod&&len>1.6){if(j===0&&floors>1)");j=s.index("  first=end\n",i)
F[W]=s[:i]+'''  if(era58_&&lod<2&&len>1.2&&!bay){const c=emit.c80||[0,0],I=k=>[floor,seed,cls,style*32+k],led=(y0,y1,d)=>{const e0=c[0]*d,e1=len+c[1]*d;rect(-e0,e1,y0,y1,23,d);emit(point(-e0,y1,d),point(e1,y1,d),point(len,y1+.025),point(0,y1+.025),[0,1,0],null,I(23));if(!lod)emit(point(-e0,y0,d),point(e1,y0,d),point(len,y0-.03),point(0,y0-.03),[0,-1,0],null,I(23))}
   if(j===0&&floors>1&&!k81.stk)led(end-.09,end+.05,.055);else if(j===0&&floors>1&&k81.q3<.6)led(end-.06,end+.05,.035);if(j===1&&floors>3&&k81.ash)led(end-.07,end+.04,.045)
   if(j===floors-1&&height>5.2&&end-first>=0){const y=height,big=height>9?1.25:1,o=.3*big,f=.34*big,e0=c[0]*o,e1=len+c[1]*o,s0=c[0]*.035,s1=len+c[1]*.035,Y=y-.14
    if(!lod){face(point(-s0,Y-f,.035),point(s1,Y-f,.035),point(s1,Y,.035),point(-s0,Y,.035),30,[[-s0+50,0],[s1+50,0],[s1+50,f],[-s0+50,f]]);led(Y-f-.05,Y-f,.06)}
    emit(point(-s0,Y,.035),point(s1,Y,.035),point(e1,y-.05,o),point(-e0,y-.05,o),[nx*.4,-1,nz*.4],null,I(23));rect(-e0,e1,y-.05,y+.07,23,o)
    emit(point(-e0,y+.07,o),point(e1,y+.07,o),point(len,y+.1),point(0,y+.1),[0,1,0],null,I(23))
    if(!lod)for(const[on,u,k]of[[!c[0],0,-1],[!c[1],len,1]])if(on)emit(point(u,Y,0),point(u,y-.05,o),point(u,y+.07,o),point(u,y+.1,0),[dx*k,0,dz*k],null,I(23))}
   if(!lod&&height>5&&(k81.ash||k81.stu)&&k81.q2>.45&&len>3)for(const[on,u,k]of[[c[0],0,1],[c[1],len,-1]])if(on){const y1=Math.min(end,height-.55),y0=j?first:Math.max(first,0);if(y1-y0>.5){const w=.44,p=k>0?[u-.03,u+w]:[u-w,u+.03];face(point(p[0],y0,.03),point(p[1],y0,.03),point(p[1],y1,.03),point(p[0],y1,.03),30,[[0,y0+100],[w,y0+100],[w,y1+100],[0,y1+100]])}}
  }
'''+s[j:]
# which ends of a wall are outer corners of the building, with nothing standing against them
rep(W,'const e54=emit67(i);e54.g57=o;','''const e54=emit67(i);e54.g57=o;{const c81=(px,pz,qx,qz,ux,uz)=>{const l=Math.hypot(qx-px,qz-pz);return Zt===0&&l>.4&&((qx-px)*_+(qz-pz)*H)/l<-.35&&!ut(et,px+ux*.5-_*.3,pz+uz*.5-H*.3)?1:0},n5=zt.length,p5=zt[(_t+n5-1)%n5],q5=zt[(_t+2)%n5];e54.c81=[c81(z,E,p5[0],p5[1],-I/O,-T/O),c81(D,R,q5[0],q5[1],I/O,T/O)]}''')
rep(W,'wall67(e54,P[0],P[1],V5[0],V5[1],B,','e54.c80=[x<.01?e54.c81[0]:0,X>O-.01?e54.c81[1]:0];wall67(e54,P[0],P[1],V5[0],V5[1],B,')
# frieze with dentils, corner stones
rep(A,'const old80 = Js(','''const fz80 = m(30),
        qn80 = V(50, T.y).mul(fz80),
        dn80 = V(0.5, Dt(T.x.div(0.26))).mul(V(0.11, T.y)).mul(V(T.y, 0.27)),
        jy80 = Dt(T.y.div(0.36)),
        jq80 = c5(z(0.014).sub(Ve(jy80, z(1).sub(jy80)).mul(0.36)).div(qt).add(0.5)).mul(Ve(z(1), z(0.028).div(qt)));
      Px.assign(Px);
      const old80 = Js(''')
rep(A,'.mul(new80.r.mul(0.2).add(0.9)), m(23).add(m(30)).min(1)));','''.mul(new80.r.mul(0.2).add(0.9)).mul(z(1).sub(fz80.mul(z(1).sub(qn80)).mul(V(0.11, T.y)).mul(V(T.y, 0.27)).mul(z(1).sub(dn80)).mul(0.62).mul(z(1).sub(K(0.05, 0.2, Yt))))).mul(z(1).sub(qn80.mul(jq80).mul(0.55))), m(23).add(fz80).min(1)));''')
rep(A,'new80 = Js(k.xz.add(k.y), 1 / 0.8)','new80 = Js(It(k.x.add(k.z.mul(0.63)), k.y.mul(1.1)), 1 / 0.8)')
rep(A,'Js(It(k.x.add(k.z).mul(0.7), k.y.mul(0.22)), 1 / 1.7)','Js(It(k.x.add(k.z.mul(0.63)).mul(0.7), k.y.mul(0.22)), 1 / 1.7)')
# gutters, parapet edges and fascias: painted wood that has been out, not white plastic
rep(A,'let bO = ge(R.lessThan(0.8), H(0.74, 0.73, 0.7),','let bO = ge(R.lessThan(0.8), H(0.5, 0.49, 0.455),')
# bricks at their real size
rep(A,'XOt=[3,1.8,2,4,2,1,1.15,2,2,2.6,','XOt=[3,1.8,2,4,2,1,1.05,1.5,2,2.6,')
