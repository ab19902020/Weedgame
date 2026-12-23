# one front door per building, properly made
E54=src('entry54.js')
for f in('worker.js','app.js'):
    # the opening: wide enough for a shop's pair of doors; no loose glass and brass on top
    rep(f,"const doorHere=j===0&&door>=.56&&door<=len-.56,detail=!lod&&j<4","const doorHere=j===0&&door>=.56&&door<=len-.56,detail=!lod&&j<4,pair54=show||[6,7,8].includes(cls%32),J54=pair54?Math.min(.96,Math.max(.64,Math.min(door,len-door)-.05)):.64")
    rep(f,"if(!entry){if(b<=door)b=Math.min(b,door-.64);else a=Math.max(a,door+.64)}\n    else{a=Math.max(0,Math.min(a,door-.64));b=Math.min(len,Math.max(b,door+.64))}",
          "if(!entry){if(b<=door)b=Math.min(b,door-J54);else a=Math.max(a,door+J54)}\n    else{a=Math.max(0,Math.min(a,door-J54));b=Math.min(len,Math.max(b,door+J54))}")
    rep(f,"hw=entry?Math.min(.565,mid-a-.015,b-mid-.015)","hw=entry?Math.min(pair54?.9:.565,mid-a-.015,b-mid-.015)")
    rep(f,"rect(l+trim,r-trim,lo+trim,hi-trim,entry?22:show?25:20,depth)","if(!entry)rect(l+trim,r-trim,lo+trim,hi-trim,show?25:20,depth)\n"+E54)
    rep(f,"""    if(entry){
     rect(mid-.32,mid+.32,1.38,1.91,20,depth+.015)
     rect(mid-.16,mid+.16,.93,1.0,24,depth+.035)
     rect(r-.22,r-.163,.86,1.06,24,depth+.025)
    }
    let d=entry?.18:.125
""","    if(entry)continue\n    let d=.125\n")
rep('worker.js','function wall67(emit,x,z,X,Z,n,low,base,top,floor',src('oneDoor.js')+'function wall67(emit,x,z,X,Z,n,low,base,top,floor')
# the same position everywhere: wall, porch, and the record the insides are built from
rep('worker.js','let D=D0??(E<4.7?.5:Ut%2?.27:.73),R=zt+E*D;','let D=door54(D0,0,Rt,E,Ut,Mt,S0),R=zt+E*D;')
rep('worker.js','(z0=Ut+1e3*Math.round((zt+E*(D0??.72))*4))','(z0=Ut+1e3*Math.round((zt+E*door54(D0,1,Rt,E,Ut,Mt,S0))*4))')
rep('worker.js','seed54+=1000*Math.round(4*O*(D0??(O<4.7?.5:Ut%2?.27:.73)));','seed54+=1000*Math.round(4*O*door54(D0,0,Rt,O,Ut,Mt,S0));')
rep('worker.js','Zt===0&&_t===x0&&O>=1.25?(D0??(F0?.72:O<4.7?.5:Ut%2?.27:.73))*O:-1,','Zt===0&&_t===x0&&O>=1.25?door54(D0,F0,Rt,O,Ut,Mt,S0)*O:-1,')
rep('worker.js','wall67(emit67(i),z,E,D,R,B,gt,tt,q,S0,Ut,m0,N,','{const e54=emit67(i);if(!n&&_t===x0&&Zt===0)e54.ground=(X5,Z5)=>{const y5=o(X5,Z5);return y5>-1e4?y5:null};wall67(e54,z,E,D,R,B,gt,tt,q,S0,Ut,m0,N,')
rep('worker.js','!!(F0&&X),W===3||Rt===13||eo&&Mt<2.25,n),H0&&It(','!!(F0&&X),W===3||Rt===13||eo&&Mt<2.25,n)}H0&&It(')
rep('worker.js','j.push(m0,S0,D+s,R+a,I,T,Ut,x0,Mt)}else j.push(m0,S0,0,0,0,0,Ut,x0,Mt);','j.push(m0,S0,D+s,R+a,I,T,Ut,x0,Mt)}else{const e5=!n&&x0>=0&&(F0||Rt===6||Rt===7||Rt===8)&&lo(qt,x0);if(e5){const u5=door54(D0,F0,Rt,e5.L,Ut,Mt,S0);j.push(m0,S0,e5.x0+(e5.x1-e5.x0)*u5+s,e5.z0+(e5.z1-e5.z0)*u5+a,e5.nx,e5.nz,Ut,x0,Mt)}else j.push(m0,S0,0,0,0,0,Ut,x0,Mt)}')
# double-fronted bungalows: a bay each side of the central door
rep('worker.js','if(e.fl>=4.7&&l.bay&&Math.abs(e.dT-(e.dT<.5?.7:.3))*e.fl>2.04){let A=(e.dT<.5?.7:.3)*e.fl,','const mid54=Math.abs(e.dT-.5)<.02&&e.fl>=6.7;for(const f5 of mid54?(i%3?[.2,.8]:[.2]):[e.dT<.5?.7:.3])if(e.fl>=4.7&&l.bay&&(mid54||Math.abs(e.dT-f5)*e.fl>2.04)){let A=f5*e.fl,')
rep('worker.js','bay:x&&e>=2.4&&t===2&&b<50&&o%5!==0,','bay:x&&e>=2.4&&(t===2?b<50&&o%5!==0:b<45&&o%4!==0),')

