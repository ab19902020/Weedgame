// ---- people in cars: the same crowd, sat at the wheel (and beside it), hands following the steering ----
const V58=(a,b,c)=>[a,b,c],ALL58=sub58(0),qv58=(Q,b,x,y,z)=>{const i=b*4,a=Q[i],c=Q[i+1],d=Q[i+2],w=Q[i+3],tx=2*(c*z-d*y),ty=2*(d*x-a*z),tz=2*(a*y-c*x);return[x+w*tx+c*tz-d*ty,y+w*ty+d*tx-a*tz,z+w*tz+a*ty-c*tx]};
// where a joint is, for a pose with the hips at rest
function jp58(Q,J,b){const c=[];for(let k=b;k>=0;k=PAR58[k])c.push(k);let p=[J[0],J[1],J[2]];for(let i=c.length-2;i>=0;i--){const k=c[i],a=PAR58[k],v=qv58(Q,a,J[k*3]-J[a*3],J[k*3+1]-J[a*3+1],J[k*3+2]-J[a*3+2]);p=[p[0]+v[0],p[1]+v[1],p[2]+v[2]]}return p}
// turn a bone so that its rest direction points along d
function aim58(Q,b,rx,ry,rz,d){const l=1/Math.hypot(rx,ry,rz),m=1/Math.hypot(d[0],d[1],d[2]);rx*=l;ry*=l;rz*=l;const x=d[0]*m,y=d[1]*m,z=d[2]*m;let a=ry*z-rz*y,c=rz*x-rx*z,e=rx*y-ry*x,w=1+rx*x+ry*y+rz*z;const n=1/Math.sqrt(a*a+c*c+e*e+w*w||1),i=b*4;Q[i]=a*n;Q[i+1]=c*n;Q[i+2]=e*n;Q[i+3]=w*n}
// an arm reaching for a point: shoulder s, elbow down and out
function reach58(Q,J,b,side,W){const S=jp58(Q,J,b),u=[W[0]-S[0],W[1]-S[1],W[2]-S[2]],L=(i,j)=>Math.hypot(J[j*3]-J[i*3],J[j*3+1]-J[i*3+1],J[j*3+2]-J[i*3+2]),l1=L(b,b+1),l2=L(b+1,b+2);let d=Math.hypot(...u);const m=Math.min(d,(l1+l2)*.985);for(let i=0;i<3;i++)u[i]/=d||1;d=m;
 const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));let p=[side*.55,-.83,-.12];const k=p[0]*u[0]+p[1]*u[1]+p[2]*u[2];p=p.map((v,i)=>v-k*u[i]);const n=1/Math.hypot(...p),e=u.map((v,i)=>v*a+p[i]*n*h),f=u.map((v,i)=>v*d-e[i]);
 aim58(Q,b,J[(b+1)*3]-J[b*3],J[(b+1)*3+1]-J[b*3+1],J[(b+1)*3+2]-J[b*3+2],e);aim58(Q,b+1,J[(b+2)*3]-J[(b+1)*3],J[(b+2)*3+1]-J[(b+1)*3+1],J[(b+2)*3+2]-J[(b+1)*3+2],f);aim58(Q,b+2,0,-1,.02,[f[0]*.5-side*.05,f[1]*.4+.02,f[2]*.8+.12])}
const EYE58=[0,.07,.09];
function drive58(Q,s,o,now){const J=s.p.J,g=o.sag,b=-.2+.62*g,T=(k,x,y=0,z=0)=>to58(Q,k,x,y,z,1);T(0,-.12);T(1,b*.8);T(2,b+.015*Math.sin(now*1.9+s.h%7));T(5,b);T(9,b);T(13,-1.42,.1);T(14,-.5,.05);T(15,-.35);T(16,-.35);T(17,-1.42,-.12);T(18,-.62,-.05);T(19,-.3);T(20,-.3);
 if(g>.02)turn58(Q,HD58,ax58(1,0,0,.75*g));const H=jp58(Q,J,4),e=qv58(Q,4,0,.07,.09),E=[H[0]+e[0],H[1]+e[1],H[2]+e[2]],at=(x,y,z)=>[E[0]+x,E[1]+y,E[2]+z];
 if(o.pas){reach58(Q,J,6,1,at(.1,-.6,.3));reach58(Q,J,10,-1,at(-.07,-.58,.31))}
 else{const r=.15,t=o.turn,w=(sd,a)=>{const c=Math.cos(a)*r*sd,k=Math.sin(a)*r*sd;return at(c,-.365+k*.957-.12*g,.405+k*.286-.03*g)};reach58(Q,J,10,-1,w(-1,t-.34));o.one?reach58(Q,J,6,1,at(.26,-.6,.24)):reach58(Q,J,6,1,w(1,t+.34))}
 if(o.pitch||o.roll){turn58(Q,ALL58,ax58(1,0,0,-o.pitch));turn58(Q,ALL58,ax58(0,0,1,-o.roll))}}
