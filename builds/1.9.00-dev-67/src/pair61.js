// Car against car: the metal gives way instead of the cars bouncing. Up to a yield force the bodies crush into each other
// (the dents drawn on the car are the same depth as the crush), then both move on together with the speed that is left.
const CRD61=[.4,.36,.16];
// how far car t is already crushed on the side it is pushed from (n: the way it is pushed)
const cr61=(t,nx,nz)=>{const d=t.dmg;if(!d)return 0;const c=Math.cos(t.heading),s=Math.sin(t.heading),f=-(nx*c+nz*s),l=nx*s-nz*c;return(f>0?d[0]*CRD61[0]:d[1]*CRD61[1])*f*f+(l<0?d[2]:d[3])*CRD61[2]*l*l};
// the player's own cars take six times the knock (500% more) before the bodywork gives: nothing at all below about 45 mph into another car, a sixth of the crush above it
const mine68=t=>!!(t.player||t.bought||t.owner),TOUGH68=6,soft68=(t,sp)=>mine68(t)?Math.max(0,Math.min(1,(sp-20)/12))/TOUGH68:1;
const dent61=(T,t,L,W,x,z,nx,nz,dep,sp)=>{const d=t.dmg||(t.dmg=[0,0,0,0]),was=cr61(t,nx,nz),c=Math.cos(t.heading),s=Math.sin(t.heading),f=-(nx*c+nz*s),l=nx*s-nz*c,lat=-(x-t.x)*s+(z-t.z)*c,lon=(x-t.x)*c+(z-t.z)*s,k=FM(t)*soft68(t,sp),i=f>0?0:1,j=l<0?2:3,o=d[i],
 a=dep*k*f*f/CRD61[i],b=dep*k*l*l/CRD61[2],e=Math.min(1,Math.abs(lat)/(W/2));d[i]=Math.min(1,d[i]+a);d[j]=Math.min(1,d[j]+b);
 // a hit on a corner bends the side next to it as well
 if(a>0&&e>.45){const q=lat<0?2:3;d[q]=Math.min(1,d[q]+a*.45*(e-.45)/.55)}if(b>0&&Math.abs(lon)>L*.3){const q=lon>0?0:1;d[q]=Math.min(1,d[q]+b*.3)}
 t.dmgT=(t.dmgT||0)+1;(t.racer&&T.G.racing?.race)||(t.eng=Math.min(1.2,(t.eng||0)+(a*(i?.08:.25)+b*.06)*(t.player?.65:1)));const K=T.G.breakables;if(K){if(d[i]>.5&&o<=.5)K.shed(t);if(d[0]>.6&&o<=.6&&!i&&sp>13)K.carBits(t,x,(t.y||0)+.55,z,sp,nx,nz)}
 return cr61(t,nx,nz)-was};
// a hard knock tips the whole car on its springs and wheels: the struck side comes up, the nose dives and the tail lifts
const knock61=(t,f,l)=>{const a=Math.abs(f)+Math.abs(l);if(a<.3||!t.ph||(t.def?.wheels||4)<3)return;const e=t.ph,h=(t.def?.mass||1500)>5e3?.35:1,q=e.tip61||(e.tip61={r:0,p:0,vr:0,vp:0});q.vr=Math.max(-2.7,Math.min(2.7,q.vr+l*.23*h));q.vp=Math.max(-1.15,Math.min(1.15,q.vp+f*.13*h));e.skid61=Math.min(1,Math.max(e.skid61||0,0)+a/(t.player?16:9))};
const tip61=(t,e,s,dt)=>{e.skid61>0&&(e.skid61=Math.max(0,e.skid61-dt*(t.player?2.2:.8)));const q=e.tip61;if(!q)return 0;const go=(a,v,g)=>{let r=q[a],w=q[v];if(!r&&Math.abs(w)<.12){q[v]=0;return 0}const o=r||Math.sign(w)*1e-6;r+=w*dt;w-=Math.sign(o)*g*dt;if(r*o<=0){const u=t._sus;u&&(v==="vr"?(u.vr+=w*.5):(u.vp+=w*.4));Math.abs(w)>.9&&t.G61?.breakables?.sound("thud",t.x,t.z,Math.min(.7,Math.abs(w)*.3));r=0;w=Math.abs(w)>.5?-w*.22:0}q[a]=r;q[v]=w;return r},
 r=go("r","vr",11),p=go("p","vp",6.5);if(!q.r&&!q.p&&!q.vr&&!q.vp){e.tip61=null;return 0}return Math.abs(Math.sin(r))*s.W*.45+Math.abs(Math.sin(p))*s.wb*.5};
