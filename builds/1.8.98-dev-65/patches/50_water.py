# 1.8.87 sea: clearer water, a real reef, bigger animals, better surface and swimmer wake
A='app.js'
before(A,'var wP=class{constructor(t){this.G=t,this.on=false',src('reef54.js'))
# --- plants
rep(A,'this.kelp=new we(Gte(),n,sbt)','this.kelp=new we(kelp54(),n,sbt)')
rep(A,'this.grass=new we(Lte(),a,nbt)','this.grass=new we(grass54(),a,nbt)')
rep(A,'sbt=260,ibt=110,wet=40,nbt=180,','sbt=230,ibt=110,wet=40,nbt=340,')
rep(A,'n.maskNode=fe(de.sub(qe)).greaterThan(1.3),n.emissiveNode','n.maskNode=fe(de.sub(qe)).greaterThan(.7),n.emissiveNode')
rep(A,'yP({roughness:.95,flatShading:true}),.8)','yP({roughness:.95}),1)')
rep(A,'e.add(this.kelp,this.grass,this.rocks,this.stars)}','e.add(this.kelp,this.grass,this.rocks,this.stars);this.reef54=new Reef54(this,e)}')
rep(A,'let a=0,r=0,l=0,c=0,h=s.tiles,d=(f,p)=>','this.reef54.begin();let a=0,r=0,l=0,c=0,h=s.tiles,d=(f,p)=>')
rep(A,'ko(m,A,90)>.985&&l<wet)','(rf54=>{if(rf54<=0)return;const n5=Math.round(rf54*11);for(let q=0;q<n5;q++){const T=g+ko(m,A,120+q*4)*Q8,k=x+ko(m,A,121+q*4)*Q8,S=d(T,k),_=u(T,k);if(S==null||_==null||_-S<2.2||_-S>19)continue;const j=ko(m,A,122+q*4),v=ko(m,A,123+q*4);this.reef54.put(v<.36?0:v<.56?1:v<.68?2:v<.84?3:4,T,S-.1,k,j,j*37)}})(Math.max(0,.5+.5*Math.sin(m*.31+A*.17+.6)*Math.cos(A*.27-m*.12)-.42)*1.7),ko(m,A,90)>.985&&l<wet)')
rep(A,'f.count=p,f.instanceMatrix.needsUpdate=true}band(','f.count=p,f.instanceMatrix.needsUpdate=true;this.reef54.end()}band(')
rep(A,'this.scatter(s,n),this.swimFish(t,s,n)}toggle','this.scatter(s,n),this.swimFish(t,s,n),this.reef54.update(t,s,n)}toggle')
# --- colour and clarity
rep(A,'u=c?[.035-.024*h,.35-.19*h,.41-.17*h]:','u=c?[.016-.011*h,.31-.2*h,.43-.2*h]:')
rep(A,'Z.uwDen.value=c?.030+','Z.uwDen.value=(this.sea54=!!c)?.0195+')
rep(A,'i.colorNode=H(Z.uwCol).mul(Q(z(1),z(.3),K(0,-.75,n))).mul(Q(z(1),z(1.12),K(0,.4,n)))','i.colorNode=H(Z.uwCol).mul(uwGrad54(n))')
rep(A,'ds=Q(H(Z.fogCol),H(Z.sunCol).mul(.9)','uw54=H(Z.uwCol).mul(uwGrad54(Ie(de.sub(qe)).y)),ds=Q(H(Z.fogCol),H(Z.sunCol).mul(.9)')
rep(A,'C.fogNode=LY(Q(ds,H(Z.uwCol),Z.uw)','C.fogNode=LY(Q(ds,uw54,Z.uw)')
# --- light shafts fade in under the surface instead of starting with a hard edge
rep(A,'d=Le(a.y,1.4).mul(K(0,.35,a.x))','d=Le(a.y,1.25).mul(z(1).sub(K(.72,1,a.y))).mul(1.7).mul(K(0,.42,a.x))')
rep(A,'.mul(K(1,.65,a.x)).mul(c).mul(h).mul(K(1.5,6,l))','.mul(K(1,.58,a.x)).mul(c).mul(h).mul(K(2.5,9,l))')
rep(A,'Ite=320,Eet=12,','Ite=320,Eet=20,')
# --- the surface seen from below
rep(A,'M=y.mul(.55).add(w.mul(.4)).mul(Q(z(1),z(.35),this.lake))','w5=pe(dd,p.mul(1/1.15).add(It(l.mul(.09),l.mul(-.07)))).rg.sub(.5),M=y.mul(.3).add(w.mul(.3)).add(w5.mul(.16)).mul(Q(z(1),z(.35),this.lake))')
rep(A,'D=H(Z.uwCol).mul(.55).add(H(.4,.6,.62).mul(B))','web54=oM(p.mul(.75),l).mul(X3()),D=H(Z.uwCol).mul(.72).add(H(.42,.78,.8).mul(B.mul(.7).add(web54.mul(.2))))')
rep(A,'r.colorNode=Q(D,C,k).add(H(.5,.7,.7).mul(R))','r.colorNode=Q(D,C.add(H(.8,.95,.95).mul(web54.mul(.3))),k).add(H(.5,.8,.82).mul(R))')
# --- caustics on the sea bed
rep(A,'.mul(cs).mul(Q(z(.4),z(1.5),Z.uw));jt=jt.mul(z(1).add(Fs));','.mul(cs).mul(Q(z(.55),Q(z(1.5),z(2.1),K(12.2,11,e.y)),Z.uw));jt=jt.mul(z(1).add(Fs)).mul(Q(H(1,1,1),H(1.02,1.42,1.5),is.mul(Z.uw).mul(K(12.2,11,e.y))));')
# --- surface from above: finer ripples close by, calmer rings round a swimmer
rep(A,'swW=kt(swD.mul(6.5).sub(i.mul(6.8))).mul(Cs(swD.mul(-.35))).add(kt(swD.mul(12.2).sub(i.mul(9.4))).mul(Cs(swD.mul(-.62))).mul(.4)).mul(Z.wake.z).mul(.48)','swW=kt(swD.mul(3.4).sub(i.mul(4.6))).mul(Cs(swD.mul(-.42))).add(kt(swD.mul(7.1).sub(i.mul(7.4))).mul(Cs(swD.mul(-.9))).mul(.55)).mul(Z.wake.z).mul(K(.1,.7,swD)).mul(.3),fn54=pe(dd,s.xz.mul(1/1.9).add(n.mul(i.mul(-.16)))).rg.sub(.5).mul(.5).add(pe(dd,s.xz.mul(1/.83).add(It(i.mul(.13),i.mul(-.1)))).gr.sub(.5).mul(.3)).mul(z(1).sub(K(9,55,m))).mul(.62),sl54=Q(z(.9),z(.26),K(4,85,m))')
rep(A,'.add(J).add(dt.x).add(swV.x.div(swD).mul(swW))','.add(J).add(dt.x.mul(.55)).add(fn54.x).add(swV.x.div(swD).mul(swW))')
rep(A,'.add(et).add(dt.y).add(swV.y.div(swD).mul(swW))','.add(et).add(dt.y.mul(.55)).add(fn54.y).add(swV.y.div(swD).mul(swW))')
rep(A,'swF=K(1.85,.15,swD).mul(Z.wake.z).mul(K(.28,.75,q.mul(.55).add(lt.mul(.45)).add(.16))).mul(.85)','swF=K(1.3,.2,swD.add(lt.sub(.5).mul(.9))).mul(Z.wake.z).mul(K(.42,.78,pe(dd,s.xz.mul(1/.9).sub(n.mul(i.mul(.12)))).b.mul(.6).add(lt.mul(.4)).add(.1))).mul(.75)')

