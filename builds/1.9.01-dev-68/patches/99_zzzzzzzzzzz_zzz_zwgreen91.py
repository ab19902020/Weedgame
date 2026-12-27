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