# the insides follow the wall's door, and nothing hangs a second one
rep('app.js','W=(d===1||d===2)&&!u&&(r[c+4]!==0||r[c+5]!==0)','W=r[c+4]!==0||r[c+5]!==0')
rep('app.js','s=t.auto&&t.paint!=null&&Math.abs(t.paint-e.site.doorX)<.6?t.paint:e.site.doorX,i=','s=(t.auto&&t.paint!=null&&(t.o=[t.o[0]+t.ax[0]*(t.paint-e.site.doorX),t.o[1]+t.ax[1]*(t.paint-e.site.doorX)],t.paint=e.site.doorX),e.site.doorX),i=')
rep('app.js','a=s/2-.55,r=s/2+.55;o14.site.doorX=s/2,o14.exit.x=s/2;','D54=t.auto?ks(t.doorX,Math.min(2.7,s/2),Math.max(s-2.7,s/2)):s/2,a=D54-.55,r=D54+.55;o14.site.doorX=D54,o14.exit.x=D54;')
rep('app.js','let A=new Gt;A.position.y=u,p.add(A);' if F['app.js'].count('let A=new Gt;A.position.y=u,p.add(A);') else 'm=null,A=new Gt;A.position.y=u,p.add(A);','m=null,A=new Gt;A.position.y=u,p.add(A);if(t.auto&&t.paint!=null)return this.wallDoor54(t,e,n,r,h);')
rep('app.js','doorHole(t,e,s,i){this._holeMats||=','wallDoor54(t,e,n,r,h){this.outside.add(e);const y={group:e,ring:n,disc:r,holder:null,accent:null,ringY:null,leaf:null,backLeaf:null};return h!=null&&(e.position.y=h,y.ringY=h),y}doorHole(t,e,s,i){this._holeMats||=')
rep('app.js','function Mgt(o14,t){if(o14.back=null,!$u(t)||o14.party.has("y1"))return;','function Mgt(o14,t){o14.back=null;return;')
before('app.js','function qdt(){let o14=wUt(),t=hM();',src('doorLook.js'))
rep('app.js','Xe=Q(Xe,g6,m(22))','const door54=doorLook54(T,Yt,qt,a,Ki);Xe=Q(Xe,door54.col,m(22))')
rep('app.js','t.emissiveNode=Y4t.add(H4t).add(m(29)','t.emissiveNode=Y4t.add(H4t).add(m(22).mul(door54.glass).mul(H(1,.6,.28)).mul(Z.night).mul(V(.45,Ki(a.add(12.9)))).mul(.55)).add(m(29)')
# a door in the narrow part of an L-shaped building: use the biggest room that the door opens into, not the biggest anywhere
rep('app.js','function NZt(o14,t,e,s,i,n,a){','function NZt(o14,t,e,s,i,n,a,q5){')
rep('app.js','v=M*(x-w);v>m.A&&(m={A:v,','v=M*(x-w);v>m.A&&(!q5||r+w*d+q5<=-.55&&r+x*d-q5>=.55&&c+(A+1-M)*d+q5<=2.15)&&(m={A:v,')
rep('app.js','E=NZt(e,s,i,x,b,v,M);if(!E)return','E=NZt(e,s,i,x,b,v,M);{const q5=g==="office"||g==="warehouse"?.5:.3;if(E&&(E.v0+q5>2.2||E.u0+q5>-.5||E.u1-q5<.5))E=NZt(e,s,i,x,b,v,M,q5)||E}if(!E)return')
rep('app.js','shop:[4.5,5],office:[10,8]','shop:[4.5,4.6],office:[10,8]')
