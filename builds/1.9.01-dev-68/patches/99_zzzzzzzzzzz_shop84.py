# a shop front is one piece of joinery between its two pilasters: riser, glass, transom lights, door; the wall starts beside and above it
A='app.js';W='worker.js'
rep(W,'wall67(e54,P[0],P[1],V5[0],V5[1],B,',"e54.f83=null;if(ba===tt&&Zt===0&&F0)for(let q=v.length-1;q>=0&&v[q].bi===et;q--){const s8=v[q],p8=(a,b)=>[(a-z)*I/O+(b-E)*T/O,Math.abs((a-z)*T/O-(b-E)*I/O)],a8=p8(s8.x0,s8.z0),b8=p8(s8.x1,s8.z1);if(a8[1]<.3&&b8[1]<.3){e54.f83=[Math.min(a8[0],b8[0])-x,Math.max(a8[0],b8[0])-x,s8.dy,s8.h];break}}wall67(e54,P[0],P[1],V5[0],V5[1],B,")
rep(W,'''  const cells=[],W81=len/bays
  if(doorHere&&!show&&!bay){''','''  const cells=[],W81=len/bays,f83=show&&emit.f83,A83=f83&&Math.max(0,f83[0]),B83=f83&&Math.min(len,f83[1]),front=!!f83&&B83-A83>2&&(!doorHere||door-J54>A83+.12&&door+J54<B83-.12),yT=front?Math.min(end-.06,f83[2]+.12):end
  if(front){
   const wall=(s,e)=>{const L=e-s;if(L<=.0001)return;const N=Math.min(12,Math.max(1,Math.round(L/2.9))),w=L/N;for(let k=0;k<N;k++)cells.push({a:s+k*w,b:k===N-1?e:s+(k+1)*w,w,s,k,run:true,plain:true,blank:L<1.6})}
   const glass=(s,e)=>{const L=e-s;if(L<=.0001)return;if(L<.8){cells.push({a:s,b:e,w:L,s,k:0,fill:true});return}const N=Math.max(1,Math.round(L/(lod?4:2.3))),w=L/N;for(let k=0;k<N;k++)cells.push({a:s+k*w,b:k===N-1?e:s+(k+1)*w,w,s,k,front:true})}
   const a=A83+.24,b=B83-.24;wall(0,A83);cells.push({a:A83,b:a,w:.24,s:A83,k:0,fill:true})
   if(doorHere){glass(a,door-J54);cells.push({a:door-J54,b:door+J54,entry:true,w:2*J54,s:door-J54,k:0,front:true});glass(door+J54,b)}else glass(a,b)
   cells.push({a:b,b:B83,w:.24,s:b,k:0,fill:true});wall(B83,len)
  }else if(doorHere&&!show&&!bay){''')
rep(W,'''  for(const{a,b,entry,w,s,k,run,blank}of cells){
   if(b<=a)continue
''','''  const show81=show
  for(const{a,b,entry,w,s,k,run,blank,plain,fill,front:fr83}of cells){
   if(b<=a)continue
   const show=show81&&!plain
   if(fill){const y=Math.max(first,-.06);rect(a,b,first,y);rect(a,b,y,yT,26);rect(a,b,yT,end);continue}
''')
rep(W,"commercial?3.8:2.95))))\n","commercial?3.8:2.95))))\n")
rep(W,"let l=mid-hw,r=mid+hw,lo=entry?","if(fr83&&!entry)hw=(b-a)/2-.05;let l=mid-hw,r=mid+hw,lo=entry?")
rep(W,"const mid=entry?door:(a+b)/2,hw=entry?","const mid=entry?door:(a+b)/2;let hw=entry?")
rep(W,"   if(era58_&&!show&&!entry){const top=j===floors-1&&j>1;","   if(fr83&&!entry)hi=Math.max(hi,Math.min(yT-.14,3.1))\n   if(era58_&&!show&&!entry){const top=j===floors-1&&j>1;")
rep(W,'''   if(lod)surround(ring(a,b,first,end,0),inner,19)
   else{
    surround(ring(a,b,first,end,0),outer,19)''','''   if(fr83){const y=Math.min(lo-.01,Math.max(first,-.06));rect(a,b,first,y);rect(a,b,yT,end);surround(ring(a,b,y,Math.max(yT,hi+.05),0),lod?inner:outer,26)
    if(entry&&!lod&&yT-hi>.42)rect(l+.03,r-.03,hi+.1,yT-.14,25,.004)}
   else if(lod)surround(ring(a,b,first,end,0),inner,19)
   else surround(ring(a,b,first,end,0),outer,19)
   if(!lod){''')
