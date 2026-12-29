const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const js=execFileSync('python3',[__dirname+'/fixture.py',process.argv[2]],{encoding:'utf8'});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:800,height:360}});
 await page.route('http://localhost/**',route=>route.fulfill({contentType:'text/html',body:'<body></body>'}));
 await page.goto('http://localhost/');
 await page.addScriptTag({content:js});
 console.log(await page.evaluate(()=>{
   const assert=(v,label)=>{if(!v)throw Error(label)};
   const sim=P.waterRace79,T=CountyTour80;
   const cities=['London','Liverpool','Manchester','Bristol'].map((city,x)=>({city,id:'pier-'+city,x,z:30}));
   assert(T.calendar(cities).length===12,'city discovery');
   assert(T.calendar([]).length===12,'default grid');
   const state=()=>JSON.parse(localStorage.getItem('county.water.tour.80'));
   P.brothers={me:{cash:100},vel:{},cam:{}};
   P.boat={leave(){this.cur=null},boats:[],depth:()=>10,drive:(b,dt,{steer,gas})=>assert(Number.isFinite(steer+gas),'AI control')};
   P.tiles={};window.k3=(v,a,b)=>Math.max(a,Math.min(b,v));
   const click=q=>document.querySelector('#countyTour80 '+q).click();
   const open=()=>launch(P,'wr_tour80');
   open();click('[data-go]');assert(!sim.active,'insufficient funds');
   P.brothers.me.cash=5000;
   click('[data-go]');sim.stop(false);assert(!state().pending&&P.brothers.me.cash===5000,'cancel loading');
   const grid=()=>{
     clearInterval(sim._loadTimer);
     sim.racers=Array.from({length:6},(_,idx)=>({idx,player:idx===0,boat:{x:idx?200:100,z:0,h:0,vx:10,vz:0},pos:6-idx,gate:1,lap:sim.course.laps,passed:0,skill:.95,laneOff:idx}));
     sim.gates=[0,100].map(x=>({x,z:0,h:0,phase:0,y:0,grp:{position:{}},chev:{visible:false}}));
     sim.state='countdown';sim.cd=0;
     sim.racers.forEach(r=>r.boat.home={x:r.boat.x,z:0,h:0});
     sim.update(.016);
   };
   open();click('[data-go]');grid();assert(P.brothers.me.cash===4800,'fee');
   sim.update(.016);
   assert(state().results[0].order[0]===0&&P.brothers.me.cash===6300,'finish and prize');
   sim.finishPlayer();assert(P.brothers.me.cash===6300,'once');
   sim.stop(false);open();click('[data-bet]');assert(!sim.active,'confirm first');
   click('[data-bet]');grid();sim.stop(false);
   assert(!state().garage.jetski.length&&state().results[1].dnf,'forfeit');
   for(let i=2;i<12;i++){
     open();click('[data-go]');grid();sim.racers[0].finTime=50;sim.finishPlayer();sim.stop(false);
   }
   assert(state().cups===1&&state().garage.jetski.length===1,'cup and loan recovery');
   open();click('[data-new]');assert(state().year===2&&state().results.length===0,'rollover');
   click('[data-bet]');click('[data-bet]');grid();sim.racers[0].finTime=30;sim.finishPlayer();sim.stop(false);
   assert(state().garage.jetski.length===2,'won title');
   launch(P,'wr_thames_ski');grid();sim.stop(false);
   assert(state().results.length===1,'quick play isolated');
   return 'PASS Chromium tour, AI controls, awards, DNF, pink slips, loan, rollover, Quick Play';
 }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
