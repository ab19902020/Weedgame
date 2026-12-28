const g=GC,m=g.brothers.me,I=g.interiors,out=[];TR.every=E;const is=n=>!ONLY||ONLY.test(n);const go=async(n,f)=>{if(!is(n))return;try{await f()}catch(e){out.push(n+" ERR "+e.stack.slice(0,300))}window.PV=out.slice()};const R=async(n,s,o)=>{if(TR.skip?.has(n)&&!o.must)return;out.push(await TR.rec(P0+n,s,o));window.PV=out.slice()};
const fly=(n,p,h,w,e0,e1,a0,a1,sec=2.4,f=40)=>go(n,async()=>{TR.free();await TR.go(...p);await TR.wx(h,w);await TR.tiles(9000);await PF.wait(1500);await TR.tiles(9000);await R(n,sec,{cam:t=>{const k=t/sec;return{e:TR.mix(e0,e1,k),a:TR.mix(a0,a1,k),fov:f}}})});
await fly('clif',[-14600,-5250],19.9,'clear',[-14470,44,-5245],[-14481,40,-5263],[-14540,66,-5350],[-14542,68,-5350],2.8,54);
await fly('tbr',[-930,-9240],20.3,'clear',[-700,30,-9190],[-760,26,-9212],[-930,36,-9268],[-930,38,-9268],2.8,44);
await fly('manc',[-2480,-15180],22.5,'rain',[-2380,60,-14950],[-2395,72,-14975],[-2540,70,-15105],[-2540,70,-15105],2.8,46);
await fly('lpool',[-12230,-10520],20.8,'clear',[-12420,18,-10380],[-12390,26,-10420],[-12170,42,-10560],[-12170,42,-10560],2.6,40);
await fly('ben',[-4250,-8760],21.2,'clear',[-4080,14,-8560],[-4104,22,-8606],[-4323,46,-8690],[-4323,50,-8690],4.2,40);
await go('m4',async()=>{const s=await TR.race('ta-m4','bmwm3',{hour:21.3,w:'rain',t0:30});const M=s.me.v;const a=TR.ahead(s.me,120,9,6);await R('m4b',3,{cam:TR.still([a[0],a[1],a[2]],t=>[M.x,M.y+.6,M.z],30)});await R('m4a',1.8,{cam:TR.on(M,[-7,-1.5,2.2],[9,0,.6],48)});g.racing.end('done')});
await go('jet',async()=>{TR.free();await TR.go(-4180,-8700);await TR.wx(19.7,'clear');const f=g.flight;let q=0;while(!f.objOf('jet')&&q++<200)await PF.wait(100);const h=-1.9,v=95,c=Math.cos(h),s=Math.sin(h);f.board('jet',{x:-3950,y:95,z:-8150,h,air:new g.T3.Vector3(c*v,0,s*v)});const rel=(a,b,u)=>{const p=f.st.p;return[p.x+c*a-s*b,p.y+u,p.z+s*a+c*b]};const ea=()=>{f.gearAuto=false;f.gearWant=0;f.ctl.throttle=1;f.ctl.ab=true};for(let i=0;i<30;i++){ea();MY(1/60,false)}await R('jet1',2,{each:ea,cam:t=>({e:rel(15-t*5,8-t*2,2.4),a:rel(-3,0,-.6),fov:46})});f.end?.()});

return out.concat(AR.err.slice(0,4))