// called as each car's cabin is drawn; the crowd draws them a moment later in the same frame
Crowd58.prototype.seat=function(v,a,M,x,y,range){if(!this.ready||range>2116)return false;const L=this.seats||=[];if(L.length>=56)return false;const B=M.elements,H=Math.atan2(B[2],B[0]),pt=Math.asin(Math.max(-1,Math.min(1,B[1]))),rl=Math.asin(Math.max(-1,Math.min(1,B[9])));
 const put=(k,z,look,pas)=>{let e=a[k];if(!e){e=a[k]={id:k+v.id,look,seated:true,pose:"drive",speedNow:0,visible:true,drive58:{pas,one:!pas&&a.style===1}};look.s58||=e.id}const o=e.drive58;e.x=B[0]*x+B[4]*y+B[8]*z+B[12];e.y=B[1]*x+B[5]*y+B[9]*z+B[13];e.z=B[2]*x+B[6]*y+B[10]*z+B[14];e.heading=H;o.turn=a.turn81;o.sag=pas?0:a.sag81;o.pitch=pt;o.roll=rl;e.look58=pas?.35*Math.sin(this.now*.4+a.phase):Math.abs(a.look81)>.13?-a.look81:0;L.push(e)};
 put("p58",a.z,a.look);if(a.pas58==null){const h=hash58("pas"+v.id);a.pas58=h%100<27&&Math.abs(a.z)>.2&&!v.taxi?{look:Object.assign(Es.randomLook(Em(h||3)),{umbrella:0,bag:false,backpack:false,h:1})}:0}if(a.pas58&&a.sag81<.05)put("q58",-a.z,a.pas58.look,true);return true};
// far walkers take their steps less often, in proportion
function step58(T,h,dt,a){const f=T.focus,x=h.x-f.x,z=h.z-f.z,d=x*x+z*z,n=d<2500?1:d<8100?2:4;h.sk58=(h.sk58||0)+dt;if((h.sn58=(h.sn58||0)+1)<n&&h.sk58<.12)return;const q=h.sk58;h.sk58=h.sn58=0;T.walk(h,Math.min(.2,q),a)}
// a car seat: rounded back and headrest on two posts, leaning a little
function chair58(){const rb=(w,h,d,r,x,y,z)=>{const g=new St(w,h,d,3,3,3),p=g.attributes.position,H=[w/2,h/2,d/2];for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],n=v.map((a,k)=>Math.max(-(H[k]-r),Math.min(H[k]-r,Math.abs(Math.abs(a)-H[k])<1e-4?a:a*(H[k]-r)/(H[k]/3||1)))),q=v.map((a,k)=>a-n[k]),l=Math.hypot(...q)||1;p.setXYZ(i,n[0]+q[0]/l*r+x,n[1]+q[1]/l*r+y,n[2]+q[2]/l*r+z)}g.computeVertexNormals();return g};
 const L=[rb(.13,.66,.47,.055,0,.01,0),rb(.09,.17,.25,.04,.01,.44,0),new St(.018,.12,.018).translate(0,.35,.055),new St(.018,.12,.018).translate(0,.35,-.055)].map(g=>g.toNonIndexed()),n=L.reduce((s,g)=>s+g.attributes.position.count,0),out=new Zt;for(const k of["position","normal"]){const a=new Float32Array(n*3);let o=0;for(const g of L){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}out.setAttribute(k,new Pt(a,3))}return out.rotateZ(.15)}