const pair61=(T,t,e,s,dt,M,E)=>{const G=T.G,[nx,nz,S,cx,cz]=E,v=M.def,al=cr61(t,nx,nz)+cr61(M,-nx,-nz);let pen=S-al;if(pen<=0)return 0;
 const R=IZ(M),B=T.ph(M),loose=T.loose.has(M),live=loose||M.driven||M.player,Vx=live?B.vx:M.parked?0:Math.cos(M.heading)*(M.v||0),Vz=live?B.vz:M.parked?0:Math.sin(M.heading)*(M.v||0),Vw=live?B.w:0,
  ca=Math.cos(t.heading),sa=Math.sin(t.heading),cb=Math.cos(M.heading),sb=Math.sin(M.heading),ax=cx-(t.x+ca*s.cgx),az=cz-(t.z+sa*s.cgx),bx=cx-(M.x+cb*R.cgx),bz=cz-(M.z+sb*R.cgx),
  rx=e.vx-e.w*az-(Vx-Vw*bz),rz=e.vz+e.w*ax-(Vz+Vw*bx),ot=rx*nx+rz*nz,now=G.time||0;
 let q=t.c61?.get(M);const fresh=ot<-.4&&(!q||now-q.t>.3||-ot>q.v+2.5);if(!q){q={t:-9,v:0};(t.c61||=new WeakMap()).set(M,q);(M.c61||=new WeakMap()).set(t,q)}
 q.t=now;q.v=Math.max(-ot,q.v*.97);let first=0,free=live||M.parked;
 if(ot<0){const da=ax*nz-az*nx,db=bx*nz-bz*nx,ia=1/s.m+da*da/s.Iz;let ib=1/R.m+db*db/R.Iz;const full0=-1.03*ot/(ia+ib);
  // a car in its lane that is only brushed keeps to its lane
  const fixed=!free&&full0/R.m<.7;if(fixed)ib=0;const full=-1.03*ot/(ia+ib),lim=Math.min(s.m,R.m)*125*dt;let J=full;
  if(full>lim){J=lim;const w=Math.max(.25,Math.min(.75,R.m/(s.m+R.m)));pen-=dent61(T,t,s.L,s.W,cx,cz,nx,nz,pen*w,q.v);pen-=dent61(T,M,v.L,v.W,cx,cz,-nx,-nz,pen*(fixed?0:1),q.v);if(pen>.03)J=full}
  const tx=-nz,tz=nx,lt=rx*tx+rz*tz,ta=ax*tz-az*tx,tb=bx*tz-bz*tx,mu=.4*J,K=Math.max(-mu,Math.min(mu,-lt/(1/s.m+ta*ta/s.Iz+(fixed?0:1/R.m+tb*tb/R.Iz)))),px=J*nx+K*tx,pz=J*nz+K*tz;
  e.vx+=px/s.m;e.vz+=pz/s.m;e.w+=(da*J+ta*K)/s.Iz;T.kick(t,px/s.m,pz/s.m,ca,sa,-sa,ca);
  if(!fixed){const b=live?B:T.makeLoose(M);if(!live){free=true;M.parked||(M.crashed=true,M.hazard=true,M.v=0)}b.vx-=px/R.m;b.vz-=pz/R.m;b.w-=(db*J+tb*K)/R.Iz;T.kick(M,-px/R.m,-pz/R.m,cb,sb,-sb,cb);
   const L=t.player&&M.driven?M:M.player&&t.driven?t:null;L&&-ot>1.2&&(L.knockT=Math.max(L.knockT||0,1.1))}
  if(fresh){first=-ot;-ot>3&&G.breakables?.crash(t,cx,cz,-ot,nx,nz,M);-ot>1&&T.events.push({x:cx,z:cz,speed:-ot,car:1});if(!fixed&&-ot>(live?1.5:2.5)&&!(M.parked&&!live))G.events.emit("vehicleHit",{by:t,other:M,speed:-ot});else if(M.parked&&!live&&-ot>2.5&&!M.crashed)G.events.emit("vehicleHit",{by:t,other:M,speed:-ot})}
  Math.abs(lt)>4&&G.breakables?.scrape(cx,t.y||0,cz,e.vx,e.vz,Math.abs(lt))}
 if(pen>.004){const g=Math.min(pen*.4,.06),h=free?R.m/(s.m+R.m):1;t.x+=nx*g*h;t.z+=nz*g*h;if(h<1){M.x-=nx*g*(1-h);M.z-=nz*g*(1-h)}}
 return first};
