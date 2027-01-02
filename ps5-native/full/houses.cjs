// More of a building is really there on the console. The game draws the windows of ordinary walls in the wall's material, recess included; what stands proud of the wall
// was flat too. Here the near world gets it as shapes: sills, lintels, surrounds, hoods, plinths, courses, piers, pipes with their hoppers and brackets, boxes, vents and dishes.
// The same numbers per building as the game's own (kind81, q81), so the painted part and the built part are the same house.
module.exports=src=>{
 const put=(from,to)=>{if(src.split(from).length!==2)throw Error('dev-87 houses mismatch: '+from.slice(0,70));src=src.replace(from,()=>to)}
 put('e54.g57=o;{const c81','e54.g57=o;e54.near14={flat:!fo};e54.hid14=(px,pz,y)=>(lt.get(K(px,pz))||[]).some(k=>k!==et&&y<b[k*f]+x+b[k*f+2]&&V0(ot[k][0],px,pz)&&!ot[k].some((g,i)=>i>0&&V0(g,px,pz)));{const c81')
 // Two buildings of the map often overlap by a hand. The ledges of the one behind came out through the wall in front: bits of stone hanging on a wall without a window
 put('    let d=fr83?.07:.125\n',`    if(emit.hid14&&hidden14(emit,point,l,r,lo,base))continue\n    let d=fr83?.07:.125\n`)
 // rain pipes hung free in the air below the edge of the roof; relief14 puts them on the wall
 put('ut&&ot===-1)for(let Mt of[at,nt])','ut&&ot===-9)for(let Mt of[at,nt])')
 put(' if(runs58.length){const M=new Map,out=[];',' if(emit.near14&&!lod&&!bay)relief14({emit,rect,face,point,len,height,bottom,base,floor,seed,cls:cls%32,style,door,shop,runs:runs58,k81,era:era58_,floors,n,dx,dz,info:k=>[floor,seed,cls,style*32+k]});\n if(runs58.length){const M=new Map,out=[];')
 put('function emit67(mesh){',String.raw`function hidden14(emit,point,l,r,y,base){for(const u of[l+.04,(l+r)/2,r-.04])for(const d of[.03,.09,.14]){const p=point(u,0,d);if(emit.hid14(p[0],p[2],base+y))return true}return false}
function relief14(W){
 const{emit,rect,face,point,len,height,bottom,base,floor,seed,cls,door,runs,k81,era,n,dx,dz,info}=W,nx=n[0],nz=n[2],c=emit.c80||[0,0],A=emit.f83?emit.f83[0]:0,B=emit.f83?emit.f83[1]:0,shop=W.shop
 const r=k=>{let h=Math.imul(Math.round(seed)%100000+k*7919,374761393)^Math.imul(Math.round(len*64)+k,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
 const b=k=>{let h=Math.imul(Math.round(seed)%1000+k*977,1597334677);h=Math.imul(h^h>>>15,2246822519);return((h^h>>>13)>>>0)/4294967296}
 // a bar standing d proud of the wall: front, top, underside and what shows of its ends
 const hid=(a,e,y)=>!!emit.hid14&&hidden14(emit,point,a,e,y,base)
 // the parts of a long stretch that no other building covers
 const seen=(a,e,y,f)=>{const L=e-a;if(L<1.6){if(!hid(a,e,y))f(a,e);return}const N=Math.ceil(L/1.1);let s=-1;for(let i=0;i<=N;i++){const on=i<N&&!hid(a+L*i/N,a+L*(i+1)/N,y);if(on&&s<0)s=i;if(!on&&s>=0){f(a+L*s/N,a+L*i/N);s=-1}}}
 const bar=(a,e,y0,y1,d,k,ends=true,d0=0)=>{if(e-a<.01||y1-y0<.005)return;seen(a,e,(y0+y1)/2,(p,q)=>bar1(p,q,y0,y1,d,k,ends||p>a+.01||q<e-.01,d0))}
 const bar1=(a,e,y0,y1,d,k,ends,d0)=>{rect(a,e,y0,y1,k,d);const I=info(k);emit(point(a,y1,d),point(e,y1,d),point(e,y1,d0),point(a,y1,d0),[0,1,0],[[a,0],[e,0],[e,d],[a,d]],I);emit(point(a,y0,d),point(e,y0,d),point(e,y0,d0),point(a,y0,d0),[0,-1,0],[[a,0],[e,0],[e,d],[a,d]],I)
  if(ends)for(const[u,s]of[[a,-1],[e,1]])emit(point(u,y0,d0),point(u,y0,d),point(u,y1,d),point(u,y1,d0),[dx*s,0,dz*s],[[u,y0],[u+d,y0],[u+d,y1],[u,y1]],I)}
 const clear=(a,e)=>!(door>=0&&a<door+1.25&&e>door-1.25)&&!(shop&&B>A&&a<B+.1&&e>A-.1),home=cls<=2,style=W.style%32,metal=style===8||style===7
 // where the windows are, floor by floor
 const wins=[];for(const R of runs)for(let k=R.k0;k<R.k1;k++){const hw=(R.K%32)*.07,h=(Math.floor(R.K/32)%32)*.075,lo=R.j*floor+Math.floor(R.K/1024)*.06;wins.push([R.s+(k+.5)*R.w,hw,lo,h,R.j])}
 const free=(a,e,y0,y1)=>!wins.some(w=>a<w[0]+w[1]+.17&&e>w[0]-w[1]-.17&&y0<w[2]+w[3]+.3&&y1>w[2]-.12)
 if(wins.length<260)for(const[u,hw,lo,h,j]of wins){
  if(hid(u-hw,u+hw,lo))continue
  const l=u-hw,R=u+hw,hi=lo+h
  // the sill, weathered: it falls away from the glass and throws the rain clear
  const s=hw+.075,d=era?.105:.085,y=lo;rect(u-s,u+s,y-.09,y-.012,23,d);emit(point(u-s,y-.012,d),point(u+s,y-.012,d),point(u+s,y+.004,0),point(u-s,y+.004,0),[0,1,0],null,info(23));emit(point(u-s,y-.09,d),point(u+s,y-.09,d),point(u+s,y-.09,0),point(u-s,y-.09,0),[0,-1,0],null,info(23))
  for(const q of[-1,1])emit(point(u+q*s,y-.09,0),point(u+q*s,y-.09,d),point(u+q*s,y-.012,d),point(u+q*s,y+.004,0),[dx*q,0,dz*q],null,info(23))
  if(wins.length>150||j>5)continue
  if(k81.B)bar(l-.13,R+.13,hi,hi+(era?.27:.16),.03,23)
  else if(k81.C){const first=j===1,w=.15;for(const[p,q]of[[l-w,l],[R,R+w]])bar(p,q,lo,hi,.045,23);bar(l-w,R+w,hi,hi+w,.045,23);if(first){bar(l-w,R+w,hi+.15,hi+.2,.07,23);bar(l-.23,R+.23,hi+.2,hi+.31,.19,23)}}
  else if(k81.A){const t=era?.3:.215,o=.14*t/.3,d=.022,uv=[[0,l+9],[0,R+9.14],[t,R+9.14],[t,l+9]];face(point(l-.015,hi,d),point(R+.015,hi,d),point(R+o,hi+t,d),point(l-o,hi+t,d),19,uv);emit(point(l-o,hi+t,d),point(R+o,hi+t,d),point(R+o,hi+t,0),point(l-o,hi+t,0),[0,1,0],null,info(19));for(const[p,q,s]of[[l-.015,l-o,-1],[R+.015,R+o,1]])emit(point(p,hi,0),point(p,hi,d),point(q,hi+t,d),point(q,hi+t,0),[dx*s,-.3,dz*s],null,info(19))}
  if(k81.D||k81.A&&era&&k81.q3>=.6){const y=hi+.32,d=.06;face(point(u-.085,hi,d),point(u+.085,hi,d),point(u+.15,y,d),point(u-.15,y,d),23,null);for(const q of[-1,1])emit(point(u+q*.085,hi,0),point(u+q*.085,hi,d),point(u+q*.15,y,d),point(u+q*.15,y,0),[dx*q,0,dz*q],null,info(23));emit(point(u-.15,y,d),point(u+.15,y,d),point(u+.15,y,0),point(u-.15,y,0),[0,1,0],null,info(23))}
  // a vent or an overflow beside the odd window
  if(home&&r(u*7|0)<.16){const p=R+.34;if(p+.16<len&&free(p,p+.15,hi-.5,hi-.35)&&clear(p,p+.2))bar(p,p+.15,hi-.5,hi-.35,.035,7)}
 }
 if(len<1.6||height<2.2)return
 // the foot of the wall: a plinth with a sloping top, in brick, render or stone. It stops at doors and shop fronts
 {const d=era?.075:.05,t=era?.52:home?.28:.38,I=info(era?30:19);if(!metal){const cuts=[];if(door>=0)cuts.push([door-(era||!home?1.3:.82),door+(era||!home?1.3:.82)]);if(shop&&B>A)cuts.push([A-.02,B+.02]);for(const w of wins)if(w[2]<t+.12)cuts.push([w[0]-w[1]-.1,w[0]+w[1]+.1]);cuts.sort((p,q)=>p[0]-q[0]);let a=-c[0]*d;const E=len+c[1]*d,run=(p,q)=>{if(q-p>=.25)seen(p,q,.3,run1)},run1=(p,q)=>{rect(p,q,bottom,t,era?30:19,d);emit(point(p,t,d),point(q,t,d),point(q,t+.05,0),point(p,t+.05,0),[nx*.5,1,nz*.5],[[p,t],[q,t],[q,t+.07],[p,t+.07]],I);for(const[u,s]of[[p,-1],[q,1]])emit(point(u,bottom,0),point(u,bottom,d),point(u,t,d),point(u,t+.05,0),[dx*s,0,dz*s],null,I)}
   for(const[p,q]of cuts){if(p>a)run(a,Math.min(p,E));a=Math.max(a,q)}run(a,E)}}
 // courses between the floors where the game has none, and a band under the eaves
 if(!era&&W.floors>1&&!metal&&b(1)<(home?.34:.62)){const k=b(2)<.5?19:23,y=floor-.1;if(free(0,len,y-.02,y+.18)&&!(emit.f83&&emit.f83[2]>y))bar(-c[0]*.035,len+c[1]*.035,y,y+.15,.035,k,!(c[0]&&c[1]))}
 if(!era&&!metal&&height>3.2&&b(3)<.7){const y=height-.3;if(free(0,len,y,y+.3)){bar(-c[0]*.03,len+c[1]*.03,y,y+.15,.03,19);bar(-c[0]*.065,len+c[1]*.065,y+.15,y+.3,.065,19)}}
 // long walls with nothing on them: piers up to a corbelled head, recessed panels between
 const top=height-(era?.75:.34);if(!home&&!metal&&len>5){const ups=new Set(wins.map(w=>w[4])),hi=wins.length?Math.max(...wins.map(w=>w[2]+w[3]))+.45:emit.f83?emit.f83[2]+.5:.45,y0=Math.max(hi,ups.size&&!wins.length?0:hi)
  if(top-y0>2.6){const N=Math.max(1,Math.round(len/4.4)),w=len/N,p=.24,d=.11;bar(0,len,y0,y0+.16,.07,23);for(let i=0;i<=N;i++){const u=Math.min(len-p,Math.max(p,i*w));bar(u-p,u+p,y0+.16,top,d,19)}bar(0,len,top-.42,top,d,19,true)
   for(let i=0;i<N;i++){const a=Math.max(p*2,i*w+p),e=Math.min(len-p*2,(i+1)*w-p),m=(a+e)/2;if(r(40+i)<.3){bar(m-.42,m+.42,top-1.35,top-.85,.05,8);for(let q=0;q<5;q++)rect(m-.37,m+.37,top-1.31+q*.09,top-1.27+q*.09,7,.065)}}}}
 // quoins: dressed stones up an outer corner
 if(!metal&&!era&&b(4)<(home?.16:.3)&&height>4.4)for(const[on,u,s]of[[c[0],0,1],[c[1],len,-1]])if(on)for(let y=.55,i=0;y+.3<height-.35;y+=.32,i++){const w=i&1?.42:.24,a=s>0?u-.03:u-w,e=s>0?u+w:u+.03;if(free(a,e,y,y+.3)&&clear(a,e))bar(a,e,y,y+.3,.03,23)}
 // rain water: a hopper under the gutter, a pipe with brackets, a shoe at the foot
 const pipe=(u,y1,k)=>{const d=.1,w=.045;if(hid(u-.12,u+.12,y1*.5)||!clear(u-.15,u+.15)||!free(u-.1,u+.1,.2,y1))return false;for(const[a,e,p,q,N]of[[u-w,u+w,d,d,n],[u-w,u-w,d-.09,d,[-dx,0,-dz]],[u+w,u+w,d-.09,d,[dx,0,dz]]])emit(point(a,bottom+.3,p),point(e,bottom+.3,q),point(e,y1,q),point(a,y1,p),N,null,info(k));for(let y=.9;y<y1-.3;y+=1.8)bar(u-.075,u+.075,y,y+.06,d+.012,k);bar(u-.13,u+.13,y1-.02,y1+.2,.19,k);bar(u-.06,u+.06,bottom+.2,bottom+.32,.17,k);if(!emit.near14.flat&&!era){const P=(s,o,y)=>point(u+s*w,y,o),Y=height-.14;emit(P(-1,.18,y1+.15),P(1,.18,y1+.15),P(1,home?.35:.24,Y),P(-1,home?.35:.24,Y),[nx,-.5,nz],null,info(k));for(const s of[-1,1])emit(P(s,.09,y1+.15),P(s,.18,y1+.15),P(s,home?.35:.24,Y),P(s,home?.26:.15,Y),[dx*s,0,dz*s],null,info(k))}return true}
 if(height>3&&len>2.6&&(c[0]||c[1]||len>7)){const k=home&&b(5)<.45?7:8,y=height-(era?1:.55);let on=false;if(c[1]&&r(6)<.72)on=pipe(len-.2,y,k);if(c[0]&&r(7)<(on?.3:.72))on=pipe(.2,y,k)||on;if(len>11||!on&&len>7)for(let i=1,N=Math.max(2,Math.round(len/11));i<N;i++)for(const q of[0,.5,-.5,1,-1,1.5,-1.5])if(pipe(len*i/N+q,y,k))break}
 // what people screw to a wall
 const spot=(u,y,w,h)=>!hid(u-w,u+w,y)&&u-w>.2&&u+w<len-.2&&free(u-w,u+w,y-h,y+h)
 if(home&&height>4.2&&len>3.5){
  if(r(10)<.3){const u=len*(.2+.6*r(11)),y=height-.95;if(spot(u,y,.34,.34)){const C=point(u,y,.36),K=10,a=.3,t=[dx*.35+nx*.94,.32,dz*.35+nz*.94],l=Math.hypot(...t),N=t.map(v=>v/l),U=[-N[2]/Math.hypot(N[0],N[2]),0,N[0]/Math.hypot(N[0],N[2])],V=[N[1]*U[2]-N[2]*U[1],N[2]*U[0]-N[0]*U[2],N[0]*U[1]-N[1]*U[0]],P=(k,s,o)=>{const q=k/K*6.28319;return C.map((v,i)=>v+(U[i]*Math.cos(q)+V[i]*Math.sin(q))*a*s+N[i]*o)}
   for(let k=0;k<K;k+=2){emit(P(k,1,0),P(k+1,1,0),P(k+2,1,0),C.map((v,i)=>v-N[i]*.07),N,null,info(8));emit(P(k,1,-.006),P(k+1,1,-.006),P(k+2,1,-.006),C.map((v,i)=>v-N[i]*.08),N.map(v=>-v),null,info(8))}bar(u-.02,u+.02,y-.02,y+.02,.3,8);bar(u-.05,u+.05,y-.12,y+.12,.02,8)}}
  if(r(12)<.55&&door>=0){const u=door+(r(13)<.5?-1:1)*1.05;if(spot(u,1.78,.09,.14))bar(u-.055,u+.055,1.66,1.9,.13,8)}
  if(r(14)<.5){const u=len*(.1+.8*r(15));if(clear(u-.3,u+.3)&&spot(u,.78,.24,.3))bar(u-.22,u+.22,.5,1.06,.16,7)}
  for(let i=0;i<Math.min(8,len/1.9);i++){const u=.9+i*1.9;if(u<len-.3&&clear(u-.2,u+.2)&&free(u-.12,u+.12,.34,.42))rect(u-.11,u+.11,.34,.41,10,.006)}}
 if(!home&&height>4&&len>4){const y=Math.min(height-1,floor+.55);if(r(20)<.55){const u=len*(.12+.76*r(21));if(spot(u,y,.2,.22)){bar(u-.16,u+.16,y-.17,y+.17,.11,7);rect(u-.11,u+.11,y-.03,y+.09,8,.113)}}
  if(!shop&&door<0&&cls!==9)for(let i=0;i<Math.min(3,len/9);i++)if(r(24+i)<.4){const u=len*(.1+.8*r(27+i)),y=Math.min(height-.9,floor*(1+(r(30+i)*Math.max(0,W.floors-1)|0))-.5);if(spot(u,y,.5,.36)){bar(u-.44,u+.44,y-.3,y+.3,.34,7,true,.06);bar(u-.33,u-.29,y-.38,y-.3,.3,8);bar(u+.29,u+.33,y-.38,y-.3,.3,8);rect(u-.37,u+.2,y-.24,y+.24,8,.343)}}}
}
function emit67(mesh){`)
 return src}