rep(W,"rect(l+trim,r-trim,hi-.374,hi-.325,show?26:21,depth+.04)","if(!fr83)rect(l+trim,r-trim,hi-.374,hi-.325,show?26:21,depth+.04);else if(hi>2.5)rect(l+trim,r-trim,2.12,2.17,26,depth+.05)")
rep(W,"    if(show&&!entry&&lo-first>.2){rect(l,r,Math.max(first,j*floor-.3),lo-.075,26,.02);","    if(show&&!entry&&lo-first>.2){if(!fr83)rect(l,r,Math.max(first,j*floor-.3),lo-.075,26,.02);")
# corner stones reach the ground
rep(W,"y0=j?first:Math.max(first,0);if(y1-y0>.5)","y0=first;if(y1-y0>.5)")
# several businesses in one building: their signs stand beside each other, never on top of each other
rep(W,";[f,h,c,u]=fit62\n",''';{const hit=q=>{const L=Math.hypot(q[2]-q[0],q[3]-q[1])||1,dx=(q[2]-q[0])/L,dz=(q[3]-q[1])/L,T=(x,z)=>[(x-q[0])*dx+(z-q[1])*dz,Math.abs((z-q[1])*dx-(x-q[0])*dz)],on=(a,b,c,d)=>{const A=T(a,b),B=T(c,d);return A[1]<.9&&B[1]<.9&&Math.min(L,Math.max(A[0],B[0]))-Math.max(0,Math.min(A[0],B[0]))>.05};for(let k=0;k<o.length;k+=7)if(on(o[k],o[k+1],o[k+2],o[k+3]))return s[k/7].split("\\0")[0]===M?2:1;for(const w of n)if(on(w.x0,w.z0,w.x1,w.z1))return 1;return 0};
 let H=hit(fit62);if(H===2)continue;if(H){const L=Math.hypot(c-f,u-h)||1,dx=(c-f)/L,dz=(u-h)/L;let ok=null;for(let k=1;k<=36&&!ok;k++)for(const e of[k*.5,-k*.5]){const q=snap62(m,f+dx*e,h+dz*e,c+dx*e,u+dz*e);if(q&&Math.hypot(q[2]-q[0],q[3]-q[1])>1.6&&!hit(q)){ok=q;break}}if(!ok)continue;fit62=ok}}
[f,h,c,u]=fit62
''')
# old glass mirrors walls, not a comb of stripes
rep(A,"win=V(.55,Dt(az.mul(41))).mul(V(.45,Dt(r.y.div(hz).mul(5.3))))","win=K(.42,.6,Dt(az.mul(23).add(w.x.add(w.z).mul(.05)))).mul(K(.35,.55,Dt(r.y.div(hz).mul(3.1))))")
rep(A,"Q(z(1),z(.55),win)).mul(H(Z.horizon)).mul(day)","Q(z(1.06),z(.8),win)).mul(H(Z.horizon)).mul(day)")
rep(W,'const I81=[floor,seed,cls,style*32+19],','const I81=[floor,seed,cls,style*32+(fr83?26:19)],')
rep(W,'''    let d=.125
    face(point(l,lo,d),point(r,lo,d),point(r,lo,0),point(l,lo,0),23)
    rect(l,r,lo-.075,lo,23,d)''','''    let d=fr83?.07:.125
    face(point(l,lo,d),point(r,lo,d),point(r,lo,0),point(l,lo,0),fr83?26:23)
    rect(l,r,lo-.075,lo,fr83?26:23,d)''')
