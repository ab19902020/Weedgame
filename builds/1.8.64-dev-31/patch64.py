from pathlib import Path
s=Path('base63.js').read_text().replace('1.8.63','1.8.64')
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
def chunk(a,b,r):
 i=s.index(a);j=s.index(b,i);rep(s[i:j],r)
rep('function variant29(',''.join(Path(f+'64.js').read_text() for f in ['impact','drive','jobs'])+'function variant29(')
chunk('sweep({v:t,x:e,z:s,speed:i})','near(t,e,s){','sweep(event){sweep64(this,event)}')
rep('i/.48)**2','i/(s.car64?.3:.48))**2')
rep('variant29(this,z10);','variant29(this,z10);infected64(z10,c);')
chunk('const push=t.boss35?.15:', 'if(headshot)this.sfx', '''t.car64=meta.how==="car";
 t.slide64=t.boss35&&!t.car64?.5:Math.min(8,(meta.push||.45)*(t.car64?2.65:1.35));
 if(t.car64||meta.how==="bloater"||!meta.zone){
  const hard=t.car64&&meta.speed>=14;
  this.G.gore?.hit?.(t,new G(t.x,t.y+(t.crawling?.32:.94),t.z),new G(Math.cos(e),.22,Math.sin(e)),{zone:"torso",big:hard,sever:hard,sprayScale:hard?.86:.42})
 }
 ''')
rep('this.kills++;','this.kills++;break64(this,t,meta);')
rep('if(t.t+=e,t.dead)','stagger64(t,e,n);if(t.t+=e,t.dead)')
rep('let l=t.stun||i<1.03','''const hitch=Math.max(0,Math.sin(t.phase)*(t.limp64||1));
 baseSpd=t.crawling?.66:baseSpd*(t.beat64||1)*(1-(baseSpd>3?.12:.42)*hitch*hitch);
 let l=t.stun||i<1.03''')
rep('t.phase+=e*(l*2.7+.5)','t.phase+=e*(l*(t.crawling?4.2:2.78)+.56*(t.beat64||1))')
chunk('let O=Math.sin(e.phase),Y=', 'if(e.crawling&&!e.dead','''let O=Math.sin(e.phase),Y=Math.sin(Math.PI*e.swipe/.8),j=Math.min(1,e.stun/.34),side=e.limp64||1,drag=Math.max(0,side*O),rush=a>3;
 u=12;p=(rush?.45:.32)+.11*drag+.35*Y-.56*j;
 m=side*(.058+.125*drag)-.057*Math.cos(e.phase);
 g=-.16+.085*Math.sin(e.t*2.8+side)+.085*Math.cos(2*e.phase)-.16*Y;
 A=.19*Math.cos(e.phase)+side*(.23*j-.26*Y);
 w=.12+.23*drag;M=.09+.08*drag;b=.54*j+.12*Y;k=.048*drag;
 if(e.dead){E=Math.min(.999,e.fall||0);T=f-e.dir;w=.56*Math.sin(E*Math.PI);h=d=u=0;p*=1-E;m*=1-E;k*=1-E;A*=1-E;M*=1-E}
 }''')
rep('let actor=this.list[a];rgDress47','let actor=this.list[a];if(actor.split64)continue;rgDress47')
rep('i.weapon,r=!!a.pellets,l=a.key==="sniper"','i.weapon,r=!!a.pellets,l=a.key==="sniper"||t.infected&&a.base49==="sniper"')
rep('||m[d]>=62','||m[d]>=(t.infected?36:62)')
rep('roughness:.8}),32),this.parts.frustumCulled=false,this.fragments=Array.from({length:32}', 'roughness:.8}),72),this.parts.frustumCulled=false,this.fragments=Array.from({length:72}')
rep('a.age=0,a.position.copy(e),a.rotation.set(0,ri(-3,3)','a.gen64=(a.gen64||0)+1,a.bind64=null,a.age=0,a.position.copy(e),a.rotation.set(0,ri(-3,3)')
rep('let s=this.fragments[e];s.age>=4.5','let s=this.fragments[e];if(s.bind64&&s.age<4.5){bound64(s);if(s.age>=4.5){this.parts.setMatrixAt(e,q9);this.parts.instanceMatrix.needsUpdate=true}}s.age>=4.5')
rep('dt.set(j.x+et*ht.fx,(j.y||0)+ht.fy,j.z+ot*ht.fx,ht.single?0:ht.fz),bt.set(et,0,ot,X?1:0)','lamp64(j,ht,s,et,ot,g,dt,bt,X)')
rep('!j.camInside&&U<Zp','!j.camInside&&!j.player&&U<Zp')
rep('1-.6*j._beamK:1','1-(j.player?1:.6)*j._beamK:1')
rep('v=M(b).add(M(y)).min(1.25),E=f.y.div(g)','v=M(b).add(M(y)).mul(.56),E=f.y.div(g).sub(d.y)')
rep('b=Rt(A.sub(h.w)).div(g),y=Rt(A.add(h.w)).div(g)','b=Rt(A.sub(h.w)).div(g.add(1.45)),y=Rt(A.add(h.w)).div(g.add(1.45))')
rep('Q(z(.4),z(.28),x),R)','Q(z(.48),z(.32),x),R)')
rep('T.sub(.008),T.add(.008),E','T.sub(.019),T.add(.019),E')
rep('C=K(1,9,m).mul','C=K(.35,5.3,m).mul')
rep('5.4*nt*(tt?tt[0]:1),5*nt*(tt?tt[1]:1),4.1*nt*','4.95*nt*(tt?tt[0]:1),4.9*nt*(tt?tt[1]:1),4.6*nt*')
rep('jF=class{constructor(t){this.G=t,','jF=class{constructor(t){this.G=t,this.portable64=QA.get("portable64",false),')
rep('device(){let t=this.G.brothers?.me;if(!t)return null;', '''openPhone64(){
 if(!this.portable64)this.link64(true);
 this.open("phone")
}
link64(enabled){
 this.portable64=enabled;QA.set("portable64",enabled);
 const key=this.device();
 if(key&&this.context){this.context=key;this.devices.set(key,this.current)}
 else{if(key)this.devices.delete(key);this.setContext(key)}
 this.label64()
}
label64(){
 const b=this.el?.querySelector(".carry64");
 if(b){b.textContent=this.portable64?"On foot · On":"On foot · Off";b.setAttribute("aria-pressed",String(this.portable64))}
}
device(){let t=this.G.brothers?.me;if(!t)return null;if(this.portable64)return "portable64";''')
rep('this._t=i,this.fade+=','''this._t=i;
 if(this.portable64){
   const target=this.G.brothers.me.vehicle?1:.89;
   this.gain64=(this.gain64??target)+(target-(this.gain64??target))*Math.min(1,n*7);
   this.attenuation=this.gain64
 }
 this.fade+=''')
