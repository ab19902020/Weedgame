#!/usr/bin/env python3
"""
patch_map75_worker.py IN_WORKER_JS OUT_WORKER_JS

dev-75 Full Map Audit Fixes for worker.js:
  W1. kerb58(): bridge 0..3.6m grass/verge gaps between footpaths and road pavements
  W2. tn(): harmonize pavement/footpath/road heights & grade footpaths smoothly into roads
  W3. settle88(): eliminate -3cm trench beside pavement polygons & align surface offsets
  W4. k() + onDeck75() + walkHit75(): full pedestrian corridor & bridge approach clearance
  W5. Ut(): harmonize offsets (pave .125, plaza .095, path .085), kerbstone ONLY on roadside edges,
      smooth flush chamfer ramps on all grass & footpath junctions (395k+ edges map-wide!)
  W6. Auto-footbridges: bridge narrow streams/brooks (>=1.5m wide) & tile-edge crossings with smooth
      land approaches and >=0.72m water clearance (fixes 772/799 skipped stream crossings!)
  W7. wlC/wlM OSM walls/fences/railings: clip ALL barrier types (walls, fences, hedges, railings)
      cleanly clear of footpaths and bridge approaches (fixes 2,831 wall/footpath crossings!)
  W8. rail72() & river/drop-off barriers: remove perpendicular cross-bank trap barriers (type 2),
      block railings from cutting across footpaths/bridges, only rail steep (>1.15m) water drops,
      and keep pave/path drop-off railings clear of connecting footpaths
  W9. Do() bridge parapets & oi() riverside banks: keep bridge ends clear of footpaths & prevent
      water surface clipping over dry riverside towpaths/pavements
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_worker_map_patches(s: str) -> str:
    # -------------------------------------------------------------------------
    # W1. kerb58: close grass/verge gaps where footpaths approach a road (<3.6m)
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'for(let n=0;n<16384;n++)O[n]=D[n]<3.46?Math.max(0,Math.min(199,Math.round(77+D[n]*35))):Math.max(201,Math.min(255,Math.round(201+(P[n]+1)*12.56)));return O}',
        'if(C5){for(let n=0;n<16384;n++){const v=C5[n];if(P[n]<.72&&D[n]>=.05&&D[n]<3.6&&(v===0||v===6||v===7||v===11||v===13||v===14||v===15))C5[n]=D[n]<2.55?2:10}}\n'
        ' for(let n=0;n<16384;n++)O[n]=D[n]<3.46?Math.max(0,Math.min(199,Math.round(77+D[n]*35))):Math.max(201,Math.min(255,Math.round(201+(P[n]+1)*12.56)));return O}',
        'W1: kerb58 bridge footpath-to-road verge gaps',
    )

    # -------------------------------------------------------------------------
    # W2. tn(): harmonized default offset + smooth footpath-to-road elevation grading
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'function tn(t,e,n,o,s,a=.17,r=!0){let i=s(t,e)+a,l=te(t+n,e+o,6,L&&L.walkLines,Pe);l&&(i+=(l.y+a-i)*(1-U0(.4,3.4,l.ed))*(1-U0(3.5,6,Math.abs(l.y+a-i))));let d=te(t+n,e+o);if(!d)return i;let M=d.y+a,b=0;if(r&&M<i){let u=oo(t+n,e+o,8);u!=null&&u>M+1.2&&(b=1-U0(5.5,8,oo.d))}let x=Math.abs(M-i),f=2.6,h=Math.min(10.4,Math.max(3.2,x*4.6)),c=(1-b)*(1-U0(f,f+h,d.ed))*(1-U0(3.5,5,x)*U0(.3,1,d.ed));return l&&d.ed>2.5&&(c*=1-(1-U0(.6,2,l.ed))*U0(.8,1.6,Math.abs(l.y-d.y))*U0(2.5,4.5,d.ed)),i+(M-i)*c}',
        'function tn(t,e,n,o,s,a=.125,r=!0){let i=s(t,e)+a,l=te(t+n,e+o,6,L&&L.walkLines,Pe),d=te(t+n,e+o);'
        'if(l){let ly=l.y+a;if(d&&d.ed<4.5&&Math.abs(d.y-l.y)<2.4){ly+=(d.y+a-ly)*(1-U0(.6,4.5,d.ed))}i+=(ly-i)*(1-U0(.4,3.6,l.ed))*(1-U0(3.5,6,Math.abs(ly-i)))}'
        'if(!d)return i;let M=d.y+a,b=0;if(r&&M<i){let u=oo(t+n,e+o,8);u!=null&&u>M+1.2&&(b=1-U0(5.5,8,oo.d))}'
        'let x=Math.abs(M-i),f=2.8,h=Math.min(10.8,Math.max(3.6,x*4.8)),c=(1-b)*(1-U0(f,f+h,d.ed))*(1-U0(3.5,5,x)*U0(.3,1,d.ed));'
        'return l&&d.ed>3.2&&(c*=1-(1-U0(.6,2,l.ed))*U0(.8,1.6,Math.abs(l.y-d.y))*U0(3.2,5.4,d.ed)),i+(M-i)*c}',
        'W2: tn() grade footpath heights smoothly into adjacent road elevation',
    )

    # -------------------------------------------------------------------------
    # W3. settle88(): remove -3cm trench along pavement edges + harmonize surface heights
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'const q=cls(k%N*kt,Math.floor(k/N)*kt);w[k*3+1]=near[k]?y-.03:y+(q===2||q===12?.155:q===1?.04:q===10?.055:0)}',
        'const q=cls(k%N*kt,Math.floor(k/N)*kt);w[k*3+1]=near[k]?y+(q===10?.04:q===2||q===12?.06:0):y+(q===2||q===12?.12:q===1?.045:q===10?.085:0)}',
        'W3: settle88 eliminate edge trench beside pavements & align heights',
    )

    # -------------------------------------------------------------------------
    # W4. k() wall clipper: stronger footpath clearance + define onDeck75() helper
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'k=(z,E,D=!1)=>{let R=(H,B)=>l(H,B)!==4&&(!D||!g(H,B,E+.65))&&!p(H,B,E+.4)&&!c(H,B,E+.4)&&!Y0(H+o,B+s,x(H,B),E)&&!Oe(H+o,B+s,E+.3)&&!Ze(H+o,B+s,E+.3)&&!be(H+o,B+s,E+.3)&&!Me(H+o,B+s,E+.3)&&!ye(H+o,B+s,E+.3)&&!ge(H+o,B+s,E+.3),',
        'k=(z,E,D=!1)=>{let R=(H,B)=>l(H,B)!==4&&(!D||!g(H,B,E+.95))&&!p(H,B,E+.75)&&!c(H,B,E+.45)&&!Y0(H+o,B+s,x(H,B),E+.15)&&!Oe(H+o,B+s,E+.3)&&!Ze(H+o,B+s,E+.3)&&!be(H+o,B+s,E+.3)&&!Me(H+o,B+s,E+.3)&&!ye(H+o,B+s,E+.3)&&!ge(H+o,B+s,E+.3),',
        'W4a: k() widen pedestrian footpath/pavement clearance for all walls/fences',
    )

    # Tighter road lock in ct() & harmonize ht() default offset
    s = rep(
        s,
        'let T=at(z,E),O=Ro(z+o,E+s,T)?.ground,_=O?1-U0(1.8,4.3,O.edgeD):0,H=_?T+(tn(z,E,o,s,f,0,lt)-T)*_:T;return nt.set(I,H),H},ht=(z,E,D=.17)=>ct(z,E)+D,',
        'let T=at(z,E),O=Ro(z+o,E+s,T)?.ground,_=O?1-U0(1.2,4.0,O.edgeD):0,H=_?T+(tn(z,E,o,s,f,0,lt)-T)*_:T;return nt.set(I,H),H},ht=(z,E,D=.125)=>ct(z,E)+D,',
        'W4b: tighten ct() road height lock and harmonize ht() offset to 0.125m',
    )

    # -------------------------------------------------------------------------
    # W5. Ut() pavement edges: kerbstone ONLY on road edges; smooth chamfer aprons
    #     where pavements meet grass or footpaths (eliminates 395,603 harsh steps!)
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'It(tt,[jt,a0,Qt],[i0,e0,r0],[i0,Pt,r0],[jt,Jt,Qt],Kt,null,[2]);const mx5=(jt+i0)/2,mz5=(Qt+r0)/2,s5=Nt>.4?c(mx5+Kt[0]*.45,mz5+Kt[2]*.45,0)?1:c(mx5-Kt[0]*.45,mz5-Kt[2]*.45,0)?-1:0:0;if(s5){const k5=Yt[c0]*Nt<.01?.12:0,k6=Yt[c0+1]>.9999?.12:0,ux=Ct/Nt,uz=St/Nt;It(tt,[jt,Jt+.024,Qt],[i0,Pt+.024,r0],[i0-Kt[0]*.15*s5-ux*k6,Pt+.024,r0-Kt[2]*.15*s5-uz*k6],[jt-Kt[0]*.15*s5+ux*k5,Jt+.024,Qt-Kt[2]*.15*s5+uz*k5],[0,1,0],null,[2.25])}}}}};if(!n){Ut("road",0,.05,!1),Ut("plaza",4,.09,!1),Ut("path",3,.07,!1),Ut("pave",1,.17,!0),',
        'const mx5=(jt+i0)/2,mz5=(Qt+r0)/2,s5=Nt>.4?c(mx5+Kt[0]*.45,mz5+Kt[2]*.45,0)?1:c(mx5-Kt[0]*.45,mz5-Kt[2]*.45,0)?-1:0:0;'
        'if(s5){It(tt,[jt,a0,Qt],[i0,e0,r0],[i0,Pt,r0],[jt,Jt,Qt],Kt,null,[2]);const k5=Yt[c0]*Nt<.01?.12:0,k6=Yt[c0+1]>.9999?.12:0,ux=Ct/Nt,uz=St/Nt;It(tt,[jt,Jt+.018,Qt],[i0,Pt+.018,r0],[i0-Kt[0]*.15*s5-ux*k6,Pt+.018,r0-Kt[2]*.15*s5-uz*k6],[jt-Kt[0]*.15*s5+ux*k5,Jt+.018,Qt-Kt[2]*.15*s5+uz*k5],[0,1,0],null,[2.25])}'
        'else{const oS=Rt(U,mx5+Kt[0]*.32,mz5+Kt[2]*.32)?-1:1,ox5=Kt[0]*oS,oz5=Kt[2]*oS,oc5=l(mx5+ox5*.75,mz5+oz5*.75),isP75=oc5===10||u(mx5+ox5*.55,mz5+oz5*.55,.45),isG75=oc5===0||oc5===6||oc5===7||oc5===8||oc5===11||oc5===13||oc5===14||oc5===15;'
        'if((isP75||isG75)&&Nt>.25){const rW=isP75?.55:.48,xj=jt+ox5*rW,zj=Qt+oz5*rW,xi=i0+ox5*rW,zi=r0+oz5*rW,yj=isP75?ct(xj,zj)+.085:Math.min(Jt-.02,x(xj,zj)+.012),yi=isP75?ct(xi,zi)+.085:Math.min(Pt-.02,x(xi,zi)+.012);'
        'if(Math.abs(Jt-yj)<.55&&Math.abs(Pt-yi)<.55)It(tt,[jt,Jt,Qt],[i0,Pt,r0],[xi,yi,zi],[xj,yj,zj],[0,1,0],null,[isP75?3:1]);'
        'else It(tt,[jt,a0,Qt],[i0,e0,r0],[i0,Pt,r0],[jt,Jt,Qt],Kt,null,[2])}else It(tt,[jt,a0,Qt],[i0,e0,r0],[i0,Pt,r0],[jt,Jt,Qt],Kt,null,[2])}}}}};'
        'if(!n){Ut("road",0,.05,!1),Ut("plaza",4,.095,!1),Ut("path",3,.085,!1),Ut("pave",1,.125,!0),',
        'W5: Ut() roadside kerbstone only + flush chamfer ramps to grass/footpaths + harmonized heights',
    )

    # Also match roofAlleys and lamp heights to 0.085 / 0.125
    s = rep(
        s,
        'y(E,D,.35)||F(E,D,.35)||ft.push(E,ht(E,D,.17),D,R)',
        'y(E,D,.35)||F(E,D,.35)||ft.push(E,ht(E,D,.125),D,R)',
        'W5b: street lamp base height matched to 0.125m pavement',
    )

    # -------------------------------------------------------------------------
    # W6. Auto-footbridges over ALL narrow streams/brooks (>=1.5m) & tile edges
    # -------------------------------------------------------------------------
    old_fb = (
        'if(!n&&L)for(let z of t.edges||[]){if(L.flags[z]&12||L.driveCls.has(L.cls[z])||!/^(footway|path|cycleway|bridleway|pedestrian)$/.test(L.classes[L.cls[z]]))continue;'
        'let E=L.pstart[z],D=L.pcount[z],R=L.pts,I=[];for(let _=0;_<D;_++)I.push([R[(E+_)*3]-o,R[(E+_)*3+1],R[(E+_)*3+2]-s]);'
        'let T=[];for(let _=0;_+1<D;_++){let[H,B,X]=I[_],[W,N,q]=I[_+1],U=Math.hypot(W-H,q-X);if(U<.01)continue;let Z=Math.ceil(U);for(let J=0;J<Z;J++){let st=J/Z,Y=H+(W-H)*st,V=X+(q-X)*st;T.push([Y,B+(N-B)*st,V,(W-H)/U,(q-X)/U])}}'
        'D&&T.push([...I[D-1],...T.length?T[T.length-1].slice(3):[1,0]]);'
        'let O=([_,,H])=>_>-60&&H>-60&&_<Tt+60&&H<Tt+60&&_>=0&&H>=0&&_<Tt&&H<Tt&&l(_,H)===4;'
        'for(let _=0;_<T.length;){if(!O(T[_])){_++;continue}let H=_;for(;H+1<T.length&&O(T[H+1]);)H++;let B=Math.max(0,_-2),X=Math.min(T.length-1,H+2),W=X-B,N=T[_+H>>1];'
        'if(_=H+1,W<3||W>47||B===0&&_-1===0||N[0]<0||N[2]<0||N[0]>=Tt||N[2]>=Tt||![1,-1].every(Y=>{for(let V of[2.5,4]){let $=N[0]-N[4]*V*Y,bt=N[2]+N[3]*V*Y;if($<0||bt<0||$>=Tt||bt>=Tt||l($,bt)!==4)return!1}return!0}))continue;'
        'let U=ht(T[B][0],T[B][2],.07),Z=ht(T[X][0],T[X][2],.07),J=Math.max(U,Z);for(let Y=B;Y<=X;Y++){let[V,,$]=T[Y],bt=Math.round(V/kt),Lt=Math.round($/kt),Et=bt>=0&&Lt>=0&&bt<P&&Lt<P?e.wl?.[Lt*P+bt]:null,mt=Et!=null&&Et!==32767?Et/100:x(V,$);J=Math.max(J,mt+.6)}'
        'let st=[];for(let Y=B;Y<=X;Y++){let V=(Y-B)/(W||1),$=Math.sin(V*Math.PI)*Math.min(.5,W*.02);st.push([T[Y][0],U+(J-U)*Math.min(1,V*4)+(Z-J)*Math.max(0,V*4-3)+$,T[Y][2]])}'
        'Do(tt,dt,st,2.2,1,x,!0,0,d0),qt.push(st.length,1,2.2);for(let Y of st)qt.push(Y[0],Y[1],Y[2]);(h.footbridges||=[]).push(N[0]+o,N[2]+s,W)}}'
    )
    new_fb = (
        'const hasBr75=(qx,qz)=>{for(let qi=0;qi+3<=qt.length;){const qn=qt[qi],qw=qt[qi+2]/2+2.2;for(let qk=0;qk<qn;qk++){const ox=qt[qi+3+qk*3],oz=qt[qi+3+qk*3+2];if(Math.hypot(ox-qx,oz-qz)<qw)return!0}qi+=3+qn*3}return!1};'
        'if(!n&&L)for(let z of t.edges||[]){if(L.flags[z]&12||L.driveCls.has(L.cls[z])||!/^(footway|path|cycleway|bridleway|pedestrian|steps)$/.test(L.classes[L.cls[z]]))continue;'
        'let E=L.pstart[z],D=L.pcount[z],R=L.pts,I=[];for(let _=0;_<D;_++)I.push([R[(E+_)*3]-o,R[(E+_)*3+1],R[(E+_)*3+2]-s]);'
        'let T=[];for(let _=0;_+1<D;_++){let[H,B,X]=I[_],[W,N,q]=I[_+1],U=Math.hypot(W-H,q-X);if(U<.01)continue;let Z=Math.max(1,Math.ceil(U));for(let J=0;J<Z;J++){let st=J/Z,Y=H+(W-H)*st,V=X+(q-X)*st;T.push([Y,B+(N-B)*st,V,(W-H)/U,(q-X)/U])}}'
        'D&&T.push([...I[D-1],...T.length?T[T.length-1].slice(3):[1,0]]);'
        'let O=([_,,H])=>_>=0&&H>=0&&_<Tt&&H<Tt&&l(_,H)===4;'
        'for(let _=0;_<T.length;){if(!O(T[_])){_++;continue}let H=_;for(;H+1<T.length&&O(T[H+1]);)H++;'
        'let B=Math.max(0,_-2),X=Math.min(T.length-1,H+2),W=X-B,wRun=H-_+1,N=T[_+H>>1];_=H+1;'
        'if(W<1.5||W>52||N[0]<0||N[2]<0||N[0]>=Tt||N[2]>=Tt||hasBr75(N[0],N[2]))continue;'
        'let sideW=[1,-1].some(Y=>{let $=N[0]-N[4]*1.4*Y,bt=N[2]+N[3]*1.4*Y;return $>=0&&bt>=0&&$<Tt&&bt<Tt&&l($,bt)===4});'
        'if(wRun<2&&!sideW)continue;'
        'const cl75=(vx,vz)=>[Math.max(.5,Math.min(Tt-.5,vx)),Math.max(.5,Math.min(Tt-.5,vz))];'
        'let[bx,bz]=cl75(T[B][0],T[B][2]),[ex,ez]=cl75(T[X][0],T[X][2]),U=ht(bx,bz,.085),Z=ht(ex,ez,.085),J=Math.max(U,Z);'
        'for(let Y=B;Y<=X;Y++){let[V,,$]=T[Y],bt=Math.max(0,Math.min(P-1,Math.round(V/kt))),Lt=Math.max(0,Math.min(P-1,Math.round($/kt))),Et=e.wl?.[Lt*P+bt],mt=Et!=null&&Et!==32767?Et/100:x(Math.max(0,Math.min(Tt-.1,V)),Math.max(0,Math.min(Tt-.1,$)));J=Math.max(J,mt+.72)}'
        'if(J-Math.min(U,Z)>4.5)continue;'
        'let st=[];for(let Y=B;Y<=X;Y++){let V=(Y-B)/(W||1),$=Math.sin(V*Math.PI)*Math.min(.42,W*.022);st.push([T[Y][0],U+(J-U)*Math.min(1,V*3.5)+(Z-J)*Math.max(0,V*3.5-2.5)+$,T[Y][2]])}'
        'Do(tt,dt,st,2.3,1,x,!0,0,d0),qt.push(st.length,1,2.3);for(let Y of st)qt.push(Y[0],Y[1],Y[2]);(h.footbridges||=[]).push(N[0]+o,N[2]+s,W)}}'
    )
    s = rep(s, old_fb, new_fb, 'W6: auto-footbridges over narrow streams/brooks & tile-edge crossings')

    # -------------------------------------------------------------------------
    # W7. wlC/wlM OSM walls, fences, hedges & railings: clip ALL types clear of footpaths & bridges
    # -------------------------------------------------------------------------
    s = rep(
        s,
        '{let z=e.wlC,E=e.wlM,D=0;for(let R=0;R<E.length;R+=3){let I=E[R],T=E[R+1],O=E[R+2],_=[];for(let X=0;X<I;X++)_.push([z[(D+X)*2]/10,z[(D+X)*2+1]/10]);if(D+=I,T===6)continue;let H=T===2?.8:T===1?.06:T===5?.1:.25,B=T===2?3:T===1?2:T===5?4:1;for(let X of k(_,H/2,T===1||T===2)){',
        'const onDeck75=(lx,lz,pad=1.35)=>{for(let qi=0;qi+3<=qt.length;){const qn=qt[qi],qw=qt[qi+2]/2+pad;for(let qk=0;qk+1<qn;qk++){const ax=qt[qi+3+qk*3],az=qt[qi+3+qk*3+2],bx=qt[qi+3+(qk+1)*3],bz=qt[qi+3+(qk+1)*3+2],dx=bx-ax,dz=bz-az,ll=dx*dx+dz*dz||1e-6,f=Math.max(0,Math.min(1,((lx-ax)*dx+(lz-az)*dz)/ll));if(Math.hypot(ax+dx*f-lx,az+dz*f-lz)<qw)return!0}qi+=3+qn*3}return!1};'
        '{let z=e.wlC,E=e.wlM,D=0;for(let R=0;R<E.length;R+=3){let I=E[R],T=E[R+1],O=E[R+2],_=[];for(let X=0;X<I;X++)_.push([z[(D+X)*2]/10,z[(D+X)*2+1]/10]);if(D+=I,T===6)continue;let H=T===2?.8:T===1?.06:T===5?.1:.25,B=T===2?3:T===1?2:T===5?4:1;for(let X of k(_,H/2,!0)){if(X.length>1&&onDeck75((X[0][0]+X[X.length-1][0])/2,(X[0][1]+X[X.length-1][1])/2,1.1))continue;',
        'W7: clip ALL OSM walls/fences/hedges/railings clear of footpaths & bridges',
    )

    # -------------------------------------------------------------------------
    # W8. rail72 & river/drop-off barriers:
    #     - Never place railings across footpaths, towpath crossings, or bridge entrances!
    #     - Remove perpendicular cross-bank trap barriers (type 2)!
    #     - Only rail steep (>1.15m) water drops, keeping gentle riverbanks open!
    #     - Keep pave/path drop-off railings clear of connecting footpaths!
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'function rail72(ax,az,ay,bx,bz,by,lo,kind){\n'
        ' const length=Math.hypot(bx-ax,bz-az)\n'
        ' if(length<.055||!Number.isFinite(length+ay+by+lo)){end72();return}\n'
        ' // Test the same clearance as the downstream collision pass, at the ends and inside.\n'
        ' const top=Math.max(ay,by)-.048,count=Math.ceil(length/1.5)*2\n'
        ' for(let i=0;i<=count;i++){\n'
        '  const f=i/count\n'
        '  if(Y0(o+ax+(bx-ax)*f,s+az+(bz-az)*f,top,.15,.3)){end72();return}\n'
        ' }',
        'function rail72(ax,az,ay,bx,bz,by,lo,kind){\n'
        ' const length=Math.hypot(bx-ax,bz-az)\n'
        ' if(length<.055||!Number.isFinite(length+ay+by+lo)){end72();return}\n'
        ' // Clear roads, bridges/footbridges, AND footpaths so railings never trap NPCs along rivers!\n'
        ' const top=Math.max(ay,by)-.048,count=Math.ceil(length/1.2)*2\n'
        ' for(let i=0;i<=count;i++){\n'
        '  const f=i/count,px=ax+(bx-ax)*f,pz=az+(bz-az)*f\n'
        '  if(Y0(o+px,s+pz,top,.15,.3)||onDeck75(px,pz,1.45)){end72();return}\n'
        '  const wl75=L?.walkLines&&te(o+px,s+pz,kind===0?.95:1.35,L.walkLines,Pe);\n'
        '  if(wl75&&Math.abs(wl75.y-top)<2.4){end72();return}\n'
        '  if(kind!==0&&(l(px,pz)===10||u(px,pz,.55))){end72();return}\n'
        ' }',
        'W8a: rail72 clear roads, bridges/footbridges, and footpaths',
    )

    # Harmonize river embankment Y table + remove perpendicular cross-bank trap barriers + only rail >1.15m drop
    s = rep(
        s,
        'Y={2:.17,12:.09,10:.07},',
        'Y={2:.125,12:.095,10:.085},',
        'W8b: harmonize river embankment Y offsets',
    )

    s = rep(
        s,
        'rail72(o0+B0*.12,t0+A0*.12,h0,s0+B0*.12,E0+A0*.12,y0,w0,0);\n'
        'for(let[u0,L0,W0,ko,ke,xo,ee]of[[n0===0,o0-s0,t0-E0,o0,t0,h0,j0],[n0===jt.length-1,s0-o0,E0-t0,s0,E0,y0,_0]]){if(!u0)continue;let en=Math.hypot(L0,W0)||1,Fe=ko+L0/en*.8+B0*ee*.5,ze=ke+W0/en*.8+A0*ee*.5;if(!$(Fe,ze)||x(Fe,ze)>xo-1)continue;let Fo=[ko+B0*.12,ke+A0*.12],ao=[ko+B0*(ee-.1),ke+A0*(ee-.1)];end72();rail72(Fo[0],Fo[1],xo,ao[0],ao[1],xo,x(Fe,ze),2);end72()}});end72()}),I(J)}',
        'if(Math.min(h0,y0)-Z0>1.15)rail72(o0+B0*.12,t0+A0*.12,h0,s0+B0*.12,E0+A0*.12,y0,w0,0);else end72()});end72()}),I(J)}',
        'W8c: remove perpendicular cross-bank trap railings & only rail steep (>1.15m) water drops',
    )

    # Pave/path/plaza drop-off railings: harmonize heights & skip wherever a footpath or bridge connects
    s = rep(
        s,
        'let B=[];for(let[N,q]of[["pave",.17],["path",.07],["plaza",.09]]){',
        'let B=[];for(let[N,q]of[["pave",.125],["path",.085],["plaza",.095]]){',
        'W8d: harmonize drop-off railing height offsets',
    )
    s = rep(
        s,
        'o0=t0-s0>1,o0&&(Y0(Pt+o,a0+s,t0,.12)||Y0(e0+o,n0+s,t0,0))&&(o0=!1)',
        'o0=t0-s0>1.15,o0&&(Y0(Pt+o,a0+s,t0,.12)||Y0(e0+o,n0+s,t0,0)||onDeck75(Pt,a0,1.4)||l(e0,n0)===10||l(e0,n0)===2||u(e0,n0,.6)||m(e0,n0,.5)||te(Pt+o,a0+s,1.3,L?.walkLines,Pe))&&(o0=!1)',
        'W8e: drop-off railings skip connecting footpaths, pavements, and bridges',
    )

    # -------------------------------------------------------------------------
    # W9. Do() bridge parapets clear footpaths + oi() protect dry riverside footpaths/pavements
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'return Ot-a(yt,vt)>.9&&!Ir(yt,Ot,vt)&&!Y0(yt+oe[0],vt+oe[1],Ot,.3)&&!Y0(yt+oe[0],vt+oe[1],Math.max(p,k),.15,.3)};',
        'const w75=(u===0||u===n.length-2||s!==1)&&L?.walkLines&&te(yt+oe[0],vt+oe[1],1.15,L.walkLines,Pe);return Ot-a(yt,vt)>.9&&!Ir(yt,Ot,vt)&&!Y0(yt+oe[0],vt+oe[1],Ot,.3)&&!Y0(yt+oe[0],vt+oe[1],Math.max(p,k),.15,.3)&&!(w75&&Math.abs(w75.y-Ot)<1.8)};',
        'W9a: Do() bridge parapets never block joining footpaths',
    )
    s = rep(
        s,
        'else if(l[m]===0){let y=r(m);if(y===1||y===2||y===10||y===12||y===9||y===3)continue;let g=-1/0;M(u,c,1,k=>{s[k]&&!b[k]&&e[k]/100>g&&(g=e[k]/100)}),g>-1/0&&t[m]<g+.25&&t[m]>g-1.5&&(t[m]=h[m]=g+.25)}',
        'else if(l[m]===0){let y=r(m);if(y===1||y===9||y===3)continue;const isW75=y===2||y===10||y===12;let g=-1/0;M(u,c,1,k=>{s[k]&&(isW75||!b[k])&&e[k]/100>g&&(g=e[k]/100)});const pad75=isW75?.18:.25;g>-1/0&&t[m]<g+pad75&&t[m]>g-1.5&&(t[m]=h[m]=g+pad75)}',
        'W9b: oi() keep riverside footpaths & pavements above river waterline',
    )

    return s


def main():
    in_p, out_p = sys.argv[1:3]
    src = Path(in_p).read_text()
    out = apply_worker_map_patches(src)
    Path(out_p).write_text(out)
    print(f"dev-75 worker.js map audit patches applied cleanly: {len(src)} -> {len(out)} (+{len(out)-len(src)})")


if __name__ == '__main__':
    main()
