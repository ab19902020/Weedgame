const S=Q.sheet(4,480,300),sn=n=>SNAP(S,n),p=LB.p,R=[];const A=re=>LB.act.find(u=>u.on()&&re.test(u.label()));
BOT(28);await sn("r"+LB.round+" kills "+LB.stat.kills);R.push(LBS());LB.pts=30000;
for(const re of[/doors to the bus/,/Start the gen/,/Open this door/,/Open this door/]){const u=A(re);R.push(u?USE(u):"none "+re);await sn(String(re).slice(1,18))}
RUN(3);for(const u of LB.act.filter(u=>/: /.test(u.label())&&u.on()&&!/Ammunition/.test(u.label()))){R.push(USE(u,.8))}RUN(2.5);await sn("drinks "+Object.keys(LB.perk));
for(const u of LB.act.filter(u=>/^Buy/.test(u.label())&&u.on()))R.push(USE(u,.7));await sn("bought "+LB.have);
{const u=A(/turned up/);if(u){R.push(USE(u,.6));RUN(2);await sn("crate open");RUN(4.5);const v=A(/^Take/);R.push(v?USE(v,.7):"no offer "+LB.crate.st);await sn("from the crate: "+LB.have)}else R.push("no crate")}
{const W=LB.d.win.find(w=>w.n5<5);if(W){const u=LB.act.find(u=>u.on()&&/Board up/.test(u.label()));R.push(u?USE(u,2.5):"no window")}}
R.push(JSON.stringify(BST),LBS());window.RR=R;return S.url()