rep('<h2>RUN THE COUNTY RADIO</h2>','''<h2 style="display:flex;align-items:center;justify-content:space-between">RADIO<button class="carry64" style="background:#193849;border:1px solid #629b9a;color:white;font:700 12px system-ui;padding:7px 12px;border-radius:16px"></button></h2>''')
rep('let s=this.el.querySelector(".ring");','this.el.querySelector(".carry64").onclick=()=>this.link64(!this.portable64);this.label64();let s=this.el.querySelector(".ring");')
rep('${i?d("radio","radio",Ql.radio,"Radio"):""}','${d("radio","radio",Ql.radio,"Radio")}')
rep('e!=="map"?this.go("outbreak")','e!=="map"&&e!=="radio"?this.go("outbreak")')
rep('s.radio?.toggle?.()','s.radio?.openPhone64?.()')
rep('<button class="phRow" data-act="escape" data-arg="leave">','<button class="phRow" data-act="app" data-arg="radio">Phone radio</button><button class="phRow" data-act="escape" data-arg="leave">')
rep('C.lock=.48,s.x=', 'C.lock=.23;if(!i.input?.padLookBack)seat64(C,b,t);s.x=')
rep('t.def.L/2-1.2:0,g=d?0:h?.6:.37','t.def.L/2-1.02:.23,g=d?0:h?.6:.37')
rep('contact61(this,B,j,Y,N,L),','contact61(this,B,j,Y,N,L),ride64(this,B,j,p),')
rep('if(!r.visible||r.lostLimbs)continue;let l=hVt','if(r.officer)officer64(r);if(!r.visible||r.lostLimbs&&!r.officer)continue;let l=hVt')
rep('o14.rig&&iF(o14)&&t&&!o14.carried','o14.rig&&iF(o14)&&(t||o14.officer)&&!o14.carried')
rep('if(h&&d&&!(t.lostLimbs&d)&&!n)','if(h&&d&&!t.officer&&!(t.lostLimbs&d)&&!n)')
rep('c=i.zone==="head"&&i.lethal&&!t.headLost','c=i.zone==="head"&&i.lethal&&!t.officer&&!t.headLost')
rep('if(actor.split64)continue;rgDress47','if(actor.split64)continue;if(actor.officer)officer64(actor);rgDress47')
rep('i.events?.emit("robbery",{site:e.site,take:f','shop64(i,e.site,f,r.jewel,d),i.events?.emit("robbery",{site:e.site,take:f')
rep('r.sum+=cash;r.chain=', '''r.hp64??=j.G.brothers.me.hp;
 if(kind==='safe')r.safe64=true;
 if(kind==='window')r.window64=true;
 r.sum+=cash;r.chain=''')
rep('if(!r||r.id!==site.id||r.owner','if(!r||r.shop64||r.id!==site.id||r.owner')
rep('const finish=()=>{j.run49=null;', '''const limit=r.shop64?115:210,range=r.shop64?135:240;
 if(me.hp<r.hp64)r.hurt64=true;
 const finish=()=>{j.run49=null;''')
rep('||elapsed>210||elapsed<0','||elapsed>limit||elapsed<0')
chunk('const bonus=(r.combo||0)', 'if(outside&&dist>=240','const bonus=bonus64(r,elapsed,me);\n ')
rep('if(outside&&dist>=240','if(outside&&dist>=range')
chunk("title.textContent=outside?'GETAWAY", 'function drillDispose49', '''title.textContent=(outside?'GETAWAY':r.shop64?'SHOP RUN':'BANK JOB')+'  /  '+Math.ceil(limit-elapsed)+'s';
 amount.textContent=vn(r.sum)+'   +'+vn(bonus);
 desc.textContent=outside?(dist<range?'Escape · '+Math.ceil(range-dist)+' m':alarm?'Stay clear until response arrives':'Lose the wanted level'):
 r.shop64?r.visited.size+' hit · Escape or chain another shop':
 r.piles===3?(r.boxes<3?'Optional boxes · '+r.boxes+'/3  /  Exit now':'Vault cleared · Reach the exit'):
 r.chain>1&&G.time-r.last<9?'Chain ×'+r.chain+' · '+Math.ceil(9-G.time+r.last)+'s to add loot':
 r.piles?r.piles+'/3 bags · Grab more or escape':r.safe64&&!r.window64?'Optional teller drawer +£2,250':r.window64&&!r.safe64?'Optional manager safe +£2,250':'Take the vault or escape';
 bar.style.transform='scaleX('+Math.min(1,Math.max(0,outside?dist/range:r.shop64?1-elapsed/limit:(9-G.time+r.last)/9))+')'
}
''')
Path('app.js').write_text(s)
