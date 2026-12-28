# (dev-68) the sides of the railway: brick walls, retaining walls, relay boxes; and the list of faces the painters use
A='app.js';W='worker.js'
before(W,'function wall67(emit,',src('rail90.js'))
rep(W,'fr(dt,t.ix,t.iz,o,s);{let z=e.railC,E=0;','fr(dt,t.ix,t.iz,o,s);const lines90=[];{let z=e.railC,E=0;')
rep(W,''' track66(dt,tt,line.slice(0,bridge[1]+1),x)
 track66(dt,tt,line.slice(bridge[2]),x)
}else track66(dt,tt,line,x)''',''' for(const q of[line.slice(0,bridge[1]+1),line.slice(bridge[2])]){track66(dt,tt,q,x);q.length>1&&lines90.push(q)}
}else{track66(dt,tt,line,x);lines90.push(line)}''')
rep(W,'{let z=e.wlC,E=e.wlM,D=0;for(let R=0;R<E.length;R+=3){','const homes90=n?null:houses90(h.buildings,o,s);h.rail90=n?new Float32Array(0):side90({mesh:dt,lines:lines90,ground:x,land:l,busy:(X,Z,r)=>p(X,Z,r)||c(X,Z,r)||arena58(X+o,Z+s),solid:(X,Z,q,r)=>homes90(X,Z,r)||Y0(X+o,Z+s,q,r),city:isle57(t.ix,t.iz),o,s,abuts:d0.abuts,piers:d0.piers,hard:H0});{let z=e.wlC,E=e.wlM,D=0;for(let R=0;R<E.length;R+=3){')
# the outsides of bridges are painted as well
rep(W,'d0={abuts:[],piers:[],','d0={abuts:[],piers:[],sides:[],')
rep(W,'h.abuts=new Float32Array(d0.abuts),','h.abuts=new Float32Array(d0.abuts),h.sides90=new Float32Array(d0.sides),')
rep(W,'Po&&Po.push(Wt[0],Wt[2],Rt[0],Rt[2],Math.max(Ot,Xt)+1.1,Math.min(Ot,Xt)-1.2);','Po&&Po.push(Wt[0],Wt[2],Rt[0],Rt[2],Math.max(Ot,Xt)+1.1,Math.min(Ot,Xt)-1.2);l&&l.sides&&l.sides.push(Wt[0],Wt[2],Rt[0],Rt[2],c[u][0]*K,c[u][1]*K,Math.max(Ot,Xt)-1.2,Math.min(Ot,Xt)+1.1);')
# the track itself: one quad with drawn sleepers and stones, and rails with sides
_w=F[W];_i=_w.index('function bs(t,e){let joints66=');_j=_w.index('var Po=null,oe=[0,0]',_i);F[W]=_w[:_i]+src('rails90.js').strip()+_w[_j:]
before(A,'function Odt() {',src('track90.js'))
rep(A,'let l=ge(t.lessThan(.5),_e(Ke.concrete_wall),ge(t.lessThan(1.5),_e(Ke.brick_red),','let l=ge(t.greaterThan(33.5),_e(Ke.brick_red),ge(t.greaterThan(31.5),_e(Ke.concrete_wall),ge(t.greaterThan(29.5),_e(Ke.gravel),ge(t.lessThan(.5),_e(Ke.concrete_wall),ge(t.lessThan(1.5),_e(Ke.brick_red),')
rep(A,'ge(n.greaterThan(.5),_e(Ke.bark),_e(Ke.concrete_wall))))))),c=ge(t.lessThan(.5),It(s.x,s.y.add(e.y)),','ge(n.greaterThan(.5),_e(Ke.bark),_e(Ke.concrete_wall)))))))))),c=ge(t.greaterThan(31.5),s,ge(t.greaterThan(29.5).or(V(.5,t).mul(V(t,1.5)).mul(V(.7,Rt(Yn.y))).greaterThan(.5)),fd(e),ge(t.lessThan(.5),It(s.x,s.y.add(e.y)),')
rep(A,'s.mul(ge(t.lessThan(3.5).and(t.greaterThan(2.5)),z(2.5),z(1)))),h=jr(l,c),d=H(.42,.32,.24)','s.mul(ge(t.lessThan(3.5).and(t.greaterThan(2.5)),z(2.5),z(1)))))),h=jr(l,c),d=H(.42,.32,.24)')
rep(A,'w=cast58(Q(g,b.mul(y),x),h,s,e,t),','w=deck90(track90(cast58(Q(g,b.mul(y),x),h,s,e,t),h,s,t,e),h,s,t,e),')
rep(A,'T=Q(ge(t.greaterThan(12.5).and(t.lessThan(13.5)),z(.28),z(.5)),z(.82),n)','T=Q(ge(t.greaterThan(29.5),z(.9),ge(t.greaterThan(12.5).and(t.lessThan(13.5)),z(.28),z(.5))),z(.82),n)')
_a=F[A];_i=_a.index('function Vdt() {');_j=_a.index('// the cities\' paving has its own colour',_i);F[A]=_a[:_i]+_a[_i:_j]+"g = only58(g, V(8.5, t).greaterThan(0.001), () => stone90(p, e));\n  "+_a[_j:]
rep(A,'pc56 = i.add(r).add(l).add(n).min(1)','pc56 = i.add(r).add(l.mul(V(t, 8.5))).add(n).min(1)')
rep(A,'let Ht = Q(H(0.27, 0.26, 0.24), H(0.6, 0.57, 0.52), zD(j));','{ const R90 = V(8.5, B).mul(V(B, 9.5)); X = only58(X, R90.greaterThan(0.001), (X) => stone90(j, e).mul(Q(H(1), H(0.62, 0.84, 0.42), K(0.52, 0.72, Js(e.xz, 1 / 3.1).b).mul(0.8)))); }\n  let Ht = Q(H(0.27, 0.26, 0.24), H(0.6, 0.57, 0.52), zD(j));')
# bridges get materials: steel girders, brick viaducts, panels of concrete; and every plain face its texture in metres instead of one stretched picture
rep(A,'let o14=hM(),t=Te("surf","float"),e=de,s=re(),i=V(9.5,t),n=V(14.5,t)','let o14=hM(),t=Te("surf","float"),e=de,s=re(),i=V(9.5,t).mul(V(t,29.5)),n=V(14.5,t)')
rep(A,'let E=V(4.5,t).mul(z(1).sub(i)),T=Q(','let E=V(4.5,t).mul(V(t,29.5)).mul(z(1).sub(i)),T=Q(')
rep(W,'let d=r||[[0,0],[1,0],[1,1],[0,1]];t.v(...e,...l,...d[0],...i)','let d=r||(t===mesh90&&i[0]<2?uv90(l,[e,n,o,s],i[0]):[[0,0],[1,0],[1,1],[0,1]]);t.v(...e,...l,...d[0],...i)')
before(W,'function It(t,e,n,o,s,a,r,i){','let mesh90=null;const uv90=(n,P,m)=>{if(Math.abs(n[1])>.7)return P.map(p=>[p[0],m?p[2]:p[2]]);const l=Math.hypot(n[0],n[2])||1,a=-n[2]/l,b=n[0]/l;return P.map(p=>[p[0]*a+p[2]*b,m?p[1]:0])};\n')
rep(W,'let dt=new Wo(1),g0=','let dt=mesh90=new Wo(1),g0=')
rep(W,'let M=s===0?5:s===1?6:7,b=o/2,x=b+(e?.4:0)','const M90=e?bridge90(n,s):0,D90=M90===34?1:0;let M=s===0?5:s===1?6:7,b=o/2,x=b+(e?.4:0)')
rep(W,'It(e,[ot,p-1.2,ut],[Ft,k-1.2,at],[Ft,k,at],[ot,p,ut],[c[u][0]*K,0,c[u][1]*K],null,[0]),!r)continue;','It(e,[ot,p-1.2,ut],[Ft,k-1.2,at],[Ft,k,at],[ot,p,ut],[c[u][0]*K,0,c[u][1]*K],side90uv(ot,ut,Ft,at,0,1.2),[M90]),!r)continue;')
rep(W,'It(e,Wt,Rt,dt(Rt),dt(Wt),[c[u][0]*K,0,c[u][1]*K],null,[0]),It(e,Vt,Ut,dt(Ut),dt(Vt),[-c[u][0]*K,0,-c[u][1]*K],null,[0])','It(e,Wt,Rt,dt(Rt),dt(Wt),[c[u][0]*K,0,c[u][1]*K],side90uv(Wt[0],Wt[2],Rt[0],Rt[2],1.2,2.3),[M90]),It(e,Vt,Ut,dt(Ut),dt(Vt),[-c[u][0]*K,0,-c[u][1]*K],side90uv(Vt[0],Vt[2],Ut[0],Ut[2],1.2,2.3),[M90])')
rep(W,'It(e,[K[0],lt,K[2]],[ot[0],lt,ot[2]],ot,K,[S,0,j],null,[0]),It(e,ot,K,[K[0],lt,K[2]],[ot[0],lt,ot[2]],[-S,0,-j],null,[0])}Xr(e,n,o,a,l)}}','It(e,[K[0],lt,K[2]],[ot[0],lt,ot[2]],ot,K,[S,0,j],null,[D90]),It(e,ot,K,[K[0],lt,K[2]],[ot[0],lt,ot[2]],[-S,0,-j],null,[D90])}Xr(e,n,o,a,l,D90)}}')
rep(W,'function Xr(t,e,n,o,s){let a=n/2;','function Xr(t,e,n,o,s,D90=0){let a=n/2;')
rep(W,'[(v+C)/2-h,0,(w+S)/2-u],null,[0])}}','[(v+C)/2-h,0,(w+S)/2-u],null,[D90])}}')
before(W,'function Do(t,e,n,o,s,a,r=!0,i=3,l=null,d=!1){','const side90uv=(a,b,c,d,y,h)=>{const L=Math.hypot(c-a,d-b)||1,u=(a*(c-a)+b*(d-b))/L;return[[u,y],[u+L,y],[u+L,h],[u,h]]},bridge90=(n,s)=>{const p=n[n.length>>1],q=hash90((p[0]+oe[0])/420,(p[2]+oe[1])/420)%100;return s===2?q<48?34:32:s===1?q<60?32:33:q<22?34:q<34?32:33};\n')
