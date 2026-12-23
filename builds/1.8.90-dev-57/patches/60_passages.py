# roads that go through a building: a real opening instead of a wall across the lane
W='worker.js'
before(W,'function wall67(',src('passage54.js'))
_a='wall67(e54,z,E,D,R,B,gt,tt,q,S0,Ut,m0,N,'
_i=F[W].index(_a);_j=F[W].index('Ht+=O}});{let zt=[],Zt=[];no.f',_i)
_old=F[W][_i:_j]
assert _old.count('wall67(')==1 and 'H0&&It(i,[z,ho,E]' in _old
_new='''const C5=Q5?rest54(Q5,z+s,E+a,D+s,R+a,tt-2.5,q-1.2,cuts54(Q5,z+s,E+a,D+s,R+a,tt-2.5,q-1.2),Zt===0&&_t===x0&&O>=1.25?door54(D0,F0,Rt,O,Ut,Mt,S0)*O:-9):[],W5=(x,X,lo,ba,hi,plain)=>{const p=u=>[z+I/O*u,E+T/O*u],P=p(x),V5=p(X);let dr=Zt===0&&_t===x0&&O>=1.25?door54(D0,F0,Rt,O,Ut,Mt,S0)*O:-1;dr=dr>x&&dr<X&&!plain&&ba===tt?dr-x:-1;wall67(e54,P[0],P[1],V5[0],V5[1],B,lo,ba,hi,S0,Ut,m0,N,dr,!!(F0&&X5&&ba===tt),plain||W===3||Rt===13||eo&&Mt<2.25,n)},X5=X,U5=(x,X)=>{const p=u=>[z+I/O*u,E+T/O*u],P=p(x),K5=p(X);H0&&It(i,[P[0],ho,P[1]],[K5[0],ho,K5[1]],[K5[0],q,K5[1]],[P[0],q,P[1]],B.map(U=>-U),[[Ht+x,0],[Ht+X,0],[Ht+X,1],[Ht+x,1]],[S0,z0,m0,6]),H0&&!n&&X-x>1&&f0(i,[P[0],q,P[1]],[K5[0],q,K5[1]],.24,.11,[S0,z0,m0,7])};
if(!C5.length){W5(0,O,gt,tt,q,!1);U5(0,O)}else{let at5=0;for(const[u0,u1,y0,y1]of[...C5,[O,O,0,0]]){if(u0-at5>.05){W5(at5,u0,gt,tt,q,!1);U5(at5,u0)}if(u1>u0){if(y0-.25-gt>.3)W5(u0,u1,gt,tt,y0-.25,!0);if(!n){const p=u=>[z+I/O*u,E+T/O*u];blind54(i,Q5,p(u0),p(u1),B,s,a,y0-.3,Math.min(q-.05,y1+5),y0-1.5,y1+1.5,[S0,z0,m0])}if(q-(y1+5)>.35){W5(u0,u1,y1+5,y1+5,q,q-y1-5<2);U5(u0,u1)}}at5=u1}cut5=!0}}'''
F[W]=F[W][:_i]+_new+F[W][_j:]
rep(W,'let uo=new Set(T0);no.forEach((zt,Zt)=>{','let cut5=!1;const N5=near54(qt,s,a,tt-2.5,ho+H0);let uo=new Set(T0);no.forEach((zt,Zt)=>{const Q5=Zt===0?N5:null;')
rep(W,'Ht+=O}});{let zt=[],Zt=[];no.f','Ht+=O}});if(cut5&&!n)line54(N5,i,qt,s,a,tt-2.5,q5h(ho,H0),[S0,z0,m0]);{let zt=[],Zt=[];no.f')
F[W]=F[W].replace('q5h(ho,H0)','ho+H0')

# house corners standing in the edge of a lane go back to the kerb
rep(W,'gt.push([l[rt*2]/10,l[rt*2+1]/10]);pt.push(gt)}','gt.push([l[rt*2]/10,l[rt*2+1]/10]);pt.push(tt||b[ft*f+10]===13?gt:kerb54(gt,s,a,b[ft*f]+x,b[ft*f+2],o))}')
rep(W,'$0=Dt>0&&Xt>0&&Wt>0?Gr(no,','$0=Dt>0&&Xt>0&&Wt>0?Gr(no[0].o54?[no[0].o54,...no.slice(1)]:no,')
rep(W,'for(let[E,D]of _t)zt.push(E,D)});let Ht=Yo(zt,Zt.length?Zt:null);for(let _t=0;_t<Ht.length;_t+=3){let z=','for(let[E,D]of fo&&_t.o54||_t)zt.push(E,D)});let Ht=Yo(zt,Zt.length?Zt:null);if(fo&&no[0].o54&&!n)for(let _t=0;_t<Ht.length;_t+=3){let z=[Ht[_t],Ht[_t+1],Ht[_t+2]].map(E=>[zt[E*2],ho-.04,zt[E*2+1]]);X0(i,z[0],z[1],z[2],[0,-1,0],z.map(E=>[E[0],E[2]]),[S0,z0,m0,7])}for(let _t=0;_t<Ht.length;_t+=3){let z=')

