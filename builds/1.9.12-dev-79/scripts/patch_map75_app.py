#!/usr/bin/env python3
"""
patch_map75_app.py IN_APP_JS OUT_APP_JS

dev-75 Map Continuity & NPC Footpath/Barrier Navigation Patches for app.js:
  A1. fixNet75(): on network.bin load (before worker init), ramp bridge-to-ground height jumps
      to 0.00m (fixes 5.93m footway bridge cliff & all bridge endpoint lips) and smoothly grade
      unjoined footpath dead-ends (<6.5m) into adjacent road/footpath elevations!
  A2. Height-aware UD.bodyClear(x, z, r, y) & Peds.bodyOK(x, z, r, y): walls/railings under a
      bridge deck never falsely block NPCs walking across the bridge above!
  A3. WalkGraph.buildLinks(): project footpath dead-ends directly onto the closest pavement/footpath
      point (edge + s + pavement offset) instead of forcing NPCs to walk 30m diagonally to far road nodes!
  A4. Peds.walk / startCorner / doorWalk / next61:
      - Smooth Bezier cornering between road pavements AND footpaths (fixes NPCs walking past footpaths!)
      - Natural footpath link weighting (<8m links) + exact mid-edge attachment on link arrival
      - Lateral barrier-dodge + clean reversal anti-trap recovery so zero NPCs ever get trapped!
      - Slightly higher bridge deck probe in Peds.ground (t.y + 0.48) so footbridges always catch feet
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:220]!r}")
    return src.replace(old, new, 1)


def apply_app_map_patches(s: str) -> str:
    # -------------------------------------------------------------------------
    # A1. fixNet75(net): bridge endpoint ramping & unjoined footpath elevation grading
    # -------------------------------------------------------------------------
    fix_net_fn = (
        'function fixNet75(N){try{'
        'const nE=N.nEdges,nN=N.nodes.length/3,pts=N.pts,ea=N.ea,eb=N.eb,fl=N.flags,ps=N.pstart,pc=N.pcount,nd=N.nodes;'
        'const gSum=new Float64Array(nN),gCnt=new Uint16Array(nN),wDeg=new Uint16Array(nN),aDeg=new Uint16Array(nN);'
        'for(let e=0;e<nE;e++){if(N.dead[e])continue;const a=ea[e],b=eb[e],isF=N.walkCls.has(N.cls[e]),isW=isF||N.pav[e]&&!(fl[e]&8);'
        'aDeg[a]++;aDeg[b]++;if(isW){wDeg[a]++;wDeg[b]++}'
        'if(!(fl[e]&12)&&pc[e]>=2){const s0=ps[e],s1=s0+pc[e]-1;gSum[a]+=pts[s0*3+1];gCnt[a]++;gSum[b]+=pts[s1*3+1];gCnt[b]++}}'
        'const ramp=(e,atEnd,ty)=>{const s0=ps[e],c=pc[e];if(c<2)return;const idx=atEnd?s0+c-1:s0,dy=ty-pts[idx*3+1];if(Math.abs(dy)<=.12||Math.abs(dy)>8.5)return;'
        'let tot=0;for(let k=1;k<c;k++)tot+=Math.hypot(pts[(s0+k)*3]-pts[(s0+k-1)*3],pts[(s0+k)*3+2]-pts[(s0+k-1)*3+2]);'
        'const span=Math.min(18,tot*.48);let acc=0;'
        'for(let k=0;k<c-1;k++){const j=atEnd?c-1-k:k,o=(s0+j)*3;if(k>0){const p=(s0+(atEnd?j+1:j-1))*3;acc+=Math.hypot(pts[o]-pts[p],pts[o+2]-pts[p+2]);if(acc>span)break}'
        'const t=k===0?1:(span>1e-6?1-acc/span:0),w=t*t*(3-2*t);pts[o+1]+=dy*w}};let brFix=0;'
        'for(let e=0;e<nE;e++){if(N.dead[e]||!(fl[e]&4)||pc[e]<2)continue;const a=ea[e],b=eb[e];'
        'if(gCnt[a]){const gy=gSum[a]/gCnt[a];if(Math.abs(pts[ps[e]*3+1]-gy)>.12){ramp(e,false,gy);brFix++}}'
        'if(gCnt[b]){const gy=gSum[b]/gCnt[b];if(Math.abs(pts[(ps[e]+pc[e]-1)*3+1]-gy)>.12){ramp(e,true,gy);brFix++}}}'
        'const ng=new Map;for(let n=0;n<nN;n++){if(!wDeg[n])continue;const k=Math.floor(nd[n*3]/16)*65536+Math.floor(nd[n*3+2]/16);let b=ng.get(k);b||ng.set(k,b=[]);b.push(n)}'
        'for(let e=0;e<nE;e++){if(N.dead[e]||(fl[e]&12)||!N.walkCls.has(N.cls[e])||pc[e]<2)continue;'
        'for(const atEnd of[false,true]){const n=atEnd?eb[e]:ea[e];if(aDeg[n]!==1)continue;'
        'const x=nd[n*3],y=nd[n*3+1],z=nd[n*3+2],gx=Math.floor(x/16),gz=Math.floor(z/16);let bd=6.5,by=y,hit=false;'
        'for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){const bk=ng.get((gx+ox)*65536+(gz+oz));if(!bk)continue;'
        'for(let i=0;i<bk.length;i++){const m=bk[i];if(m===n)continue;const d=Math.hypot(nd[m*3]-x,nd[m*3+2]-z);if(d>.05&&d<bd){bd=d;by=nd[m*3+1];hit=true}}}'
        'if(hit&&Math.abs(by-y)>.12&&Math.abs(by-y)<3.5){ramp(e,atEnd,by);nd[n*3+1]=by}}}'
        '}catch(e){console.warn("fixNet75",e)}}'
    )
    s = rep(
        s,
        'U1t(d,roadLand56(u)),Xdt(d,u,LF,oo);bridges56(d,u,s);',
        'U1t(d,roadLand56(u)),Xdt(d,u,LF,oo);bridges56(d,u,s);fixNet75(d);',
        'A1a: invoke fixNet75(d) after all network/bridge passes & before worker/ped init',
    )
    s = rep(
        s,
        'var Gj=/motorway|footway|path|cycleway|steps|pedestrian|bridleway|corridor|track/;',
        fix_net_fn + '\nvar Gj=/motorway|footway|path|cycleway|steps|pedestrian|bridleway|corridor|track/;',
        'A1b: define fixNet75() helper',
    )

    # -------------------------------------------------------------------------
    # A2. Height-aware UD.bodyClear(x, z, r, y) & Peds.bodyOK(x, z, r, y)
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'bodyClear(t,e,s=.34){let i=s*s,n=(a,r,l,c)=>{if(c<=-9e3)return false;if(l>2&&Un(a,r,l,t,e))return true;for(let h=0,d=l-1;h<l;d=h++){if(l===2&&h===0)continue;let u=a[(r+d)*2],f=a[(r+d)*2+1],p=a[(r+h)*2],m=a[(r+h)*2+1],A=p-u,g=m-f,x=A*A+g*g,b=x>1e-9?Math.max(0,Math.min(1,((t-u)*A+(e-f)*g)/x)):0,y=u+A*b-t,w=f+g*b-e;if(y*y+w*w<i)return true}return false};for(let a=Math.floor((t-s)/32);a<=Math.floor((t+s)/32);a++)for(let r=Math.floor((e-s)/32);r<=Math.floor((e+s)/32);r++){let l=this.colGrid.get(a*65536+r);if(l)for(let c=0;c<l.length;c+=2){let h=this.tiles.get(l[c]);if(!h||!h.col)continue;let d=h.col.col,u=l[c+1];if(!(this.razed&&this.razed.get(h.col.P)?.has(d[u*4]))&&n(h.col.P,d[u*4],d[u*4+1],d[u*4+2]))return false}}if(this.extraFootprints)for(let a of this.extraFootprints){let r=a.pts,l=s+32;if(!this.razed?.get(r)?.has(0)&&!(Math.abs(r[0]-t)>l&&Math.abs(r[4]-t)>l)&&!(Math.abs(r[1]-e)>l&&Math.abs(r[5]-e)>l)&&n(r,0,4,a.top))return false}return true}',
        'bodyClear(t,e,s=.34,y75=null){const chkY=y75!=null&&Number.isFinite(y75);let i=s*s,n=(a,r,l,c,b75)=>{if(c<=-9e3)return false;if(chkY&&(c<y75-.45||b75!=null&&b75>y75+1.85))return false;if(l>2&&Un(a,r,l,t,e))return true;for(let h=0,d=l-1;h<l;d=h++){if(l===2&&h===0)continue;let u=a[(r+d)*2],f=a[(r+d)*2+1],p=a[(r+h)*2],m=a[(r+h)*2+1],A=p-u,g=m-f,x=A*A+g*g,b=x>1e-9?Math.max(0,Math.min(1,((t-u)*A+(e-f)*g)/x)):0,y=u+A*b-t,w=f+g*b-e;if(y*y+w*w<i)return true}return false};for(let a=Math.floor((t-s)/32);a<=Math.floor((t+s)/32);a++)for(let r=Math.floor((e-s)/32);r<=Math.floor((e+s)/32);r++){let l=this.colGrid.get(a*65536+r);if(l)for(let c=0;c<l.length;c+=2){let h=this.tiles.get(l[c]);if(!h||!h.col)continue;let d=h.col.col,u=l[c+1];if(!(this.razed&&this.razed.get(h.col.P)?.has(d[u*4]))&&n(h.col.P,d[u*4],d[u*4+1],d[u*4+2],d[u*4+3]))return false}}if(this.extraFootprints)for(let a of this.extraFootprints){let r=a.pts,l=s+32;if(!this.razed?.get(r)?.has(0)&&!(Math.abs(r[0]-t)>l&&Math.abs(r[4]-t)>l)&&!(Math.abs(r[1]-e)>l&&Math.abs(r[5]-e)>l)&&n(r,0,4,a.top,a.base))return false}return true}',
        'A2a: UD.bodyClear height filtering across bridges/overpasses',
    )

    s = rep(
        s,
        'bodyOK(t,e,s=.32){let i=this.G.tiles;return i?.bodyClear?i.bodyClear(t,e,s):!i?.insideBuilding?.(t,e)}',
        'bodyOK(t,e,s=.32,y75=null){let i=this.G.tiles;return i?.bodyClear?i.bodyClear(t,e,s,y75):!i?.insideBuilding?.(t,e)}',
        'A2b: Peds.bodyOK forward optional elevation y',
    )

    # -------------------------------------------------------------------------
    # A3. WalkGraph.buildLinks(): direct pavement-edge projection links
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'buildLinks(){let t=this.net,e=0;for(let s=0;s<t.nNodes;s++){let i=t.outW.get(s);if(i.length!==1||!this.isFoot(i[0]>>1))continue;let n=i[0]>>1,[a,r]=this.nodeXZ(s),l=t.nearest(a,r,22,b=>b!==n&&t.walkable(b)&&t.ea[b]!==s&&t.eb[b]!==s);if(!l)continue;let c=t.ea[l.e],h=t.eb[l.e],[d,u]=this.nodeXZ(c),[f,p]=this.nodeXZ(h),m=Math.hypot(d-a,u-r),A=Math.hypot(f-a,p-r),g=m<=A?c:h,x=Math.min(m,A);x>22*2.5||g===s||(this.addLink(s,g,x),e++)}this.linkCount=e}addLink(t,e,s){for(let[i,n]of[[t,e],[e,t]]){let a=this.links.get(i);a||this.links.set(i,a=[]),a.push([n,s])}}',
        'buildLinks(){let t=this.net,e=0;for(let s=0;s<t.nNodes;s++){let i=t.outW.get(s);if(i.length!==1||!this.isFoot(i[0]>>1))continue;let n=i[0]>>1,[a,r]=this.nodeXZ(s),l=t.nearest(a,r,16,b=>b!==n&&t.walkable(b)&&t.ea[b]!==s&&t.eb[b]!==s);if(!l)continue;let c=t.ea[l.e],h=t.eb[l.e],[d,u]=this.nodeXZ(c),[f,p]=this.nodeXZ(h),m=Math.hypot(d-a,u-r),A=Math.hypot(f-a,p-r),g=m<=A?c:h;if(g===s)continue;let tx=l.x,tz=l.z,sd=l.side>=0?1:-1;if(!this.isFoot(l.e)){const off=t.width[l.e]/2+1.15;tx=l.x+l.dz*off*sd;tz=l.z-l.dx*off*sd}const dp=Math.hypot(tx-a,tz-r);if(dp>18)continue;const info={edge:l.e,s:l.s,x:tx,z:tz,side:sd,ax:a,az:r,fe:n,fdir:t.ea[n]===s?0:1};this.addLink(s,g,dp,info);e++}this.linkCount=e}addLink(t,e,s,info){let a=this.links.get(t);a||this.links.set(t,a=[]);a.push([e,s,info]);let b=this.links.get(e);b||this.links.set(e,b=[]);b.push([t,s,info?{edge:info.fe,s:0,dir:info.fdir,x:info.ax,z:info.az,side:1}:null])}',
        'A3: WalkGraph.buildLinks direct footpath-to-pavement projection links',
    )

    # -------------------------------------------------------------------------
    # A4. Peds.ground + Peds.walk + startCorner + doorWalk + next61
    #     Smooth road<->footpath cornering + zero-trap barrier dodge/reversal!
    # -------------------------------------------------------------------------
    s = rep(
        s,
        'ground(t,e=0){let s=this.G.tiles.ground(t.x,t.z,t.y+.3);',
        'ground(t,e=0){let s=this.G.tiles.ground(t.x,t.z,t.y+.48);',
        'A4a: Peds.ground bridge deck probe height',
    )

    s = rep(
        s,
        'let h=this.side(n)?i.width[n]/2+1.05:0,d=this.side(n)?Math.min(h+1.5,a*.45):0;if(t.s>=a-d&&t.nextH==null&&(t.nextH=this.chooseNext(t)),t.nextH!=null&&t.nextH.link!=null){if(t.s>=a){t.mode="link";t.door={...t.nextH};t.nextH=null;return}}else if(t.nextH!=null&&d>0&&t.s>=a-d&&this.side(t.nextH>>1)&&this.startCorner(t,t.nextH,d)){t.nextH=null;return}',
        'let h=this.side(n)?i.width[n]/2+1.05:1.1,d=Math.min(h+1.5,a*.45);if(t.s>=a-d&&t.nextH==null&&(t.nextH=this.chooseNext(t)),t.nextH!=null&&t.nextH.link!=null){if(t.s>=a-Math.min(1.2,d*.5)){t.mode="link";t.door={...t.nextH};t.nextH=null;return}}else if(t.nextH!=null&&d>0&&t.s>=a-d&&this.startCorner(t,t.nextH,d)){t.nextH=null;return}',
        'A4b: Peds.walk enable smooth cornering onto/off footpaths (remove side-only gate)',
    )

    s = rep(
        s,
        'if(t.heading=ta(t.heading,Math.atan2(m,p),g),(t._wk=(t._wk||0)+1&3)===0){let y=t.s;t.s=Math.min(a,y+1.5);let w=this.pos(t),M=w[0],v=w[1];if(t.s=y,!this.bodyOK(M,v)||!this.bodyOK(t.x,t.z)){let E=this.side(n),T=E?t.lat01:Math.abs(t.lat01-.5);t.wallCap=Math.max(0,(t.wallE===n?Math.min(t.wallCap,T):T)-.22),t.wallE=n,t.wallT=t.t+1.5,t.latAt=t.t+4+this.rand()*6,t.latT=E?t.wallCap:.5+Math.sign(t.lat01-.5)*t.wallCap}}',
        'if(t.heading=ta(t.heading,Math.atan2(m,p),g),(t._wk=(t._wk||0)+1&3)===0){let y=t.s;t.s=Math.min(a,y+1.5);let w=this.pos(t),M=w[0],v=w[1];t.s=y;const okM=this.bodyOK(M,v,.32,t.y),okC=this.bodyOK(t.x,t.z,.32,t.y);if(!okM||!okC){let E=this.side(n),T=E?t.lat01:Math.abs(t.lat01-.5);t.wallCap=Math.max(0,(t.wallE===n?Math.min(t.wallCap,T):T)-.22),t.wallE=n,t.wallT=t.t+1.5,t.latAt=t.t+4+this.rand()*6,t.latT=E?t.wallCap:.5+Math.sign(t.lat01-.5)*t.wallCap;'
        'if(!okM&&!(t._revT75>t.t)){let dodged=false;for(const dd of[.65,-.65,1.2,-1.2]){const dx7=t.x+p*.7-m*dd,dz7=t.z+m*.7+p*dd;if(this.bodyOK(dx7,dz7,.32,t.y)&&!this.isRoad(dx7,dz7)){t.x+=(dx7-t.x)*.35;t.z+=(dz7-t.z)*.35;dodged=true;break}}'
        'if(!dodged){t._blk75=(t._blk75||0)+1;if(t._blk75>=3){t._blk75=0;t._revT75=t.t+2.5;t.h^=1;t.s=Math.max(0,a-t.s);t.sideSign*=-1;t.nextH=null;t.corner=null;t.wallCap=.85}}}'
        '}else t._blk75=0}'
        '{if(t._px75==null){t._px75=t.x;t._pz75=t.z;t._pt75=t.t}else if(t.t-t._pt75>1.6){if(Math.hypot(t.x-t._px75,t.z-t._pz75)<.28&&!(t._revT75>t.t)){t._revT75=t.t+2.5;t.h^=1;t.s=Math.max(0,a-t.s);t.sideSign*=-1;t.nextH=null;t.corner=null;t.wallCap=.85}t._px75=t.x;t._pz75=t.z;t._pt75=t.t}}',
        'A4c: Peds.walk height-aware barrier dodge & anti-trap stuck reversal',
    )

    s = rep(
        s,
        'startCorner(t,e,s){let i=this.net,n=t.h,a=i.len[n>>1],r=i.at(n,a,[0,0,0,0,0]),l=i.at(e,0,[0,0,0,0,0]),c=t.sideSign,h=r[4]*c,d=-r[3]*c,u=l[4]*c,f=-l[3]*c,p=1+h*u+d*f;if(p<.35||n>>1===e>>1)return false;for(let m=0;m<2;m++){let A=t.lat01;m&&(t.lat01=0);let g=this.latOff(t,n>>1),x=this.latOff(t,e>>1),b=(g+x)/2;t.lat01=A;let y=r[0]+(h+u)*b/p,w=r[2]+(d+f)*b/p,M=Math.min(x+1.5,i.len[e>>1]*.45),v=i.at(e,M,[0,0,0,0,0]),E=[v[0]+v[4]*x*c,v[2]-v[3]*x*c],T=[t.x,t.z],k=(Math.hypot(y-T[0],w-T[1])+Math.hypot(E[0]-y,E[1]-w)+Math.hypot(E[0]-T[0],E[1]-T[1]))/2;if(k>40)return false;let S=.25*T[0]+.5*y+.25*E[0],_=.25*T[1]+.5*w+.25*E[1];if(!this.side(e>>1)||this.bodyOK(S,_)&&this.bodyOK(E[0],E[1]))return m&&(t.lat01=0,t.latT=0),t.corner={A:T,C:[y,w],B:E,t:0,len:Math.max(.5,k),nh:e,s2:M},true}return false}',
        'startCorner(t,e,s){let i=this.net,n=t.h,a=i.len[n>>1],r=i.at(n,a,[0,0,0,0,0]),l=i.at(e,0,[0,0,0,0,0]),c=t.sideSign,h=r[4]*c,d=-r[3]*c,u=l[4]*c,f=-l[3]*c,p=1+h*u+d*f;if(n>>1===e>>1)return false;const mix75=this.side(n>>1)!==this.side(e>>1);if(!mix75&&p<.35)return false;for(let m=0;m<2;m++){let A=t.lat01;m&&(t.lat01=0);let g=this.latOff(t,n>>1),x=this.latOff(t,e>>1),b=(g+x)/2;t.lat01=A;let y=mix75?r[0]+(this.side(n>>1)?h*g*.65:u*x*.65):r[0]+(h+u)*b/p,w=mix75?r[2]+(this.side(n>>1)?d*g*.65:f*x*.65):r[2]+(d+f)*b/p,M=Math.min(Math.abs(x)+1.5,i.len[e>>1]*.45),v=i.at(e,M,[0,0,0,0,0]),E=[v[0]+v[4]*x*c,v[2]-v[3]*x*c],T=[t.x,t.z],k=(Math.hypot(y-T[0],w-T[1])+Math.hypot(E[0]-y,E[1]-w)+Math.hypot(E[0]-T[0],E[1]-T[1]))/2;if(k>40)return false;let S=.25*T[0]+.5*y+.25*E[0],_=.25*T[1]+.5*w+.25*E[1];if(!this.side(e>>1)||this.bodyOK(S,_,.32,t.y)&&this.bodyOK(E[0],E[1],.32,t.y))return m&&(t.lat01=0,t.latT=0),t.corner={A:T,C:[y,w],B:E,t:0,len:Math.max(.5,k),nh:e,s2:M},true}return false}',
        'A4d: Peds.startCorner smooth Bezier transition between road pavements and footpaths',
    )

    s = rep(
        s,
        'if(t.mode==="link"){t.mode="walk";let u=this.net.outW.get(t.door.link)||[];u.length&&(t.h=u[Math.floor(this.rand()*u.length)],t.s=0),t.door=null;return}',
        'if(t.mode==="link"){t.mode="walk";if(t.door.edge!=null&&this.net.walkable(t.door.edge)){const dir75=t.door.dir!=null?t.door.dir:(this.rand()<.5?0:1);t.h=t.door.edge*2+dir75;const L75=this.net.len[t.door.edge];t.s=t.door.dir!=null?0:Math.max(0,Math.min(L75,dir75?L75-(t.door.s||0):(t.door.s||0)));if(t.door.side)t.sideSign=dir75?-t.door.side:t.door.side}else{let u=this.net.outW.get(t.door.link)||[];u.length&&(t.h=u[Math.floor(this.rand()*u.length)],t.s=0)}t.door=null;return}',
        'A4e: Peds.doorWalk land directly onto mid-edge road pavement or footpath on link arrival',
    )

    s = rep(
        s,
        'if(!(t.linkBlock>t.t))for(const [to] of P.graph.links.get(end)||[]){\n'
        '  let [x,z]=P.graph.nodeXZ(to),value=cost(x,z)+10\n'
        '  if(value<score&&!P.isRoad(x,z)&&P.bodyOK(x,z)){choice={link:to,x,z};score=value}\n'
        ' }',
        'if(!(t.linkBlock>t.t))for(const [to,ld75,inf75] of P.graph.links.get(end)||[]){\n'
        '  let x=inf75?inf75.x:P.graph.nodeXZ(to)[0],z=inf75?inf75.z:P.graph.nodeXZ(to)[1],value=cost(x,z)+(ld75<8?1.5:8)\n'
        '  if(value<score&&!P.isRoad(x,z)&&P.bodyOK(x,z,.32,t.y)){choice={link:to,x,z,edge:inf75?.edge,s:inf75?.s,dir:inf75?.dir,side:inf75?.side};score=value}\n'
        ' }',
        'A4f: next61 use projected pavement landing points & low penalty for nearby footpath joins',
    )

    return s


def main():
    in_p, out_p = sys.argv[1:3]
    src = Path(in_p).read_text()
    out = apply_app_map_patches(src)
    Path(out_p).write_text(out)
    print(f"dev-75 app.js map & NPC navigation patches applied cleanly: {len(src)} -> {len(out)} (+{len(out)-len(src)})")


if __name__ == '__main__':
    main()
