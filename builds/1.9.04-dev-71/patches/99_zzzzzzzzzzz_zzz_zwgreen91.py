# (dev-68) garden bushes: the leafy instanced bush (20 triangles) instead of green balls (284); hedges with leaves outside and a dark core
rep(W,'plant90=n?null:new Wo(1);let g0=','plant90=n?null:new Wo(1);bush91=n?null:[];let g0=')
rep(W,'let plant90=null,far90=false;','let plant90=null,far90=false,bush91=null;')
rep(W,'function Jo(t,e,n,o,s){','function Jo(t,e,n,o,s){if(bush91&&t===mesh90){const h=Math.abs(Math.sin(e*12.9898+o*78.233)*43758.5453)%1,k=h<.4?0:h<.62?2:h<.82?1:h<.92?5:3;bush91.push(e,n,o,s*(1.12+h*.3),s*(.5+h*.16),s*(1.3-h*.2),h*6.28,8+k);return}')
rep(W,'n||D0(10,Kt,St,Nt','n||bush91||D0(10,Kt,St,Nt')
rep(W,'if(h.bushes=E.bushes,E.trees.length){','if(h.bushes=E.bushes,bush91?.length&&(h.bushes=Float32Array.of(...h.bushes,...bush91)),E.trees.length){')
# hedges: more leaves, a narrower and lower core near by
rep(W,'let C=m*(1.02+i()*.12);l.push(v,n(v,w)+C*.5,w,y/g*.95+.35,C*.6,p*1.3+.3,k,2)','let C=m*(1.02+i()*.1);l.push(v,n(v,w)+C*.5,w,y/g*1.12+.4,C*.62,p*1.42+.34,k+(i()-.5)*.2+(F&1?Math.PI:0),2)')
rep(W,'g=Math.max(1,Math.round(y/1.5)),k=Math.atan2(u-h,c-f)','g=Math.max(1,Math.round(y/1.1)),k=Math.atan2(u-h,c-f)')
rep(W,'if(Ct===3&&x0.push(Kt[0],Kt[1],Yt[0],Yt[1],mt,xt),!n){J0([Kt,Yt],xt,mt,Ct,','if(Ct===3&&x0.push(Kt[0],Kt[1],Yt[0],Yt[1],mt,xt),!n){J0([Kt,Yt],Ct===3?xt*.55:xt,Ct===3?mt*.8:mt,Ct,')
# absolute height for those that stand in a trough
rep(A,'n=i>=1?s:Math.floor(s*i);if(!n)return;let a=HD(this.imPool,this.bushGeo','n=i>=1?s:Math.floor(s*i);if(i<1)for(let q=7;q<e.length;q+=8)e[q]>=8&&n++;n=Math.min(n,s);if(!n)return;let a=HD(this.imPool,this.bushGeo')
rep(A,'if(i<1&&e[A*8+7]!==2&&A*.6180339887%1>i)continue;','if(i<1&&e[A*8+7]!==2&&e[A*8+7]<8&&A*.6180339887%1>i)continue;')
rep(A,'w=y!=null?y+b*.65-.14:e[A*8+1];','w=e[A*8+7]>=8?e[A*8+1]+b*.72:y!=null?y+b*.65-.14:e[A*8+1];')
rep(A,'let M=p[e[A*8+7]|0]||p[0],','let M=p[(e[A*8+7]|0)%8]||p[0],')
before(A,'function Wdt(){',src('leaf91.js'))
rep(A,'w=deck90(track90(cast58(Q(g,b.mul(y),x),h,s,e,t),h,s,t,e),h,s,t,e),M=','L91=V(2.5,t).mul(V(t,3.5)).add(V(17.5,t).mul(V(t,18.5))).add(V(21.5,t).mul(V(t,22.5))).toVar(),w=foliage91(deck90(track90(cast58(Q(g,b.mul(y),x),h,s,e,t),h,s,t,e),h,s,t,e),t,L91),M=')
rep(A,'o14.roughnessNode=Q(Q(Q(v.b.mul(.3).add(.62),z(.45),M),z(.35),E),Q(T,z(.3),M),i),','o14.roughnessNode=Q(Q(Q(Q(v.b.mul(.3).add(.62),z(.45),M),z(.35),E),Q(T,z(.3),M),i),z(.92),L91),')
# nothing grows up through a bridge or viaduct
before(W,'function Rr(t,e,n,o,s,a){','''function under91(Q,x,z,y){for(let i=0;i<Q.length;){const n=Q[i],w=Q[i+2]/2+1.7;i+=3;for(let k=0;k<n-1;k++){const a=i+k*3,ax=Q[a],az=Q[a+2],dx=Q[a+3]-ax,dz=Q[a+5]-az,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/L));if(Math.hypot(x-ax-dx*t,z-az-dz*t)<w){const h=Q[a+1]+(Q[a+4]-Q[a+1])*t-y;if(h>.6&&h<9.5)return true}}i+=n*3}return false}
''')
rep(W,'y(E,D,.9)||F(E,D,.9)||arena58(E+o,D+s)||','y(E,D,.9)||F(E,D,.9)||under91(qt,E,D,x(E,D))||arena58(E+o,D+s)||')
rep(W,'(D,R,I)=>y(D,R,I)||F(D,R,I)||arena58(D+o,R+s)','(D,R,I)=>y(D,R,I)||F(D,R,I)||under91(qt,D,R,x(D,R))||arena58(D+o,R+s)')
rep(W,'!es(m0[z]+o,m0[z+2]+s,.6)&&wo.push(','!es(m0[z]+o,m0[z+2]+s,.6)&&!under91(qt,m0[z],m0[z+2],m0[z+1])&&wo.push(')
# (dev-68) joke names for the chains of the new cities
import re as _re,json as _json
_L=[]
for _l in src('brands91.txt').splitlines():
    if '=' not in _l: continue
    _a,_b=_l.split('=',1);_p=_re.sub(r"([.*+?^${}()|\[\]\\/])",r"\\\1",_a.lower()).replace("'","[\u2019']?")
    _L.append('['+_json.dumps(_a,ensure_ascii=False)+','+_json.dumps(_p,ensure_ascii=False)+','+_json.dumps(_b,ensure_ascii=False)+(',{whole:!0}' if len(_a)<9 or ' ' not in _a or _a=='All Saints' else '')+']')