# a garage or shed standing squarely in a lane isn't built
rep(W,'!0)),Rt===13)continue;','!0)),Rt===13||ot[et][0].gone54)continue;')
# no door steps out into a lane
rep(W,'e54.ground=(X5,Z5)=>{const y5=o(X5,Z5);','e54.ground=(X5,Z5)=>{if(Q5&&lane54(Q5,X5+s,Z5+a,tt-3,q,.4)!==null)return null;const y5=o(X5,Z5);')
# collision opens for a lane at any height of the building, not only near its base; below a raised lane the wall stays solid
rep(W,'at=(et,ft,pt)=>Y0(et+s,ft+a,pt,.15,.3)||Y0(et+s,ft+a,pt-2.4,.15,.3)||Y0(et+s,ft+a,pt+2.4,.15,.3),nt=(et,ft)=>{','at=(et,ft,pt,tp=pt)=>{if(!Y0(et+s,ft+a,null,.15,.3))return!1;for(let h=-2.4;h<2.5||pt+h<tp-1;h+=2.4)if(Y0(et+s,ft+a,pt+h,.15,.3))return!0;return!1},nt=(et,ft,tp)=>{')
rep(W,'if(at(tt+(Mt-tt)*yt/At,gt+(Dt-gt)*yt/At,ft))return!0','if(at(tt+(Mt-tt)*yt/At,gt+(Dt-gt)*yt/At,ft,tp))return!0')
rep(W,'m.push(C.length/2,qt.length,nt(qt,tt)?ct(qt,wo,tt):wo,tt)','m.push(C.length/2,qt.length,nt(qt,tt,wo)?ct(qt,wo,tt):wo,tt)')
rep(W,'Ot=Rt=>!at(Mt+(At-Mt)*Rt,Dt+(yt-Dt)*Rt,tt),','Ot=Rt=>!at(Mt+(At-Mt)*Rt,Dt+(yt-Dt)*Rt,tt,pt),')
rep(W,'dt&&Wt<0?Wt=Vt:!dt&&Wt>=0&&(Xt(Wt,Vt),Wt=-1)}','dt&&Wt<0?Wt=Vt:!dt&&Wt>=0&&(Xt(Wt,Vt),Wt=-1);if(!dt&&!at(Mt+(At-Mt)*(Vt+Ut)/2,Dt+(yt-Dt)*(Vt+Ut)/2,tt)){const r=Qe(Mt+(At-Mt)*(Vt+Ut)/2+s,Dt+(yt-Dt)*(Vt+Ut)/2+a,null,.15,.3);if(r){const N=near54([[Mt+(At-Mt)*Vt,Dt+(yt-Dt)*Vt],[Mt+(At-Mt)*Ut,Dt+(yt-Dt)*Ut]],s,a,tt+3,pt),y=N&&lane54(N,Mt+(At-Mt)*(Vt+Ut)/2+s,Dt+(yt-Dt)*(Vt+Ut)/2+a,tt+3,pt,.5);y!=null&&y-1.6>tt+1.5&&(m.push(C.length/2,2,y-1.6,tt),C.push(Mt+(At-Mt)*Vt+s,Dt+(yt-Dt)*Vt+a,Mt+(At-Mt)*Ut+s,Dt+(yt-Dt)*Ut+a))}}}')
# no downpipe where the eaves reach out over a lane
rep(W,'M,b,x=0,f=!1,h=[!0,!0]){let c=Math.cos(o)','M,b,x=0,f=!1,h=[!0,!0],over=null){let c=Math.cos(o)')
rep(W,'for(let Mt of[at,nt])f0(t,[Mt[0]+tt*1.2,S-.12','for(let Mt of[at,nt])over&&over(Mt[0],Mt[2])||f0(t,[Mt[0]+tt*1.2,S-.12')
rep(W,'[S0,z0,m0],Rt,Ut,tt,!!n,_t)}','[S0,z0,m0],Rt,Ut,tt,!!n,_t,N5&&((X,Z)=>lane54(N5,X+s,Z+a,tt-3,tt+Mt,.15)!==null))}')
# a road straight through the front of a building leaves no room for a front door there: no way in is offered either
rep(W,'let cut5=!1;','let cut5=!1,nd5=!1;')
rep(W,"cut5=!0}}","cut5=!0;if(Zt===0&&_t===x0&&O>=1.25){const d5=door54(D0,F0,Rt,O,Ut,Mt,S0)*O;C5.some(c=>d5>c[0]&&d5<c[1])&&(nd5=!0)}}}")
rep(W,'j.push(m0,S0,D+s,R+a,I,T,Ut,x0,Mt)}else{','j.push(m0,S0,D+s,R+a,nd5?0:I,nd5?0:T,Ut,nd5?-1:x0,Mt)}else{')
rep(W,'j.push(m0,S0,e5.x0+(e5.x1-e5.x0)*u5+s,e5.z0+(e5.z1-e5.z0)*u5+a,e5.nx,e5.nz,Ut,x0,Mt)','j.push(m0,S0,e5.x0+(e5.x1-e5.x0)*u5+s,e5.z0+(e5.z1-e5.z0)*u5+a,nd5?0:e5.nx,nd5?0:e5.nz,Ut,nd5?-1:x0,Mt)')
