function tD(){let o14=new Gt,t=[],e=[];function s(p,m,A,g,x,b,y){let w=new G(g-p,x-m,b-A),M=new Xt(y,y,w.length(),12);M.applyQuaternion(new Vt().setFromUnitVectors(new G(0,1,0),w.normalize())),t.push(M.translate((p+g)/2,(m+x)/2,(A+b)/2))}let i=Ne.hgt,n=Ne.d,a=i-.29*n;for(let p of[-Ui,Ui])s(0,0,p,0,i,p,.065),s(-n,0,p,-n,a,p,.028),s(0,i,p,-n,a,p,.026),s(0,.032,p,-n,.032,p,.032);s(0,i,-Ui-.06,0,i,Ui+.06,.065),s(-n,a,-Ui,-n,a,Ui,.025),s(-n,.03,-Ui,-n,.03,Ui,.03);let r=new at(Bi(t),new vt({color:16383226,roughness:.34}));r.castShadow=r.receiveShadow=true,o14.add(r),t.forEach(p=>p.dispose());function l(p,m,A){for(let g=0;g<=p;g++)for(let x=0;x<=m;x++){let b=A(g/p,x/m);g<p&&e.push(...b,...A((g+1)/p,x/m)),x<m&&e.push(...b,...A(g/p,(x+1)/m))}}l(46,12,(p,m)=>[-n,m*a,(2*p-1)*Ui]),l(46,13,(p,m)=>[-n*m,i-.29*n*m,(2*p-1)*Ui]);for(let p of[-Ui,Ui])l(13,15,(m,A)=>[-n*m,A*(i-.29*n*m),p]);let c=new Zt,h=new Pt(e,3);h.setUsage(ve),c.setAttribute("position",h);let d=new Uo(c,new Yf({color:16777215,transparent:true,opacity:.72,depthWrite:false}));o14.add(d);let u=new Float32Array(h.count);for(let p=0;p<h.count;p++)u[p]=Math.min(1,-h.getX(p)*3,h.getY(p)*4,Math.max(0,Ui-Math.abs(h.getZ(p)))*2+.07);function f(p,m){for(let A=0;A<h.count;A++){let g=A*3,x=Math.hypot(e[g]-p.x,e[g+1]-p.y,e[g+2]-p.z),b=Math.max(0,m-.042*x),y=m>1?0:Math.sin(b*19)*Math.exp(-5.4*b-1.55*x)*u[A]*p.force;h.setXYZ(A,e[g]-y,e[g+1]+.16*y,e[g+2]+y*p.z*.071)}h.needsUpdate=true}return{root:o14,ripple:f}}function tht(){let o14=new Gt,t=[],e=(l,c,h,d)=>t.push(new ne(h,d).rotateX(-Math.PI/2).translate(l,.035,c));e(0,0,.1,17),e(5.5,0,.09,14);for(let l of[-7,7])e(2.75,l,5.5,.09);t.push(new Yi(.16,24).rotateX(-Math.PI/2).translate(11,.035,0)),t.push(new wa(5.65,5.74,48,1,-1,2).rotateX(-Math.PI/2).translate(11,.035,0));let s=new at(Bi(t),new Qt({color:15925231,transparent:true,opacity:.74,depthWrite:false}));o14.add(s),t.forEach(l=>l.dispose());let i=new at(new wa(.23,.275,32).rotateY(Math.PI/2),new Qt({color:14286659,side:Ot,depthTest:false,transparent:true,opacity:.94}));i.renderOrder=12,o14.add(i);let n=new at(new wa(Pi+.095,Pi+.136,42).rotateX(-Math.PI/2),new Qt({color:13041509,transparent:true,opacity:.9,depthWrite:false})),a=new at(new wa(.54,.62,36).rotateY(Math.PI/2),new Qt({color:16756243,transparent:true,opacity:.94,side:Ot})),r=new at(new wa(.39,.44,32).rotateX(-Math.PI/2),new Qt({color:16749876,transparent:true,opacity:.82,depthWrite:false}));return o14.add(n,a,r),{marks:o14,reticle:i,halo:n,gold:a,receiver:r}}var Kz=new G,$ct=new G,Xct=new G,pj=new Vt,mj=new Vt;function Jz(o14,t,e,s,i,n=1){!o14||!t||n<=0||(o14.getWorldPosition(Kz),t.getWorldPosition($ct),o14.parent.getWorldQuaternion(mj).invert(),Kz.subVectors($ct,Kz).normalize().applyQuaternion(mj),Xct.set(e,s,i).normalize().applyQuaternion(mj),pj.setFromUnitVectors(Kz,Xct),n<1&&pj.slerp(zHt,1-n),o14.quaternion.premultiply(pj))}var zHt=new Vt,Zct,Kct;function Jct(o14){if(!o14)return null;Zct||=new Be(1,10,7),Kct||=new vt({color:15859609,roughness:.66});let t=new at(Zct,Kct),e=o14.getWorldScale(new G).length()/Math.sqrt(3);return t.scale.set(.089/e,.124/e,.074/e),t.position.y=.047/e,o14.add(t),t}function eht(o14,t){let e=t.gloves,s=t.boot;if(!e&&!s)return;let i=o14.ballBones||=(e?["Upper_Arm_L","Upper_Arm_R","Lower_Arm_L","Lower_Arm_R","Upper_Leg_L","Upper_Leg_R","Lower_Leg_L","Lower_Leg_R","Chest","hand_L","hand_R"]:["RightUpLeg","RightLeg","RightFoot","L_Upperarm","R_Upperarm","Spine"]).map(n=>o14.body.getObjectByName(n));if(e){let n=e.dive;o14.keeperGloves||=[Jct(i[9]),Jct(i[10])];for(let a of o14.keeperGloves)a&&(a.visible=true);o14.root.position.y+=n*.49-.075,o14.root.position.z-=e.side*n*.76,i[8]?.rotateX(.19);for(let a=0;a<2;a++){let r=a?1:-1;i[a+4]?.rotateZ(r*.24),i[a+4]?.rotateX(-.34),i[a+6]?.rotateX(.58-n*.35);let l=r*.58*(1-n)+e.side*n;Jz(i[a],i[a+2],.22,-.86*(1-n)+n*((e.high-1.22)*.74+r*.22),l),Jz(i[a+2],i[a+9],.81-.56*n,.21*(1-n)+n*((e.high-1.22)*.76+r*.13),l)}}else{let n=s.progress,a=Math.sin(Math.PI*n),r=t.heading,l=s.skill?.24:Math.sin((n-.25)*Math.PI*1.55),c=s.skill?Math.sin(n*6.28)*.53:.07,h=Math.cos(r),d=Math.sin(r);Jz(i[0],i[1],h*(.28+.58*l)-d*c,-.78,d*(.28+.58*l)+h*c,a);let u=s.skill?.04:l*1.3-.55;Jz(i[1],i[2],h*u-d*c,-.86,d*u+h*c,a),i[2]?.rotateX(a*.27),i[3]?.rotateZ(-a*.58),i[4]?.rotateZ(a*.45),i[5]?.rotateY(-a*.36)}o14.extra=true}var DHt=class{constructor(o14){this.G=o14,this.base=o14.renderer.getPixelRatio?.(),this.sum=this.count=this.slow=this.good=0,this.wait=.7,this.fps=0,this.base&&this.set(this.ceiling())}ceiling(){let o14=this.G.lab?.thermal===false?1:this.G.thermalGov?.trim??1;return Math.min(this.base,Math.sqrt(21e5/(innerWidth*innerHeight)))*o14}set(o14){let t=this.G.renderer;Math.abs(o14-t.getPixelRatio())<.015||(t.setPixelRatio(o14),t.setSize(innerWidth,innerHeight))}tick(o14){if(!this.base||!o14||o14>200)return;if(this.wait>0){this.wait-=o14/1e3;return}if(this.sum+=o14,this.count++,this.sum<780)return;this.fps=Math.round(this.count*1e3/this.sum);let t=this.G._fps||60,e=this.ceiling(),s=this.G.renderer.getPixelRatio();this.sum=this.count=0,this.slow=this.fps<t*.91?this.slow+(this.fps<t*.74?2:1):0,this.good=this.fps>=t*.97?this.good+1:0,s>e+.02||this.slow>=2?(this.set(Math.min(e,Math.max(e*.72,s*.91))),this.slow=0,this.wait=1):this.good>=8&&s<e-.02&&(this.set(Math.min(e,s*1.045)),this.good=0,this.wait=1)}close(){this.base&&this.set(this.base)}},Aj=(o14,t,e)=>Math.min(e,Math.max(t,o14));function FHt(o14,t,e,s){
  let i=Math.hypot(t.vx,t.vz),n=t.face,a=Math.cos(n),r=Math.sin(n),l=t.skill?1-t.skill/.52:0,c=Math.sin(l*Math.PI),h=Aj(i/8,0,1),d=(s?.38:.48)+h*(.38+.27*Math.cos(t.phase*2-.5)),u=(.08+.084*h)*Math.sin(t.phase);
  if(t.skill){
    if(t.move==="turn"){d-=c*.7;u+=t.sign*.17*c}
    if(t.move==="roll"){u=t.sign*.43*Math.sin((l-.34)*Math.PI);d=.39}
    if(t.move==="fake"){u-=c*t.sign*.41;d-=c*.21}
    if(t.move==="step"){d=.47;u=-t.sign*.16*c}
  }
  let f=t.x+a*d-r*u,p=t.z+r*d+a*u;
  // Keep dribbled ball from accidentally popping over the touchline/byline (except right into the goal mouth)
  let inMouth=Math.abs(p)<3.45;
  if(!inMouth)f=Aj(f,-52.28,52.28);
  p=Aj(p,-33.72,33.72);
  let m=s?31:23+h*5,A=1/(1+e*m)**2;
  o14.vx=Aj((o14.vx+e*(m*m*(f-o14.x)+2*m*t.vx))*A,-13,13),
  o14.vz=Aj((o14.vz+e*(m*m*(p-o14.z)+2*m*t.vz))*A,-13,13),
  o14.x+=e*o14.vx,o14.z+=e*o14.vz,
  t.skill&&t.move==="flick"?o14.y=.16+c*1.16:o14.y=Math.max(.16,o14.y-e*5.8),
  o14.vy=0,o14.curve=0
}
function sht(o14,t){
  let e=o14.y<=.161&&Math.abs(o14.vy)<.35,s=Math.hypot(o14.vx,o14.vz),i=e?Math.min(s,t*(3.35+s*.105)):t*s*.051,n=s>1e-4?1-i/s:0;
  if(o14.x+=t*o14.vx,o14.z+=t*o14.vz+.5*o14.curve*t*t,o14.vx*=n,o14.vz=(o14.vz+o14.curve*t)*n,o14.curve*=Math.exp(-(e?8:.5)*t),e){
    o14.vy=0,o14.y=.16;return
  }
  o14.y+=t*(o14.vy-4.905*t),o14.vy-=9.81*t,
  o14.y<=.16&&(o14.y=.16,o14.vy=o14.vy<-.8?-o14.vy*.48:0,o14.vx*=.958,o14.vz*=.958,o14.curve*=.5)
}
function NHt(o14,t,e,s){
  if(Math.max(Math.abs(t),Math.abs(o14.x))<52.26||Math.abs(o14.z)>4.6||o14.y>3.4||o14.y<0)return false;
  let i=Math.sign(o14.x||t||1),n=o14.x-t;
  for(let a=-1;a<=1;a++){
    let r=a===0,l=r?o14.y-e:o14.z-s,c=t-i*52.5,h=r?e-2.44:s-a*3.66,d=n*n+l*l,u=c*n+h*l,f=u*u-d*(c*c+h*h-(.16+.062)**2);
    if(d<1e-9||f<0||u>=0)continue;
    let p=(-u-Math.sqrt(f))/d;
    if(p<-.001||p>1||(r?Math.abs(s+(o14.z-s)*p)>3.72:e+(o14.y-e)*p>2.5))continue;
    let m=(c+n*p)/(.16+.062),A=(h+l*p)/(.16+.062),g=1.69*(m*o14.vx+A*(r?o14.vy:o14.vz));
    return o14.vx-=g*m,r?o14.vy-=g*A:o14.vz-=g*A,
      o14.x=t+n*p+m*.006,o14.z=s+(o14.z-s)*p+(r?0:A*.006),o14.y=Math.max(.16,e+(o14.y-e)*p+(r?A*.006:0)),
      o14.curve*=.3,true
  }
  return false
}
function fc26Receive(m,p,x,z10,k){
  const dir=m.dir(p.team),cross=k==="cross",lead=k==="through",human=p===m.user;
  const len=Math.hypot(x,z10)||1,line=BY(m,p.team);
  let best,top=-Infinity;
  for(const q of m.players){
    if(q===p||q.team!==p.team||!q.n&&x*dir>-.5)continue;
    const dx2=q.x-p.x,dz2=q.z-p.z,d=Math.hypot(dx2,dz2)||.01;
    let gap=9,risk=0;
    for(const w of m.players){
      if(w.team===p.team)continue;
      const u=Sn(((w.x-p.x)*dx2+(w.z-p.z)*dz2)/(d*d),0,1);
      const t=Math.min(.62,d*u/18);
      const X=w.x-p.x+w.vx*t,Z10=w.z-p.z+w.vz*t;
      if(u>.04&&u<.97)risk=Math.max(risk,1-((X-u*dx2)**2+(Z10-u*dz2)**2)/5);
      gap=Math.min(gap,Math.hypot(X-dx2,Z10-dz2))
    }
    const dot2=(x*dx2+z10*dz2)/len/d;
    let grade=dot2*(human?2.6:.92)+gap*.06-risk*(cross?.08:human?.62:1.25);
    grade-=Math.abs(d-(lead?21:cross?23:k==="driven"?25:12))*(human?.028:.033);
    if(!human)grade+=Sn(dx2*dir*.024,-.32,.44);
    if(!human&&!cross&&p.x*dir<25&&Math.abs(p.z)<13&&(q.n===8||q.n===10))grade+=.46+.29*Math.sin(m.age*.32+q.n);
    if(lead)grade+=Sn(dx2*dir*.026,-.6,.55)+q.vx*dir*.065;
    if(cross)grade+=q.x*dir*.048-Math.abs(q.z)*.046;
    if(q.runUntil>m.age)grade+=.38;
    if(!cross&&q.n&&gap<2.2)grade-=(2.2-gap)*(human?.12:.29);
    if(q.x*dir>line+.05&&!m.exempt)grade-=human?.8:3;
    if(!q.n)grade-=.63;
    if(grade>top){top=grade;best=q}
  }
  return best
}
function fc26Switch(m,p,x,z10){
  const b=m.b,tx=b.x+b.vx*.32,tz2=b.z+b.vz*.32,len=Math.hypot(x,z10);
  let best,low=Infinity;
  for(const q of m.players){
    if(q.team!==p.team||!q.n||q===p)continue;
    let d=Math.hypot(tx-q.x,tz2-q.z);
    if(len>.38)d-=11*((q.x-p.x)*x+(q.z-p.z)*z10)/len/(Math.hypot(q.x-p.x,q.z-p.z)||1);
    if(d<low){best=q;low=d}
  }
  return best||p
}
function fc26Jockey(p,b,dt){
  const angle=Math.atan2(b.z-p.z,b.x-p.x)-p.face;
  p.face+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*19))
}
function fc26Challenge(m,p,q,shield){
  const b=m.b;
  if(q.skill>0||q.kick>.18||p.cool>0||m.held<.32||m.throwing||m.penalty>=0||m.owner!==q||!q.n)return;
  const reach=Qp(p,b),dx2=p.x-q.x,dz2=p.z-q.z;
  const side=dx2*Math.cos(q.face)+dz2*Math.sin(q.face);
  if(reach>(shield?.73:1.05)||side<-.32||shield&&side<.48)return;
  p.cool=.82;p.kick=.26;q.cool=.58;
  m.take(p);
  m.notify("Tackle")
}
function fc26Tracker(m,p,dt){
  const b=m.b,t=m.target;
  let x=b.x,z10=b.z;
  if(t&&m.landing&&m.air<m.landing.t){
    const horizon=Math.min(.48,m.landing.t-m.air);
    x+=b.vx*horizon;z10+=b.vz*horizon
  }else if(m.owner){
    // Lead slightly ahead and goal-side so pressing defenders cut off rather than trailing behind heels
    const atkDir=m.dir(m.owner.team);
    x+=m.owner.vx*.24+atkDir*.45;
    z10+=m.owner.vz*.24
  }
  return[x-p.x,z10-p.z]
}
function series34(m){
  if(m.mode==="watch")return"";
  const s=book28.series34||={games:0,points:0,gd:0};
  const diff=m.score[m.side]-m.score[1-m.side];
  s.games++;
  s.points+=diff>0?3:diff===0?1:0;
  s.gd+=diff;
  let label="County Cup \xB7 "+s.games+"/3 \xB7 "+s.points+" pts \xB7 GD "+(s.gd>0?"+"+s.gd:s.gd);
  if(s.games===3){
    if(s.points>=6){book28.cupWins34=(book28.cupWins34||0)+1;label+=" \xB7 Champions!"}
    else label+=" \xB7 6 points needed";
    delete book28.series34
  }
  save28();
  return label+"<br>"
}
function fc26Stats(m,title="GREEN COUNTY STADIUM"){
  const[home,away]=m.stat26;
  const share=Math.round(100*home.time/Math.max(.001,home.time+away.time));
  const hp=home.passes?Math.round(100*home.good/home.passes)+"%":"0%";
  const ap=away.passes?Math.round(100*away.good/away.passes)+"%":"0%";
  let markup='<div class="report26"><small>'+title+'</small><strong>GCO\u3000'+m.score.join(" \u2013 ")+"\u3000ATL</strong>";
  if(m.goalLog?.length){
    markup+='<div class="scorers26">'+m.goalLog.map(g=>'<span class="scRow '+(g.team?"away":"home")+'">'+(g.team?"ATL":"GCO")+' \xB7 '+g.name+" "+g.min+"'" +(g.kind?" ("+g.kind+")":"")+'</span>').join("")+'</div>'
  }
  for(const[label,a,b]of[
    ["Possession",share+"%",100-share+"%"],
    ["Shots (On Target)",home.shots+" ("+(home.onTarget||0)+")",away.shots+" ("+(away.onTarget||0)+")"],
    ["Passes",home.good+"/"+home.passes+" ("+hp+")",away.good+"/"+away.passes+" ("+ap+")"],
    ["Saves",home.saves,away.saves],
    ["Tackles",home.tackles||0,away.tackles||0]
  ]){
    markup+="<div><b>"+a+"</b><span>"+label+"</span><b>"+b+"</b></div>"
  }
  return markup+"</div>"
}
const steps27=[[1.03,.04,.73,.08,.06,1],[.92,.18,1.16,.13,.14,-1],[1.12,.08,.71,.04,.06,1],[1.08,.09,.78,.09,.05,-1],[.94,.16,1.21,.15,.13,1],[1.02,.06,.84,.05,.09,1],[.97,.12,.91,.13,.08,-1],[.96,.09,1.03,.09,.11,1],[1.06,.21,1.19,.17,.12,1],[.99,.13,1.08,.13,.1,1],[.89,.15,.93,.12,.17,-1],[.98,.05,.79,.07,.07,-1],[.95,.17,1.12,.1,.16,-1],[1.1,.1,.89,.07,.06,1],[1.04,.07,.83,.06,.11,1],[.93,.19,1.22,.14,.12,1],[1.01,.1,.97,.08,.09,-1],[.91,.08,.88,.09,.135,1],[1.05,.115,.96,.11,.07,-1],[.9,.2,1.13,.16,.18,1],[1.13,.17,1.17,.18,.08,-1],[.975,.16,1.07,.12,.145,-1]];
function strike27(m,p,b,t){
  if(!p.n||p===m.last||m.last.team!==p.team||m.air<.09||b.y<.29||b.y>2.26)return false;
  const manual=p===m.user,q=m.buffer?.p===p?m.buffer:null,shot=q&&["shoot","curl","chip","power"].includes(q.k);
  const dir=m.dir(p.team),head=b.y>=1.43;
  if(Qp(p,b)>(head?.96:1.2)||b.vy>2.1&&!m.bounce27)return false;
  if(manual?!(shot||t.shoot):p!==m.target||p.x*dir<30||Math.abs(p.z)>16)return false;
  if(m.flagged&1<<p.id){m.restart(1-p.team,p.x,p.z,"Offside");return true}
  const aim=shot?q.z:t.z||0,keeper=m.players[(1-p.team)*11];
  const z10=manual&&Math.abs(aim)>.09?Sn(aim*3.28,-3.28,3.28):(Math.abs(keeper.z)>.35?-Math.sign(keeper.z):p.z>=0?-1:1)*(manual?2.38:1.38+Math.random()*2.21);
  const half=m.bounce27||b.y<.51,side=Math.sign((b.z-p.z)*dir)||p.style27[5];
  m.buffer=null;
  const prevAssister=m.last;
  m.take(p);
  m.lastAssist=prevAssister&&prevAssister.team===p.team&&prevAssister!==p?prevAssister:null;
  m.kick(p,!head&&shot&&q.k==="power"?"power":"shoot",null,z10);
  const x=dir*52.8-b.x,d=Math.max(.1,Math.hypot(x,z10-b.z));
  const speed=head?17.5:half?23.4:shot&&q.k==="power"?31:26.2;
  const eta=Math.max(.1,-Math.log1p(-Math.min(.85,d*.051/speed))/.051);
  const rate=.051/-Math.expm1(-.051*eta);
  b.vx=x*rate;
  b.vz=(z10-b.z)*rate;
  b.vy=Sn(((head?.72:half?.92:1.18)-b.y)/eta+4.905*eta,-6.8,9.2);
  b.curve=0;
  p.finish27=head?"Header":half?"Half-volley":"Volley";
  m.lastFinish=p.finish27;
  if(manual)m.consumedShoot=true;
  p.side27=side;p.height27=b.y;p.header=head?.26:0;p.kick=head?0:.32;p.land27=.39;p.skill=0;
  p.strike=p.face=Math.atan2(b.vz,b.vx);
  m.landing={x:52.8*dir,z:z10,t:eta};
  m.notify(p.finish27);
  return true
}
function skill27(p,q){
  const sign=p.sign||1,f=p.start,c=Math.cos(f),s=Math.sin(f),w=Math.sin(Math.PI*q);
  let a=.7,b=0,speed=4.3;
  p.face=f;
  switch(p.move){
    case"turn":p.face=f+sign*Math.PI*Sn((q-.16)/.68,0,1);a=Math.cos(Math.PI*q);b=sign*w*.36;speed=4.65;break;
    case"step":b=sign*Math.sin(2*Math.PI*q)*.94;speed=3.7+1.5*q;p.face=f+.34*b;break;
    case"roll":a=.38;b=sign*w;speed=4.7;p.face=f-sign*.24*w;break;
    case"fake":a=.6;b=-sign*w;speed=1.35+4.1*q;p.face=f+sign*.62*Math.sin(q*6.28);break;
    case"flick":a=1;speed=2.2+3.7*q;break
  }
  return[a*c-b*s,a*s+b*c,speed]
}
function pose27(slot,p,m,heading,speed){
  const B=slot.bones,s=p.style27||steps27[p.id],w=Sn(speed/6,0,1),wave=Math.sin(p.phase)*w;
  if(!p.dive&&!p.slide&&!m.goal){
    B.Spine.rotateX(s[1]*w);B.Spine02.rotateY(wave*s[4]);B.Head.rotateX(-s[1]*w*.76);
    B.L_Upperarm.rotateX(wave*(s[2]-.95));B.R_Upperarm.rotateX(-wave*(s[2]-.95));
    B.L_Forearm.rotateZ(-s[2]*w*.13);B.R_Forearm.rotateZ(s[2]*w*.13);
    B.LeftUpLeg.rotateX(-Math.max(0,wave)*s[3]);B.RightUpLeg.rotateX(Math.min(0,wave)*s[3])
  }
  const incoming=m.target===p&&m.flight==="cross"&&m.landing;
  const anticipate=incoming?Sn(1-(m.landing.t-m.air)/.25,0,1):0;
  if(incoming&&anticipate){
    if(!m.low27)slot.root.position.y+=.28*anticipate*anticipate;
    B.Spine02.rotateX(-.21*anticipate);B.L_Upperarm.rotateZ(-.58*anticipate);B.R_Upperarm.rotateZ(.58*anticipate)
  }
  if(p.header>0){
    const jump=Math.sin(Math.PI*p.header/.42);
    B.Head.rotateX(.34*jump);B.Spine02.rotateX(.46*jump);B.L_Upperarm.rotateZ(-.76*jump);B.R_Upperarm.rotateZ(.76*jump);return
  }
  if(!p.skill&&!p.kick)return;
  const q=Sn(p.skill?1-p.skill/.52:1-p.kick/.36,0,1),a=Math.sin(q*Math.PI);
  const side=p.skill?p.sign||1:p.side27||s[5];
  const leg=side>0?B.RightUpLeg:B.LeftUpLeg,shin=side>0?B.RightLeg:B.LeftLeg,boot=side>0?B.RightFoot:B.LeftFoot;
  let front=.45,across=.1*side,lift=.15,twist=.19,contact=a;
  if(p.skill){
    switch(p.move){
      case"step":front=.41+.27*a;across=side*.46*Math.cos(q*Math.PI);lift=.34*a;twist=.4*Math.sin(q*6.28);break;
      case"turn":front=.49-.87*q;across=-side*.25*a;lift=.23;twist=.58;break;
      case"roll":front=.4;across=side*.5*(2*q-1);lift=.27;twist=-.36;break;
      case"fake":front=-.4+.98*q;across=side*.25;twist=.62;lift=.28;break;
      case"flick":front=.24+.43*a;lift=.54*a;boot.rotateX(-.72*a);break
    }
  }else{
    const volley=p.land27>0&&p.finish27,pass=["pass","through","give","driven"].includes(p.action27);
    contact=Math.sin(Math.PI*Math.sqrt(q));
    front=volley?.84:pass?.49:.74;lift=volley?Sn(p.height27,.4,1.24):pass?.105:.37;
    across=side*(volley?.38:pass?.29:.13);twist=volley?.61:pass?.16:.37;
    boot.rotateY(side*(pass?.62:.13)*contact);
    if(volley)slot.root.rotation.z+=side*contact*.39
  }
  const x=Math.cos(heading),z10=Math.sin(heading);
  Jz(leg,shin,x*front-z10*across,-.68+lift*.76,z10*front+x*across,contact);
  const follow=front-(p.skill?.16:.27)*(1-q);
  Jz(shin,boot,x*follow-z10*across,-.78+lift*.89,z10*follow+x*across,contact);
  B.Spine.rotateY(twist*side*contact);B.L_Upperarm.rotateZ(-.42*contact);B.R_Upperarm.rotateZ(.42*contact)
}
var iht=[[-49,0],[-29,-24],[-32,-8],[-32,8],[-29,24],[-18,0],[-10,-14],[-9,13],[2,-23],[5,0],[2,23]],gj=["GK","LB","CB","CB","RB","DM","CM","AM","LW","ST","RW"],Sn=(o14,t,e)=>Math.max(t,Math.min(e,o14)),Qp=(o14,t)=>Math.hypot(o14.x-t.x,o14.z-t.z),IHt=class{
  constructor(o14="watch",t=0,e=3,s=()=>{}){
    this.stat26=[0,1].map(()=>({shots:0,onTarget:0,good:0,passes:0,saves:0,tackles:0,time:0}));
    this.goalLog=[];
    this.mode=o14,this.side=t,this.half=1,this.duration=e*60,this.time=this.age=0,this.score=[0,0],this.notify=s,
    this.penalty=-1,this.setPiece="",this.lastFinish="",this.lastAssist=null,this.consumedShoot=false,
    this.players=Array.from({length:22},(i,n)=>({team:+(n>=11),n:n%11,id:n,phase:0,energy:1,kick:0,dive:0,skill:0,cool:0})),
    this.ref={id:22,team:2,x:-7,z:-9,vx:0,vz:0,face:0,phase:0},
    this.b={},this.user=null,this.reset(0);
    for(const p of this.players)p.style27=steps27[p.n===9&&this.mode!=="watch"?p.team===this.side?9:20:p.id]
  }
  dir(o14){return o14===this.half-1?1:-1}
  playerName(p){
    if(!p)return"";
    return this.mode!=="watch"&&p.n===9&&p.team===this.side?"Calvin":tOt[p.team][p.n]
  }
  reset(o14){
    this.goal=0,this.scorer=null,this.buffer=null,this.penalty=-1,this.setPiece="";
    for(let t of this.players){
      let e=this.dir(t.team),[s,i]=iht[t.n];
      Object.assign(t,{x:Math.min(-2,s)*e,z:i*e,vx:0,vz:0,face:e>0?0:Math.PI,kick:0,dive:0,land27:0,finish27:null,lean26:0,slide:0,header:0,skill:0,cool:0})
    }
    this.user=this.mode==="watch"?null:this.players[this.side*11+9],
    this.restart(o14,0,0,this.half===1&&!this.score.some(Boolean)?"Kick off":"Play resumes",9)
  }
  nearest(o14,t,e,s){
    let i=1e6,n;
    for(let a of this.players)if(a.team===o14&&a!==s&&a.n){let r=(a.x-t)**2+(a.z-e)**2;r<i&&(n=a,i=r)}
    return n
  }
  take(o14){
    if(!this.owner&&this.target&&this.last?.team===o14.team&&o14!==this.last){
      this.stat26[o14.team].good++;
      this.lastAssist=this.last
    }else if(this.owner&&this.owner.team!==o14.team){
      this.stat26[o14.team].tackles++;
      this.lastAssist=null
    }else if(!this.owner&&this.last?.team!==o14.team){
      this.lastAssist=null
    }
    this.flagged=0,this.exempt=false,this.throwing=false,this.owner=o14,this.last=o14,this.held=0,this.target=null,this.flight="",this.charge=0,
    o14.team===this.side&&this.mode==="team"&&(this.user=o14)
  }
  restart(o14,t,e,s,i){
    this.target=null;this.press26=0;this.penalty=-1;this.setPiece=["Corner","Throw in","Goal kick","Free kick","Penalty"].includes(s)?s:"";
    this.lastAssist=null;
    for(let a of this.players)a.runUntil=0;
    let n=i==null?this.nearest(o14,t,e):this.players[o14*11+i];
    if(s==="Penalty")n=this.players[o14*11+9];
    if(this.buffer=null,this.take(n),this.exempt=["Corner","Throw in","Goal kick","Penalty"].includes(s),this.air=0,
      Object.assign(n,{x:Sn(t-.55*this.dir(o14),-51.6,51.6),z:Sn(e,-33,33),vx:0,vz:0,face:this.dir(o14)>0?0:Math.PI,skill:0}),
      Object.assign(this.b,{x:t,z:e,y:.16,vx:0,vz:0,vy:0,curve:0}),
      this.throwing=s==="Throw in",this.throwing&&(this.b.y=2),this.wait=s==="Penalty"?1.2:1,this.notify(s),
      s==="Throw in"||s==="Corner")for(let a of this.players)a!==n&&a.n&&a.team===o14&&Qp(a,n)<3&&(a.z*=.72);
    if(s==="Penalty"){
      this.penalty=o14;
      const d=this.dir(o14),gk=this.players[(1-o14)*11];
      Object.assign(gk,{x:51.85*d,z:0,vx:0,vz:0,face:d>0?Math.PI:0,dive:0,cool:0});
      for(const p of this.players)if(p.n&&p!==n&&p.x*d>34){p.x=33.8*d;p.vx=p.vz=0}
    }else if(s==="Goal kick"){
      const d=this.dir(o14);
      for(const p of this.players)if(p.team!==o14&&p.x*d<-33){p.x=-32.5*d;p.vx=p.vz=0}
    }else if(t===0&&e===0){
      for(const p of this.players)if(p.team!==o14&&Math.hypot(p.x,p.z)<9.15)p.x=-9.35*this.dir(p.team)
    }else if(["Free kick","Corner","Throw in"].includes(s)){
      const radius=s==="Throw in"?2.4:9.15;
      for(const p of this.players)if(p.n&&p.team!==o14&&Qp(p,this.b)<radius){
        const a=Math.atan2(p.z-e,p.x-t);
        p.x=Sn(t+radius*Math.cos(a),-51.8,51.8);p.z=Sn(e+radius*Math.sin(a),-33,33);
        if(Qp(p,this.b)<radius-.01)p.x=t-Math.sign(t||1)*radius;
        p.vx=p.vz=0
      }
    }
  }
  command(o14,t=0,e=0){
    let s=this.user;
    if(!(!s||this.over||this.goal||this.wait>0)){
      if(s.land27>0&&!this.owner&&this.last===s)return;
      if(o14==="switch"&&this.mode==="team"&&this.owner!==s){
        this.user=fc26Switch(this,s,t,e),this.buffer=null;return
      }
      if(o14==="lowCross"){this.driven27=true;this.command("cross",t,e);this.driven27=false;return}
      if(s!==this.owner){
        if(!this.owner&&this.last.team===s.team&&(s===this.target||Qp(s,this.b)<5.5)&&["pass","give","driven","shoot","chip","power","curl","through","cross"].includes(o14)){
          this.buffer={p:s,k:o14,x:t,z:e,end:this.age+Math.max(.62,Math.min(2.35,(this.landing?.t||0)-this.air+.24))};return
        }
        if(o14==="pass"&&this.owner?.team!==s.team){this.press26=this.age+.52;return}
        if(this.owner?.team===s.team&&(o14==="pass"||o14==="through"||o14==="cross")){
          this.kick(this.owner,o14,s);return
        }
        if((["shoot","curl","power","chip"].includes(o14)||o14==="cross"||o14==="pass")&&s.cool<=0&&this.penalty<0){
          s.kick=.34,s.cool=.66;
          const isSlide=o14==="cross";
          if(isSlide){s.slide=.39;s.vx=7.2*Math.cos(s.face);s.vz=7.2*Math.sin(s.face)}
          if(this.owner?.n&&!this.throwing&&this.owner.team!==s.team&&Qp(s,this.owner)<(isSlide?2.15:1.95)){
            let i=this.owner;
            if(isSlide&&(s.x-i.x)*Math.cos(i.face)+(s.z-i.z)*Math.sin(i.face)<-.35){
              let n=i.x*this.dir(i.team)>36&&Math.abs(i.z)<20;
              this.restart(i.team,n?41.5*this.dir(i.team):i.x,n?0:i.z,n?"Penalty":"Free kick")
            }else if(i.skill<=0&&(isSlide&&Qp(this.b,s)<1.95||Qp(this.b,s)<1.68)){
              this.take(s);
              this.notify("Tackle")
            }
          }
        }
        return
      }
      if(this.penalty===s.team){
        if(["shoot","curl","chip","power","pass"].includes(o14)){
          let i=Math.abs(e)>.06?e*3.38:Sn(-this.players[(1-s.team)*11].z*.85,-2.4,2.4);
          this.kick(s,o14==="pass"?"shoot":o14,null,Sn(i,-3.38,3.38))
        }
        return
      }
      if(this.throwing){this.kick(s,"pass",this.receiver(s,t||this.dir(s.team),e||-Math.sign(s.z)));return}
      if(["step","turn","roll","flick","fake"].includes(o14)){
        if(s.skill>0)return;
        s.finish27=null,s.land27=0,s.move=o14,s.skill=.52,s.start=s.face,s.sign=Math.sign(e*Math.cos(s.face)-t*Math.sin(s.face))||1,this.charge=0;return
      }
      if(["shoot","curl","chip","power"].includes(o14)){
        let i=Math.abs(e)>.08?e*3.38:Sn(-this.players[(1-s.team)*11].z*.7,-2.2,2.2);
        this.kick(s,o14,null,Sn(i,-3.38,3.38));return
      }
      if(["pass","give","driven","through","cross"].includes(o14)){
        let i=this.dir(s.team);
        Math.hypot(t,e)<.18&&(t=i,e=o14==="cross"?-Math.sign(s.z):0);
        const rec=this.receiver(s,t,e,o14);
        if(rec)this.kick(s,o14,rec)
      }
    }
  }
  receiver(o14,t,e,s){return Oct(this,o14,t,e,s)}
  kick(o14,t,e,s){
    this.stat26[o14.team][e?"passes":"shots"]++;
    this.bounce27=false;o14.finish27=null;o14.land27=0;o14.action27=t;o14.side27=o14.style27?.[5]||1;
    this.penalty=-1;this.setPiece="";
    let i=this.b,n=this.dir(o14.team);
    if(this.flagged=0,!this.exempt){
      let a=BY(this,o14.team);
      for(let r of this.players)r!==o14&&r.team===o14.team&&r.x*n>a+.05&&(this.flagged|=1<<r.id)
    }
    if(this.exempt=false,e){
      let a=Uct(i,e,n,t);
      if(t==="cross"&&!this.throwing){
        const low=this.driven27||o14!==this.user&&Math.sin(this.age*3.7)>.12;
        const range=Math.hypot(a.x-i.x,a.z-i.z);
        const flight=low?Sn(range/23,.39,1.4):Sn(range/18+.19,.92,2.18);
        const rate=.051/-Math.expm1(-.051*flight);
        a.vx=(a.x-i.x)*rate;a.vz=(a.z-i.z)*rate;
        a.vy=((low?.72:1.74)-i.y)/flight+4.905*flight;a.t=flight;this.low27=!!low
      }
      this.landing={x:a.x,z:a.z,t:a.t},
      Object.assign(i,{vx:a.vx,vz:a.vz,vy:a.vy,curve:0}),
      this.throwing&&(i.vy=4*a.t-1.7/a.t,this.throwing=false),
      t==="give"&&(o14.runUntil=this.age+2.65)
    }else{
      if(Math.abs(s)<=3.55)this.stat26[o14.team].onTarget++;
      this.lastFinish=t==="curl"?"Finesse":t==="chip"?"Chip":t==="power"?"Power":"";
      let a=53*n-i.x,r=s-i.z,l=Math.hypot(a,r)||1,c=this.charge||.48,
          h=t==="chip"?Sn(l/1.35,10,23):t==="power"?30+c*8:18.5+12.5*c,
          dragRatio=Math.min(.85,.051*l/h),
          d=Math.max(.075,-Math.log1p(-dragRatio)/.051),
          rate=.051/-Math.expm1(-.051*d),
          u=t==="curl"?Math.sign(s||1)*Sn(13/d,4.5,19):0,
          targetY=t==="chip"?Sn(1.45+l*.035,1.35,2.28):t==="power"?.45+c*1.5:.3+c*1.62,
          p=(targetY-i.y)/d+4.905*d;
      Object.assign(i,{vx:a*rate,vz:r*rate-.5*u*d*(1-d*.14),vy:Sn(p,-5,t==="chip"?10.8:9.5),curve:u}),
      this.landing={x:53*n,z:s,t:d}
    }
    o14.face=Math.atan2(i.vz,i.vx),o14.strike=o14.face,o14.kick=.36,o14.skill=0,
    this.owner=null,this.target=e,this.flight=t,this.air=0,this.charge=0,
    e&&this.mode==="team"&&e.team===this.side&&(this.user=e),
    this.notify(e?t==="cross"?"Into the box":"Pass":"Shot")
  }
  run(o14,t,e,s,i){
    let n=Math.hypot(t,e),a=1-Math.exp(-i*(o14===this.user?17:12)),r=s/Math.max(1,n),l=t*r-o14.vx,c=e*r-o14.vz,
        h=Math.min(a,i*(n<.1?36:o14===this.user?33:26)/Math.max(.01,Math.hypot(l,c)));
    o14.lean26=(o14.lean26||0)+(Sn((c*Math.cos(o14.face)-l*Math.sin(o14.face))*.06,-.24,.24)-(o14.lean26||0))*Math.min(1,10*i);
    o14.vx+=l*h,o14.vz+=c*h,o14.x=Sn(o14.x+o14.vx*i,-52.3,52.3),o14.z=Sn(o14.z+o14.vz*i,-33.95,33.95);
    let d=Math.hypot(o14.vx,o14.vz);
    if(o14.phase+=i*d*2*Math.PI/((1.64+1.52*Math.min(1,d/6.7))*(o14.style27?.[0]||1)),d>.25&&!(o14.skill>0)&&!(o14.kick>.22)){
      let u=Math.atan2(o14.vz,o14.vx)-o14.face;
      o14.face+=Math.atan2(Math.sin(u),Math.cos(u))*a
    }
  }
  tick(o14,t={}){
    if(this.over)return;
    if(this.age+=o14,this.buffer){
      let r=this.buffer;
      r.end<this.age||r.p!==this.user||this.last.team!==r.p.team?this.buffer=null:this.owner===r.p&&(this.buffer=null,this.command(r.k,r.x,r.z))
    }
    if(this.wait>0){this.wait-=o14;return}
    if(this.goal){
      let r=this.b;
      sht(r,o14),
      Math.abs(r.x)>54.25&&(r.x=Math.sign(r.x)*54.25,r.vx*=-.19,r.vz*=.22,r.vy*=.47),
      Math.abs(r.z)>3.51&&(r.z=Math.sign(r.z)*3.51,r.vz*=-.2),
      r.y>2.18&&(r.y=2.18,r.vy=-Math.abs(r.vy)*.21),
      Math.abs(r.x)<52.69&&(r.x=Math.sign(r.x)*52.69,r.vx=0);
      for(let l of this.players){
        l.dive=Math.max(0,l.dive-o14),l.kick=Math.max(0,l.kick-o14),l.skill=0,l.slide=0;
        if(l===this.scorer){
          l.vx*=Math.exp(-o14*5),l.vz*=Math.exp(-o14*5);
          let c=Math.PI*.5-l.face;
          l.face+=Math.atan2(Math.sin(c),Math.cos(c))*Math.min(1,o14*6),l.phase+=o14*5
        }else if(l.team===this.scoring&&this.scorer&&Qp(l,this.scorer)<18&&Qp(l,this.scorer)>2.8&&l.n){
          // Nearby teammates jog over to celebrate
          this.run(l,this.scorer.x-l.x,this.scorer.z-l.z,3.4,o14)
        }else{
          l.vx*=Math.exp(-o14*7),l.vz*=Math.exp(-o14*7)
        }
      }
      (this.goal-=o14)<=0&&(this.goal=0,this.reset(1-this.scoring));
      return
    }
    if(this.time+=o14,this.time>=this.duration){
      if(this.half===2){this.over=true,this.notify("Full time");return}
      this.time=0,this.half++,this.reset(1),this.wait=3.4,this.notify("Half time \xB7 Change ends");return
    }
    this.held+=o14,this.air=(this.air||0)+o14;
    let e=this.b,s=this.owner,i=this.last.team,n=[this.nearest(0,e.x,e.z,this.user),this.nearest(1,e.x,e.z,this.user)];
    this.stat26[i].time+=o14;
    t.shoot&&s&&s===this.user&&(this.charge=Math.min(1,this.charge+o14*1.45));
    for(let r of this.players){
      let l=this.dir(r.team),c=r.team===i,h=Qp(r,e);
      r.land27=Math.max(0,(r.land27||0)-o14);
      r.header=Math.max(0,(r.header||0)-o14),r.kick=Math.max(0,r.kick-o14),r.cool-=o14,r.dive=Math.max(0,r.dive-o14);
      let d=0,u=0,f=5.7;
      if(r!==this.user){
        r.slide=Math.max(0,(r.slide||0)-o14),r.skill=Math.max(0,r.skill-o14);
        const sp=Math.hypot(r.vx,r.vz);
        r.energy=Sn(r.energy+o14*(sp>7.2?-.04:.032),0.2,1)
      }
      if(this.penalty>=0&&r!==s&&r.n){
        // Hold everyone outside the box until the penalty is taken
        d=0;u=0;f=0;
      }else if(r===s&&this.throwing){
        r!==this.user&&this.held>.5&&this.kick(r,"pass",this.receiver(r,l,-Math.sign(r.z)))
      }else if(r===s&&this.penalty===r.team){
        // Penalty taker waits at the spot; AI shoots decisively after a beat
        d=0;u=0;f=0;r.face=l>0?0:Math.PI;
        if(r!==this.user&&this.held>.7){
          const gk=this.players[(1-r.team)*11];
          const side=Math.abs(gk.z)>.35?-Math.sign(gk.z):(Math.random()<.5?-1:1);
          this.charge=.62+Math.random()*.28;
          this.kick(r,"shoot",null,side*(2.05+Math.random()*1.18))
        }
      }else if(r===this.user){
        d=t.x||0;u=t.z||0;
        const pressing=(t.press||this.press26>this.age)&&!c&&!(r.slide>0)&&!r.skill;
        if(r===this.target&&!s&&!t.shield){
          const dest=this.air<this.landing.t?this.landing:e,dx2=dest.x-r.x,dz2=dest.z-r.z,dist=Math.hypot(dx2,dz2);
          if(dist>.38){const assist=Sn(dist*.48,.4,1);d=dx2/dist*assist+d*.28;u=dz2/dist*assist+u*.28}
        }else if(pressing){
          [d,u]=fc26Tracker(this,r,o14);
          if(s)fc26Challenge(this,r,s,false)
        }
        if(f=pressing?7.75:r===this.target&&!t.shield?8.25:t.shield?3.9:t.run&&r.energy>.05?8.9:5.85,
          r.energy=Sn(r.energy+o14*(f>8&&Math.hypot(d,u)>.2?-.068:.048),0,1),
          r.slide>0&&(r.slide-=o14,d=Math.cos(r.face),u=Math.sin(r.face),f=5.6),
          r.skill>0){r.skill=Math.max(0,r.skill-o14);[d,u,f]=skill27(r,1-r.skill/.52)}
      }else if(r===s){
        let p=n[1-r.team],m=Qp(r,p);
        // Smarter AI ball carrier: cut inside from wings & evade close tacklers
        const wingCut=r.x*l>22&&Math.abs(r.z)>15?-Math.sign(r.z)*.52:0;
        d=l;u=-r.z*.055+wingCut+(m<6.5?Math.sign(r.z-p.z||1)*.72:0);
        if(Math.abs(r.z)>28.5)u=-Math.sign(r.z)*1.5;
        if(!r.n||r.x*l<-42)f=3.1;
        else f=6.35*Sn(.75+r.energy*.3,.8,1.02);
        // Occasional AI skill move when 1v1 in attacking half
        if(r.n>=7&&r.x*l>10&&m<3.4&&m>1.8&&r.skill<=0&&r.cool<=0&&Math.sin(this.age*5.3+r.id)>.92){
          r.move=Math.abs(r.z)>16?"turn":"step";r.skill=.52;r.start=r.face;r.sign=r.z>=0?-1:1;r.cool=2.6
        }
        if(this.held>(r.n?r.x*l>39?.26:.72:1.15)){
          const blocked=m<2.3&&(p.x-r.x)*l>0&&Math.abs(p.z-r.z)<1.2;
          if(r.x*l>29&&Math.abs(r.z)<13.5&&!blocked){
            let A=this.players[(1-r.team)*11],g=Math.abs(A.z)>.45?-Math.sign(A.z):Math.random()<.5?-1:1;
            const kind=r.x*l>40&&A.x*l<48.5?"chip":Math.abs(r.z)>7.5?"curl":"shoot";
            this.charge=.45+Math.random()*.42;
            this.kick(r,kind,null,g*(1.5+Math.random()*1.85))
          }else if(!r.n||m<3.8||this.held>2.5||r.x*l>40||r.x*l>29&&Math.abs(r.z)>13.5){
            let A=r.x*l>26&&Math.abs(r.z)>12;
            const kind=A?"cross":"pass",q=this.receiver(r,A?.15*l:l,-r.z*(A?.09:.026),kind);
            if(q)this.kick(r,!A&&q.n>=8&&q.vx*l>3.4&&q.x*l<35&&q.x*l>r.x*l+4?"through":kind,q)
          }
        }
      }else if(r.n){
        // Keep defenders back during set pieces until kicked
        if(this.setPiece&&!c&&s&&Qp(r,e)<(this.setPiece==="Throw in"?2.4:9.15)){
          const ang=Math.atan2(r.z-e.z,r.x-e.x);d=Math.cos(ang);u=Math.sin(ang);f=4
        }else if(r===this.target||r===n[r.team]&&(!c||!s&&!this.target)){
          if(r===this.target){
            const dest=this.air<this.landing.t?this.landing:e;
            d=dest.x-r.x;u=dest.z-r.z;f=8.2
          }else{
            [d,u]=fc26Tracker(this,r,o14);
            f=h>4?7.65:6.45;
            if(!c&&s)fc26Challenge(this,r,s,s===this.user&&t.shield)
          }
        }else{
          let[p,m]=iht[r.n];
          if(d=l*Sn(p+(c?14:6)+e.x*l*(c?.62:.72),-46,r.n>=8?43:39)-r.x,u=Sn(m*l+e.z*.29,-31,31)-r.z,!c&&r.n<=4&&e.x*l<-17){
            let A=this.players[(1-r.team)*11+[0,10,9,9,8][r.n]];
            u=Sn(.45*A.z+.38*m*l+.17*e.z,-29,29)-r.z,d=l*Sn(Math.min(-28,e.x*l-4,A.x*l-1.8),-47,-26)-r.x
          }
          if(c&&r.n>=8&&s&&s.n>=5){
            let A=r.n===9?3:5;
            d=l*Sn((d+r.x)*l+A*Math.sin(this.age*.98+r.n),-37,45)-r.x,r.n!==9&&e.x*l>26&&(u=.56*m*l+.12*e.z-r.z),f=6.35
          }
          if(c&&s&&r.n>=8&&s.n&&r!==this.target){
            const limit=BY(this,r.team)-.8;
            if(s.x*l>8&&r.n===9){d=l*(Math.min(limit,46,s.x*l+16)-r.x*l);u=e.z*.16-r.z;f=7.7}
            if(s.x*l>15&&r.n>7&&r.n!==9&&Math.sign(m*l)!==Math.sign(e.z)){u=m*l*.36-r.z;f=7.2}
            if((r.x+d)*l>limit)d=l*(limit-r.x*l)
          }
          if(!c&&r.n===5){d=l*Sn(e.x*l-6,-38,14)-r.x;u=e.z*.67-r.z;f=6.9}
        }
      }else{
        // Smarter, more athletic goalkeeper
        const danger=!c&&s&&e.x*l<-32&&this.penalty<0;
        const line=-(this.penalty>=0?51.85:danger?Sn(49.9-(e.x*l*-1-32)*.21,46.7,50):50.2)*l;
        const moving=!s&&e.vx*l<-5&&e.x*l<-22,eta=moving?(r.x-e.x)/e.vx:9;
        const future=e.z+e.vz*eta+.5*e.curve*eta*eta;
        const futureY=moving&&eta>0?e.y+e.vy*eta-4.905*eta*eta:0;
        d=(moving?r.x:line)-r.x;
        u=Sn(moving&&eta>0?future:e.z*Sn(5.6/Math.max(7,52.5+e.x*l),.08,.62),-3.48,3.48)-r.z;
        f=moving?4.55:4.45;
        if(danger&&Qp(r,s)<1.24&&!s.skill&&this.owner===s){
          this.take(r);this.stat26[r.team].saves++;this.notify("Saved")
        }
        // Only dive if the shot is on target height-wise (don't dive at balls soaring 3m over crossbar)
        if(moving&&eta>0&&eta<Sn(.25+Math.abs(u)*.06,.24,.45)&&Math.abs(future)<4.4&&futureY<2.7&&Math.abs(u)>.58&&r.cool<=0&&this.air>.08){
          r.dive=.62;r.cool=.92;r.sign=Math.sign(u)
        }
        if(r.dive>.32){u=r.sign;f=Sn(4.3+Math.abs(future-r.z)*.68,4.4,6.1)}
      }
      r.runUntil>this.age&&r!==this.user&&r!==s&&r!==this.target&&c&&(d=l*Sn(46-r.x*l,0,1),u=-r.z*.028,f=8.6),
      c||(r.runUntil=0),r!==this.user&&Math.abs(r.z)>32.25&&r.z*u>0&&(u=0),
      this.run(r,d,u,f,o14);
      if(r===this.user&&t.shield&&!c&&!r.slide)fc26Jockey(r,e,o14);
      if(r.land27>.14)r.face=r.strike
    }
    this.run(this.ref,e.x-this.ref.x-7*this.dir(i),e.z-this.ref.z-7,6,o14);
    for(let r=0;r<22;r++)for(let l=r+1;l<22;l++){
      let c=this.players[r],h=this.players[l],d=h.x-c.x,u=h.z-c.z,f=d*d+u*u;
      if(f<.75){let p=.5*(.87/Math.sqrt(f||.01)-1);c.x-=d*p,h.x+=d*p,c.z-=u*p,h.z+=u*p}
    }
    let a=this.owner;
    if(a&&this.exempt&&!this.throwing&&this.penalty<0&&Math.hypot(a.vx,a.vz)>1&&(this.exempt=false,this.setPiece=""),a&&this.throwing){
      e.x=a.x,e.z=a.z,e.y=2;return
    }
    if(a)FHt(e,a,o14,a===this.user&&t.shield);
    else{
      let r=e.x,l=e.y,c=e.z;
      if(e.y>.161&&e.vy<0&&e.y+o14*e.vy<=.163)this.bounce27=true;
      sht(e,o14),NHt(e,r,l,c)&&(this.notify("Off the woodwork"),this.target=null);
      for(let h of this.players){
        if(!this.last.n&&h.team!==this.last.team&&this.air<.38||h===this.last&&this.air<.36||Math.abs(e.x)>52.5)continue;
        let d=!h.n&&h.x*this.dir(h.team)<-35&&Math.abs(h.z)<19;
        if(strike27(this,h,e,t))break;
        if(!(h===this.target&&this.flight==="cross"&&e.y>.29&&e.vy>0)&&Qp(e,h)<(d?h.dive?1.36:.94:h===this.target?this.flight==="cross"&&e.y>.29?.85:1.14:Math.hypot(e.vx,e.vz)>19?.59:.77)&&e.y<(d?2.28:1.23)){
          if(this.flagged&1<<h.id)return this.restart(1-h.team,h.x,h.z,"Offside");
          if(d&&this.last.team!==h.team)this.stat26[h.team].saves++;
          d&&h.dive&&Math.abs(e.z-h.z)>.72&&Math.abs(e.vx)>10?(this.last=h,this.flagged=0,this.air=0,this.target=null,e.vz=9*Math.sign(e.z||1),e.vx*=-.29,e.vy=2,this.notify("Saved")):(this.take(h),d&&this.notify("Saved"));
          break
        }
      }
    }
    if(Math.abs(e.x)>52.5+.16){
      let r=this.dir(0)*e.x>0?0:1;
      if(Math.abs(e.z)<3.66-.16&&e.y<2.44-.16){
        this.scoring=r,this.score[r]++,this.user&&r===this.side&&badge28("pitch"),
        this.goal=2.85,
        this.scorer=this.last.team===r?this.last:this.nearest(r,e.x,e.z),
        e.vx=Math.sign(e.x)*Sn(Math.abs(e.vx),6,18),e.curve=0;
        const matchMin=Math.max(1,Math.min(90,Math.ceil(Math.min(1,this.time/this.duration)*45)+(this.half-1)*45));
        this.goalLog.push({team:r,name:this.playerName(this.scorer),assist:this.lastAssist&&this.lastAssist!==this.scorer?this.playerName(this.lastAssist):"",min:matchMin,kind:this.lastFinish});
        this.notify("Goal")
      }else if(i===r){
        this.restart(1-r,47*Math.sign(e.x),0,"Goal kick",0)
      }else{
        this.restart(r,52.1*Math.sign(e.x),33.55*Math.sign(e.z||1),"Corner")
      }
    }else Math.abs(e.z)>34+.16&&this.restart(1-i,e.x,33.75*Math.sign(e.z),"Throw in")
  }
};function xj(o14,t){let e=document.createElement("canvas");e.width=o14,e.height=t;let s=new Ae(e);return s.colorSpace=ie,[e.getContext("2d"),s]}function nht(o14){return()=>(o14=o14*16807%2147483647)/2147483647}function GHt(o14){let[t,e]=xj(1536,1024),s=nht(29),i=t.createImageData?.(1536,1024);if(i){let a=i.data;for(let r=0,l=0;r<1024;r++){let c=(s()-.5)*2+Math.sin(r*.037)*1.6;for(let h=0;h<1536;h++,l+=4){let d=(h-768)*112/1536,u=(r-512)*74/1024,f=(Math.floor(d/5.25)&1)*15+(Math.floor(u/8.5)&1)*3,p=Math.max(0,1-((Math.abs(d)-50)**2*.07+u*u*.039)),m=c+f+Math.sin(h*.031+r*.044)*1.5+(s()-.5)*24-Math.max(0,Math.abs(u)-30)*1.9;a[l]=53+m+p*46,a[l+1]=130+m-p*7,a[l+2]=49+m*.71+p*13,a[l+3]=255}}t.putImageData(i,0,0);for(let r=0;r<16e3;r++){t.fillStyle=r%2?"#1b37162a":"#f4ffbb37";t.fillRect(s()*1536,s()*1024,1,1+s()*3)}const roof=t.createLinearGradient(0,0,180,810);roof.addColorStop(0,"#0d234261");roof.addColorStop(.19,"#11294052");roof.addColorStop(.192,"#15294129");roof.addColorStop(.28,"#14294200");roof.addColorStop(1,"#ffeab106");t.fillStyle=roof;t.fillRect(0,0,1536,1024);for(let side of[-1,1])for(let k=0;k<650;k++){const x=s()*s()*113,z10=(s()+s()-1)*110;t.fillStyle=k%2?"#a28c4433":"#223a2026";t.fillRect(768+side*(717-x),512+z10,2+s()*7,1+s()*2)}}e.anisotropy=4;let n=new at(new ne(112,74),new vt({map:e,roughness:1}));n.rotation.x=-Math.PI/2,o14.add(n)}function LHt(o14){let[t,e]=xj(2048,768),s=nht(743),i=["#087960","#007348","#eeeeeb","#254542","#161e2c","#48aa6f","#c2d1c9","#274766","#322739","#112f22"];for(let c=0;c<8;c++)for(let h=0;h<64;h++){let d=16+h*32,u=c*96+86;if(t.fillStyle="#007047",t.fillRect(d-14,u-36,28,43),t.fillStyle="#004832",t.fillRect(d-12,u-30,24,31),s()<.17)continue;let f=u-48-s()*9,p=i[Math.floor(s()*i.length)],m=["#c18b68","#704b37","#d1a07f","#ad7254"][Math.floor(s()*4)];t.fillStyle=p,t.fillRect(d-12,f+9,24,35),t.fillStyle="#0004",t.fillRect(d-12,f+9,5,35),t.fillRect(d-12,f+35,24,10);for(let A of[-1,1])t.fillStyle="#18222b",t.fillRect(d+(A<0?-11:2),u-17,10,24),t.fillStyle=p,t.fillRect(d+A*13-3,f+10,6,17),t.fillStyle=m,t.fillRect(d+A*13-2,f+24,4,11);if(t.fillStyle=m,t.beginPath(),t.ellipse(d,f,7,10,0,0,6.29),t.fill(),t.fillStyle=s()<.25?"#92643b":"#201f24",t.beginPath(),t.arc(d,f-3,7.5,Math.PI,Math.PI*2),t.fill(),s()<.22&&(t.fillStyle=s()<.5?"#d8e9de":"#19b177",t.fillRect(d-13,f+10,26,5),t.fillRect(d+5,f+14,5,14)),s()<.12){t.fillStyle=m,t.fillRect(d-15,f-16,4,31),t.fillRect(d+11,f-16,4,31),t.fillStyle="#effdee",t.fillRect(d-16,f-18,32,7),t.fillStyle="#088b51";for(let A=-15;A<16;A+=8)t.fillRect(d+A,f-18,4,7)}}e.wrapS=Ss;let n=[],a=[],r=[];for(let c=0;c<4;c++){let h=c*Math.PI/2,d=Math.cos(h),u=Math.sin(h),f=c%2?58:40,p=c%2?80:116;for(let m=0;m<30;m++){let A=-f-.89*m,g=.48*m+.48,x=p/2+m*.89;for(let b=-x;b<x;b+=15){let y=Math.min(x,b+13.75),w=Math.floor(s()*8),M=s(),v=n.length/3;for(let E of[0,1])for(let T of[b,y])n.push(T*d-A*u,g+E*1.91,T*u+A*d),a.push(M+(T-b)/48,1-(w+(E?.012:.988))/8);r.push(v,v+1,v+2,v+1,v+3,v+2)}}}let l=new Zt;l.setAttribute("position",new Pt(n,3)),l.setAttribute("uv",new Pt(a,2)),l.setIndex(r),o14.add(new at(l,new Qt({map:e,alphaTest:.43})))}function PHt(){let[o14,t]=xj(64,64),e=o14.createRadialGradient?.(32,32,2,32,32,32);return e&&(e.addColorStop(0,"#ffffff"),e.addColorStop(.55,"#ffffff91"),e.addColorStop(1,"#ffffff00"),o14.fillStyle=e,o14.fillRect(0,0,64,64)),t}function HHt(o14){
  let t=new G,e=new G,s=new G,i=null,n=-1,a=false;
  return(r,l,c)=>{
    let h=r.user,d=r.b,u=l===1,f=l===2,p=!!(h&&r.goal&&r.goal<2.05&&r.scorer),m=i!==r||n!==l;
    let enteredGoal=p&&!a;
    a=p;i=r;n=l;
    if(p){
      let B=r.scorer,D=B.face+.58*(2.05-r.goal)-.45;
      s.set(B.x,1.12,B.z);
      e.set(B.x+Math.cos(D)*4.2,1.45,B.z+Math.sin(D)*4.2);
      t.lerp(s,enteredGoal?.35:1-Math.exp(-c*8));
      o14.position.lerp(e,enteredGoal?.35:1-Math.exp(-c*6.5));
      o14.fov+=(38-o14.fov)*(1-Math.exp(-c*6));
      o14.aspect=innerWidth/innerHeight;
      o14.updateProjectionMatrix();
      o14.lookAt(t);
      return
    }
    let A=!r.owner&&!r.goal,g=A?.21:.087,x=h?Math.hypot(h.x-d.x,h.z-d.z):0,
        b=h?Sn((r.mode==="solo"?.21:.11)+x*.006,.11,r.mode==="solo"?.47:.32):0,
        y=r.dir(r.last.team),
        w=d.x+(h?h.x-d.x:0)*b+Sn(d.vx*g,-4,4),
        M=d.z+(h?h.z-d.z:0)*b+Sn(d.vz*g,-3,3),
        v=y*Sn((49-Math.abs(w))*.25,0,4.3);
    s.set(Sn(w+v,-49,49),.55+Math.min(1.8,d.y*.28),Sn(M,-32,32)),
    t.lerp(s,m||t.distanceToSquared(s)>625?1:1-Math.exp(-c*(A?7.9:6.4)));
    let E=u?1.29:f?.56:.94,T=Math.min(1,Math.abs(t.x)/46),
        k=Sn((17.8-T*2)*E+Math.min(3.6,x*.17),f?7.5:10.5,19),
        S=(27.5-T*3)*E+Math.min(9,x*.26)+(f?Math.max(0,x-30)*.23:0);
    h?e.set(t.x*(f?.985:.96-T*.095),k,Math.min(54,t.z+S)):f?e.set(62,9.5,11):u?e.set(-26,16.5,62):e.set(0,11,52),
    o14.position.lerp(e,m||o14.position.distanceToSquared(e)>625?1:1-Math.exp(-c*5.8));
    let _=Math.max(0,x-7),C=Math.max(0,t.z-20),
        R=h?Sn(38+Math.min(r.mode==="solo"?42:22,_*.6)+C*.6+(u?4:0)+Math.max(0,2.15-innerWidth/innerHeight)*10.5,37,86):54;
    let oldFov=o14.fov,oldAspect=o14.aspect;
    o14.fov+=(R-o14.fov)*(m?1:1-Math.exp(-c*4.6)),
    o14.aspect=innerWidth/innerHeight,
    (oldAspect!==o14.aspect||Math.abs(oldFov-o14.fov)>1e-4)&&o14.updateProjectionMatrix(),
    o14.lookAt(t)
  }
}function OHt(o14){let t=o14.geometry.toNonIndexed(),e=t.attributes.position,s=[];for(let c=0;c<e.count;c+=3){let h=e.getZ(c)+e.getZ(c+1)+e.getZ(c+2)<0;for(let d=c;d<c+3;d++)s.push((h?.25:.75)+e.getX(d)*(h?-.47:.47),.5+e.getY(d)*.94)}t.setAttribute("uv",new Pt(s,2)),o14.geometry.dispose(),o14.geometry=t;let i=document.createElement("canvas");i.width=1536,i.height=1152;let n=i.getContext("2d");for(let c=0;c<23;c++){let h=c%4*384,d=Math.floor(c/4)*192,u=c>=11,f=c%11===0,p=c===22,m=p?"#ffdf22":f?u?"#33baf0":"#ff8021":u?"#c32441":"#008653",A=p?"#161a1d":f?"#192c3e":u?"#172341":"#f3fff9";n.fillStyle=m,n.fillRect(h,d,384,192),n.fillStyle="rgba(0,0,0,.09)";for(let g=0;g<384;g+=24)n.fillRect(h+g,d,12,192);if(n.fillStyle=A,!p&&!f)if(u)n.beginPath(),n.moveTo(h+13,d+14),n.lineTo(h+59,d+14),n.lineTo(h+184,d+171),n.lineTo(h+138,d+171),n.fill();else for(let g=0;g<3;g++)n.fillRect(h+27+g*57,d,24,192);for(let g of[0,192])n.fillStyle=A,n.fillRect(h+g,d,7,192),n.fillRect(h+g+185,d,7,192),n.fillRect(h+g+45,d+17,102,6);n.fillStyle=p?"#101922":u?"#172341":"#00553c",n.fillRect(h+49,d+86,94,25),n.textAlign="center",n.font="900 18px sans-serif",n.fillStyle="#fff",n.fillText(p?"OFFICIAL":u?"ATLANTIC":"COUNTY",h+96,d+105,91),n.fillStyle="#ffce57",n.beginPath(),n.arc(h+133,d+61,12,0,Math.PI*2),n.fill(),n.fillStyle="#112838",n.font="900 13px sans-serif",n.fillText(p?"R":u?"A":"G",h+133,d+66),p||(n.fillStyle=f?"#112039":"#ffffff",n.font="900 17px sans-serif",n.fillText(u?"ATLANTIC XI":"GREEN COUNTY",h+288,d+53,119),n.font="900 104px sans-serif",n.fillText(String(c%11+1),h+288,d+142,112))}let a=new Ae(i);a.colorSpace=ie,a.anisotropy=4;let r=z(rd),l=re().add(hj(It(r.mod(4),z(5).sub(le(r.div(4)))))).mul(It(.25,1/6));o14.material.colorNode=pe(a,l).rgb}var UHt={shirt:[[.43,-.5,-0,.39727,-.5,-.16073,.30406,-.5,-.29698,.16455,-.5,-.38803,0,-.5,-.42,-.16455,-.5,-.38803,-.30406,-.5,-.29698,-.39727,-.5,-.16073,-.43,-.5,-0,-.39727,-.5,.16073,-.30406,-.5,.29698,-.16455,-.5,.38803,-0,-.5,.42,.16455,-.5,.38803,.30406,-.5,.29698,.39727,-.5,.16073,.46,-.445,-.01,.42498,-.445,-.17838,.32527,-.445,-.32113,.17603,-.445,-.41651,0,-.445,-.45,-.17603,-.445,-.41651,-.32527,-.445,-.32113,-.42498,-.445,-.17838,-.46,-.445,-.01,-.42498,-.445,.15838,-.32527,-.445,.30113,-.17603,-.445,.39651,-0,-.445,.43,.17603,-.445,.39651,.32527,-.445,.30113,.42498,-.445,.15838,.42,-.39,-0,.38803,-.39,-.1569,.29698,-.39,-.28991,.16073,-.39,-.37879,0,-.39,-.41,-.16073,-.39,-.37879,-.29698,-.39,-.28991,-.38803,-.39,-.1569,-.42,-.39,-0,-.38803,-.39,.1569,-.29698,-.39,.28991,-.16073,-.39,.37879,-0,-.39,.41,.16073,-.39,.37879,.29698,-.39,.28991,.38803,-.39,.1569,.44,-.33,-0,.40651,-.33,-.16073,.31113,-.33,-.29698,.16838,-.33,-.38803,0,-.33,-.42,-.16838,-.33,-.38803,-.31113,-.33,-.29698,-.40651,-.33,-.16073,-.44,-.33,-0,-.40651,-.33,.16073,-.31113,-.33,.29698,-.16838,-.33,.38803,-0,-.33,.42,.16838,-.33,.38803,.31113,-.33,.29698,.40651,-.33,.16073,.397,-.2,-0,.36678,-.2,-.14925,.28072,-.2,-.27577,.15193,-.2,-.36031,0,-.2,-.39,-.15193,-.2,-.36031,-.28072,-.2,-.27577,-.36678,-.2,-.14925,-.397,-.2,-0,-.36678,-.2,.14925,-.28072,-.2,.27577,-.15193,-.2,.36031,-0,-.2,.39,.15193,-.2,.36031,.28072,-.2,.27577,.36678,-.2,.14925,.435,0,-.01,.40189,0,-.17647,.30759,0,-.31759,.16647,0,-.41189,0,0,-.445,-.16647,0,-.41189,-.30759,0,-.31759,-.40189,0,-.17647,-.435,0,-.01,-.40189,0,.15647,-.30759,0,.29759,-.16647,0,.39189,-0,0,.425,.16647,0,.39189,.30759,0,.29759,.40189,0,.15647,.48,.22,-.045,.44346,.22,-.23634,.33941,.22,-.39855,.18369,.22,-.50694,0,.22,-.545,-.18369,.22,-.50694,-.33941,.22,-.39855,-.44346,.22,-.23634,-.48,.22,-.045,-.44346,.22,.14634,-.33941,.22,.30855,-.18369,.22,.41694,-0,.22,.455,.18369,.22,.41694,.33941,.22,.30855,.44346,.22,.14634,.5,.355,-0,.46194,.355,-.17603,.35355,.355,-.32527,.19134,.355,-.42498,0,.355,-.46,-.19134,.355,-.42498,-.35355,.355,-.32527,-.46194,.355,-.17603,-.5,.355,-0,-.46194,.355,.17603,-.35355,.355,.32527,-.19134,.355,.42498,-0,.355,.46,.19134,.355,.42498,.35355,.355,.32527,.46194,.355,.17603,.46,.42,-0,.42498,.42,-.1569,.32527,.42,-.28991,.17603,.42,-.37879,0,.42,-.41,-.17603,.42,-.37879,-.32527,.42,-.28991,-.42498,.42,-.1569,-.46,.42,-0,-.42498,.42,.1569,-.32527,.42,.28991,-.17603,.42,.37879,-0,.42,.41,.17603,.42,.37879,.32527,.42,.28991,.42498,.42,.1569,.23,.5,-0,.21249,.5,-.11098,.16263,.5,-.20506,.08802,.5,-.26793,0,.5,-.29,-.08802,.5,-.26793,-.16263,.5,-.20506,-.21249,.5,-.11098,-.23,.5,-0,-.21249,.5,.11098,-.16263,.5,.20506,-.08802,.5,.26793,-0,.5,.29,.08802,.5,.26793,.16263,.5,.20506,.21249,.5,.11098],[0,1,17,0,17,16,1,2,18,1,18,17,2,3,19,2,19,18,3,4,20,3,20,19,4,5,21,4,21,20,5,6,22,5,22,21,6,7,23,6,23,22,7,8,24,7,24,23,8,9,25,8,25,24,9,10,26,9,26,25,10,11,27,10,27,26,11,12,28,11,28,27,12,13,29,12,29,28,13,14,30,13,30,29,14,15,31,14,31,30,15,0,16,15,16,31,16,17,33,16,33,32,17,18,34,17,34,33,18,19,35,18,35,34,19,20,36,19,36,35,20,21,37,20,37,36,21,22,38,21,38,37,22,23,39,22,39,38,23,24,40,23,40,39,24,25,41,24,41,40,25,26,42,25,42,41,26,27,43,26,43,42,27,28,44,27,44,43,28,29,45,28,45,44,29,30,46,29,46,45,30,31,47,30,47,46,31,16,32,31,32,47,32,33,49,32,49,48,33,34,50,33,50,49,34,35,51,34,51,50,35,36,52,35,52,51,36,37,53,36,53,52,37,38,54,37,54,53,38,39,55,38,55,54,39,40,56,39,56,55,40,41,57,40,57,56,41,42,58,41,58,57,42,43,59,42,59,58,43,44,60,43,60,59,44,45,61,44,61,60,45,46,62,45,62,61,46,47,63,46,63,62,47,32,48,47,48,63,48,49,65,48,65,64,49,50,66,49,66,65,50,51,67,50,67,66,51,52,68,51,68,67,52,53,69,52,69,68,53,54,70,53,70,69,54,55,71,54,71,70,55,56,72,55,72,71,56,57,73,56,73,72,57,58,74,57,74,73,58,59,75,58,75,74,59,60,76,59,76,75,60,61,77,60,77,76,61,62,78,61,78,77,62,63,79,62,79,78,63,48,64,63,64,79,64,65,81,64,81,80,65,66,82,65,82,81,66,67,83,66,83,82,67,68,84,67,84,83,68,69,85,68,85,84,69,70,86,69,86,85,70,71,87,70,87,86,71,72,88,71,88,87,72,73,89,72,89,88,73,74,90,73,90,89,74,75,91,74,91,90,75,76,92,75,92,91,76,77,93,76,93,92,77,78,94,77,94,93,78,79,95,78,95,94,79,64,80,79,80,95,80,81,97,80,97,96,81,82,98,81,98,97,82,83,99,82,99,98,83,84,100,83,100,99,84,85,101,84,101,100,85,86,102,85,102,101,86,87,103,86,103,102,87,88,104,87,104,103,88,89,105,88,105,104,89,90,106,89,106,105,90,91,107,90,107,106,91,92,108,91,108,107,92,93,109,92,109,108,93,94,110,93,110,109,94,95,111,94,111,110,95,80,96,95,96,111,96,97,113,96,113,112,97,98,114,97,114,113,98,99,115,98,115,114,99,100,116,99,116,115,100,101,117,100,117,116,101,102,118,101,118,117,102,103,119,102,119,118,103,104,120,103,120,119,104,105,121,104,121,120,105,106,122,105,122,121,106,107,123,106,123,122,107,108,124,107,124,123,108,109,125,108,125,124,109,110,126,109,126,125,110,111,127,110,127,126,111,96,112,111,112,127,112,113,129,112,129,128,113,114,130,113,130,129,114,115,131,114,131,130,115,116,132,115,132,131,116,117,133,116,133,132,117,118,134,117,134,133,118,119,135,118,135,134,119,120,136,119,136,135,120,121,137,120,137,136,121,122,138,121,138,137,122,123,139,122,139,138,123,124,140,123,140,139,124,125,141,124,141,140,125,126,142,125,142,141,126,127,143,126,143,142,127,112,128,127,128,143,128,129,145,128,145,144,129,130,146,129,146,145,130,131,147,130,147,146,131,132,148,131,148,147,132,133,149,132,149,148,133,134,150,133,150,149,134,135,151,134,151,150,135,136,152,135,152,151,136,137,153,136,153,152,137,138,154,137,154,153,138,139,155,138,155,154,139,140,156,139,156,155,140,141,157,140,157,156,141,142,158,141,158,157,142,143,159,142,159,158,143,128,144,143,144,159,0,15,14,14,13,12,12,11,10,10,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,14,12,12,10,8,8,6,4,4,2,0,0,12,8,8,4,0,159,144,145,145,146,147,147,148,149,149,150,151,151,152,153,153,154,155,155,156,157,157,158,159,159,145,147,147,149,151,151,153,155,155,157,159,159,147,151,151,155,159]],shorts:[[.45,-.5,-0,.36406,-.5,-.2645,.13906,-.5,-.42798,-.13906,-.5,-.42798,-.36406,-.5,-.2645,-.45,-.5,-0,-.36406,-.5,.2645,-.13906,-.5,.42798,.13906,-.5,.42798,.36406,-.5,.2645,.5,-.3,-0,.40451,-.3,-.27626,.15451,-.3,-.447,-.15451,-.3,-.447,-.40451,-.3,-.27626,-.5,-.3,-0,-.40451,-.3,.27626,-.15451,-.3,.447,.15451,-.3,.447,.40451,-.3,.27626,.48,.25,-0,.38833,.25,-.29389,.14833,.25,-.47553,-.14833,.25,-.47553,-.38833,.25,-.29389,-.48,.25,-0,-.38833,.25,.29389,-.14833,.25,.47553,.14833,.25,.47553,.38833,.25,.29389,.43,.5,-0,.34788,.5,-.24687,.13288,.5,-.39944,-.13288,.5,-.39944,-.34788,.5,-.24687,-.43,.5,-0,-.34788,.5,.24687,-.13288,.5,.39944,.13288,.5,.39944,.34788,.5,.24687],[0,1,11,0,11,10,1,2,12,1,12,11,2,3,13,2,13,12,3,4,14,3,14,13,4,5,15,4,15,14,5,6,16,5,16,15,6,7,17,6,17,16,7,8,18,7,18,17,8,9,19,8,19,18,9,0,10,9,10,19,10,11,21,10,21,20,11,12,22,11,22,21,12,13,23,12,23,22,13,14,24,13,24,23,14,15,25,14,25,24,15,16,26,15,26,25,16,17,27,16,27,26,17,18,28,17,28,27,18,19,29,18,29,28,19,10,20,19,20,29,20,21,31,20,31,30,21,22,32,21,32,31,22,23,33,22,33,32,23,24,34,23,34,33,24,25,35,24,35,34,25,26,36,25,36,35,26,27,37,26,37,36,27,28,38,27,38,37,28,29,39,28,39,38,29,20,30,29,30,39,0,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,8,6,6,4,2,6,2,0,39,30,31,31,32,33,33,34,35,35,36,37,37,38,39,39,31,33,33,35,37,33,37,39]],leg:[[.255,-.5,-0,.2063,-.5,-.17634,.0788,-.5,-.28532,-.0788,-.5,-.28532,-.2063,-.5,-.17634,-.255,-.5,-0,-.2063,-.5,.17634,-.0788,-.5,.28532,.0788,-.5,.28532,.2063,-.5,.17634,.28,-.36,-0,.22652,-.36,-.18221,.08652,-.36,-.29483,-.08652,-.36,-.29483,-.22652,-.36,-.18221,-.28,-.36,-0,-.22652,-.36,.18221,-.08652,-.36,.29483,.08652,-.36,.29483,.22652,-.36,.18221,.38,-.1,.06,.30743,-.1,-.19863,.11743,-.1,-.35846,-.11743,-.1,-.35846,-.30743,-.1,-.19863,-.38,-.1,.06,-.30743,-.1,.31863,-.11743,-.1,.47846,.11743,-.1,.47846,.30743,-.1,.31863,.48,.12,.06,.38833,.12,-.23389,.14833,.12,-.41553,-.14833,.12,-.41553,-.38833,.12,-.23389,-.48,.12,.06,-.38833,.12,.35389,-.14833,.12,.53553,.14833,.12,.53553,.38833,.12,.35389,.46,.31,-0,.37215,.31,-.25275,.14215,.31,-.40895,-.14215,.31,-.40895,-.37215,.31,-.25275,-.46,.31,-0,-.37215,.31,.25275,-.14215,.31,.40895,.14215,.31,.40895,.37215,.31,.25275,.395,.5,-.015,.31956,.5,-.25011,.12206,.5,-.39542,-.12206,.5,-.39542,-.31956,.5,-.25011,-.395,.5,-.015,-.31956,.5,.22011,-.12206,.5,.36542,.12206,.5,.36542,.31956,.5,.22011],[0,1,11,0,11,10,1,2,12,1,12,11,2,3,13,2,13,12,3,4,14,3,14,13,4,5,15,4,15,14,5,6,16,5,16,15,6,7,17,6,17,16,7,8,18,7,18,17,8,9,19,8,19,18,9,0,10,9,10,19,10,11,21,10,21,20,11,12,22,11,22,21,12,13,23,12,23,22,13,14,24,13,24,23,14,15,25,14,25,24,15,16,26,15,26,25,16,17,27,16,27,26,17,18,28,17,28,27,18,19,29,18,29,28,19,10,20,19,20,29,20,21,31,20,31,30,21,22,32,21,32,31,22,23,33,22,33,32,23,24,34,23,34,33,24,25,35,24,35,34,25,26,36,25,36,35,26,27,37,26,37,36,27,28,38,27,38,37,28,29,39,28,39,38,29,20,30,29,30,39,30,31,41,30,41,40,31,32,42,31,42,41,32,33,43,32,43,42,33,34,44,33,44,43,34,35,45,34,45,44,35,36,46,35,46,45,36,37,47,36,47,46,37,38,48,37,48,47,38,39,49,38,49,48,39,30,40,39,40,49,40,41,51,40,51,50,41,42,52,41,52,51,42,43,53,42,53,52,43,44,54,43,54,53,44,45,55,44,55,54,45,46,56,45,56,55,46,47,57,46,57,56,47,48,58,47,58,57,48,49,59,48,59,58,49,40,50,49,50,59,0,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,8,6,6,4,2,6,2,0,59,50,51,51,52,53,53,54,55,55,56,57,57,58,59,59,51,53,53,55,57,53,57,59]],face:[[.17,-.5,-.23,.15706,-.5,-.31036,.12021,-.5,-.37849,.06506,-.5,-.42401,0,-.5,-.44,-.06506,-.5,-.42401,-.12021,-.5,-.37849,-.15706,-.5,-.31036,-.17,-.5,-.23,-.15706,-.5,-.14964,-.12021,-.5,-.08151,-.06506,-.5,-.03599,-0,-.5,-.02,.06506,-.5,-.03599,.12021,-.5,-.08151,.15706,-.5,-.14964,.28,-.42,-.16,.25869,-.42,-.28246,.19799,-.42,-.38627,.10715,-.42,-.45564,0,-.42,-.48,-.10715,-.42,-.45564,-.19799,-.42,-.38627,-.25869,-.42,-.28246,-.28,-.42,-.16,-.25869,-.42,-.03754,-.19799,-.42,.06627,-.10715,-.42,.13564,-0,-.42,.16,.10715,-.42,.13564,.19799,-.42,.06627,.25869,-.42,-.03754,.37,-.3,-.1,.34184,-.3,-.24925,.26163,-.3,-.37577,.14159,-.3,-.46031,0,-.3,-.513,-.14159,-.3,-.46031,-.26163,-.3,-.37577,-.34184,-.3,-.24925,-.37,-.3,-.1,-.34184,-.3,.04925,-.26163,-.3,.17577,-.14159,-.3,.26031,-0,-.3,.29,.14159,-.3,.26031,.26163,-.3,.17577,.34184,-.3,.04925,.415,-.14,-.055,.38341,-.14,-.22721,.29345,-.14,-.3732,.15881,-.14,-.47075,0,-.14,-.615,-.15881,-.14,-.47075,-.29345,-.14,-.3732,-.38341,-.14,-.22721,-.415,-.14,-.055,-.38341,-.14,.11721,-.29345,-.14,.2632,-.15881,-.14,.36075,-0,-.14,.395,.15881,-.14,.36075,.29345,-.14,.2632,.38341,-.14,.11721,.451,-.04,-.025,.41667,-.04,-.2106,.31891,-.04,-.36795,.17259,-.04,-.47308,0,-.04,-.588,-.17259,-.04,-.47308,-.31891,-.04,-.36795,-.41667,-.04,-.2106,-.451,-.04,-.025,-.41667,-.04,.1606,-.31891,-.04,.31795,-.17259,-.04,.42308,-0,-.04,.46,.17259,-.04,.42308,.31891,-.04,.31795,.41667,-.04,.1606,.45,.04,-.02,.41575,.04,-.19603,.3182,.04,-.34527,.17221,.04,-.44498,0,.04,-.523,-.17221,.04,-.44498,-.3182,.04,-.34527,-.41575,.04,-.19603,-.45,.04,-.02,-.41575,.04,.15603,-.3182,.04,.30527,-.17221,.04,.40498,-0,.04,.44,.17221,.04,.40498,.3182,.04,.30527,.41575,.04,.15603,.45,.09,-.025,.41575,.09,-.21251,.3182,.09,-.37148,.17221,.09,-.4777,0,.09,-.515,-.17221,.09,-.4777,-.3182,.09,-.37148,-.41575,.09,-.21251,-.45,.09,-.025,-.41575,.09,.16251,-.3182,.09,.32148,-.17221,.09,.4277,-0,.09,.465,.17221,.09,.4277,.3182,.09,.32148,.41575,.09,.16251,.47,.22,-0,.43422,.22,-.18369,.33234,.22,-.33941,.17986,.22,-.44346,0,.22,-.48,-.17986,.22,-.44346,-.33234,.22,-.33941,-.43422,.22,-.18369,-.47,.22,-0,-.43422,.22,.18369,-.33234,.22,.33941,-.17986,.22,.44346,-0,.22,.48,.17986,.22,.44346,.33234,.22,.33941,.43422,.22,.18369,.425,.35,.025,.39265,.35,-.14338,.30052,.35,-.28613,.16264,.35,-.38151,0,.35,-.415,-.16264,.35,-.38151,-.30052,.35,-.28613,-.39265,.35,-.14338,-.425,.35,.025,-.39265,.35,.19338,-.30052,.35,.33613,-.16264,.35,.43151,-0,.35,.465,.16264,.35,.43151,.30052,.35,.33613,.39265,.35,.19338,.325,.44,.025,.30026,.44,-.10894,.22981,.44,-.22249,.12437,.44,-.29836,0,.44,-.325,-.12437,.44,-.29836,-.22981,.44,-.22249,-.30026,.44,-.10894,-.325,.44,.025,-.30026,.44,.15894,-.22981,.44,.27249,-.12437,.44,.34836,-0,.44,.375,.12437,.44,.34836,.22981,.44,.27249,.30026,.44,.15894,.12,.5,.01,.11087,.5,-.05888,.08485,.5,-.11728,.04592,.5,-.1563,0,.5,-.17,-.04592,.5,-.1563,-.08485,.5,-.11728,-.11087,.5,-.05888,-.12,.5,.01,-.11087,.5,.07888,-.08485,.5,.13728,-.04592,.5,.1763,-0,.5,.19,.04592,.5,.1763,.08485,.5,.13728,.11087,.5,.07888],[0,1,17,0,17,16,1,2,18,1,18,17,2,3,19,2,19,18,3,4,20,3,20,19,4,5,21,4,21,20,5,6,22,5,22,21,6,7,23,6,23,22,7,8,24,7,24,23,8,9,25,8,25,24,9,10,26,9,26,25,10,11,27,10,27,26,11,12,28,11,28,27,12,13,29,12,29,28,13,14,30,13,30,29,14,15,31,14,31,30,15,0,16,15,16,31,16,17,33,16,33,32,17,18,34,17,34,33,18,19,35,18,35,34,19,20,36,19,36,35,20,21,37,20,37,36,21,22,38,21,38,37,22,23,39,22,39,38,23,24,40,23,40,39,24,25,41,24,41,40,25,26,42,25,42,41,26,27,43,26,43,42,27,28,44,27,44,43,28,29,45,28,45,44,29,30,46,29,46,45,30,31,47,30,47,46,31,16,32,31,32,47,32,33,49,32,49,48,33,34,50,33,50,49,34,35,51,34,51,50,35,36,52,35,52,51,36,37,53,36,53,52,37,38,54,37,54,53,38,39,55,38,55,54,39,40,56,39,56,55,40,41,57,40,57,56,41,42,58,41,58,57,42,43,59,42,59,58,43,44,60,43,60,59,44,45,61,44,61,60,45,46,62,45,62,61,46,47,63,46,63,62,47,32,48,47,48,63,48,49,65,48,65,64,49,50,66,49,66,65,50,51,67,50,67,66,51,52,68,51,68,67,52,53,69,52,69,68,53,54,70,53,70,69,54,55,71,54,71,70,55,56,72,55,72,71,56,57,73,56,73,72,57,58,74,57,74,73,58,59,75,58,75,74,59,60,76,59,76,75,60,61,77,60,77,76,61,62,78,61,78,77,62,63,79,62,79,78,63,48,64,63,64,79,64,65,81,64,81,80,65,66,82,65,82,81,66,67,83,66,83,82,67,68,84,67,84,83,68,69,85,68,85,84,69,70,86,69,86,85,70,71,87,70,87,86,71,72,88,71,88,87,72,73,89,72,89,88,73,74,90,73,90,89,74,75,91,74,91,90,75,76,92,75,92,91,76,77,93,76,93,92,77,78,94,77,94,93,78,79,95,78,95,94,79,64,80,79,80,95,80,81,97,80,97,96,81,82,98,81,98,97,82,83,99,82,99,98,83,84,100,83,100,99,84,85,101,84,101,100,85,86,102,85,102,101,86,87,103,86,103,102,87,88,104,87,104,103,88,89,105,88,105,104,89,90,106,89,106,105,90,91,107,90,107,106,91,92,108,91,108,107,92,93,109,92,109,108,93,94,110,93,110,109,94,95,111,94,111,110,95,80,96,95,96,111,96,97,113,96,113,112,97,98,114,97,114,113,98,99,115,98,115,114,99,100,116,99,116,115,100,101,117,100,117,116,101,102,118,101,118,117,102,103,119,102,119,118,103,104,120,103,120,119,104,105,121,104,121,120,105,106,122,105,122,121,106,107,123,106,123,122,107,108,124,107,124,123,108,109,125,108,125,124,109,110,126,109,126,125,110,111,127,110,127,126,111,96,112,111,112,127,112,113,129,112,129,128,113,114,130,113,130,129,114,115,131,114,131,130,115,116,132,115,132,131,116,117,133,116,133,132,117,118,134,117,134,133,118,119,135,118,135,134,119,120,136,119,136,135,120,121,137,120,137,136,121,122,138,121,138,137,122,123,139,122,139,138,123,124,140,123,140,139,124,125,141,124,141,140,125,126,142,125,142,141,126,127,143,126,143,142,127,112,128,127,128,143,128,129,145,128,145,144,129,130,146,129,146,145,130,131,147,130,147,146,131,132,148,131,148,147,132,133,149,132,149,148,133,134,150,133,150,149,134,135,151,134,151,150,135,136,152,135,152,151,136,137,153,136,153,152,137,138,154,137,154,153,138,139,155,138,155,154,139,140,156,139,156,155,140,141,157,140,157,156,141,142,158,141,158,157,142,143,159,142,159,158,143,128,144,143,144,159,144,145,161,144,161,160,145,146,162,145,162,161,146,147,163,146,163,162,147,148,164,147,164,163,148,149,165,148,165,164,149,150,166,149,166,165,150,151,167,150,167,166,151,152,168,151,168,167,152,153,169,152,169,168,153,154,170,153,170,169,154,155,171,154,171,170,155,156,172,155,172,171,156,157,173,156,173,172,157,158,174,157,174,173,158,159,175,158,175,174,159,144,160,159,160,175,0,15,14,14,13,12,12,11,10,10,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,14,12,12,10,8,8,6,4,4,2,0,0,12,8,8,4,0,175,160,161,161,162,163,163,164,165,165,166,167,167,168,169,169,170,171,171,172,173,173,174,175,175,161,163,163,165,167,167,169,171,171,173,175,175,163,167,167,171,175]],boot:[[.41,-.5,-0,.3317,-.5,-.2645,.1267,-.5,-.42798,-.1267,-.5,-.42798,-.3317,-.5,-.2645,-.41,-.5,-0,-.3317,-.5,.2645,-.1267,-.5,.42798,.1267,-.5,.42798,.3317,-.5,.2645,.49,-.38,-0,.39642,-.38,-.28801,.15142,-.38,-.46602,-.15142,-.38,-.46602,-.39642,-.38,-.28801,-.49,-.38,-0,-.39642,-.38,.28801,-.15142,-.38,.46602,.15142,-.38,.46602,.39642,-.38,.28801,.49,-.18,-0,.39642,-.18,-.28801,.15142,-.18,-.46602,-.15142,-.18,-.46602,-.39642,-.18,-.28801,-.49,-.18,-0,-.39642,-.18,.28801,-.15142,-.18,.46602,.15142,-.18,.46602,.39642,-.18,.28801,.465,-.01,.03,.37619,-.01,-.22863,.14369,-.01,-.38846,-.14369,-.01,-.38846,-.37619,-.01,-.22863,-.465,-.01,.03,-.37619,-.01,.28863,-.14369,-.01,.44846,.14369,-.01,.44846,.37619,-.01,.28863,.448,.18,.15,.36244,.18,-.03868,.13844,.18,-.15529,-.13844,.18,-.15529,-.36244,.18,-.03868,-.448,.18,.15,-.36244,.18,.33868,-.13844,.18,.45529,.13844,.18,.45529,.36244,.18,.33868,.415,.37,.26,.33574,.37,.13186,.12824,.37,.05267,-.12824,.37,.05267,-.33574,.37,.13186,-.415,.37,.26,-.33574,.37,.38814,-.12824,.37,.46733,.12824,.37,.46733,.33574,.37,.38814,.37,.5,.26,.29934,.5,.1395,.11434,.5,.06503,-.11434,.5,.06503,-.29934,.5,.1395,-.37,.5,.26,-.29934,.5,.3805,-.11434,.5,.45497,.11434,.5,.45497,.29934,.5,.3805],[0,1,11,0,11,10,1,2,12,1,12,11,2,3,13,2,13,12,3,4,14,3,14,13,4,5,15,4,15,14,5,6,16,5,16,15,6,7,17,6,17,16,7,8,18,7,18,17,8,9,19,8,19,18,9,0,10,9,10,19,10,11,21,10,21,20,11,12,22,11,22,21,12,13,23,12,23,22,13,14,24,13,24,23,14,15,25,14,25,24,15,16,26,15,26,25,16,17,27,16,27,26,17,18,28,17,28,27,18,19,29,18,29,28,19,10,20,19,20,29,20,21,31,20,31,30,21,22,32,21,32,31,22,23,33,22,33,32,23,24,34,23,34,33,24,25,35,24,35,34,25,26,36,25,36,35,26,27,37,26,37,36,27,28,38,27,38,37,28,29,39,28,39,38,29,20,30,29,30,39,30,31,41,30,41,40,31,32,42,31,42,41,32,33,43,32,43,42,33,34,44,33,44,43,34,35,45,34,45,44,35,36,46,35,46,45,36,37,47,36,47,46,37,38,48,37,48,47,38,39,49,38,49,48,39,30,40,39,40,49,40,41,51,40,51,50,41,42,52,41,52,51,42,43,53,42,53,52,43,44,54,43,54,53,44,45,55,44,55,54,45,46,56,45,56,55,46,47,57,46,57,56,47,48,58,47,58,57,48,49,59,48,59,58,49,40,50,49,50,59,50,51,61,50,61,60,51,52,62,51,62,61,52,53,63,52,63,62,53,54,64,53,64,63,54,55,65,54,65,64,55,56,66,55,66,65,56,57,67,56,67,66,57,58,68,57,68,67,58,59,69,58,69,68,59,50,60,59,60,69,0,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,8,6,6,4,2,6,2,0,69,60,61,61,62,63,63,64,65,65,66,67,67,68,69,69,61,63,63,65,67,63,67,69]],sleeve:[[.435,-.5,-0,.35192,-.5,-.24687,.13442,-.5,-.39944,-.13442,-.5,-.39944,-.35192,-.5,-.24687,-.435,-.5,-0,-.35192,-.5,.24687,-.13442,-.5,.39944,.13442,-.5,.39944,.35192,-.5,.24687,.46,-.41,-0,.37215,-.41,-.25863,.14215,-.41,-.41846,-.14215,-.41,-.41846,-.37215,-.41,-.25863,-.46,-.41,-0,-.37215,-.41,.25863,-.14215,-.41,.41846,.14215,-.41,.41846,.37215,-.41,.25863,.43,-.26,-0,.34788,-.26,-.24687,.13288,-.26,-.39944,-.13288,-.26,-.39944,-.34788,-.26,-.24687,-.43,-.26,-0,-.34788,-.26,.24687,-.13288,-.26,.39944,.13288,-.26,.39944,.34788,-.26,.24687,.5,.1,-0,.40451,.1,-.28801,.15451,.1,-.46602,-.15451,.1,-.46602,-.40451,.1,-.28801,-.5,.1,-0,-.40451,.1,.28801,-.15451,.1,.46602,.15451,.1,.46602,.40451,.1,.28801,.44,.32,-0,.35597,.32,-.2645,.13597,.32,-.42798,-.13597,.32,-.42798,-.35597,.32,-.2645,-.44,.32,-0,-.35597,.32,.2645,-.13597,.32,.42798,.13597,.32,.42798,.35597,.32,.2645,.17,.5,-0,.13753,.5,-.12931,.05253,.5,-.20923,-.05253,.5,-.20923,-.13753,.5,-.12931,-.17,.5,-0,-.13753,.5,.12931,-.05253,.5,.20923,.05253,.5,.20923,.13753,.5,.12931],[0,1,11,0,11,10,1,2,12,1,12,11,2,3,13,2,13,12,3,4,14,3,14,13,4,5,15,4,15,14,5,6,16,5,16,15,6,7,17,6,17,16,7,8,18,7,18,17,8,9,19,8,19,18,9,0,10,9,10,19,10,11,21,10,21,20,11,12,22,11,22,21,12,13,23,12,23,22,13,14,24,13,24,23,14,15,25,14,25,24,15,16,26,15,26,25,16,17,27,16,27,26,17,18,28,17,28,27,18,19,29,18,29,28,19,10,20,19,20,29,20,21,31,20,31,30,21,22,32,21,32,31,22,23,33,22,33,32,23,24,34,23,34,33,24,25,35,24,35,34,25,26,36,25,36,35,26,27,37,26,37,36,27,28,38,27,38,37,28,29,39,28,39,38,29,20,30,29,30,39,30,31,41,30,41,40,31,32,42,31,42,41,32,33,43,32,43,42,33,34,44,33,44,43,34,35,45,34,45,44,35,36,46,35,46,45,36,37,47,36,47,46,37,38,48,37,48,47,38,39,49,38,49,48,39,30,40,39,40,49,40,41,51,40,51,50,41,42,52,41,52,51,42,43,53,42,53,52,43,44,54,43,54,53,44,45,55,44,55,54,45,46,56,45,56,55,46,47,57,46,57,56,47,48,58,47,58,57,48,49,59,48,59,58,49,40,50,49,50,59,0,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,8,6,6,4,2,6,2,0,59,50,51,51,52,53,53,54,55,55,56,57,57,58,59,59,51,53,53,55,57,53,57,59]],forearm:[[.29,-.5,-0,.23461,-.5,-.18221,.08961,-.5,-.29483,-.08961,-.5,-.29483,-.23461,-.5,-.18221,-.29,-.5,-0,-.23461,-.5,.18221,-.08961,-.5,.29483,.08961,-.5,.29483,.23461,-.5,.18221,.34,-.26,-0,.27507,-.26,-.2116,.10507,-.26,-.34238,-.10507,-.26,-.34238,-.27507,-.26,-.2116,-.34,-.26,-0,-.27507,-.26,.2116,-.10507,-.26,.34238,.10507,-.26,.34238,.27507,-.26,.2116,.49,.16,-0,.39642,.16,-.29095,.15142,.16,-.47077,-.15142,.16,-.47077,-.39642,.16,-.29095,-.49,.16,-0,-.39642,.16,.29095,-.15142,.16,.47077,.15142,.16,.47077,.39642,.16,.29095,.47,.36,-0,.38024,.36,-.26744,.14524,.36,-.43273,-.14524,.36,-.43273,-.38024,.36,-.26744,-.47,.36,-0,-.38024,.36,.26744,-.14524,.36,.43273,.14524,.36,.43273,.38024,.36,.26744,.37,.5,-0,.29934,.5,-.23511,.11434,.5,-.38042,-.11434,.5,-.38042,-.29934,.5,-.23511,-.37,.5,-0,-.29934,.5,.23511,-.11434,.5,.38042,.11434,.5,.38042,.29934,.5,.23511],[0,1,11,0,11,10,1,2,12,1,12,11,2,3,13,2,13,12,3,4,14,3,14,13,4,5,15,4,15,14,5,6,16,5,16,15,6,7,17,6,17,16,7,8,18,7,18,17,8,9,19,8,19,18,9,0,10,9,10,19,10,11,21,10,21,20,11,12,22,11,22,21,12,13,23,12,23,22,13,14,24,13,24,23,14,15,25,14,25,24,15,16,26,15,26,25,16,17,27,16,27,26,17,18,28,17,28,27,18,19,29,18,29,28,19,10,20,19,20,29,20,21,31,20,31,30,21,22,32,21,32,31,22,23,33,22,33,32,23,24,34,23,34,33,24,25,35,24,35,34,25,26,36,25,36,35,26,27,37,26,37,36,27,28,38,27,38,37,28,29,39,28,39,38,29,20,30,29,30,39,30,31,41,30,41,40,31,32,42,31,42,41,32,33,43,32,43,42,33,34,44,33,44,43,34,35,45,34,45,44,35,36,46,35,46,45,36,37,47,36,47,46,37,38,48,37,48,47,38,39,49,38,49,48,39,30,40,39,40,49,0,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,8,6,6,4,2,6,2,0,49,40,41,41,42,43,43,44,45,45,46,47,47,48,49,49,41,43,43,45,47,43,47,49]],thigh:[[.36,-.5,-0,.29125,-.5,-.24099,.11125,-.5,-.38993,-.11125,-.5,-.38993,-.29125,-.5,-.24099,-.36,-.5,-0,-.29125,-.5,.24099,-.11125,-.5,.38993,.11125,-.5,.38993,.29125,-.5,.24099,.417,-.28,-0,.33736,-.28,-.2645,.12886,-.28,-.42798,-.12886,-.28,-.42798,-.33736,-.28,-.2645,-.417,-.28,-0,-.33736,-.28,.2645,-.12886,-.28,.42798,.12886,-.28,.42798,.33736,-.28,.2645,.495,.12,-.03,.40046,.12,-.32389,.15296,.12,-.50553,-.15296,.12,-.50553,-.40046,.12,-.32389,-.495,.12,-.03,-.40046,.12,.26389,-.15296,.12,.44553,.15296,.12,.44553,.40046,.12,.26389,.455,.5,-.015,.3681,.5,-.27363,.1406,.5,-.43346,-.1406,.5,-.43346,-.3681,.5,-.27363,-.455,.5,-.015,-.3681,.5,.24363,-.1406,.5,.40346,.1406,.5,.40346,.3681,.5,.24363],[0,1,11,0,11,10,1,2,12,1,12,11,2,3,13,2,13,12,3,4,14,3,14,13,4,5,15,4,15,14,5,6,16,5,16,15,6,7,17,6,17,16,7,8,18,7,18,17,8,9,19,8,19,18,9,0,10,9,10,19,10,11,21,10,21,20,11,12,22,11,22,21,12,13,23,12,23,22,13,14,24,13,24,23,14,15,25,14,25,24,15,16,26,15,26,25,16,17,27,16,27,26,17,18,28,17,28,27,18,19,29,18,29,28,19,10,20,19,20,29,20,21,31,20,31,30,21,22,32,21,32,31,22,23,33,22,33,32,23,24,34,23,34,33,24,25,35,24,35,34,25,26,36,25,36,35,26,27,37,26,37,36,27,28,38,27,38,37,28,29,39,28,39,38,29,20,30,29,30,39,0,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,8,6,6,4,2,6,2,0,39,30,31,31,32,33,33,34,35,35,36,37,37,38,39,39,31,33,33,35,37,33,37,39]],hair:[[.39,-.445,.098,.36031,-.35352,-.04359,.27577,-.28433,-.16363,.14925,-.24798,-.24384,0,-.25,-.272,-.14925,-.29008,-.24384,-.27577,-.36211,-.16363,-.36031,-.45514,-.04359,-.39,-.555,.098,-.36031,-.64648,.23959,-.27577,-.71567,.35963,-.14925,-.75202,.43984,-0,-.75,.468,.14925,-.70992,.43984,.27577,-.63789,.35963,.36031,-.54486,.23959,.4637,-.23739,.04,.42869,-.18315,-.13527,.32897,-.14213,-.28385,.17974,-.12058,-.38314,.0037,-.12178,-.418,-.17233,-.14554,-.38314,-.32157,-.18825,-.28385,-.42128,-.2434,-.13527,-.4563,-.30261,.04,-.42128,-.35685,.21527,-.32157,-.39787,.36385,-.17233,-.41942,.46314,.0037,-.41822,.498,.17974,-.39446,.46314,.32897,-.35175,.36385,.42869,-.2966,.21527,.50355,-.04275,-0,.46625,-.01406,-.19134,.36003,.00763,-.35355,.20107,.01903,-.46194,.01355,.0184,-.5,-.17396,.00583,-.46194,-.33293,-.01676,-.35355,-.43915,-.04593,-.19134,-.47645,-.07725,-0,-.43915,-.10594,.19134,-.33293,-.12763,.35355,-.17396,-.13903,.46194,.01355,-.1384,.5,.20107,-.12583,.46194,.36003,-.10324,.35355,.46625,-.07407,.19134,.50129,.22431,-0,.46589,.23148,-.18369,.36509,.23691,-.33941,.21424,.23976,-.44346,.03629,.2396,-.48,-.14166,.23646,-.44346,-.29252,.23081,-.33941,-.39332,.22352,-.18369,-.42871,.21569,-0,-.39332,.20852,.18369,-.29252,.20309,.33941,-.14166,.20024,.44346,.03629,.2004,.48,.21424,.20354,.44346,.36509,.20919,.33941,.46589,.21648,.18369,.39197,.41045,-.02,.36654,.41119,-.15011,.29414,.41175,-.26042,.18578,.41204,-.33412,.05797,.41203,-.36,-.06985,.4117,-.33412,-.17821,.41112,-.26042,-.25061,.41036,-.15011,-.27603,.40955,-.02,-.25061,.40881,.11011,-.17821,.40825,.22042,-.06985,.40796,.29412,.05797,.40797,.32,.18578,.4083,.29412,.29414,.40888,.22042,.36654,.40964,.11011,.19,.5,-.04,.18087,.5,-.10123,.15485,.5,-.15314,.11592,.5,-.18782,.07,.5,-.2,.02408,.5,-.18782,-.01485,.5,-.15314,-.04087,.5,-.10123,-.05,.5,-.04,-.04087,.5,.02123,-.01485,.5,.07314,.02408,.5,.10782,.07,.5,.12,.11592,.5,.10782,.15485,.5,.07314,.18087,.5,.02123],[0,1,17,0,17,16,1,2,18,1,18,17,2,3,19,2,19,18,3,4,20,3,20,19,4,5,21,4,21,20,5,6,22,5,22,21,6,7,23,6,23,22,7,8,24,7,24,23,8,9,25,8,25,24,9,10,26,9,26,25,10,11,27,10,27,26,11,12,28,11,28,27,12,13,29,12,29,28,13,14,30,13,30,29,14,15,31,14,31,30,15,0,16,15,16,31,16,17,33,16,33,32,17,18,34,17,34,33,18,19,35,18,35,34,19,20,36,19,36,35,20,21,37,20,37,36,21,22,38,21,38,37,22,23,39,22,39,38,23,24,40,23,40,39,24,25,41,24,41,40,25,26,42,25,42,41,26,27,43,26,43,42,27,28,44,27,44,43,28,29,45,28,45,44,29,30,46,29,46,45,30,31,47,30,47,46,31,16,32,31,32,47,32,33,49,32,49,48,33,34,50,33,50,49,34,35,51,34,51,50,35,36,52,35,52,51,36,37,53,36,53,52,37,38,54,37,54,53,38,39,55,38,55,54,39,40,56,39,56,55,40,41,57,40,57,56,41,42,58,41,58,57,42,43,59,42,59,58,43,44,60,43,60,59,44,45,61,44,61,60,45,46,62,45,62,61,46,47,63,46,63,62,47,32,48,47,48,63,48,49,65,48,65,64,49,50,66,49,66,65,50,51,67,50,67,66,51,52,68,51,68,67,52,53,69,52,69,68,53,54,70,53,70,69,54,55,71,54,71,70,55,56,72,55,72,71,56,57,73,56,73,72,57,58,74,57,74,73,58,59,75,58,75,74,59,60,76,59,76,75,60,61,77,60,77,76,61,62,78,61,78,77,62,63,79,62,79,78,63,48,64,63,64,79,64,65,81,64,81,80,65,66,82,65,82,81,66,67,83,66,83,82,67,68,84,67,84,83,68,69,85,68,85,84,69,70,86,69,86,85,70,71,87,70,87,86,71,72,88,71,88,87,72,73,89,72,89,88,73,74,90,73,90,89,74,75,91,74,91,90,75,76,92,75,92,91,76,77,93,76,93,92,77,78,94,77,94,93,78,79,95,78,95,94,79,64,80,79,80,95,0,15,14,14,13,12,12,11,10,10,9,8,8,7,6,6,5,4,4,3,2,2,1,0,0,14,12,12,10,8,8,6,4,4,2,0,0,12,8,8,4,0,95,80,81,81,82,83,83,84,85,85,86,87,87,88,89,89,90,91,91,92,93,93,94,95,95,81,83,83,85,87,87,89,91,91,93,95,95,83,87,87,91,95]]},Wp=Math.PI*.5,aht=Math.PI*2,VHt=[8735793,12220496,15052163,7159339,13406309,5649192,15120532,10969667],QHt=[2169107,1578519,3612697,2694681,6505781,11237701,1643799],WHt=[16738616,1450035,16513514,11927362,1385533,5303292,16759848];function qHt(o14){return{height:o14%11===0&&o14!==22?1.06:.945+o14*37%23*.0047,width:.93+o14*13%19*.009,skin:VHt[(o14*5+1)%8],hair:QHt[o14*3%7],cut:o14*5%6,beard:[1,4,8,13,15,16,18,21].includes(o14),boots:WHt[o14*4%7],foot:[2,5,8,10,12,17,20].includes(o14)?-1:1}}function YHt(o14,t,e,s,i,n,a,r,l){let c=t-Math.floor(t),h=Sn(e/6.7,0,1),d=.46-.245*h,u=(1.64+1.52*h)*d*.5*Math.min(1,e/1.5),f=Sn((c-d)/(1-d),0,1),p=Math.sin(Math.PI*f),m=c<d?u*(1-2*c/d):u*(6*f*f-4*f*f*f-1)-p*.18*h,A=p*p*(.13+.43*h)*Math.min(1,e/1.6)*(1.26-f),g=0;if(i){if(n>0){let w=Sn(1-n/.36,0,1),M=Math.sin(w*Math.PI);m=m*(1-M)+M*Sn(-.51+2.7*w,-.42,.79),A+=M*(.14+.3*w)}if(a>0){let w=1-a/.52,M=Math.sin(Math.PI*w);g=(r==="step"?.68:r==="roll"?.47:.3)*Math.sin(aht*w),m+=M*(r==="turn"?-.36:r==="roll"?.16:.41),A+=M*(r==="flick"?.39:.17)}}l&&(m+=l*(i?.62:.19),A+=l*.26);let x=s-.083-A,b=Sn(Math.hypot(m,x)/.866,.19,1),y=Math.acos(b);return o14.hip=Math.atan2(m,x)+y,o14.knee=-2*y,o14.roll=g,o14.boot=-o14.hip-o14.knee-.72*A,o14}function jHt(o14,t){let e={};for(let[g,[x,b]]of Object.entries(UHt)){let y=new Zt;y.setAttribute("position",new Pt(x,3)),y.setIndex(b),y.computeVertexNormals(),e[g]=t(o14,y,["shirt","face","hair"].includes(g)?23:70)}OHt(e.shirt.mesh);const refKit=new vt({color:16768807,roughness:.76}),oldKit=e.shirt.mesh.material;let s=t(o14,new Be(.5,7,5),640),i=t(o14,new St,580),n=t(o14,new ne(1,1).rotateX(-Wp),48,true);n.mesh.material.map=PHt(),n.mesh.material.depthWrite=false,n.mesh.material.transparent=true,n.mesh.material.opacity=.55;let a=[...Object.values(e),s,n,i];for(let g of a)g.mesh.frustumCulled=false,g.mesh.instanceMatrix.setUsage(ve);let r=Array.from({length:23},(g,x)=>qHt(x)),l={},c=new $s,h=new $s,d=new zt,u=new zt,f=new zt,p=new zt;function m(g,x,b,y,w,M,v,E){return h.position.set(b,y,w),h.rotation.set(M,v,E,"YXZ"),h.updateMatrix(),g.multiplyMatrices(x,h.matrix)}function A(g,x){let b=g.team===2,y=!b&&!g.n,w=x.owner===g,M=w&&x.throwing,v=r[g.id],{skin:E,hair:T,cut:k,boots:S}=v,_=b?16768802:y?g.team?3390192:16744481:g.team?12788801:34387,C=b?1515560:y?g.team?1457778:3615797:g.team?1385293:16252916,R=b?1318953:y?16773052:g.team?16759908:16252916,B=Math.hypot(g.vx,g.vz),D=Sn(B/6.7,0,1),F=g.phase/aht,N=Math.cos(g.phase-.61)*Math.min(1,B*.28),I=Math.sin((g.dive||0)*Math.PI/.62)*(g.sign||1),L=g.slide>0?Math.sin(Math.PI*g.slide/.39):0,U=Math.sin((g.kick||0)*Math.PI/.36),W=Math.sin((g.skill||0)*Math.PI/.52),O=y&&!w&&!I&&Math.abs(g.x-x.b.x)<22?1:0,Y=x.goal&&x.scoring===g.team?Math.sin(Math.PI*x.goal/2.45):0,j=.939-.054*Math.abs(N)-.037*D-.092*O-.05*W,J=y&&!w?g.x>0?Math.PI:0:g.face;c.position.set(g.x,(j+.29*Math.sin((g.header||0)*Math.PI/.42)+(x.scorer===g?.13*Math.max(0,Math.sin(x.goal*8))*Y:0)-.36*Math.abs(I)-L*.63)*v.height,g.z),c.scale.set(v.width,v.height,v.width),c.rotation.set(I*(g.x>0?-1:1)*1.36,-J,L*1.18,"YXZ"),c.updateMatrix();let et=c.matrix,ot=-.32*Math.sin((g.header||0)*Math.PI/.42)-(.18*D+.24*O)+.17*U+.018*Math.sin(x.age*3+g.id)*(1-D),ht=.155*N+.44*U*v.foot+.28*W*(g.sign||1);m(d,et,0,0,0,(g.lean26||0)+-.22*W*(g.sign||1),ht,ot),n(400402,g.x,.038,g.z,1.05,1,.64,g.face),n(731153,g.x+.4,.036,g.z-.37,2.18,1,.74,-.74),e.shirt(16777215,0,.337,0,.46,.557,.291,Wp,0,0,d),e.shorts(C,0,.016,0,.355,.22,.284,Wp,0,0,et),s(R,0,.605,0,.197,.048,.218,0,0,0,d),s(E,0,.641,0,.134,.175,.143,0,0,0,d);let ct=Math.atan2(x.b.z-g.z,x.b.x-g.x)-J,dt=w||x.scorer===g?0:Sn(Math.atan2(Math.sin(ct),Math.cos(ct)),-.64,.64);m(u,d,.022,.77,0,0,-dt-ht*.6,-ot*.72-(w?.17:0)),e.face(E,0,0,0,.205,.265,.205,Wp,0,0,u);for(let bt of[-1,1])s(E,-.009,-.006,.093*bt,.044,.071,.033,0,0,0,u),i(3284764,.095,.01,.037*bt,.016,.011,.024,0,0,0,u),i(T,.096,.027,.038*bt,.016,.009,.044,0,-.09*bt,0,u);if(s(8930615,.107,-.065,0,.012,.01,.058,0,0,0,u),v.beard&&s(T,.05,-.087,0,.133,.074,.16,0,0,0,u),e.hair(T,-.012,.076,0,.219,[.145,.16,.181,.137,.207,.17][k],.222,Wp,0,0,u),k===1&&s(T,-.096,.116,0,.132,.119,.124,0,0,0,u),k===2||k===4)for(let bt=0;bt<6;bt++)s(T,.061*Math.cos(bt*1.047),.132+.012*(bt%2),.068*Math.sin(bt*1.047),.098,k===2?.072:.117,.105,0,0,0,u);k===5&&s(T,.051,.126,0,.13,.098,.197,0,0,.26,u);for(let bt of[-1,1]){let X=Math.abs(I),nt=M?2.95:Y*2.75+X*2.68-.84*N*bt-.19-.48*U*bt+.38*O;m(f,d,0,.502,.21*bt,-bt*(.15+Math.abs(g.lean26||0)+.32*U+.26*O+.28*W),0,nt),e.sleeve(_,0,-.042,0,.15,.25,.157,0,0,0,f),s(R,0,-.143,0,.153,.037,.159,0,0,0,f),g.n===5&&bt<0&&s(16767795,0,-.087,0,.159,.071,.157,0,0,0,f),s(y?_:E,0,-.214,0,.117,.236,.123,0,0,0,f),m(f,f,0,-.307,0,0,0,M?.41:(.39+.96*D+.65*O)*(1-X)),e.forearm(y?_:E,0,-.125,0,.111,.273,.115,0,0,0,f),(y||g.n%4===1)&&s(16775402,0,-.236,0,.096,.065,.099,0,0,0,f),s(y?14155601:E,0,-.307,0,y?.154:.092,y?.199:.145,y?.117:.077,0,0,.1,f),YHt(l,F+(bt===1?.5:0),B,j,bt===v.foot,g.kick,g.skill,g.move,L),m(p,et,0,0,bt*.096,l.roll-.065*bt,0,l.hip),e.thigh(E,0,-.26,0,.159,.442,.161,Wp,0,0,p),e.shorts(C,0,-.115,0,.208,.281,.217,Wp,0,0,p),i(y?R:_,0,-.146,.101*bt,.04,.19,.016,0,0,0,p),m(p,p,0,-.433,0,0,0,l.knee),e.leg(b?C:_,0,-.251,0,.139,.415,.143,Wp,0,0,p),s(R,0,-.088,0,.145,.046,.152,0,0,0,p),m(p,p,0,-.433,0,0,0,l.boot),e.boot(S,.053,-.01,0,.125,.127,.289,Wp,0,0,p),i(1581097,.055,-.066,0,.236,.017,.095,0,0,0,p),i(16777215,.064,.016,0,.043,.019,.094,0,0,-.3,p)}}return(g,detail)=>{e.shirt.mesh.material=detail?refKit:oldKit;for(let x of a)x.mesh.count=0;for(let x of g.players)if(!detail)A(x,g);else{n(400402,x.x,.038,x.z,1.07,1,.65,x.face);n(731153,x.x+.4,.036,x.z-.37,2.18,1,.74,-.74)}A(g.ref,g),n(334868,g.b.x,.039,g.b.z,Math.max(.26,.54-g.b.y*.045),1,Math.max(.26,.54-g.b.y*.045));for(let x of a)x.mesh.instanceMatrix.needsUpdate=true,x.changed&&(x.mesh.instanceColor.needsUpdate=true,x.changed=false)}}function bj(o14,t,e,s=false){let i=new we(t,s?new Qt:new vt({roughness:.85}),e),n=new $s,a=new Lt,r=new Int32Array(e).fill(-1);o14.add(i),i.count=0;function l(c,h,d,u,f,p,m,A=0,g=0,x=0,b){n.position.set(h,d,u),n.rotation.set(g,-A,x,"YXZ"),n.scale.set(f,p,m),n.updateMatrix(),b&&n.matrix.premultiply(b);let y=i.count++;i.setMatrixAt(y,n.matrix),r[y]!==c&&(r[y]=c,i.setColorAt(y,a.set(c)),l.changed=true)}return l.mesh=i,l}function eD(o14,t,e,s,i,n,a,r=0,l="#073f32"){let c=document.createElement("canvas");c.width=1024,c.height=128;let h=c.getContext("2d"),d=new Ae(c);d.colorSpace=ie;function u(p){h.fillStyle=l,h.fillRect(0,0,1024,128),h.textAlign="center",h.fillStyle="#f4ffea",h.font="900 84px sans-serif",h.fillText(p,512,94,980),d.needsUpdate=true}u(t);let f=new at(new ne(n,a),new Qt({map:d}));return f.position.set(e,s,i),f.rotation.y=r,o14.add(f),u}function $Ht(){let o14=new Gt,t=bj(o14,new St,240);t(739645,-.8,10,0,1.2,15,98);for(let e=-48;e<=48;e+=3)t(e%6?2258012:1081937,.12,11,e,.8,12,2.96),t(14477530,.65,11,e,.38,12,.18),t(1455168,.72,5,e,.25,2,2.92);for(let e of[7,16.7,18])t(16187380,.4,e,0,3,.55,99);eD(o14,"GREEN COUNTY STADIUM",1.24,12,0,52,5.8,Math.PI/2);for(let e of[-1,1]){let s=e*17;t(409397,3,4.24,s,9,.6,15),eD(o14,e===1?"B    /    TURNSTILES":"A    /    PLAYERS",7.56,4.2,s,15,1.6,Math.PI/2);for(let i of[-6,6])t(15859705,6,1,s+i,.44,6,.44);for(let i=-4;i<=4;i+=2)t(1130038,1,1,s+i,1.7,5,1.96),t(10284747,1.9,1.7,s+i,.12,1.7,1.65),e>0&&(t(10398380,4,.3,s+i,.38,2.5,.38),t(15333116,4,1.14,s+i,.11,.1,1.75));for(let i=0;i<7;i++)t(13293009,11+i*7,1,s+e*8,.13,11,.13),t(i%2?31313:15990768,11+i*7,5,s+e*8+.85,.12,3.1,1.7)}return o14}function XHt(o14){let t=bj(o14,new St,1800),e=16187369;t(2651200,0,-.28,0,120,.5,84),GHt(o14);let s=(a,r,l,c)=>t(e,a,.014,r,l,.015,c),i=(a,r,l,c,h,d)=>{for(let u=0;u<d;u++){let f=c+(u+.5)*(h-c)/d;t(e,a+l*Math.cos(f),.018,r+l*Math.sin(f),.119,.013,l*(h-c)/d+.023,f)}};s(0,0,.125,68),s(0,0,.32,.32),i(0,0,9.15,0,Math.PI*2,96);let n=[];for(let a of[-1,1]){let r=tD();r.root.rotation.y=a>0?Math.PI:0,r.root.position.x=a*52.5,o14.add(r.root),n.push(r),s(52.5*a,0,.125,68),s(0,34*a,105,.125),s(41.5*a,0,.31,.31);let l=a>0?Math.PI:0;i(41.5*a,0,9.15,l-.926,l+.926,30);for(let[c,h]of[[16.5,40.32],[5.5,18.32]]){s((52.5-c)*a,0,.125,h);for(let d of[-1,1])s((52.5-c*.5)*a,d*h*.5,c,.125)}for(let c of[-1,1])i(52.5*a,34*c,1,l-(c===a?0:Math.PI/2),l+(c===a?Math.PI/2:0),12),t(e,52.55*a,.78,34*c,.048,1.56,.048),t(16760628,52.55*a+.22,1.4,34*c,.44,.31,.034)}LHt(o14);for(let a=0;a<4;a++){let r=a*Math.PI/2,l=Math.cos(r),c=Math.sin(r),h=a%2?58:40,d=a%2?80:116,u=(f,p,m,A,g,x,b,y,w=0)=>f(p,m*l-g*c,A,m*c+g*l,x,b,y,r,w);for(let f=0;f<30;f++){let p=-h-.89*f,m=.48*f;u(t,5334114,0,m,p,d+f*1.78,1,.9)}u(t,934715,0,9,-h-27,d+54,21,1),u(t,13491159,0,21,-h-14,d+28,.48,30,-.08),u(t,1201220,0,19.1,-h,d,1.55,.5);for(let f=-d/2;f<d/2;f+=4)u(t,e,f,20.4,-h-13,.23,.39,29,-.08),u(t,16449532,f,18.25,-h,2.8,.45,.52);for(let f=-2;f<=2;f++){let p=-h+1.4,m=f*d/5;eD(o14,f===0?"GREEN COUNTY":f%2?"RUN THE COUNTY":"BERKSHIRE   /   XI",m*l-p*c,.66,m*c+p*l,d/5,1.28,-r,f%2?"#192647":"#006747")}}for(let a of[-1,1]){let r=a*13;t(1389363,r,1.18,-37.9,11.4,2.36,.18),t(14872293,r,2.44,-37.06,11.55,.15,2.04),t(1198908,r,2.25,-36.09,11.55,.35,.12);for(let l of[-1,1])t(12175811,r+l*5.62,1.14,-36.98,.13,2.26,1.98);for(let l=-5;l<=5;l++)t(a<0?1203014:2107205,r+l,.6,-37.4,.82,1.2,.21),t(3426645,r+l,.46,-37,.82,.19,.73);for(let l of[-10,10,-18,18])t(2238264,a*55,.63,l,.08,1.26,.08),t(1251361,a*55,1.37,l,.69,.41,.4),t(3557719,a*54.56,1.37,l,.28,.26,.24),t(593430,a*54.4,1.37,l,.05,.23,.23);for(let l of[-1,1])t(15990770,a*13+l*5.6,.012,-35.55,.1,.018,1.68);t(15990770,a*13,.012,-34.74,11.2,.018,.1)}for(let sx of[-1,1])for(let sz of[-1,1]){
  const ang=-Math.atan2(-sx*61,-sz*46);
  t(10924212,sx*62.5,14.5,sz*47.5,.85,29,.85);
  t(1910566,sx*61.3,29.2,sz*46.3,4.6,2.8,.55,ang);
  t(16776168,sx*60.8,29.2,sz*45.8,4.0,2.2,.25,ang)
}
return n}function xiRead(data){let off=0;function read(C,n){const a=new C(data,off,n);off+=a.byteLength;return a}return Array.from({length:8},()=>{const[n,k]=read(Uint32Array,2);const obj={n,p:read(Float32Array,n*3),normal:read(Float32Array,n*3),uv:read(Float32Array,n*2),joint:read(Uint16Array,n*4),weight:read(Float32Array,n*4),kind:read(Uint16Array,n),index:read(Uint16Array,k)};off=off+3&~3;return obj})}function xiSheet(images){const[ctx,tex]=xj(2048,2048);ctx.fillStyle="#ffffff";ctx.fillRect(0,0,2048,2048);ctx.drawImage(images[0],0,0,1024,1024);for(let k=1;k<=2;k++)ctx.drawImage(images[k],1024+(k-1)*512,0,512,512);for(let team=0;team<2;team++){const base=team?"#b8183f":"#008653",trim=team?"#142443":"#f6fff6";for(let n=0;n<16;n++){const x=n%8*256,y=1024+team*512+(n>>3)*256,bg2=n===0||n===12?team?"#46cfff":"#ff8b24":base;ctx.save();ctx.translate(x,y);ctx.fillStyle=bg2;ctx.fillRect(0,0,256,256);ctx.fillStyle="#00000011";for(let k=0;k<256;k+=9)ctx.fillRect(k,0,4,256);ctx.fillStyle=trim;ctx.fillRect(0,0,256,10);ctx.fillRect(0,241,256,8);for(let i of[10,22,226,238])ctx.fillRect(i,0,6,256);if(n===11||n===12){ctx.fillStyle="#ffffff35";for(let k=0;k<16;k++)ctx.fillRect(k*16,12,2,222)}ctx.textAlign="center";if(n>=11&&n!==13){if(n===11&&!team)for(let i of[45,98,151,204])ctx.fillRect(i-14,0,26,256);if(n===11&&team){ctx.beginPath();ctx.moveTo(4,5);ctx.lineTo(49,5);ctx.lineTo(251,189);ctx.lineTo(251,232);ctx.fill()}ctx.fillStyle="#112537";ctx.fillRect(44,112,168,36);ctx.font="900 24px sans-serif";ctx.fillStyle="#fff";ctx.fillText(team?"ATLANTIC":"COUNTY",128,139,156);ctx.fillStyle="#ffdc78";ctx.beginPath();ctx.arc(173,76,16,0,Math.PI*2);ctx.fill();ctx.fillStyle="#092338";ctx.font="900 17px sans-serif";ctx.fillText(team?"A":"G",173,82);ctx.fillStyle=trim;ctx.beginPath();ctx.arc(128,0,39,0,Math.PI);ctx.fill()}else{ctx.fillStyle="#091d38";ctx.fillRect(38,32,180,31);ctx.fillStyle="white";ctx.font="bold 21px sans-serif";ctx.fillText(n===13?"CALVIN":team?"ATLANTIC":"COUNTY",128,55,172);ctx.font="900 148px sans-serif";ctx.lineWidth=7;ctx.strokeStyle="#092139";ctx.strokeText(String(n===13?10:n+1),128,197,161);ctx.fillText(String(n===13?10:n+1),128,197,161)}ctx.restore()}}tex.flipY=false;tex.anisotropy=4;tex.needsUpdate=true;return tex}function xiShape(parts,id2,cal,far){const T=ae,n=id2%11,team=+(id2>=11),off=far?4:0;const face=cal?0:1+(id2+Math.floor(id2/3))%2;const b=parts[off],h=parts[off+1+face],count=b.n+h.n;const geo=new T.BufferGeometry,pos=new Float32Array(count*3),col=new Float32Array(count*3),uv2=new Float32Array(count*2);pos.set(b.p);pos.set(h.p,b.n*3);for(const[name,src,size]of[["normal","normal",3],["skinIndex","joint",4],["skinWeight","weight",4]]){const a=new b[src].constructor(count*size);a.set(b[src]);a.set(h[src],b.n*size);geo.setAttribute(name,new T.BufferAttribute(a,size))}const idx=new Uint16Array(b.index.length+h.index.length);idx.set(b.index);for(let i=0;i<h.index.length;i++)idx[b.index.length+i]=b.n+h.index[i];geo.setIndex(new T.BufferAttribute(idx,1));const tone=cal?0:[0,2,4,1,3,0,2,1,4,0,2,3,4,0,2,1,0,1,2,4,1,0][id2];const skin=[15183761,13206620,9393722,15975069,6766895][tone];const colours=[16777215,n===0?team?4640767:16747300:team?12064831:34387,team?1320003:16187382,skin,n===0?1387575:team?1320003:16187382,16777215,WHt[id2*3%7],16777215,16777215,16711162,1647660].map(c=>new T.Color(c));const tint=[[1,1,1],[.79,.58,.44],[.38,.25,.19],[1,.94,.86],[.21,.135,.106]][tone];for(let i=0;i<count;i++){const head=i>=b.n,a=head?h:b,j=head?i-b.n:i,k=a.kind[j],u=a.uv[2*j],v=a.uv[2*j+1];let x=1800,y=760;if(head){const dim=face?512:1024;x=(face?1024+(face-1)*512:0)+u*dim;y=v*dim;if(!cal){const height=pos[3*i+1],jaw=Sn((1.67-height)*9,0,1);pos[3*i]*=(face===1?1.08:.97)+.03*(id2%5)+jaw*(id2%3-1)*.1;pos[3*i+2]*=.93+.036*(id2%5);pos[3*i+1]=1.53+(height-1.53)*(face===1?.865+.009*(id2%3):.922+.009*(id2%4))}col.set(tint,i*3);if(cal&&pos[3*i+1]<1.549&&Math.abs(pos[3*i])>.057)col.set([.14,.3,.23],i*3)}else{if(k===7||k===8){const tile=k===7?n?11:12:cal?13:n;x=tile%8*256+4+u*248;y=1024+team*512+(tile>>3)*256+4+v*248}colours[k].toArray(col,i*3);if(k===1&&pos[3*i+1]<.45&&pos[3*i+1]>.344&&Math.sin(165*pos[3*i+1])>.26)col.set([.94,.93,.81],3*i);if(k===3&&Math.abs(pos[3*i])>.615&&Math.abs(pos[3*i])<.65&&id2%3===1)col.set([.94,.94,.91],3*i);if(k===6&&pos[3*i+2]>.056&&Math.sin(213*pos[3*i+2])>.57)col.set([.86,.85,.8],3*i);if(!n&&k===3&&Math.abs(pos[i*3])>.688){col.set([.89,.93,.32],i*3);pos[i*3+1]=1.408+(pos[i*3+1]-1.408)*1.39;pos[i*3+2]=-.035+(pos[i*3+2]+.035)*1.29}}uv2[i*2]=x/2048;uv2[i*2+1]=y/2048}if(!cal){const cut2=[2,1,4,3,0,1,3,4,2,0,4,1,0,2,3,4,1,2,0,3,4,1][id2];const dye=new T.Color([2169111,3547930,1578518,7030838,6436907][cut2]);for(let i=b.n;i<count;i++){const j=3*i,x=pos[j],y=pos[j+1],z10=pos[j+2];const f=Sn((y-1.682-.16*z10)/.055,0,1);if(f===0)continue;const wave=Math.sin(x*170)*Math.sin(z10*190);const lift=[-.007,.006,.016,.003,.014][cut2];pos[j+1]+=f*(lift+(cut2===2?.009*wave:cut2===3?.15*x:0));pos[j]+=f*(cut2===3?.027:cut2===4?-.016:cut2===2?x*.26:0);pos[j+2]+=f*(cut2===4?.028:cut2===2?.26*z10:0);if(f>.04){const scale=Sn(f*1.54,0,1);const rgb=dye.toArray();for(let t=0;t<3;t++)col[j+t]=tint[t]*(1-scale)+(.46+rgb[t]*8)*scale*(1+.15*wave)}}}else if(n!==9)throw Error("Calvin must be No.10");geo.setAttribute("position",new T.BufferAttribute(pos,3));geo.setAttribute("color",new T.BufferAttribute(col,3));geo.setAttribute("uv",new T.BufferAttribute(uv2,2));return geo}function xiRig(asset,kit2,id2,scene){const T=ae,root=new T.Group,body=im(asset.scene),mixer=new T.AnimationMixer(body);let mesh;body.traverse(obj=>{if(obj.isSkinnedMesh){mesh=obj;mesh.frustumCulled=false;mesh.material=kit2}});const states=["standing_relax","walk","run_a","sprint"].map(name=>{const clip=asset.animations.find(c=>c.name===name);return mixer.clipAction(clip).setEffectiveWeight(0).play()});const bones={};for(const bone of mesh.skeleton.bones)bones[bone.name]=bone;const base=["Head","Spine","Spine02","LeftUpLeg","LeftLeg","LeftFoot","RightUpLeg","RightLeg","RightFoot","L_Upperarm","R_Upperarm","L_Forearm","R_Forearm"].map(k=>[bones[k],new T.Quaternion]);root.add(body);scene.add(root);return{root,body,mesh,mixer,bones,base,states,id:id2,wait:0,cache:{},clock:id2*.037}}function xiPose(slot,p,m,dt,near,cal){const{root,mesh,states,base,bones:B,mixer}=slot;const speed=Math.hypot(p.vx,p.vz),dive=Math.sin(p.dive*Math.PI/.62),slide=Math.sin((p.slide||0)*Math.PI/.39);const celebrate=m.scorer===p&&m.goal,high=Math.sin((p.header||0)*Math.PI/.42);const heading=!p.n&&m.owner!==p?p.x>0?Math.PI:0:p.face;const profile=slot.profile??=qHt(p.id);const tall=cal?1:profile.height*1.034,width=cal?1:profile.width;root.scale.set(width,tall,width);root.position.set(p.x,high*.34+(celebrate?Math.max(0,Math.sin(m.goal*8))*.16:0)-slide*.52+dive*.04,p.z);root.rotation.set(-slide*1.04,Math.PI/2-heading,dive*(p.sign||1)*(p.x>0?-1:1)*1.21+(p.lean26||0)*.46,"YXZ");slot.clock+=dt;slot.wait+=dt;if(!near&&slot.ready&&slot.wait<.049&&!p.kick&&!p.dive&&!p.skill&&!p.header&&m.target!==p&&!celebrate)return;const elapsed=slot.wait;slot.wait=0;if(slot.ready)for(const[bone,q]of base)bone.quaternion.copy(q);const gait=Sn(speed/1.3,0,1)+Sn((speed-1.4)/2,0,1)+Sn((speed-4.6)/2,0,1);for(let i=0;i<4;i++){const action=states[i],target=Math.max(0,1-Math.abs(gait-i));action.setEffectiveWeight(slot.ready?action.weight+(target-action.weight)*(1-Math.exp(-17*elapsed)):target);action.time=action.getClip().duration*(i?p.phase/(Math.PI*2)%1:.008+.008*Math.sin(slot.clock*1.15))}mixer.update(0);for(const[bone,q]of base)q.copy(bone.quaternion);slot.ready=true;const look=Math.atan2(m.b.z-p.z,m.b.x-p.x)-heading;B.Head.rotateY(-Sn(Math.atan2(Math.sin(look),Math.cos(look)),-.55,.55)*.76);B.Spine.rotateX((m.owner===p?.07:0)+(!p.n&&m.owner!==p?.19:0)-high*.25);pose27(slot,p,m,heading,speed);if(dive||celebrate||m.throwing&&p===m.owner){const side=(p.sign||1)*(p.x>0?-1:1);for(const sign of[-1,1]){const a=sign>0?B.L_Upperarm:B.R_Upperarm,b=sign>0?B.L_Forearm:B.R_Forearm;Jz(a,b,celebrate?sign*.75:side*dive*.68,1,.22,dive||1);Jz(b,sign>0?B.L_Hand:B.R_Hand,sign*.12,1,.17,dive||1)}}if(slide){Jz(B.RightUpLeg,B.RightLeg,Math.cos(heading),-.25,Math.sin(heading),slide);Jz(B.RightLeg,B.RightFoot,Math.cos(heading),-.15,Math.sin(heading),slide)}}function xiAssets(game){if(game.xiData)return game.xiData;const state=game.xiData={};game.people.rigs.load("cal");const load=i=>new Promise((ok2,fail)=>{const img=new Image;img.onload=()=>ok2(img);img.onerror=fail;img.src="characters/xi"+i+".jpg"});Promise.all([fetch("characters/countyXI.bin").then(r=>r.arrayBuffer()).then(xiRead),load(1),load(2)]).then(([parts,a,b])=>{state.parts=parts;state.images=[a,b]}).catch(e=>{state.failed=true;console.warn("Squad assets",e)});return state}function xiLineup(scene,game){const state=xiAssets(game),slots=[];let mat2,failed=false;return(m,camera,dt)=>{if(failed||state.failed||!state.parts)return false;const asset=game.people.rigs.templates.get("cal");if(!asset)return false;try{if(!mat2){let map;asset.scene.traverse(obj=>{if(obj.isSkinnedMesh)map=obj.material.map});mat2=new ae.MeshStandardMaterial({map:xiSheet([map.image,...state.images]),vertexColors:true,roughness:.87,side:ae.DoubleSide})}for(let k=0;k<22;k++){const p=m.players[k],cal=p.n===9&&p.team===m.side;const slot=slots[k]??=xiRig(asset,mat2,k,scene);const x=camera.position.x-p.x,z10=camera.position.z-p.z;const near=cal||p===m.user||p===m.scorer||x*x+z10*z10<(slot.near?650:490);const key=(cal?2:0)+(near?1:0);slot.near=near;if(key!==slot.key){slot.mesh.geometry=slot.cache[key]??=xiShape(state.parts,k,cal,!near);slot.key=key}xiPose(slot,p,m,dt,near,cal)}return true}catch(error){failed=true;for(const obj of slots)obj.root.visible=false;console.warn("Player rig fallback",error);return false}}}function ZHt(game){
  let o14=new bl,t=new Xn(48,2,.12,320);
  o14.background=new Lt(9817831);
  // Procedural Berkshire matchday sky dome gradient
  const[sctx,stex]=xj(256,256);
  if(sctx){
    const sg=sctx.createLinearGradient(0,0,0,256);
    sg.addColorStop(0,"#2a6cb5");sg.addColorStop(.42,"#68a7dc");sg.addColorStop(.62,"#bddcf0");sg.addColorStop(.78,"#e8f1ee");sg.addColorStop(1,"#789983");
    sctx.fillStyle=sg;sctx.fillRect(0,0,256,256);stex.needsUpdate=true;
    const dome=new at(new ae.SphereGeometry(235,24,14),new ae.MeshBasicMaterial({map:stex,side:ae.BackSide,depthWrite:false,fog:false}));
    o14.add(dome)
  }
  o14.add(new Oh(16776191,11521955,1.72));
  let e=new Q0(16774622,2.35);e.position.set(-25,55,24),o14.add(e);
  let fill=new Q0(12442367,.55);fill.position.set(35,34,-28),o14.add(fill);
  let s=XHt(o14),i=jHt(o14,bj),n=eD(o14,"GREEN COUNTY STADIUM",0,15.65,-57,25,4.5),a=Hct();
  const roster26=xiLineup(o14,game);
  a.scale.multiplyScalar(1.11);o14.add(a);
  // Floating player marker chevron
  let r=new at(new ai(.22,.34,4),new Qt({color:14090038}));r.rotation.z=Math.PI,o14.add(r);
  // On-pitch ground ring + directional aim arrow under controlled player
  let ringMat=new ae.MeshBasicMaterial({color:13041497,transparent:true,opacity:.88,depthWrite:false,side:ae.DoubleSide});
  let pRing=new at(new ae.RingGeometry(.52,.66,32).rotateX(-Math.PI/2),ringMat);pRing.position.y=.055;o14.add(pRing);
  let aimArrow=new at(new ae.ConeGeometry(.17,.36,3).rotateX(Math.PI/2),new ae.MeshBasicMaterial({color:15204191,transparent:true,opacity:.9,depthWrite:false}));
  aimArrow.position.y=.07;o14.add(aimArrow);
  // Subtle ring under projected pass receiver
  let recRing=new at(new ae.RingGeometry(.44,.54,28).rotateX(-Math.PI/2),new ae.MeshBasicMaterial({color:9109480,transparent:true,opacity:.55,depthWrite:false,side:ae.DoubleSide}));
  recRing.position.y=.052;recRing.visible=false;o14.add(recRing);
  // Pulsing aerial landing marker for crosses/lobs
  let landRing=new at(new ae.RingGeometry(.38,.52,28).rotateX(-Math.PI/2),new ae.MeshBasicMaterial({color:16766816,transparent:true,opacity:.72,depthWrite:false,side:ae.DoubleSide}));
  landRing.position.y=.056;landRing.visible=false;o14.add(landRing);
  let l=HHt(t),c="",h=false;
  function d(u,f,p,m,aimRec){
    (c.slice(0,10)!==m.slice(0,10)||Math.floor(u.age*2)!==n.time26)&&(n(m),c=m,n.time26=Math.floor(u.age*2)),
    i(u,roster26(u,t,p));
    let A=u.b,g=u.user;
    a.rotation.z-=(A.x-a.position.x)*5.15,a.rotation.x+=(A.z-a.position.z)*5.15,a.position.set(A.x,A.y+.033,A.z),
    (u.goal>1.4||h!==false)&&(s[u.goal?A.x>0?1:0:h].ripple({x:-1.5,y:A.y,z:A.x>0?-A.z:A.z,force:1.18},u.goal?2.85-u.goal:2),h=u.goal>1.4?A.x>0?1:0:false);
    const showCtrl=!!g&&!u.goal&&!u.over;
    r.visible=showCtrl;pRing.visible=showCtrl;aimArrow.visible=showCtrl;
    if(showCtrl){
      r.position.set(g.x,2.34+Math.sin(u.age*6)*.05,g.z);
      pRing.position.set(g.x,.055,g.z);
      const ch=u.charge||0;
      ringMat.color.setHex(ch>.72?16733525:ch>.35?16763984:ch>.02?14090038:12975961);
      const sc=1+ch*.28;pRing.scale.set(sc,1,sc);
      aimArrow.position.set(g.x+Math.cos(g.face)*.95,.075,g.z+Math.sin(g.face)*.95);
      aimArrow.rotation.y=Math.PI/2-g.face
    }
    recRing.visible=showCtrl&&!!aimRec&&u.owner===g;
    if(recRing.visible)recRing.position.set(aimRec.x,.052,aimRec.z);
    const showLand=!u.owner&&!u.goal&&u.landing&&A.y>.65&&u.air<u.landing.t;
    landRing.visible=!!showLand;
    if(showLand){
      const pulse=1+.25*Math.sin(u.age*14);
      landRing.position.set(u.landing.x,.056,u.landing.z);landRing.scale.set(pulse,1,pulse)
    }
    l(u,f,p)
  }
  return{scene:o14,camera:t,render:d}
}
var KHt={
  Offside:"Flag up for offside.",
  Header:"A bullet header on goal!",
  Volley:"What a volley!",
  "Half-volley":"Caught sweetly on the half-volley!",
  "Kick off":"Welcome to Green County Stadium. And we are under way.",
  Saved:"What a stop by the keeper!",
  "Off the woodwork":"Off the frame of the goal! So close!",
  Corner:"A chance from the corner.",
  Penalty:"Penalty! The referee points to the spot!",
  "Half time \xB7 Change ends":"Half time here in Reading. The teams change ends.",
  "Full time":"There goes the final whistle!",
  "Into the box":"Dangerous cross into the box!",
  "Free kick":"Free kick awarded.",
  Tackle:"Clean challenge to win it back!"
},JHt=class{
  constructor(o14){
    this.voice=true,this.until=0;
    let t=this.ctx=o14?.ctx;
    if(!t)return;
    let e=t.createBuffer(1,t.sampleRate*3,t.sampleRate),s=e.getChannelData(0);
    for(let a=0;a<s.length;a++)s[a]=Math.random()*2-1;
    let i=this.crowd=t.createBufferSource(),n=t.createBiquadFilter();
    n.type="bandpass",n.frequency.value=620,n.Q.value=.72,i.buffer=e,i.loop=true,
    this.gain=t.createGain(),this.gain.gain.value=.085,this.bus=o14.sfxBus||t.destination,
    i.connect(n).connect(this.gain).connect(this.bus),i.start()
  }
  speak(o14){
    if(window.GCNative?.stadium)window.GCNative.stadium(o14);
    else if(window.speechSynthesis&&(speechSynthesis.cancel(),o14)){
      let t=new SpeechSynthesisUtterance(o14);t.lang="en-GB",speechSynthesis.speak(t)
    }
  }
  whistle(a,blasts=1,dur=.24){
    let i=this.ctx;if(!i)return;
    for(let k=0;k<blasts;k++){
      let t0=a+k*(dur+.12),o=i.createOscillator(),lfo=i.createOscillator(),lg=i.createGain(),g=i.createGain();
      o.type="sine";o.frequency.setValueAtTime(2720,t0);o.frequency.linearRampToValueAtTime(2560,t0+dur);
      lfo.frequency.value=34;lg.gain.value=120;lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(.001,t0);g.gain.linearRampToValueAtTime(.055,t0+.02);
      g.gain.setValueAtTime(.05,t0+dur-.04);g.gain.exponentialRampToValueAtTime(1e-4,t0+dur);
      o.connect(g).connect(this.bus);o.start(t0);lfo.start(t0);o.stop(t0+dur+.02);lfo.stop(t0+dur+.02)
    }
  }
  event(o14,t){
    let e=o14==="Goal",s=o14==="Full time",i=this.ctx;
    if(i){
      let a=i.currentTime;
      if(e||o14==="Saved"||o14==="Shot"||o14==="Off the woodwork"){
        let r=this.gain.gain;
        r.cancelScheduledValues(a),
        r.setTargetAtTime(e?.72:o14==="Off the woodwork"?.42:.28,a,.14),
        r.setTargetAtTime(.085,a+(e?2.1:.45),.55)
      }
      if(o14==="Full time")this.whistle(a,3,.26);
      else if(o14==="Half time \xB7 Change ends")this.whistle(a,2,.24);
      else if(["Kick off","Free kick","Penalty","Offside","Play resumes"].includes(o14))this.whistle(a,1,o14==="Penalty"?.38:.22);
      else if(o14==="Off the woodwork"){
        // Metallic post clang
        for(let freq of[640,1210,1890]){
          let l=i.createOscillator(),c=i.createGain();
          l.type="triangle";l.frequency.setValueAtTime(freq,a);
          c.gain.setValueAtTime(.09,a);c.gain.exponentialRampToValueAtTime(1e-4,a+.42);
          l.connect(c).connect(this.bus);l.start(a);l.stop(a+.45)
        }
      }else if(["Shot","Pass","Into the box","Tackle","Volley","Half-volley","Header"].includes(o14)){
        let heavy=["Shot","Volley","Half-volley"].includes(o14),tack=o14==="Tackle";
        let l=i.createOscillator(),c=i.createGain();
        l.type=tack?"sawtooth":"sine";
        l.frequency.setValueAtTime(heavy?185:tack?110:155,a);
        l.frequency.exponentialRampToValueAtTime(heavy?42:tack?38:52,a+.11);
        c.gain.setValueAtTime(heavy?.22:tack?.11:.14,a);
        c.gain.exponentialRampToValueAtTime(1e-4,a+(heavy?.16:.11));
        l.connect(c).connect(this.bus);l.start(a);l.stop(a+.18)
      }
    }
    const scorerName=e&&t?.scorer?t.playerName(t.scorer):"";
    let n=e?"Goal for "+(t.scoring?"Atlantic":"Green County")+"! "+(scorerName?scorerName+" scores! ":"")+t.score.join(" to "):KHt[o14];
    n&&this.voice&&(e||s||performance.now()>this.until)&&(this.speak(n),this.until=performance.now()+3500)
  }
  close(){this.crowd?.stop(),this.speak("")}
},tOt=[["Courtois","Nuno Mendes","Van Dijk","Saliba","Hakimi","Rodri","Bellingham","Bruno Fernandes","Mbapp\xE9","Ronaldo","Messi"],["Alisson","Theo Hern\xE1ndez","R\xFCdiger","Marquinhos","Alexander-Arnold","Rice","Pedri","De Bruyne","Vin\xEDcius Jr","Haaland","Salah"]],eOt=`
.countyPlay #hud,.countyPlay #yard,.countyPlay #countyMeter{display:none!important}
#county{position:fixed;inset:0;z-index:222;pointer-events:none;color:white;font:700 13px/1.25 GCSans,system-ui;--ink:#071c21;--volt:#c5ff59;--s:clamp(46px,11.5vh,68px);user-select:none}
#county *{box-sizing:border-box}
#county button{pointer-events:auto;touch-action:none;background:#061b22e8;color:#fff;border:1px solid #ffffff45;border-radius:22px;padding:8px 14px;font:inherit;cursor:pointer;transition:transform .08s,background .12s,border-color .12s}
#county button:active,#county .go{background:var(--volt);color:var(--ink)}
#county .gate{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);white-space:nowrap;box-shadow:0 6px 24px #0008}
#county .sheet{position:absolute;inset:0;background:radial-gradient(ellipse at 18% 0%,#10634f,transparent 65%),linear-gradient(115deg,#09242a,#07131f);overflow:auto;pointer-events:auto;padding:3vh max(5vw,env(safe-area-inset-left));text-align:center}
#county header,#county nav,#county .teams,#county .options{display:flex;align-items:center;gap:8px}
#county header{justify-content:space-between;text-align:left}
#county h1{font-size:clamp(19px,5.5vh,36px);letter-spacing:-.8px;margin:0}
#county small{color:var(--volt);font-size:10px;letter-spacing:2px;text-transform:uppercase}
#county .teams{margin:2.5vh auto;max-width:1100px;gap:2vw}
#county .team{flex:1;min-width:0;border:2px solid transparent;text-align:left;border-radius:14px;padding:2vh 2vw;background:linear-gradient(125deg,#008358,#094638)}
#county .team+button{background:linear-gradient(125deg,#b42544,#551832)}
#county .team.selected{border-color:var(--volt);box-shadow:0 0 0 3px #c6ff5830}
#county strong{display:block;font-size:clamp(16px,4.2vh,26px);font-weight:900;margin-bottom:1.2vh}
#county .lineup{display:grid;grid-template-rows:repeat(6,1fr);grid-auto-flow:column;grid-template-columns:1fr 1fr;font-size:clamp(10px,2.7vh,16px);line-height:1.55}
#county em{font-style:normal;color:#ffffffa8;font-size:.8em;display:inline-block;width:2.6em}
#county .options{flex-wrap:wrap;justify-content:center}
#county footer{margin:2vh auto;color:#cadee0;font-size:clamp(10px,2.4vh,13.5px);line-height:1.55;max-width:960px}
#county nav{position:absolute;top:max(10px,env(safe-area-inset-top));left:3%;right:3%;font-size:clamp(10px,2.6vh,14px)}
#county nav button{padding:7px 11px;border:1px solid #ffffff26;border-radius:8px;background:#08212ad8}
#county .score{display:flex;align-items:center;margin-right:auto;border-radius:5px;overflow:hidden;box-shadow:0 4px 16px #07182680;letter-spacing:.05em;background:#081e30;font-variant-numeric:tabular-nums}
#county .score span,#county .score b,#county .score time,#county .score i{padding:7px 10px;white-space:nowrap;font-style:normal}
#county .score i{background:#0b283c;color:#9de8ce;font-size:.82em;letter-spacing:.08em}
#county .score time{font-size:.94em;color:#defff9;background:#123549;min-width:4.6em;text-align:center}
#county .score b{background:#ceff61;color:#062332;font-weight:950;letter-spacing:.04em}
#county .score span:first-of-type{border-left:5px solid #02c684}
#county .score span:last-of-type{border-right:5px solid #e43f54}
#county .fps{color:#e3ffe8;background:#092229bd;font-size:10px;padding:5px 7px;border-radius:5px;font-variant-numeric:tabular-nums}
#county .ticker{position:absolute;left:50%;transform:translateX(-50%);top:15%;background:#071c21eb;padding:9px 18px;border-radius:8px;text-align:center;box-shadow:0 6px 24px #0007;border:1px solid #ffffff22}
#county .ticker:empty{display:none}
#county .ticker.goalBan{top:13%;padding:14px 28px;border:2px solid var(--volt);background:linear-gradient(125deg,#052126f7,#0b3b2ef7);animation:cGoalPop .35s cubic-bezier(.2,.9,.3,1)}
#county .ticker.goalBan.away{border-color:#ff6576;background:linear-gradient(125deg,#240a18f7,#491025f7)}
#county .goalBan .gTag{font-size:10px;letter-spacing:.28em;color:var(--volt);text-transform:uppercase}
#county .goalBan.away .gTag{color:#ff8b97}
#county .goalBan .gName{font-size:clamp(20px,4.5vh,34px);font-weight:950;letter-spacing:.03em;margin:2px 0}
#county .goalBan .gMeta{font-size:12px;color:#d6eee7;opacity:.92}
@keyframes cGoalPop{0%{transform:translateX(-50%) scale(.85);opacity:0}100%{transform:translateX(-50%) scale(1);opacity:1}}
#county .setCue{position:absolute;left:50%;top:10.5%;transform:translateX(-50%);background:#08202ce8;border:1px solid #ceff6188;color:#eaffc7;padding:5px 14px;border-radius:16px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap}
#county .status,#county .rival{position:absolute;bottom:max(10px,env(safe-area-inset-bottom));text-align:left;border-radius:4px;background:linear-gradient(90deg,#041a27f2,#061f2bc8);padding:6px 10px;min-width:170px;max-width:30vw;font-size:clamp(10px,2.2vh,13.5px);font-weight:850;letter-spacing:.04em}
#county .status{left:2.5%;border-left:4px solid #6debc0}
#county .rival{right:2.5%;border-right:4px solid #ff6576;text-align:right}
#county .bars26{display:grid;gap:3px;margin-top:4px}
#county .barRow{display:flex;align-items:center;gap:6px;font-size:9px;letter-spacing:.08em;color:#b8dfd3}
#county .barRow i{flex:1;height:6px;background:#ffffff1f;border-radius:3px;overflow:hidden;display:block}
#county .barRow i b{display:block;height:100%;width:0;background:var(--volt);transition:width .05s}
#county .barRow.pwr i b{background:linear-gradient(90deg,#8eff61,#ffd34d,#ff5247)}
#county .radar{position:absolute;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);background:#102c2792;border:1px solid #ffffff52;border-radius:5px;height:13.5vh;max-width:22vw}
#county .stick26{position:absolute;left:3.5%;bottom:18%;width:clamp(88px,24vh,148px);aspect-ratio:1;border-radius:50%;touch-action:none;pointer-events:auto;display:grid;place-items:center;border:1px solid #fff8;background:radial-gradient(circle,#14343235 48%,#071b2c66 50%,#0c22393d)}
#county .stick26 i{width:37%;aspect-ratio:1;border-radius:50%;border:2px solid #ffffffad;background:#effffa75;box-shadow:0 3px 12px #051c2166;pointer-events:none}
#county .ctrlWrap{position:absolute;bottom:max(10px,env(safe-area-inset-bottom));right:2%;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
#county .skills26{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
#county .skills26 button{padding:5px 9px;font-size:clamp(9px,1.8vh,11px);border-radius:14px;background:#081f29cc;border-color:#ffffff45}
#county .skills26 button[data-act=style]{border-color:#ffd770;color:#ffeaa8}
#county .controls{display:grid;grid-template-columns:repeat(4,var(--s));gap:5px}
#county .controls button{width:var(--s);height:var(--s);padding:0;font-size:clamp(9px,2.1vh,12px);border-radius:50%;background:#092127c4;border-color:#ffffff75;text-shadow:0 1px 3px #0009}
#county .controls b{display:block;font-size:1.35em;line-height:1}
#county .controls .go{color:#102016;background:#bfff73eb;text-shadow:none}
#county .controls button:active{background:#ffffffe6;color:#102016;box-shadow:0 0 0 3px #bcff7090;transform:scale(.95)}
#county .controls button[data-key=pass]{border-color:#abffdb;background:#036451d6}
#county .controls button[data-key=through]{border-color:#ffe593}
#county .report26{width:min(72vw,390px);margin:4px 0 10px}
#county .report26 small{color:#b4e8d4;letter-spacing:.16em}
#county .report26 strong{display:block;color:#dcff79;font-size:clamp(18px,5vh,28px);margin:6px 0}
#county .report26 div{display:grid;grid-template-columns:1fr 1.6fr 1fr;border-top:1px solid #ffffff27;padding:.85vh 0;font-variant-numeric:tabular-nums;font-size:12px}
#county .report26 span{color:#c6ddd8}
#county .report26 .scorers26{display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:center;border-top:none;padding:2px 0 8px;font-size:11px}
#county .report26 .scRow{background:#ffffff14;padding:2px 8px;border-radius:10px;color:#eafff3}
#county .report26 .scRow.away{color:#ffc4cc}
#county .ticker:has(.report26){z-index:5;background:linear-gradient(135deg,#061925fa,#0e3835fa);border-top:3px solid #bdff67;max-height:76vh;overflow:auto;pointer-events:auto}
#county [hidden]{display:none!important}
@media(max-width:750px){#county nav{gap:4px}#county nav button{font-size:10px;padding:6px 7px}#county .score span,#county .score b,#county .score time,#county .score i{padding:5px 6px}#county .radar{left:39%;height:11vh}#county .status{min-width:130px}}
`,oht=class{
  axis26(){return this.touch26||this.G.input.axis()}
  stick26(){
    const s=this.get(".stick26"),knob=s.firstChild;
    let id2=null;
    this.touch26=null;this.press26=false;this.padPress26=false;
    s.onpointerdown=e=>{
      if(id2!==null)return;e.preventDefault();id2=e.pointerId;s.setPointerCapture(id2);s.onpointermove(e)
    };
    s.onpointermove=e=>{
      if(id2!==e.pointerId)return;
      const b=s.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
      const radius=b.width*.34,len=Math.hypot(x,y),q=len<radius*.1?0:1/Math.max(radius,len);
      this.touch26={x:x*q,y:y*q};
      knob.style.transform="translate("+x*q*radius+"px,"+y*q*radius+"px)"
    };
    s.onlostpointercapture=s.onpointercancel=e=>{
      if(e.pointerId===id2){this.touch26=null;id2=null;knob.style.transform=""}
    }
  }
  constructor(o14){
    this.G=o14,this.active=false,this.gate="",this.side=0,this.minutes=3,this.mode="team",
    this.keyShield=false,this.keyPress=false,this.keyShoot=false,
    this.root=document.createElement("div"),this.root.id="county",document.body.append(this.root),
    this.ui('<button class="go gate" hidden></button>'),
    this.root.onclick=t=>{
      let e=t.target.closest("button");
      e&&(e.classList.contains("gate")?this.open():e.dataset.act&&this.action(e.dataset.act))
    },
    addEventListener("keydown",t=>{
      if(t.repeat)return;
      if(!this.active){this.gate&&t.code==="KeyF"&&this.open();return}
      if(t.code==="Escape"){this.exit();return}
      if(!this.m){
        if(t.code==="Enter"||t.code==="Space"){t.preventDefault();this.start()}
        else if(t.code==="ArrowLeft")this.action("home");
        else if(t.code==="ArrowRight")this.action("away");
        return
      }
      if(t.code==="KeyP"){this.action("pause");return}
      if(t.code==="KeyM"){this.action("voice");return}
      if(t.code==="KeyC"){this.action("camera");return}
      if(t.code==="KeyV"){this.action("style");return}
      if(this.m.over){if(t.code==="Enter"||t.code==="Space"){t.preventDefault();this.action("again")}return}
      if(t.code==="Tab"){t.preventDefault();this.action("switch");return}
      if(t.code==="KeyQ"||t.code==="KeyE"){this.keyShield=true;return}
      if(t.code==="KeyJ"){
        if(this.m.last.team!==this.side)this.keyPress=true;
        this.action("pass");return
      }
      if(t.code==="KeyK"||t.code==="Space"){
        if(t.code==="Space")t.preventDefault();
        if(this.m.last.team!==this.side&&this.m.owner!==this.m.user){
          this.action("shoot");return
        }
        this.keyShoot=true;this.shooting=true;this.m.consumedShoot=false;return
      }
      let e={KeyL:"through",KeyU:"switch",KeyI:"step",KeyO:"turn",KeyB:"cross",KeyN:"lowCross",KeyR:"roll",KeyG:"flick",KeyH:"fake"}[t.code];
      e&&this.action(e)
    }),
    addEventListener("keyup",t=>{
      if(!this.active||!this.m)return;
      if(t.code==="KeyQ"||t.code==="KeyE")this.keyShield=false;
      if(t.code==="KeyJ")this.keyPress=false;
      if((t.code==="KeyK"||t.code==="Space")&&this.keyShoot){
        this.keyShoot=false;
        if(this.shooting){
          this.shooting=false;
          if(!this.m.consumedShoot)this.action(this.style);
          this.m.consumedShoot=false
        }
      }
    }),
    addEventListener("blur",()=>{
      this.keyShield=this.keyPress=this.keyShoot=this.shooting=this.sprint=this.shield=this.press26=false
    })
  }
  ui(o14){this.root.innerHTML="<style>"+eOt+"</style>"+o14}
  get(o14){return this.root.querySelector(o14)}
  approach(){
    if(this.active)return;
    let o14=this.G,t=o14.brothers.me,e=t.x+8098,s=t.z-1250,i=e*e+s*s<300*300;
    if(i&&!this.facade&&(this.facade=$Ht(),o14.scene.add(this.facade)),this.facade){
      let r=i?o14.tiles.ground(-8089,1250):null;
      r!=null&&(this.facade.position.set(-8098,r,1250),this.placed=true),this.facade.visible=i&&!!this.placed
    }
    let n=!t.vehicle&&!o14._needGround&&e>0&&e<23&&Math.abs(Math.abs(s)-17)<8?s<0?"players":"watch":"";
    if(this.gate===n)return;
    this.gate=n;
    let a=this.get(".gate");
    a.hidden=!n,a.textContent=n==="players"?"\u25B3   Players\u2019 entrance   \xB7   Play match":"\u25B3   Turnstiles   \xB7   Watch match"
  }
  open(){
    !this.gate||this.active||(this.active=true,this.mode=this.gate==="watch"?"watch":"team",this.G.input.release(),this.G.input.held.clear(),document.body.classList.add("countyPlay"),this.menu())
  }
  menu(){
    xiAssets(this.G);
    let o14=this.mode==="watch",
        t=tOt.map((e,s)=>`<button class="team ${!o14&&this.side===s?"selected":""}" data-act="${s?"away":"home"}"><strong>${s?"Atlantic XI":"Green County XI"}\u3000<small>4\u20133\u20133</small></strong><div class="lineup">${e.map((i,n)=>"<span><em>"+gj[n]+"</em>"+(!o14&&s===this.side&&n===9?"Calvin":i)+"</span>").join("")}</div></button>`).join("");
    this.ui(`<div class="sheet"><header><div><small>Reading\u3000 /\u3000 ${o14?"World XI exhibition":"County Cup \xB7 Game "+((book28.series34?.games||0)+1)+"/3 \xB7 "+(book28.series34?.points||0)+" pts \xB7 "+(book28.cupWins34||0)+" cups"}</small><h1>Green County Stadium</h1></div><button data-act="exit">Leave\u3000\u25CB</button></header>
  <div class="teams">${t}</div><div class="options">
  ${o14?"<b>East Stand\u3000 /\u3000 AI v AI</b>":'<button data-act="mode">\u25A1\u3000'+(this.mode==="team"?"Team + Calvin":"Calvin \xB7 No. 10")+"\u3000\u21C4</button>"}
  <button data-act="length">\u25B3\u3000${this.minutes} min per half</button>
  <button class="go" data-act="start">\xD7\u3000${o14?"Take seat":"Kick off"}</button></div>
  <footer>${o14?"L3 / C changes your seat\u3000 \xB7\u3000 Options / Esc leaves the stadium":"<b>Keyboard:</b> WASD Move \xB7 Shift Sprint \xB7 J Pass/Press \xB7 Hold K/Space Shoot (Tackle on def) \xB7 L Through \xB7 B Cross/Slide \xB7 Q/E Shield/Jockey \xB7 U/Tab Switch \xB7 V Shot Style \xB7 C Camera \xB7 P Pause<br><b>Pad:</b> L1 Switch \xB7 R2 Sprint \xB7 Hold \xD7 Press \xB7 L2 Jockey \xB7 R1+\u25CB Finesse \xB7 L1+\u25CB Chip \xB7 RS Skills"}</footer></div>`)
  }
  action(o14){
    if(o14==="exit")return this.exit();
    if(!this.m)return o14==="start"?this.start():(o14==="length"&&(this.minutes={1:3,3:5,5:10,10:45,45:1}[this.minutes]),this.mode!=="watch"&&(o14==="mode"&&(this.mode=this.mode==="team"?"solo":"team"),(o14==="away"||o14==="home")&&(this.side=+(o14==="away"))),this.menu());
    if(o14==="camera"){
      this.view=(this.view+1)%3;
      this.get("[data-act=camera]").textContent=(this.mode==="watch"?["East","Upper","Goal"]:["Broadcast","Wide","Close"])[this.view];return
    }
    if(o14==="voice"){
      this.audio.voice=!this.audio.voice,this.audio.voice||this.audio.speak(""),this.get("[data-act=voice]").textContent=this.audio.voice?"Voice on":"Voice off";return
    }
    if(o14==="pause"){
      this.paused=!this.paused;
      const tk=this.get(".ticker");
      tk.className="ticker";
      tk.innerHTML=this.paused?fc26Stats(this.m,"PAUSED"):"";
      this.shooting=this.keyShoot=false;this.m.charge=0;
      this.get("[data-act=pause]").textContent=this.paused?"Resume":"Pause";return
    }
    if(o14==="again"){
      this.G.input.release(),this.audio.close(),this.pace?.close(),this.audio=null,this.m=null,this.menu();return
    }
    if(o14==="style"){
      this.style={shoot:"curl",curl:"chip",chip:"power",power:"shoot"}[this.style];
      const lbl={shoot:"Driven",curl:"Finesse",chip:"Chip",power:"Power"}[this.style];
      const sb=this.get("[data-act=style]");if(sb)sb.textContent="Shot: "+lbl;return
    }
    if(this.paused)return;
    let t=this.axis26();
    const sprinting=this.sprint||this.G.input.keys.has("ShiftLeft")||this.G.input.keys.has("ShiftRight");
    const shielding=this.shield||this.keyShield;
    if(o14==="cross"&&!this.G.padActive&&sprinting&&this.m.owner===this.m.user)o14="lowCross";
    o14==="pass"&&this.m.user&&this.m.owner===this.m.user&&!this.G.padActive&&(sprinting?o14="give":shielding&&(o14="driven")),
    this.m.command(o14,t.x,t.y)
  }
  start(){
    this.view=0,this.prevRate=0,this.shield=this.cancel=this.paused=this.sprint=this.shooting=this.spin=this.up=this.done=this.keyShield=this.keyPress=this.keyShoot=false,
    this.acc=0,this.style="shoot",this.world||=ZHt(this.G),this.pace=new DHt(this.G),
    this.prevText=null,this.prevAction=null,this.audio=new JHt(this.G.audio),
    this.ui(`<nav><div class="score"><i>1H</i><time>00:00</time><span>GCO</span><b>0 \u2013 0</b><span>ATL</span></div><span class="fps"></span><button data-act="camera">Broadcast</button><button data-act="voice">Voice on</button><button data-act="pause">Pause</button><button data-act="exit">Exit</button></nav>
  <div class="setCue" hidden></div><div class="ticker"></div>
  <div class="status"><span></span><div class="bars26"><div class="barRow"><em>STA</em><i><b class="staB"></b></i></div><div class="barRow pwr" hidden><em>PWR</em><i><b class="pwrB"></b></i></div></div></div>
  <div class="rival" hidden><span></span><div class="bars26"><div class="barRow"><em>STA</em><i><b class="rivB"></b></i></div></div></div>
  <canvas class="radar" width="228" height="154"></canvas>
  <div class="stick26" hidden><i></i></div>
  <div class="ctrlWrap" hidden><div class="skills26"></div><div class="controls"></div></div>`),
    this.m=new IHt(this.mode,this.side,this.minutes,t=>this.event(t)),
    this.audio.event("Kick off",this.m);
    let o14=this.get(".controls"),sk=this.get(".skills26");
    this.ctrlWrap=this.get(".ctrlWrap");
    this.stick26();
    this.pad26=this.get(".stick26");
    sk.innerHTML=[["style","Shot: Driven"],["turn","Cruyff"],["step","Stepover"],["roll","Roll"],["flick","Flick"],["fake","Fake"]].map(([k,lbl])=>"<button "+(k==="style"?'data-act="style"':'data-key="'+k+'"')+">"+lbl+"</button>").join("");
    o14.innerHTML=[["through","\u25B3","Through"],["run","R2","Sprint"],["switch","L1","Switch"],["shoot","\u25CB","Shoot"],["cross","\u25A1","Cross"],["shield","L2","Shield"],["pass","\xD7","Pass"]].map(([t,e,s])=>"<button "+(t==="shoot"?'class="go" ':"")+'data-key="'+t+'"><b>'+e+"</b>"+s+"</button>").join("");
    for(let t of this.ctrlWrap.querySelectorAll("[data-key]")){
      let e=t.dataset.key;
      t.onpointerdown=s=>{
        s.preventDefault();t.setPointerCapture(s.pointerId);
        if(e==="pass"&&this.m.last.team!==this.side)this.press26=true;
        if(e==="run"){this.sprint=true;return}
        if(e==="shield"){this.shield=true;return}
        if(e==="shoot"){
          // Immediate standing tackle when defending (no release lag!)
          if(this.m.last.team!==this.side&&this.m.owner!==this.m.user){this.action("shoot");return}
          this.shooting=true;this.m.consumedShoot=false;return
        }
        this.action(e)
      };
      t.onlostpointercapture=()=>{
        if(e==="pass")this.press26=false;
        if(e==="run")this.sprint=false;
        if(e==="shield")this.shield=false;
        if(e==="shoot"&&this.shooting){
          this.shooting=false;
          if(!this.m.consumedShoot)this.action(this.style);
          this.m.consumedShoot=false
        }
      };
      t.onpointercancel=()=>{
        if(e==="pass")this.press26=false;
        if(e==="run")this.sprint=false;
        if(e==="shield")this.shield=false;
        if(e==="shoot"){this.shooting=false;this.m.charge=0}
      }
    }
    this.radar=this.get(".radar").getContext("2d"),this.nextRadar=0,
    this.labels=[".score b",".ticker",".status span",".staB",".controls",".score time",".fps",".rival",".rival span",".rivB",".score i",".pwrB",".barRow.pwr",".setCue"].map(t=>this.get(t))
  }
  event(o14){
    const tk=this.get(".ticker");
    if(o14==="Goal"&&this.m){
      const g=this.m.goalLog.at(-1);
      const teamName=this.m.scoring?"ATLANTIC XI":"GREEN COUNTY XI";
      tk.className="ticker goalBan"+(this.m.scoring?" away":"");
      tk.innerHTML='<div class="gTag">GOAL \xB7 '+teamName+'</div><div class="gName">'+(g?g.name:"GOAL")+(g?" "+g.min+"'":"")+'</div><div class="gMeta">GCO '+this.m.score.join(" \u2013 ")+' ATL'+(g?.kind?" \xB7 "+g.kind:"")+(g?.assist?" \xB7 Assist: "+g.assist:"")+'</div>';
      this.until=performance.now()+2850
    }else if(o14==="Half time \xB7 Change ends"&&this.m){
      tk.className="ticker";
      tk.innerHTML=fc26Stats(this.m,"HALF TIME \xB7 CHANGE ENDS");
      this.until=performance.now()+3300
    }else if(o14!=="Pass"&&o14!=="Shot"&&o14!=="Tackle"){
      tk.className="ticker";
      tk.textContent=o14;
      this.until=performance.now()+1450
    }
    this.m&&this.audio.event(o14,this.m)
  }
  pad(o14,t,e){
    if(t(9))return this.exit();
    if(!this.m){
      if(t(1))return this.exit();
      for(let[a,r]of[[14,"home"],[15,"away"],[2,"mode"],[3,"length"],[0,"start"]])if(t(a))return this.action(r);
      return
    }
    if(this.m.over){t(0)&&this.action("again");return}
    let s=this.G.input;
    if(s.padX=e(0),s.padY=e(1),s.padRun=o14[7],this.shield=o14[6],t(10)&&this.action("camera"),t(12)&&this.action("pause"),this.paused||this.mode==="watch")return;
    this.padPress26=!!o14[0];
    t(4)&&!o14[1]&&this.m.owner?.team!==this.side&&this.action("switch");
    if(o14[1]&&!this.cancel){
      if(this.m.last.team!==this.side&&this.m.owner!==this.m.user&&!this.shooting){this.cancel=true;this.action("shoot")}
      else if(!this.shooting){this.shooting=true;this.m.consumedShoot=false;this.kind=o14[4]?o14[5]?"power":"chip":o14[5]?"curl":"shoot"}
    }
    this.shooting&&t(0)?(this.shooting=false,this.cancel=true,this.action("fake")):t(0)?this.action(this.m.owner===this.m.user&&this.m.user?o14[4]?"give":o14[5]?"driven":"pass":"pass"):t(2)?this.action(o14[5]?"lowCross":"cross"):t(3)&&this.action("through");
    if(!o14[1]){
      this.cancel=false;
      if(this.shooting){this.shooting=false;if(!this.m.consumedShoot)this.action(this.kind);this.m.consumedShoot=false}
    }
    let i=e(2),n=e(3);
    t(11)&&this.action("flick"),
    Math.hypot(i,n)<.31?this.spin=this.up=false:this.spin||(n<-.65&&(this.up=true),(n>.68||Math.abs(i)>.62)&&(this.m.command(n>.68?"turn":this.up?"step":"roll",0,i*this.m.dir(this.side)),this.spin=true))
  }
  frame(o14){
    let t=this.G.input;
    if(t.pressed.clear(),t.takeLook(),!this.m)return;
    if(this.paused||this.done){
      // Keep rendering the 3D stadium cleanly while paused or at full time
      this.world&&this.G.renderer.render(this.world.scene,this.world.camera);
      return
    }
    this.pace.tick(this.G._renderMs);
    let e=this.m,s=this.axis26(),i={
      x:s.x,z:s.y,
      run:t.padRun||this.sprint||t.keys.has("ShiftLeft")||t.keys.has("ShiftRight"),
      shoot:this.shooting,
      shield:this.shield||this.keyShield,
      press:this.press26||this.keyPress||this.G.padActive&&this.padPress26
    };
    for(this.acc+=Math.min(o14,.12);this.acc>=1/60;)e.tick(1/60,i),this.acc-=1/60;
    let[n,a,r,staB,c,h,d,u,f,rivB,halfEl,pwrB,pwrRow,setCue]=this.labels,
        m=Math.floor(Math.min(1,e.time/e.duration)*2700)+(e.half-1)*2700,
        A="GCO\u3000"+e.score.join(" \u2013 ")+"\u3000ATL\u3000"+Math.floor(m/60)+":"+String(m%60).padStart(2,"0");
    if(A!==this.prevText){
      n.textContent=e.score.join(" \u2013 ");
      h.textContent=String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
      halfEl.textContent=e.half+"H";
      this.prevText=A
    }
    this.pace.fps&&this.pace.fps!==this.prevRate&&(d.textContent=this.pace.fps+" FPS",this.prevRate=this.pace.fps);
    if(e.over&&!this.done){
      this.done=true;a.className="ticker";
      a.innerHTML=fc26Stats(e,"FULL TIME")+(this.mode==="watch"?"":series34(e))+'<button class="go" data-act="again">\xD7\u3000Play again</button>'
    }
    if(!e.over&&performance.now()>this.until&&a.textContent){a.className="ticker";a.textContent=""}
    let g=e.user;
    // Set-piece cue pill when user holds dead ball
    const cue=g&&e.owner===g&&e.setPiece?({Penalty:"PENALTY \xB7 Aim & Shoot",Corner:"CORNER \xB7 Cross into the box","Goal kick":"GOAL KICK \xB7 Pass or Clear","Throw in":"THROW IN \xB7 Pick a teammate","Free kick":"FREE KICK \xB7 Pass or Shoot"}[e.setPiece]||""):"";
    if(setCue.hidden!==!cue)setCue.hidden=!cue;
    if(cue&&setCue.textContent!==cue)setCue.textContent=cue;
    let x=g?(e.mode!=="watch"&&g.n===9&&g.team===e.side?"CALVIN":(g.team?"ATL":"GCO")+"\u3000"+gj[g.n]+"  "+tOt[g.team][g.n]+"\u3000#"+(g.n+1))+(e.dir(g.team)>0?"\u3000\u2192":"\u3000\u2190"):["East Stand","Upper tier","Behind goal"][this.view];
    r.textContent!==x&&(r.textContent=x);
    staB.style.width=(g?Math.round(g.energy*100):0)+"%";
    const showPwr=!!(g&&e.charge>.01);
    if(pwrRow.hidden!==!showPwr)pwrRow.hidden=!showPwr;
    if(showPwr)pwrB.style.width=Math.round(e.charge*100)+"%";
    let y=!g||e.over||!!this.G.padActive;
    if(this.pad26.hidden!==y)this.pad26.hidden=y;
    if(this.ctrlWrap.hidden!==y)this.ctrlWrap.hidden=y;
    if(u.hidden===y)u.hidden=!y;
    if(y&&e.age>=this.nextRadar){
      let M=g?1-g.team:1,v=e.owner?.team===M?e.owner:e.nearest(M,e.b.x,e.b.z),
          E=(v.team?"ATL":"GCO")+"\u3000"+gj[v.n]+"  "+e.playerName(v)+"\u3000#"+(v.n+1);
      f.textContent!==E&&(f.textContent=E);
      rivB.style.width=Math.round(v.energy*100)+"%"
    }
    let goalBall=e.target===g&&e.flight==="cross"&&!e.owner,
        w=goalBall?e.low27?"volley":"header":e.owner===g?"carrier":e.last.team===e.side?e.target===g?"receive":"support":"defence";
    if(!y&&w!==this.prevAction){
      this.prevAction=w;
      let M=e.last.team!==e.side;
      for(let[v,E]of[["shield",M?"Jockey":"Shield"],["shoot",M?"Tackle":goalBall?e.low27?"Volley":"Header":"Shoot"],["cross",M?"Slide":"Cross"],["pass",M?"Press":e.target===g?"One touch":e.owner!==g?"Call":"Pass"]]){
        let T=c.querySelector("[data-key="+v+"]")?.lastChild;
        T&&T.nodeValue!==E&&(T.nodeValue=E)
      }
    }
    if(e.age>=this.nextRadar){
      this.nextRadar=e.age+.1;
      let M=this.radar;
      M.clearRect(0,0,228,154),M.strokeStyle="#ffffff80",M.lineWidth=1.5,
      M.strokeRect(9,9,210,136),M.strokeRect(9,37,33,80),M.strokeRect(186,37,33,80),
      M.beginPath(),M.moveTo(114,9),M.lineTo(114,145),M.stroke(),
      M.beginPath(),M.arc(114,77,18,0,2*Math.PI),M.stroke();
      for(let v of e.players)M.fillStyle=v===g?"#fdff4e":v.team?"#ff696f":"#51ffbe",M.beginPath(),M.arc(114+v.x*2,77+v.z*2,v===g?5:3.1,0,2*Math.PI),M.fill();
      if(e.target){M.strokeStyle="#ffdf78";M.beginPath();M.arc(114+e.target.x*2,77+e.target.z*2,7,0,Math.PI*2);M.stroke()}
      M.fillStyle="#fff",M.fillRect(111+e.b.x*2,74+e.b.z*2,6,6)
    }
    // Projected pass receiver ring for active player
    let aimRec=null;
    if(g&&e.owner===g&&!e.over&&!e.goal){
      let ax=s.x,az=s.y;
      if(Math.hypot(ax,az)<.18){ax=Math.cos(g.face);az=Math.sin(g.face)}
      aimRec=e.receiver(g,ax,az,"pass")
    }
    this.world.render(e,this.view,o14,A,aimRec),this.G.renderer.render(this.world.scene,this.world.camera)
  }
  exit(){
    this.active=false,this.pace?.close(),this.pace=null,this.audio?.close(),this.audio=null,this.m=null,
    this.keyShield=this.keyPress=this.keyShoot=this.shooting=false,
    document.body.classList.remove("countyPlay"),this.ui('<button class="go gate" hidden></button>'),this.gate="";
    let o14=this.G.input;
    o14.release(),o14.held.clear(),o14.pressed.clear(),o14.takeLook(),o14.padX=o14.padY=0,o14.padRun=false
  }
};