rep(W,'["UPS","UPS","UPSet",{cs:!0}]],xn=','["UPS","UPS","UPSet",{cs:!0}],'+','.join(_L)+'],xn=')
rep(A,'["UPS","UPS","UPSet",{cs:true}]],bdt=','["UPS","UPS","UPSet",{cs:true}],'+','.join(_L)+'],bdt=')
# a wall that carries a shop's board is a shop front, not a blank wall for painters
before(W,'function blind76(x,z,L,','''let sg91=null;function shop91(b,ax,az,bx,bz){const S=sg91;if(!S)return false;const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz)||1;for(let i=0;i+6<S.length;i+=7){if((S[i+5]|0)!==b)continue;const x=(S[i]+S[i+2])/2-ax,z=(S[i+1]+S[i+3])/2-az,u=(x*dx+z*dz)/L;if(Math.abs(x*dz-z*dx)/L<2.2&&u>-1&&u<L+1)return true}return false}
function unpaint91(A,D,o,s){if(!A||!A.length||!D||!D.length)return A;const R=[];for(let i=0;i+9<A.length;i+=10){const dx=A[i+2]-A[i],dz=A[i+3]-A[i+1],L=Math.hypot(dx,dz)||1;let on=false;for(let k=0;k+6<D.length&&!on;k+=7){const x=(D[k]+D[k+2])/2+o-A[i],z=(D[k+1]+D[k+3])/2+s-A[i+1],u=(x*dx+z*dz)/L;on=Math.abs(x*dz-z*dx)/L<1.1&&u>-.5&&u<L+.5}if(!on)for(let q=0;q<10;q++)R.push(A[i+q])}return new Float32Array(R)}
''')
rep(W,'blind76((z+D)/2+s,(E+R)/2+a,O,','!shop91(et,z,E,D,R)&&blind76((z+D)/2+s,(E+R)/2+a,O,')
rep(W,'art76L=[];let a=zr(o,s,e.lod);','art76L=[];sg91=s.sg;let a=zr(o,s,e.lod);')
rep(W,'a.art76=new Float32Array(art76L),','a.art76=unpaint91(new Float32Array(art76L),a.signs&&a.signs.data,o.ix*256,o.iz*256),')
# roads know their lanes: uv = (lanes from the centre line, how sure); junctions and squares fade out
before(W,'function kerb58(X,Z,C5){','''function lane91(g,o,s,far){const U=g.uv,P=g.position,X=g.extra,c=L&&L.cut;U.fill(0);if(far||!c||!c.grid||!X)return;const S=c.seg;
 for(let v=0;v+2<g.count;v+=3){if(X[v]!==0||X[v+1]!==0||X[v+2]!==0)continue;const cx=(P[v*3]+P[v*3+3]+P[v*3+6])/3+o,cz=(P[v*3+2]+P[v*3+5]+P[v*3+8])/3+s,G=c.grid.get(Math.floor(cx/$t)*65536+Math.floor(cz/$t));if(!G)continue;
  let b=-1,bd=.3,bx=0,bz=0;for(const f of G){const i=f*Io,dx=S[i+3]-S[i],dz=S[i+5]-S[i+2],l=Math.hypot(dx,dz);if(l<.05)continue;const u=((cx-S[i])*dx+(cz-S[i+2])*dz)/l,e=Math.max(0,-u,u-l),d=Math.hypot(((cx-S[i])*dz-(cz-S[i+2])*dx)/l,e*3)-S[i+6];if(d<bd){bd=d;b=i;bx=dx/l;bz=dz/l}}
  if(b<0)continue;const hw=S[b+6],lw=hw/Math.max(1,Math.round(hw/3.5));for(let k=0;k<3;k++){const x=P[(v+k)*3]+o,z=P[(v+k)*3+2]+s;let w=1;for(const f of G){const i=f*Io;if(S[i+7]===S[b+7])continue;const dx=S[i+3]-S[i],dz=S[i+5]-S[i+2],l=Math.hypot(dx,dz);if(l<.05||Math.abs(dx*bz-dz*bx)/l<.3)continue;const u=Math.max(0,Math.min(l,((x-S[i])*dx+(z-S[i+2])*dz)/l)),d=Math.hypot(x-S[i]-dx/l*u,z-S[i+2]-dz/l*u)-S[i+6];w=Math.min(w,Math.max(0,(d-.6)/6))}
   U[(v+k)*2]=((x-S[b])*bz-(z-S[b+2])*bx)/lw;U[(v+k)*2+1]=w}}}
// hard ground between a pavement and a building is paved like the pavement (cities and town centres)
function pave91(C,on){if(!on)return C;const N=16384,far=q=>{const D=new Uint8Array(N).fill(9);let F=[];for(let n=0;n<N;n++)if(q(C[n])){D[n]=0;F.push(n)}for(let d=1;d<=5;d++){const G=[];for(const n of F){const k=n&127;for(const m of[k?n-1:-1,k<127?n+1:-1,n-128,n+128])if(m>=0&&m<N&&D[m]===9&&C[m]===17){D[m]=d;G.push(m)}}F=G}return D},A=far(v=>v===2||v===12),B=far(v=>v===3);for(let n=0;n<N;n++)if(C[n]===17&&A[n]<9&&B[n]<9&&A[n]+B[n]<=6)C[n]=2;return C}
''')
rep(W,'lc:LC5=new Uint8Array(i),','lc:LC5=pave91(new Uint8Array(i),t.core||isle57(t.ix,t.iz)),')
rep(W,'h.ground=tt.pack(),settle88(h.ground,w,r,l),','h.ground=tt.pack(),settle88(h.ground,w,r,l),lane91(h.ground,o,s,n),')
rep(A,"""    return Q(g, g.mul(H(0.72, 0.7, 0.68)), T);
  });""","""    return Q(g, g.mul(Q(H(0.72, 0.7, 0.68), H(1.15, 1.14, 1.12), V(0.62, Dt(y.mul(77))))), T);
  });
  // (dev-68) every lane has its two wheel tracks and a line of oil between them
  g = only58(g, re().y.mul(s).greaterThan(0.01), (g) => {
    const w9 = re().y.clamp(0, 1).mul(s), l9 = Rt(Dt(Rt(re().x)).sub(0.5)), a9 = Js(e.xz, 1 / 17).toVar(), b9 = Js(e.xz, 1 / 1.9).toVar(),
      t9 = z(1).sub(K(0.04, 0.13, Rt(l9.sub(0.24)))), o9 = z(1).sub(K(0.02, 0.13, l9)).mul(K(0.3, 0.75, a9.g.mul(0.6).add(b9.r.mul(0.4))));
    return g.mul(z(1).sub(w9.mul(t9.mul(a9.r.mul(0.2).add(0.12)).add(o9.mul(0.32)))));
  });""")
rep(A,'V(0.91, y)\n        .mul(K(v, v.add(0.006), w))','V(0.8, y)\n        .mul(K(v, v.add(0.006), w))')
# a joke name keeps the trade of the name behind it
rep(W,'jo.size>2e4&&jo.clear(),jo.set(o,e),jo.set(e,e),e}','jo.size>2e4&&jo.clear(),e!==o&&REAL91.set(e.toLowerCase(),o),jo.set(o,e),jo.set(e,e),e}')
before(W,'function ro(t){if(!t)return t;let e=String(t),n=jo.get(e)','var REAL91=new Map;')
rep(W,"return TRM77.get((h^h>>>24)&0xffffff)||''}","const T91=TRM77.get((h^h>>>24)&0xffffff);if(T91)return T91;const R91=REAL91.get(s);return R91&&R91.toLowerCase()!==s?trade77(R91):''}")
