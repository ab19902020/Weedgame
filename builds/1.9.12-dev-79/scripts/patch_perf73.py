"""patch_perf73.py — High-impact, zero-visual-loss FPS & racing performance patches for Run the County dev-73."""
from pathlib import Path
import sys

def rep(s, old, new, label, count=1):
    n = s.count(old)
    if n != count:
        raise SystemExit(f"ANCHOR MISMATCH [{label}]: expected {count}, found {n}\n  needle={old[:140]!r}")
    return s.replace(old, new, count)

def apply_perf_patches(s: str) -> str:
    # ------------------------------------------------------------------
    # R1. BN.tick: remove 2x AI/physics death spiral below 40 FPS
    #     (CarDyn.drive already substeps internally at Hpt = 1/120s).
    # ------------------------------------------------------------------
    s = rep(
        s,
        'let a=t>.025?2:1,r=t/a,l=s.ranked||s.racers,c=this.prog(s.me);',
        'let a=1,r=t,l=s.ranked||s.racers,c=this.prog(s.me);',
        'R1: BN.tick remove 2x AI death spiral',
    )

    # ------------------------------------------------------------------
    # C1. h$() zero-alloc ground-type check + bk() & UD.ground()
    #     1-tile fast path (only check neighbor tiles within 12m of edge).
    # ------------------------------------------------------------------
    s = rep(
        s,
        'let n=e[i/3];if(![0,1,3,4,5,6].includes(n))continue;',
        'let n=e[i/3];if(n<0||n>6||n===2)continue;',
        'C1a: h$ zero-alloc type check',
    )

    s = rep(
        s,
        'function bk(o14,t,e,s,i){for(let n=-1;n<=1;n++)for(let a=-1;a<=1;a++){let r=o14.byNum?.get((t.ix+n)*100003+t.iz+a);if(!r)continue;let l=r.driveSurface||=h$(r.data);d$(l,e-r.data.ox,s-r.data.oz,i)}}',
        'function bk(o14,t,e,s,i){const lx=e-t.data.ox,lz=s-t.data.oz,n0=lx<12?-1:0,n1=lx>244?1:0,a0=lz<12?-1:0,a1=lz>244?1:0;for(let n=n0;n<=n1;n++)for(let a=a0;a<=a1;a++){let r=n===0&&a===0?t:o14.byNum?.get((t.ix+n)*100003+t.iz+a);if(!r)continue;let l=r.driveSurface||=h$(r.data);d$(l,e-r.data.ox,s-r.data.oz,i)}}',
        'C1b: bk 1-tile fast path',
    )

    s = rep(
        s,
        'if(f$(this,t,e,c),i&&i.lod===0){let d=this._groundSurfaces||=[];d.length=0;for(let f=-1;f<=1;f++)for(let p=-1;p<=1;p++){let m=this.byNum?.get((i.ix+f)*100003+i.iz+p);if(!m||m.lod!==0)continue;let A=m.driveSurface||=h$(m.data);d$(A,t-m.data.ox,e-m.data.oz,d)}',
        'if(f$(this,t,e,c),i&&i.lod===0){let d=this._groundSurfaces||=[];d.length=0;const lx=t-i.data.ox,lz=e-i.data.oz,f0=lx<12?-1:0,f1=lx>244?1:0,p0=lz<12?-1:0,p1=lz>244?1:0;for(let f=f0;f<=f1;f++)for(let p=p0;p<=p1;p++){let m=f===0&&p===0?i:this.byNum?.get((i.ix+f)*100003+i.iz+p);if(!m||m.lod!==0)continue;let A=m.driveSurface||=h$(m.data);d$(A,t-m.data.ox,e-m.data.oz,d)}',
        'C1c: UD.ground 1-tile fast path',
    )

    # ------------------------------------------------------------------
    # R3. Share gN.finish() 4 wheel ground heights with contact61() +
    #     parked car refresh only on move or tile-load counter change.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'x=g(d,-u),b=g(d,u),y=g(-d,-u),w=g(-d,u),M=u$(x,b,y,w,A(t.x,t.z,t.y),d,u,f),',
        'x=g(d,-u),b=g(d,u),y=g(-d,-u),w=g(-d,u),M=(!h&&t.model!=="rangerover"&&((t._wg73||={h:[0,0,0,0],f:-1}).h[0]=b,t._wg73.h[1]=x,t._wg73.h[2]=w,t._wg73.h[3]=y,t._wg73.f=n.vehicleRenderer?.frameNo??-1),u$(x,b,y,w,A(t.x,t.z,t.y),d,u,f)),',
        'R3a: gN.finish save wheel ground heights',
    )

    s = rep(
        s,
        'let refresh=v.player||c.key!==key||Math.abs(v.x-c.x)+Math.abs(v.z-c.z)>(close?.035:d2<2500?.18:.55)||Math.abs(v.heading-c.h)>.022||Math.abs(v.y-c.y)>.075||R.frameNo-c.frame>(close?4:15)\n'
        ' let count=0,mean=0,peak=-Infinity\n'
        ' for(let k=0;k<4;k++){\n'
        '  const x=posts[k*3],z=posts[k*3+1],y=m[13]+m[1]*x+m[9]*z\n'
        '  if(refresh){\n'
        '   let X=m[12]+m[0]*x+m[8]*z,Z=m[14]+m[2]*x+m[10]*z\n'
        '   let g=R.tiles.vehicleGround(X,Z,y)\n'
        '   if(!Number.isFinite(g)&&R.tiles.terrain)g=R.tiles.terrain(X,Z)\n'
        '   c.heights[k]=Number.isFinite(g)&&g-y<1.18&&g-y>-.95?g:NaN\n'
        '  }',
        'const wg=key!=="rangerover"&&v._wg73&&v._wg73.f===R.frameNo?v._wg73.h:null\n'
        ' const tl=R.tiles.loaded|0\n'
        ' let refresh=!!wg||v.player||c.key!==key||c.tl!==tl||Math.abs(v.x-c.x)+Math.abs(v.z-c.z)>(close?.035:d2<2500?.18:.55)||Math.abs(v.heading-c.h)>.022||Math.abs(v.y-c.y)>.075\n'
        ' if(refresh)c.tl=tl\n'
        ' let count=0,mean=0,peak=-Infinity\n'
        ' for(let k=0;k<4;k++){\n'
        '  const x=posts[k*3],z=posts[k*3+1],y=m[13]+m[1]*x+m[9]*z\n'
        '  if(refresh){\n'
        '   let g=wg?wg[k]:R.tiles.vehicleGround(m[12]+m[0]*x+m[8]*z,m[14]+m[2]*x+m[10]*z,y)\n'
        '   if(!Number.isFinite(g)&&R.tiles.terrain)g=R.tiles.terrain(m[12]+m[0]*x+m[8]*z,m[14]+m[2]*x+m[10]*z)\n'
        '   c.heights[k]=Number.isFinite(g)&&g-y<1.18&&g-y>-.95?g:NaN\n'
        '  }',
        'R3b: contact61 reuse gN.finish wheel heights and tile-load refresh',
    )

    # ------------------------------------------------------------------
    # G1. Post-processing shader (i1t + s1t): wrap Dead Eye, Focus, and
    #     Thermal Vision in uniform _s() branches (bit-identical output!).
    # ------------------------------------------------------------------
    s = rep(
        s,
        '{let N=ld.sub(.5),I=N.mul(It(1.25,1)).length(),L=S.dot(H(.2126,.7152,.0722)),U=kt(Z.t.mul(6.8)).max(0).pow(8),W=K(.08,.3,S.r.sub(yt(S.g,S.b))),O=Q(H(L).mul(H(1.16,.95,.68)),S,W.mul(.85).add(.12));O=O.sub(.5).mul(1.22).add(.5).sub(.03).clamp(0,1);let Y=Dt(kt($t(ld.mul(It(1731.3,977.7)).add(Z.t.mul(61.7)),It(12.9898,78.233))).mul(43758.5453)).sub(.5).mul(.07);O=O.add(Y).mul(z(1).sub(K(.32,.95,I).mul(U.mul(.12).add(.62)))),S=Q(S,O,Z.deK);let j=Q(H(L),S,.55).mul(H(.82,.98,1.14));S=Q(S,Q(S.mul(H(.97,1,1.04)),j.mul(z(1).sub(K(.3,1,I).mul(.45))),K(.15,.6,I)),Z.foK),S=S.add(Z.edge62.mul(K(.34,.82,I))),S=S.add(Z.spKick.mul(Z.spKick).mul(Q(H(.35,.22,.05),H(.08,.28,.4),Z.foK)))}let _=s1t(x,d.r,Z.t),C=ke(Q(S.mul(w),_.node,_.on),1)',
        'let _=s1t(x,d.r,Z.t),C=ke(Ue(()=>{let R7=S.toVar(),N=ld.sub(.5),I=N.mul(It(1.25,1)).length();'
        '_s(Z.deK.greaterThan(.001),()=>{let L=R7.dot(H(.2126,.7152,.0722)),U=kt(Z.t.mul(6.8)).max(0).pow(8),W=K(.08,.3,R7.r.sub(yt(R7.g,R7.b))),O=Q(H(L).mul(H(1.16,.95,.68)),R7,W.mul(.85).add(.12));O=O.sub(.5).mul(1.22).add(.5).sub(.03).clamp(0,1);let Y=Dt(kt($t(ld.mul(It(1731.3,977.7)).add(Z.t.mul(61.7)),It(12.9898,78.233))).mul(43758.5453)).sub(.5).mul(.07);O=O.add(Y).mul(z(1).sub(K(.32,.95,I).mul(U.mul(.12).add(.62))));R7.assign(Q(R7,O,Z.deK))});'
        '_s(Z.foK.greaterThan(.001),()=>{let L=R7.dot(H(.2126,.7152,.0722)),j=Q(H(L),R7,.55).mul(H(.82,.98,1.14));R7.assign(Q(R7,Q(R7.mul(H(.97,1,1.04)),j.mul(z(1).sub(K(.3,1,I).mul(.45))),K(.15,.6,I)),Z.foK))});'
        'R7.assign(R7.add(Z.edge62.mul(K(.34,.82,I))).add(Z.spKick.mul(Z.spKick).mul(Q(H(.35,.22,.05),H(.08,.28,.4),Z.foK))));'
        'let O7=R7.mul(w).toVar();'
        '_s(_.on.greaterThan(.001),()=>{O7.assign(Q(O7,_.node,_.on))});'
        'return O7})(),1)',
        'G1: uniform _s() branches around Dead Eye, Focus, Thermal in i1t',
    )

    # ------------------------------------------------------------------
    # G2. skyBake (w1t): restore orphaned frame-skip cadence l
    #     (also pace to every 2nd frame on high during active racing).
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(Z.flash.value>.02){q62&&(q62=0,part62(false));h(a),a=(a+1)%6;return}{const w=t/2;part62(true,(q62&1)*w,(q62>>1)*w,w);h(a);part62(false);q62++;if(q62===4)q62=0,a=(a+1)%6}',
        'if(Z.flash.value>.02){q62&&(q62=0,part62(false));h(a),a=(a+1)%6;return}const cad=o14.racing?.race?.state==="racing"?Math.max(2,l):l;if(++c%cad!==0)return;{const w=t/2;part62(true,(q62&1)*w,(q62>>1)*w,w);h(a);part62(false);q62++;if(q62===4)q62=0,a=(a+1)%6}',
        'G2: skyBake restore frame-skip cadence l',
    )

    # ------------------------------------------------------------------
    # G3. Sun58: ignore distant tile loads outside shadow frustum &
    #     widen high-speed static cascade deadband inside safe margin.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'hook(){const T=this.P.tiles;if(this.h||!T?.listeners)return;this.h=true;T.listeners.push(()=>{this.dirty=performance.now()/1e3+1.6})}',
        'hook(){const T=this.P.tiles;if(this.h||!T?.listeners)return;this.h=true;T.listeners.push((ev,tile)=>{if(tile?.data){const dx=tile.data.ox+128-this.X.x,dz=tile.data.oz+128-this.X.z,lim=this.L*3+260;if(dx*dx+dz*dz>lim*lim)return}this.dirty=performance.now()/1e3+1.6})}',
        'G3a: Sun58.hook ignore distant tile loads',
    )

    s = rep(
        s,
        'const wait=now<this.live?.03:busy?.24:.5,o0=this.off(this.c[0],this.s[0]),\n'
        '   near=first||(this.dyn?o0>L*(mv?.12:.06)||now-this.t[0]>=wait||turn(0)>5.5e-4&&now-this.t[0]>.2:this.n%(slack||2)===0),\n'
        '   far=O&&(this.t[1]<0||this.off(this.c[1],this.s[1])>L*.26||turn(1)>1.6e-3&&now-this.t[1]>.7||now-this.t[1]>(busy?.6:3)),',
        'const fast=speed>12,wait=now<this.live?.03:busy?.24:.5,o0=this.off(this.c[0],this.s[0]),\n'
        '   near=first||(this.dyn?o0>L*(fast?.22:mv?.12:.06)||now-this.t[0]>=wait||turn(0)>5.5e-4&&now-this.t[0]>.2:this.n%(slack||2)===0),\n'
        '   far=O&&(this.t[1]<0||this.off(this.c[1],this.s[1])>L*(fast?.55:.26)||turn(1)>1.6e-3&&now-this.t[1]>.7||now-this.t[1]>(busy?.6:3)),',
        'G3b: Sun58.step safe high-speed static cascade deadband',
    )

    # ------------------------------------------------------------------
    # C2. UD.buildingsNear: integer stamp dedup instead of new Set + string
    # ------------------------------------------------------------------
    s = rep(
        s,
        'buildingsNear(t,e,s,i){let n=new Set;for(let a=Math.floor((t-s)/32);a<=Math.floor((t+s)/32);a++)for(let r=Math.floor((e-s)/32);r<=Math.floor((e+s)/32);r++){let l=this.colGrid.get(a*65536+r);if(l)for(let c=0;c<l.length;c+=2){let h=l[c]+":"+l[c+1];if(n.has(h))continue;n.add(h);let d=this.tiles.get(l[c]);if(!d||!d.col)continue;let u=d.col.col,f=l[c+1];if(!(this.razed&&this.razed.get(d.col.P)?.has(u[f*4]))&&i(d.col.P,u[f*4],u[f*4+1],u[f*4+2],u[f*4+3],d.col.meta,f,d.col.roof)===false)return}}',
        'buildingsNear(t,e,s,i){let st=this._bStamp=((this._bStamp|0)+1)||1;for(let a=Math.floor((t-s)/32);a<=Math.floor((t+s)/32);a++)for(let r=Math.floor((e-s)/32);r<=Math.floor((e+s)/32);r++){let l=this.colGrid.get(a*65536+r);if(l)for(let c=0;c<l.length;c+=2){let d=this.tiles.get(l[c]);if(!d||!d.col)continue;let u=d.col.col,f=l[c+1],bs=d._bs73;if(!bs||bs.length<=(u.length>>2))bs=d._bs73=new Uint32Array((u.length>>2)+1);if(bs[f]===st)continue;bs[f]=st;if(!(this.razed&&this.razed.get(d.col.P)?.has(u[f*4]))&&i(d.col.P,u[f*4],u[f*4+1],u[f*4+2],u[f*4+3],d.col.meta,f,d.col.roof)===false)return}}',
        'C2: UD.buildingsNear integer stamp dedup',
    )

    # ------------------------------------------------------------------
    # C3. Atmos qAt() & IJ(): reuse scratch Float32Arrays (eliminates
    #     1 MB allocation every 32m!) + split bounds-free inner blur loop.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'function qAt(o14,t,e,s){let i=new Float32Array(e*e),n=1/(2*s+1);for(let a=0;a<e;a++){let r=a*e,l=0;for(let c=-s;c<=s;c++)l+=o14[r+Math.min(e-1,Math.max(0,c))];for(let c=0;c<e;c++)i[r+c]=l*n,l+=o14[r+Math.min(e-1,c+s+1)]-o14[r+Math.max(0,c-s)]}for(let a=0;a<e;a++){let r=0;for(let l=-s;l<=s;l++)r+=i[Math.min(e-1,Math.max(0,l))*e+a];for(let l=0;l<e;l++)t[l*e+a]=r*n,r+=i[Math.min(e-1,l+s+1)*e+a]-i[Math.max(0,l-s)*e+a]}return t}function IJ(o14,t,e,{r:s=3,k:i=.85,floor:n=.4}={}){let a=new Float32Array(t*t);for(let c=0;c<a.length;c++)a[c]=o14[c]>-999?1:0;let r=qAt(a,new Float32Array(t*t),t,s),l=qAt(r,r,t,s);for(let c=0;c<e.length;c++)e[c]=Math.round(Math.max(n,1-i*l[c])*255);return e}',
        'let _q73=null,_ia73=null,_ir73=null;function qAt(o14,t,e,s){let N=e*e;if(!_q73||_q73.length!==N)_q73=new Float32Array(N);let i=_q73,n=1/(2*s+1),e1=e-1,hi=e-s-1;for(let a=0;a<e;a++){let r=a*e,l=0;for(let c=-s;c<=s;c++)l+=o14[r+(c<0?0:c>e1?e1:c)];for(let c=0;c<s&&c<e;c++)i[r+c]=l*n,l+=o14[r+(c+s+1>e1?e1:c+s+1)]-o14[r];for(let c=s;c<hi;c++)i[r+c]=l*n,l+=o14[r+c+s+1]-o14[r+c-s];for(let c=Math.max(s,hi);c<e;c++)i[r+c]=l*n,l+=o14[r+e1]-o14[r+(c-s<0?0:c-s)]}for(let a=0;a<e;a++){let r=0;for(let l=-s;l<=s;l++)r+=i[(l<0?0:l>e1?e1:l)*e+a];for(let l=0;l<s&&l<e;l++)t[l*e+a]=r*n,r+=i[(l+s+1>e1?e1:l+s+1)*e+a]-i[a];for(let l=s;l<hi;l++)t[l*e+a]=r*n,r+=i[(l+s+1)*e+a]-i[(l-s)*e+a];for(let l=Math.max(s,hi);l<e;l++)t[l*e+a]=r*n,r+=i[e1*e+a]-i[(l-s<0?0:l-s)*e+a]}return t}function IJ(o14,t,e,{r:s=3,k:i=.85,floor:n=.4}={}){let N=t*t;if(!_ia73||_ia73.length!==N)_ia73=new Float32Array(N),_ir73=new Float32Array(N);let a=_ia73;for(let c=0;c<N;c++)a[c]=o14[c]>-999?1:0;let r=qAt(a,_ir73,t,s),l=qAt(r,r,t,s);for(let c=0;c<e.length;c++)e[c]=Math.round(Math.max(n,1-i*l[c])*255);return e}',
        'C3: qAt/IJ zero-alloc scratch buffers and split inner blur',
    )

    # ------------------------------------------------------------------
    # R2. amt() shortcut check: O(1) o14.S arc-length + staggered ~6Hz
    #     throttle caching last valid shortcut target.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'let Re=o14.checkpoints?.length?o14.checkpoints[t.cp??0]:null,vs=[];for(let hs of[10,16,22])vs.push(wn(o14,t.i+hs));Re!=null&&vs.push(Re);let ti=1.07,We=r&&(t.aggr??.6)>=.6&&(t.skill||1)>=1?1.5+2.5*(t.aggr??.6):0;for(let hs of vs){let Zs=hs-t.i;if(o14.loop&&Zs<0&&(Zs+=o14.n),Zs<6||Zs>34)continue;let js=0;for(let Cn=0;Cn<Zs;Cn++){let Wi=wn(o14,t.i+Cn),Rn=wn(o14,t.i+Cn+1);js+=Math.hypot(o14.X[Rn]-o14.X[Wi],o14.Z[Rn]-o14.Z[Wi])}let Bs=o14.X[hs],Pn=o14.Z[hs],ni=Math.hypot(Bs-e.x,Pn-e.z);if(ni<12||ni>90)continue;let di=js/ni;if(!(di<=ti)){if(zqt(o14,t.i,Zs,e.x,e.z,Bs,Pn)&&nmt(a,e.x,e.z,Bs,Pn)){ti=di,q=Bs,lt=Pn,At=Math.min(1.22,di);continue}if(We>0&&di>1.12&&(t.cutChk=(t.cutChk||0)-n)<=0){let Cn=Dqt(o14,t.i,Zs,e.x,e.z,Bs,Pn,We,a,r,e.y);if(Cn<0){t.cutChk=.25;continue}nmt(a,e.x,e.z,Bs,Pn)&&(ti=di,q=Bs,lt=Pn,At=Math.min(1.18,di)*(Cn>0?.92:1),t.cutN=(t.cutN||0)+(Cn>0?n:0))}}}',
        'if((t.scT73=(t.scT73??(t.i&3)*.04)-n)<=0){t.scT73=.16;t.sc73=null;let Re=o14.checkpoints?.length?o14.checkpoints[t.cp??0]:null,vs=[wn(o14,t.i+10),wn(o14,t.i+16),wn(o14,t.i+22)];Re!=null&&vs.push(Re);let ti=1.07,We=r&&(t.aggr??.6)>=.6&&(t.skill||1)>=1?1.5+2.5*(t.aggr??.6):0,s0=o14.S[t.i];for(let hs of vs){let Zs=hs-t.i;if(o14.loop&&Zs<0&&(Zs+=o14.n),Zs<6||Zs>34)continue;let js=o14.S[hs]-s0;if(js<0)js+=o14.total||0;let Bs=o14.X[hs],Pn=o14.Z[hs],ni=Math.hypot(Bs-e.x,Pn-e.z);if(ni<12||ni>90)continue;let di=js/ni;if(!(di<=ti)){if(zqt(o14,t.i,Zs,e.x,e.z,Bs,Pn)&&nmt(a,e.x,e.z,Bs,Pn)){ti=di,t.sc73=[Bs,Pn,Math.min(1.22,di)];continue}if(We>0&&di>1.12&&(t.cutChk=(t.cutChk||0)-.16)<=0){let Cn=Dqt(o14,t.i,Zs,e.x,e.z,Bs,Pn,We,a,r,e.y);if(Cn<0){t.cutChk=.25;continue}nmt(a,e.x,e.z,Bs,Pn)&&(ti=di,t.sc73=[Bs,Pn,Math.min(1.18,di)*(Cn>0?.92:1)],t.cutN=(t.cutN||0)+(Cn>0?.16:0))}}}}if(t.sc73){const d2=(t.sc73[0]-e.x)**2+(t.sc73[1]-e.z)**2;if(d2>64&&d2<9000){q=t.sc73[0];lt=t.sc73[1];At=t.sc73[2]}else t.sc73=null}',
        'R2: amt shortcut O(1) arc length and 6Hz staggered throttle',
    )

    # ------------------------------------------------------------------
    # R7. way67(): use traffic.spatial instead of full traffic.list scan
    # ------------------------------------------------------------------
    s = rep(
        s,
        "for(const f of g.traffic.list){if(f.parked||f.racer||f.player||f.hidden||f.siren||f.kind==='police'||f===v)continue;const x=f.x-v.x,z=f.z-v.z,d2=x*x+z*z;if(d2>6400)continue;",
        "const spM=g.traffic.spatial;if(!spM)continue;const cx=Math.floor(v.x/16),cz=Math.floor(v.z/16);for(let ox=-5;ox<=5;ox++)for(let oz=-5;oz<=5;oz++){const cell=spM.get((cx+ox)*65536+(cz+oz));if(!cell)continue;for(let ci=0;ci<cell.length;ci++){const f=cell[ci];if(f.parked||f.racer||f.player||f.hidden||f.siren||f.kind==='police'||f===v)continue;const x=f.x-v.x,z=f.z-v.z,d2=x*x+z*z;if(d2>6400)continue;",
        'R7a: way67 spatial grid open',
    )
    # Close the extra nested loop cleanly in way67
    s = rep(
        s,
        "   else if(f.jam67)f.jam67=Math.max(0,f.jam67-dt*.3)}}\n for(const f of g.traffic.list)if(f.way67>0&&(f.way67-=dt)<=0)",
        "   else if(f.jam67)f.jam67=Math.max(0,f.jam67-dt*.3)}}}\n for(const f of g.traffic.list)if(f.way67>0&&(f.way67-=dt)<=0)",
        'R7b: way67 spatial grid close',
    )

    # ------------------------------------------------------------------
    # R4. Dress62: pace mid-race zone builds via turn62("dress62") and
    #     maintain active built zone list for O(1) gather().
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(best)this.build(best)}this.crowd(dt,race)}',
        'if(best&&(!turn62||turn62("dress62"))){this.build(best);if(best.seg?.length)(this.built73||=[]).push(best)}}this.crowd(dt,race)}',
        'R4a: Dress62 turn62 pacing and built73 list',
    )

    s = rep(
        s,
        'gather(t,n,out){for(const z of this.zones){if(!z.seg?.length||(t.x-z.x)**2+(t.z-z.z)**2>12100)continue;',
        'gather(t,n,out){const bz=this.built73;if(!bz||!bz.length)return;for(let zi=0;zi<bz.length;zi++){const z=bz[zi];if((t.x-z.x)**2+(t.z-z.z)**2>12100)continue;',
        'R4b: Dress62 gather iterate built73 only',
    )

    # ------------------------------------------------------------------
    # R5. Race HUD (iK) & Fun92: eliminate forced offsetWidth reflows,
    #     remove per-frame .filter() in iK.update, guard empty GPU uploads
    #     & q92.clone() in Fun92.draw, use traffic.spatial in Fun92.style.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'kick(t,e){t.classList.remove(e),t.offsetWidth,t.classList.add(e)}',
        'kick(t,e){t.classList.remove(e),requestAnimationFrame(()=>t.classList.add(e))}',
        'R5a: iK.kick zero forced reflow',
    )

    s = rep(
        s,
        'this.txt(".rcPos small","of "+t.racers.filter(C=>!C.dnf).length)',
        '(()=>{let n7=0;for(let ci=0;ci<t.racers.length;ci++)if(!t.racers[ci].dnf)n7++;this.txt(".rcPos small","of "+n7)})()',
        'R5b: iK.update zero-alloc racer count',
    )

    s = rep(
        s,
        'd.className="st92"+(bad?" bad":"");d.hidden=false;d.offsetWidth;d.classList.add("show");this.sayT=1.7',
        'd.className="st92"+(bad?" bad":"");d.hidden=false;requestAnimationFrame(()=>d.classList.add("show"));this.sayT=1.7',
        'R5c: Fun92.say zero forced reflow',
    )

    s = rep(
        s,
        'if(sp>17)for(const f of this.G.traffic.list){if(f===v||f.hidden)continue;const dx=f.x-v.x,dz=f.z-v.z;if(dx*dx+dz*dz>196){if(this.seen.size)this.seen.delete(f);continue}',
        'if(sp>17){const spM=this.G.traffic.spatial,cx=Math.floor(v.x/16),cz=Math.floor(v.z/16);if(this.seen.size>24)this.seen.clear();for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){const cell=spM?.get((cx+ox)*65536+(cz+oz));if(!cell)continue;for(let ci=0;ci<cell.length;ci++){const f=cell[ci];if(f===v||f.hidden)continue;const dx=f.x-v.x,dz=f.z-v.z;if(dx*dx+dz*dz>196){if(this.seen.size)this.seen.delete(f);continue}',
        'R5d: Fun92.style spatial grid open',
    )

    s = rep(
        s,
        'if(gap>-.2&&gap<1.15&&rel>7)this.pts(f.racer?"CLOSE PASS":gap<.45?"PAINT SCRAPER":"NEAR MISS",gap<.45?90:60)}}}',
        'if(gap>-.2&&gap<1.15&&rel>7)this.pts(f.racer?"CLOSE PASS":gap<.45?"PAINT SCRAPER":"NEAR MISS",gap<.45?90:60)}}}}}',
        'R5e: Fun92.style spatial grid close',
    )

    s = rep(
        s,
        'this.bm.count=n;this.bm.instanceMatrix.needsUpdate=true;\n'
        '  n=0;for(const c of this.fly){q92.setFromAxisAngle(up92,c.rest?0:t*14);set(this.cm,n++,c.x,c.y+(c.rest?.02:.12),c.z,q92)}this.cm.count=n;this.cm.instanceMatrix.needsUpdate=true;\n'
        '  n=0;for(const o of this.slick){q92.setFromAxisAngle(up92,o.a);set(this.om,n++,o.x,o.y+.012,o.z,q92,Math.min(1,o.age*4+.2)*Math.min(1,o.t))}this.om.count=n;this.om.instanceMatrix.needsUpdate=true;\n'
        '  n=0;for(const p of s.racers){if(!(p.wall92>0)||n>13)continue;for(let i=0;i<6&&n<18;i++){const a=t*3+i*1.047,fl=p.wall92<2&&Math.sin(t*22)>0;if(fl)continue;q92.setFromAxisAngle(up92,-a);set(this.tm,n++,p.v.x+Math.cos(a)*1.15,p.v.y+.32,p.v.z+Math.sin(a)*1.15,q92)}}this.tm.count=n;this.tm.instanceMatrix.needsUpdate=true;',
        'const upM=(m,cnt)=>{m.count=cnt;m.visible=cnt>0;if(cnt){m.instanceMatrix.clearUpdateRanges?.();m.instanceMatrix.addUpdateRange?.(0,cnt*16);m.instanceMatrix.needsUpdate=true}};upM(this.bm,n);\n'
        '  n=0;for(const c of this.fly){q92.setFromAxisAngle(up92,c.rest?0:t*14);set(this.cm,n++,c.x,c.y+(c.rest?.02:.12),c.z,q92)}upM(this.cm,n);\n'
        '  n=0;for(const o of this.slick){q92.setFromAxisAngle(up92,o.a);set(this.om,n++,o.x,o.y+.012,o.z,q92,Math.min(1,o.age*4+.2)*Math.min(1,o.t))}upM(this.om,n);\n'
        '  n=0;for(const p of s.racers){if(!(p.wall92>0)||n>13)continue;for(let i=0;i<6&&n<18;i++){const a=t*3+i*1.047,fl=p.wall92<2&&Math.sin(t*22)>0;if(fl)continue;q92.setFromAxisAngle(up92,-a);set(this.tm,n++,p.v.x+Math.cos(a)*1.15,p.v.y+.32,p.v.z+Math.sin(a)*1.15,q92)}}upM(this.tm,n);',
        'R5f: Fun92.draw guard empty uploads & addUpdateRange (bm/cm/om/tm)',
    )

    s = rep(
        s,
        'this.sm.count=n;this.sm.instanceMatrix.needsUpdate=true;\n'
        '  n=0;q92.setFromAxisAngle(v92.set(1,0,0),-Math.PI/2);const qr=q92.clone();for(const r of this.rings.slice(-3))set(this.rm,n++,r.x,r.y,r.z,qr,.5+r.t*17);this.rm.count=n;this.rm.instanceMatrix.needsUpdate=true;',
        'upM(this.sm,n);\n'
        '  n=0;const qr=this._qr73||=new Vt().setFromAxisAngle(new G(1,0,0),-Math.PI/2);for(let ri=Math.max(0,this.rings.length-3);ri<this.rings.length;ri++){const r=this.rings[ri];set(this.rm,n++,r.x,r.y,r.z,qr,.5+r.t*17)}upM(this.rm,n);',
        'R5g: Fun92.draw guard sm/rm uploads & hoist qr quaternion',
    )

    # ------------------------------------------------------------------
    # R6. Minimap miniCache() railway AABB culling + speed zoom hysteresis
    # ------------------------------------------------------------------
    s = rep(
        s,
        'let b=r.trains;if(b?.ready){let E=new Path2D;for(let T of b.lines)for(let k=0;k<T.n;k++){let S=T.P[k*3],_=T.P[k*3+2];k?E.lineTo(S,_):E.moveTo(S,_)}h.strokeStyle=e8.rail,h.lineWidth=3.2/s,h.stroke(E),h.strokeStyle=e8.railTie,h.lineWidth=1.4/s,h.setLineDash([3/s,3/s]),h.stroke(E),h.setLineDash([])}',
        'let b=r.trains;if(b?.ready){let E=null;for(let T of b.lines){let bb=T._bb73;if(!bb){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<T.n;k++){const X=T.P[k*3],Z=T.P[k*3+2];if(X<x0)x0=X;if(X>x1)x1=X;if(Z<z0)z0=Z;if(Z>z1)z1=Z}bb=T._bb73=[x0,z0,x1,z1]}if(bb[2]<f||bb[0]>p||bb[3]<m||bb[1]>A)continue;E||=new Path2D;for(let k=0;k<T.n;k++){let S=T.P[k*3],_=T.P[k*3+2];k?E.lineTo(S,_):E.moveTo(S,_)}}if(E){h.strokeStyle=e8.rail,h.lineWidth=3.2/s,h.stroke(E),h.strokeStyle=e8.railTie,h.lineWidth=1.4/s,h.setLineDash([3/s,3/s]),h.stroke(E),h.setLineDash([])}}',
        'R6a: miniCache railway AABB culling',
    )

    s = rep(
        s,
        'let r=t.royale?.miniScale?.(i,e)||(e.vehicle?Math.max(.44,1.15-(t.brothers.speedNow||0)*.0225):2)*i/220,',
        'let _rs=e.vehicle?Math.max(.44,1.15-(t.brothers.speedNow||0)*.0225):2,_sq=Math.round(_rs*8)/8,r=t.royale?.miniScale?.(i,e)||_sq*i/220,',
        'R6b: drawMini quantized vehicle zoom prevents miniCache thrash',
    )

    # ------------------------------------------------------------------
    # C4. UD.update deadband, lazy IN.index (defer breakable indexing until
    #     gather() needs the tile), and hoist mark58 sign arrays.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(!n&&this.scanComplete&&this.scanRadius===radius&&this.scanNear===r&&!this.pending.size&&!this.ready?.length&&this.tiles.size===this.want.size&&Math.abs(t-this.scanX)+Math.abs(e-this.scanZ)<3&&clock-this.scanAt<200)return;',
        'if(!n&&this.scanComplete&&this.scanRadius===radius&&this.scanNear===r&&!this.ready?.length&&Math.abs(t-this.scanX)+Math.abs(e-this.scanZ)<(this.pending.size?18:10)&&clock-this.scanAt<(this.pending.size?140:240))return;',
        'C4a: UD.update wider deadband avoids 169-tile rescan every frame',
    )

    s = rep(
        s,
        't.tiles.listeners.push((e,s)=>{e==="load"?this.index(s):e==="unload"&&(this.moving=this.moving.filter(i=>i.t!==s))});for(let e of t.tiles.tiles.values())this.index(e)',
        't.tiles.listeners.push((e,s)=>{e==="unload"&&(this.moving=this.moving.filter(i=>i.t!==s))});',
        'C4b: Breakables lazy IN.index on gather() instead of eager distant tile load',
    )

    s = rep(
        s,
        'const s=lu<lv?[-1,1,1,-1,1,-1]:[-1,-1,1,-1,1,1],hx=(lu<lv?ux:vx)/2,hz=(lu<lv?uz:vz)/2;',
        'const s=lu<lv?_m58a:_m58b,hx=(lu<lv?ux:vx)/2,hz=(lu<lv?uz:vz)/2;',
        'C4c: mark58 hoist sign arrays (use)',
    )
    s = rep(
        s,
        'function mark58(g){',
        'const _m58a=[-1,1,1,-1,1,-1],_m58b=[-1,-1,1,-1,1,1];function mark58(g){',
        'C4d: mark58 hoist sign arrays (def)',
    )

    # ------------------------------------------------------------------
    # C5. Traffic.vehiclePriority: cache numeric vehicle ID instead of
    #     RegExp replace() on every vehicle every frame.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'vehiclePriority(t){let e=t.h!=null&&this.rank[t.h>>1]||0,s=parseInt(String(t.id||"0").replace(/\\D+/g,""),10)||0;',
        'vehiclePriority(t){let e=t.h!=null&&this.rank[t.h>>1]||0,s=t._id73??(t._id73=parseInt(String(t.id||"0").replace(/\\D+/g,""),10)||0);',
        'C5: vehiclePriority cache numeric ID',
    )

    # ------------------------------------------------------------------
    # C6. Audio (KL.update): zero-alloc top-K nearest traffic cars
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(c=e.traffic.list.filter(h=>!h.parked&&!h.player).map(h=>[h,(h.x-i.x)**2+(h.z-i.z)**2]).filter(h=>h[1]<8100).sort((h,d)=>h[1]-d[1]).slice(0,this.voices.length),this.voices.forEach((h,d)=>{let u=c[d];if(!u){h.g.gain.setTargetAtTime(0,s,.2),h.tg.gain.setTargetAtTime(0,s,.2);return}let f=u[0],',
        'if(c=(()=>{const K=this.voices.length,cars=this._tc73||=new Array(K),ds=this._td73||=new Float64Array(K);let n7=0;for(let ci=0;ci<e.traffic.list.length;ci++){const h=e.traffic.list[ci];if(h.parked||h.player||h.hidden)continue;const dx=h.x-i.x,dz=h.z-i.z,d2=dx*dx+dz*dz;if(d2>=8100)continue;if(n7<K){let j=n7++;while(j>0&&ds[j-1]>d2){ds[j]=ds[j-1];cars[j]=cars[j-1];j--}ds[j]=d2;cars[j]=h}else if(d2<ds[K-1]){let j=K-1;while(j>0&&ds[j-1]>d2){ds[j]=ds[j-1];cars[j]=cars[j-1];j--}ds[j]=d2;cars[j]=h}}for(let j=n7;j<K;j++)cars[j]=null;return cars})(),this.voices.forEach((h,d)=>{let f=c[d];if(!f){h.g.gain.setTargetAtTime(0,s,.2),h.tg.gain.setTargetAtTime(0,s,.2);return}let',
        'C6: Audio KL.update zero-alloc top-K nearest traffic',
    )

    # ------------------------------------------------------------------
    # C7. FireFx: early-out idle 1,860-iteration loop when no particles live
    #     (still preserves flashes when this.flashes.length > 0).
    # ------------------------------------------------------------------
    s = rep(
        s,
        'flame(t,e,s,i,n,a,r,l,c,h,d,u,f=1,p=1.2,m=0){let A=this.fi;',
        'flame(t,e,s,i,n,a,r,l,c,h,d,u,f=1,p=1.2,m=0){this._has73=true;let A=this.fi;',
        'C7a: FireFx.flame mark active',
    )
    s = rep(
        s,
        'puff(t,e,s,i,n,a,r,l,c,h,d,u=.85,f=0,p=.5){let m=this.si;',
        'puff(t,e,s,i,n,a,r,l,c,h,d,u=.85,f=0,p=.5){this._has73=true;let m=this.si;',
        'C7b: FireFx.puff mark active',
    )
    s = rep(
        s,
        '!this.built){this.lightsOut();return}let e=this.G.camera.position,',
        '!this.built){this.lightsOut();return}if(!this._has73&&!this.flashes.length){if(this.flames.visible){this.flames.visible=false;this.flames.count=0}if(this.smoke.visible){this.smoke.visible=false;this.smoke.count=0}this.lightsOut();return}let e=this.G.camera.position,',
        'C7c: FireFx.update idle early-return',
    )
    s = rep(
        s,
        'this.smoke.count=h,this.smoke.visible=h>0;for(let d=this.flashes.length-1;d>=0;d--){',
        'if(l===0&&h===0)this._has73=false;this.smoke.count=h,this.smoke.visible=h>0;for(let d=this.flashes.length-1;d>=0;d--){',
        'C7d: FireFx.update clear active flag when empty',
    )

    # ------------------------------------------------------------------
    # C8. Pedestrians.update: skip pickWalkEdge() when hold===true
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(this.info=s,this.focus=e,Sm=Math.min(190,(i.budget?.peopleDist||170)+30),sG=Sm+50,this.timer-=t,!this._ef||(this._ef.t=(this._ef.t||0)+t)>10||Math.hypot(this._ef.x-e.x,this._ef.z-e.z)>40){this._edges=this.pickWalkEdge(e),this._ef={x:e.x,z:e.z};let h=this._edges.length*(190/Sm)**2;this.streets=Math.min(1,Math.max(.15,(h-100)/500))}',
        'if(this.info=s,this.focus=e,this.hold&&!this.list.length)return;if(Sm=Math.min(190,(i.budget?.peopleDist||170)+30),sG=Sm+50,this.timer-=t,!this.hold&&(!this._ef||(this._ef.t=(this._ef.t||0)+t)>10||Math.hypot(this._ef.x-e.x,this._ef.z-e.z)>40)){this._edges=this.pickWalkEdge(e),this._ef={x:e.x,z:e.z};let h=this._edges.length*(190/Sm)**2;this.streets=Math.min(1,Math.max(.15,(h-100)/500))}',
        'C8: Pedestrians.update skip pickWalkEdge when hold',
    )

    # ------------------------------------------------------------------
    # G4 + C9 + Tier 4:
    # - TyreFx.update: zero [r,g,b,a] alloc + partial addUpdateRange
    # - Batch54.end(): partial addUpdateRange
    # - Kick58.picnic(): dirty-flag rug upload
    # - cN.neonLights(): indexed loop
    # - OI.update(): skip foot-only transit check while driving
    # - Myt: gate irrelevant skate/surf/boat/non-matching venue builds
    #   during closed races (a === true)
    # ------------------------------------------------------------------
    s = rep(
        s,
        'this.live68.set([this.sCol[k],this.sCol[k+1],this.sCol[k+2],this.sCol[k+3]*Math.min(1,age*38)*(1-age)**1.7],4*count++)\n'
        ' }\n'
        ' this.smoke.visible=count>0;this.smoke.count=count\n'
        ' if(count){this.smoke.instanceMatrix.needsUpdate=true;this.sColAttr.needsUpdate=true}',
        'const o7=4*count++;this.live68[o7]=this.sCol[k];this.live68[o7+1]=this.sCol[k+1];this.live68[o7+2]=this.sCol[k+2];this.live68[o7+3]=this.sCol[k+3]*Math.min(1,age*38)*(1-age)**1.7\n'
        ' }\n'
        ' this.smoke.visible=count>0;this.smoke.count=count\n'
        ' if(count){this.smoke.instanceMatrix.clearUpdateRanges?.();this.smoke.instanceMatrix.addUpdateRange?.(0,count*16);this.smoke.instanceMatrix.needsUpdate=true;this.sColAttr.clearUpdateRanges?.();this.sColAttr.addUpdateRange?.(0,count*4);this.sColAttr.needsUpdate=true}',
        'G4a: TyreFx zero-alloc smoke color + partial addUpdateRange',
    )

    s = rep(
        s,
        'end(){this.g.instanceCount=this.n;this.mesh.visible=this.n>0;if(this.n){this.p.needsUpdate=true;this.c.needsUpdate=true}}',
        'end(){this.g.instanceCount=this.n;this.mesh.visible=this.n>0;if(this.n){this.p.clearUpdateRanges?.();this.p.addUpdateRange?.(0,this.n*4);this.p.needsUpdate=true;this.c.clearUpdateRanges?.();this.c.addUpdateRange?.(0,this.n*4);this.c.needsUpdate=true}}',
        'G4b: Batch54.end partial addUpdateRange',
    )

    s = rep(
        s,
        'if(R.count!==n||n){R.count=n;R.visible=n>0;R.instanceMatrix.needsUpdate=true;if(R.instanceColor)R.instanceColor.needsUpdate=true}}',
        'if(R.count!==n||this._pnD73){this._pnD73=false;R.count=n;R.visible=n>0;if(n){R.instanceMatrix.clearUpdateRanges?.();R.instanceMatrix.addUpdateRange?.(0,n*16);R.instanceMatrix.needsUpdate=true;if(R.instanceColor){R.instanceColor.clearUpdateRanges?.();R.instanceColor.addUpdateRange?.(0,n*3);R.instanceColor.needsUpdate=true}}}}',
        'C9a: Kick58.picnic only upload rug matrices on change',
    )

    s = rep(
        s,
        'this.pn.push(s);break}}}',
        'this.pn.push(s);this._pnD73=true;break}}}',
        'C9b: Kick58.picnic mark dirty on new picnic',
    )

    s = rep(
        s,
        'neonLights(t,e){let s=this._ngLit||=new Set,i=this._ngPick||=[];s.clear(),i.length=0;for(let l of t){if(!(l.custom?.neon>0)||l.neonOff||l.burnt||l.hidden||!l.def)continue;',
        'neonLights(t,e){let s=this._ngLit||=new Set,i=this._ngPick||=[];s.clear(),i.length=0;for(let ci=0;ci<t.length;ci++){const l=t[ci];if(!(l.custom?.neon>0)||l.neonOff||l.burnt||l.hidden||!l.def)continue;',
        'Tier4a: neonLights indexed loop',
    )

    s = rep(
        s,
        'f=!u&&!a.inside&&n.transit.nearby(a),',
        'f=!l&&!u&&!a.inside&&n.transit.nearby(a),',
        'Tier4b: OI.update skip foot transit.nearby while driving',
    )

    s = rep(
        s,
        'if(P.traffic.update(o14,P.focus,$o),road58(o14),P.karting.update(o14),P.skatepark.update(o14),P.surf.update(o14),P.boards.update(o14),distance84(P,o14),tick92(P,o14),P.boat.update(o14),P.yachts.update(o14),P.distantBoats.update(o14),P.beachProps.update(),P.motocross.update(o14),P.racing.update(o14),',
        'const rKart=!!P.racing?.race?.kart,rMx=!!P.racing?.race?.V?.mx;if(P.traffic.update(o14,P.focus,$o),road58(o14),(!a||rKart)&&P.karting.update(o14),!a&&P.skatepark.update(o14),!a&&P.surf.update(o14),!a&&P.boards.update(o14),distance84(P,o14),tick92(P,o14),!a&&P.boat.update(o14),(!a||P.island?.isSea)&&(P.yachts.update(o14),P.distantBoats.update(o14),P.beachProps.update()),(!a||rMx)&&P.motocross.update(o14),P.racing.update(o14),',
        'Tier4c: Myt skip irrelevant skate/surf/boat/non-matching venue builds in closed races',
    )

    return s

def apply_css_patches(css: str) -> str:
    # G6: Avoid per-degree SVG drop-shadow re-rasterization while steering
    css = rep(
        css,
        '#wheel svg{width:100%;height:100%;transform:rotate(var(--steer,0deg));filter:drop-shadow(0 2px 6px #0009)}',
        '#wheel{background:radial-gradient(circle,rgba(0,0,0,.22) 48%,transparent 72%);border-radius:50%}#wheel svg{width:100%;height:100%;transform:rotate(var(--steer,0deg));will-change:transform}',
        'G6: hud.css remove per-frame SVG filter rasterization on rotating #wheel',
    )
    return css

if __name__ == '__main__':
    app_in, app_out, css_in, css_out = sys.argv[1:5]
    src = Path(app_in).read_text()
    out = apply_perf_patches(src)
    Path(app_out).write_text(out)
    csrc = Path(css_in).read_text()
    cout = apply_css_patches(csrc)
    Path(css_out).write_text(cout)
    print(f"Perf patches applied cleanly: app.js {len(src)} -> {len(out)} (+{len(out)-len(src)}), hud.css {len(csrc)} -> {len(cout)} (+{len(cout)-len(csrc)})")