rep(A,'bt=W.sub(U).div(L).mul(j.mul(.64))','bt=W.sub(U).div(L).mul(j.mul(.64).mul(sl54))')
rep(A,'X=O.sub(U).div(L).mul(j.mul(.64))','X=O.sub(U).div(L).mul(j.mul(.64).mul(sl54))')
# far slopes that face away from you are hidden behind the next wave, so they no longer flash white
rep(A,'it=Le(z(1).sub(yt($t(nt,tt),0)),5).mul(.94).add(.02)','it=Le(z(1).sub(yt($t(nt,tt),tt.y.mul(.82).add(.05))),5).mul(.86).add(.02)')
rep(A,'Ai=sc(tt.negate(),nt),Re=zA(Ai)','Ai=sc(tt.negate(),nt),Re=zA(Ie(H(Ai.x,yt(Rt(Ai.y),.07),Ai.z)))')
rep(A,'js=Q(z(.32),z(.99),K(.05,3.2,p))','js=Q(z(.2),z(.985),K(0,5.4,p))')
# --- world settings live in the renderer's once-a-frame group: nothing keeps stale fog, night or underwater colour, and less is sent per object
import re as _re
_t=F[A]; _i=_t.index('var Z={sunDir:Bt('); _j=_t.index('wetLightN:Bt(0)}',_i)+len('wetLightN:Bt(0)}')
_z=_t[_i:_j]; assert _z.count('Bt(')>100
F[A]=_t[:_i]+'var zu54=v=>Bt(v).setGroup(ms),'+_re.sub(r'(?<![\w.])Bt\(','zu54(',_z)[4:]+_t[_j:]
# lacy foam instead of round cells
rep(A,'lt=pe(dd,s.xz.sub(n.mul(i.mul(.09))).mul(1/2.2)).b,','lt0=pe(dd,s.xz.sub(n.mul(i.mul(.09))).mul(1/2.2)).b,lt=Gs(z(1).sub(Rt(pe(dd,s.xz.sub(n.mul(i.mul(.09))).mul(1/2.6)).g.sub(.5)).mul(4.6)),0,1).mul(.5).add(pe(dd,s.xz.add(n.mul(i.mul(.05))).mul(1/1.15)).r.mul(.5)),')
rep(A,'.sub(.1))).mul(1.1),swF=','.sub(.1))).mul(.62),swF=')
# --- diving: a real splash, a trail of bubbles on the way down, and a splash coming up
rep(A,'a.audio?.play?.("water",r.x,Y,r.z,.5),a.underwater?.bubbles(r.x,Y-.5,r.z,12,.4)','a.audio?.play?.("water",r.x,Y,r.z,.62),splash54(a,r.x,Y,r.z,1),a.underwater?.bubbles(r.x,Y-.5,r.z,30,.55),a.haptics?.rumble?.(.25,.35,110)')
rep(A,'a.audio?.play?.("water",r.x,C,r.z,.4),c.air<.6','a.audio?.play?.("water",r.x,C,r.z,.45),splash54(a,r.x,C,r.z,.7),c.air<.6')
rep(A,'let D=c.under&&c.blend>.15?Math.max(-1.35','c.under&&a.time-c.diveT<1.15&&(c.trl54=(c.trl54||0)+t*46,c.trl54>=1&&(a.underwater?.bubbles(r.x-Math.cos(r.heading)*.35,r.y+.9,r.z-Math.sin(r.heading)*.35,Math.min(3,c.trl54|0),.34),c.trl54=0));let D=c.under&&c.blend>.15?Math.max(-1.35')
before(A,'function y2t(o14,t,e,s,i,n){','function splash54(a,x,y,z,k){const e=a.ocean?.spray;if(!e?.emit)return;for(let i=0;i<14;i++){const n=i/14*6.283,s=.9+Math.random()*1.1;e.emit(x+Math.cos(n)*.3,y+.1,z+Math.sin(n)*.3,Math.cos(n)*s*k,(1.5+Math.random()*1.7)*k,Math.sin(n)*s*k,.2+.22*k,1.1,.75,.3)}}')
rep(A,'Met=8,vet=96,','Met=8,vet=150,')
# underwater nothing shows past 140 m, so stop drawing the land out there
rep(A,'let p=Math.round(Math.min(2600,Math.max(380,3.2/Math.max(1e-5,P.U.fogDensity.value)))/20)*20;P.camera.far!==p','let p=P.underwater?.on?200:Math.round(Math.min(2600,Math.max(380,3.2/Math.max(1e-5,P.U.fogDensity.value)))/20)*20;P.camera.far!==p')
rep(A,'this.rocks=new we(Pte(),','this.rocks=new we(smooth54(Pte()),')
# --- lakes and rivers get the same calmer reflection
rep(A,'f=h.sub(c).div(l).mul(u),p=d.sub(c).div(l).mul(u),cap=','sl55=Q(z(.85),z(.34),K(4,80,camD)),f=h.sub(c).div(l).mul(u).mul(sl55),p=d.sub(c).div(l).mul(u).mul(sl55),cap=')
rep(A,'NoV=yt($t(T,k),0),S=Le(z(1).sub(NoV),5).mul(.96).add(.02)','NoV=yt($t(T,k),k.y.mul(.82).add(.05)),S=Le(z(1).sub(NoV),5).mul(.88).add(.02)')
rep(A,'N=sc(k.negate(),T),I=zA(N)','N=sc(k.negate(),T),I=zA(Ie(H(N.x,yt(Rt(N.y),.07),N.z)))')
# open-sea whitecaps keep the original noise: lace would tile from the air
rep(A,'.mul(Y.mul(.44).add(.045)).mul(K(.45,.7,lt))','.mul(Y.mul(.44).add(.045)).mul(K(.45,.7,lt0))')
rep(A,'.mul(Y.mul(.32)).mul(K(.4,.75,lt))','.mul(Y.mul(.32)).mul(K(.4,.75,lt0))')
