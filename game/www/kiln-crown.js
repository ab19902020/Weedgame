var Xa=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],Rr=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36],Rp=["Red","Black","Odd","Even","Low","High","D1","D2","D3","C1","C2","C3"];function vl(s){return Rp.includes(s)||Number.isInteger(s)&&s>=0&&s<=36}function zu(s,e){return typeof s=="number"?e===s?36:0:e?s[0]==="D"?+s[1]===Math.ceil(e/12)?3:0:s[0]==="C"?+s[1]===(e-1)%3+1?3:0:{Red:Rr.includes(e),Black:!Rr.includes(e),Even:e%2===0,Odd:e%2===1,Low:e<=18,High:e>=19}[s]?2:0:0}function $i(s){if(!Array.isArray(s)||!s.length||s.length>512)return 0;let e=0;for(let t of s){if(!t||!vl(t.spot)||!Number.isSafeInteger(t.amount)||t.amount<=0)return 0;e+=t.amount}return Number.isSafeInteger(e*36)?e:0}var nl={prism:"Prism Vale",corsair:"Corsair Gold",lunar:"Lunar Vault",orchard:"Orchard Sevens",draw:"Crown Draw",roulette:"European Roulette",blackjack:"Blackjack",poker:"Three Card Poker",baccarat:"Baccarat"},ip={prism:["Amber","Jade","Opal","Ruby","Rainbow"],corsair:["Anchor","Compass","Sail","Map","Chest"],lunar:["Moon","Orbit","Comet","Nova","Vault"],orchard:["Cherry","Plum","Lemon","Bell","Seven"]},il=Rr,gu=10,Tr=[5,10,25,50,100],Oa=s=>s%13+2,sp=s=>"23456789TJQKA"[s%13].replace("T","10")+"\u2663\u2666\u2665\u2660"[Math.floor(s/13)];function V_(s){let e=Array.from({length:52},(t,n)=>n);for(let t=51;t>0;t--){let n=Math.floor(s()*(t+1));[e[t],e[n]]=[e[n],e[t]]}return e}function Si(s){let e=0,t=0;for(let n of s){let i=Oa(n);e+=Math.min(i,10),i===14&&(e++,t++)}for(;e>21&&t>0;)e-=10,t--;return e}function mu(s){let e=s.map(Oa).sort((u,d)=>d-u),t=s.every(u=>Math.floor(u/13)===Math.floor(s[0]/13)),n=e[0]===14&&e.slice(1).every((u,d)=>u===s.length-d),i=e.every((u,d)=>u===e[0]-d)||n,r=[...new Set(e)].map(u=>[e.filter(d=>d===u).length,u]).sort((u,d)=>d[0]-u[0]||d[1]-u[1]),[a,o]=r[0],c=s.length===3,l=i&&t?8:a===4?7:a===3&&r[1]?.[0]===2?6:i&&c?5:t?4:i?3:a===3?c?7:2.5:a===2&&r[1]?.[0]===2?2:a===2?1:0,h=i?[n?s.length:e[0]]:r.map(u=>u[1]);return{cat:l,high:o,score:l*16**5+h.reduce((u,d,f)=>u+d*16**(4-f),0)}}var rp=s=>Oa(s)===14?1:Math.min(Oa(s),10)%10,el=s=>s.reduce((e,t)=>e+rp(t),0)%10,tl=class{constructor(e=Math.random){this.random=e,this.credits=500,this.round=null}start(e,t,n=gu){let i=e==="roulette"&&Array.isArray(t);if(i&&(n=$i(t)),!Number.isInteger(n)||n<1)return null;let r=n;if(this.round||!Object.hasOwn(nl,e)||this.credits<r||e==="roulette"&&!i&&!vl(t)||e==="baccarat"&&!["Player","Banker","Tie"].includes(t))return null;this.credits-=r;let a=V_(this.random),o=this.round={kind:e,bet:t,cards:a,player:[],dealer:[],stake:r,ante:r,held:[]};if(ip[e]){let u=ip[e],d=Array.from({length:3},()=>u[Math.floor(this.random()*u.length)]),f="";e==="lunar"&&d[0]===d[1]&&d[2]!==d[0]&&(d[2]=u[Math.floor(this.random()*u.length)],f="Orbit re-spin");let g=d.every(p=>p===d[0]),y=g?d[0]===u[4]?25:10:d[0]===d[1]?2:0;e==="corsair"&&!g&&d.includes("Compass")&&new Set(d.filter(p=>p!=="Compass")).size===1&&(y=5,f="Wild compass"),e==="prism"&&new Set(d).size===3&&d.includes("Rainbow")&&(y=1,f="Rainbow scatter"),e==="orchard"&&!y&&d[0]==="Cherry"&&(y=1,f="Cherry return");let m=this.finish(y*r,d.join("   \xB7   "));return m.feature=f,m}if(e==="roulette"){let u=Math.floor(this.random()*37),d=il.includes(u),g=(i?t:[{spot:t,amount:n}]).reduce((y,m)=>y+m.amount*zu(m.spot,u),0);return{...this.finish(g,u+"  "+(u===0?"Green":d?"Red":"Black")),number:u}}if(e==="draw")return o.player=a.splice(-5),o;if(e==="poker")return o.player=a.splice(-3),o.dealer=a.splice(-3),o;if(o.player=a.splice(-2),o.dealer=a.splice(-2),e==="blackjack"){let u=Si(o.player),d=Si(o.dealer);return u===21||d===21?this.finish(u===d?r:u===21?2.5*r:0,u===d?"Both blackjack":u===21?"Blackjack":"Dealer blackjack"):o}let c=el(o.player),l=el(o.dealer);if(c<8&&l<8){let u=null;if(c<=5){let f=a.pop();o.player.push(f),u=rp(f)}(u===null?l<=5:l<=2||l===3&&u!==8||l===4&&u>=2&&u<=7||l===5&&u>=4&&u<=7||l===6&&u>=6&&u<=7)&&o.dealer.push(a.pop())}c=el(o.player),l=el(o.dealer);let h=c===l?"Tie":c>l?"Player":"Banker";return this.finish(h===t?r*(t==="Tie"?9:t==="Banker"?1.95:2):h==="Tie"?r:0,h+" \xB7 "+c+" / "+l)}finish(e,t){let n=this.round;return this.credits+=e,this.round=null,{...n,cards:void 0,done:!0,payout:e,message:t}}action(e){let t=this.round;if(!t)return null;let n=t.ante||t.stake;if(t.kind==="blackjack"){if(e==="Double"){if(t.player.length!==2||this.credits<t.stake)return t;if(this.credits-=t.stake,t.stake*=2,t.player.push(t.cards.pop()),Si(t.player)>21)return this.finish(0,"Bust");e="Stand"}if(e==="Hit")return t.player.push(t.cards.pop()),Si(t.player)>21?this.finish(0,"Bust"):t;if(e!=="Stand")return t;for(;Si(t.dealer)<17;)t.dealer.push(t.cards.pop());let i=Si(t.player),r=Si(t.dealer);return this.finish(r>21||i>r?2*t.stake:i===r?t.stake:0,"Player "+i+" \xB7 Dealer "+r)}if(t.kind==="poker"){if(e==="Fold")return this.finish(0,"Folded");if(e!=="Play"||this.credits<n)return t;this.credits-=n,t.stake+=n;let i=mu(t.player),r=mu(t.dealer),a=r.cat>0||r.high>=12,o=a?i.score>r.score?"Player wins":i.score===r.score?"Push":"Dealer wins":"Dealer does not qualify";return this.finish(a?i.score>r.score?4*n:i.score===r.score?2*n:0:3*n,o)}if(t.kind==="draw"){if(Number.isInteger(e)&&e>=0&&e<5)return t.held=t.held.includes(e)?t.held.filter(o=>o!==e):[...t.held,e],t;if(e!=="Draw")return t;t.player=t.player.map((o,c)=>t.held.includes(c)?o:t.cards.pop());let i=mu(t.player),a=i.cat===8&&Math.min(...t.player.map(Oa))===10?250:{8:50,7:25,6:9,4:6,3:4,2.5:3,2:2,1:i.high>=11?1:0}[i.cat]||0;return this.finish(a*n,a?"Winning hand":"No paying hand")}return t}};const main=document.querySelector("main"),bank=new tl,steps=[2,5,10,20,50,100],paints=['#00866c','#cc2438','#254db2','#76258d','#b45a18','#222238']
Object.assign(nl,{festival:'Crown Carnival',wheel:'The Gilded Wheel',dice:'Seven & Out'})
const themes={festival:'#922591',prism:'#3158b2',orchard:'#9f223c',corsair:'#155983',lunar:'#54209c',wheel:'#952849',dice:'#125862'}
const tokens={orchard:['🍒','🍋','🍇','🔔','7'],lunar:['☾','✦','☄','♄','☀'],prism:['◆','♠','♥','♣','♦'],corsair:['⚓','✦','☠','⚔','♛'],festival:['J','Q','K','A','♛']}
const prizes=[0,2,0,1,0,3,0,1,0,2,0,1,0,5,0,1], lines=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]]
let kind,stake=10,round,bets=[],last=[],history=[],side,busy=false,mode='',message='',active=false,grid,wins=[],dice,angle=0,ball=0,ctx,muted=localStorage.kcSilent==='1',padTimer,prev=[],aim='',pending=0
const money=x=>'£'+x.toLocaleString('en-GB',{maximumFractionDigits:2}),sum=()=>$i(bets),q=s=>main.querySelector(s)
const btn=(id,name,css='',off=false)=>'<button data-a="'+id+'" class="'+css+'" '+(off?'disabled':'')+'>'+name+'</button>'
function tone(hz,d=.1,delay=0,type='sine',gain=.07,end=hz){
 if(!ctx||muted||ctx.state!=='running')return
 const t=ctx.currentTime+delay,g=ctx.createGain(),o=ctx.createOscillator()
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d+.01)
}
function rustle(sec,when=0,hz=2200){
 if(!ctx||muted||ctx.state!=='running')return
 const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*sec),ctx.sampleRate),a=b.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*.24*Math.sin(Math.PI*i/a.length)**2
 const f=ctx.createBiquadFilter(),o=ctx.createBufferSource();o.buffer=b;f.type='bandpass';f.frequency.value=hz;o.connect(f).connect(ctx.destination);o.start(ctx.currentTime+when)
}
function chip(){tone(1370,.065);tone(2460,.065,.022,'sine',.04)}
function roll(t,count){for(let i=0;i<count;i++)tone(830-i*7,.043,t*(1-Math.sqrt(1-i/count)),'triangle',.058,310);tone(176,.23,t-.07,'triangle',.17,73)}
function paid(){if(round?.payout>round?.stake)[523,659,784,1046].forEach((v,i)=>tone(v,.45,.095*i,'sine',.095));else tone(295,.19,0,'triangle',.06,190)}
function wheel(){
 const c=q('canvas'),g=c.getContext('2d'),r=kind==='roulette',list=r?Xa:prizes,n=list.length,step=2*Math.PI/n
 g.translate(450,450);g.fillStyle='#421a12';g.beginPath();g.arc(0,0,450,0,7);g.fill()
 for(let i=0;i<n;i++){
  g.save();g.rotate(i*step);g.beginPath();g.moveTo(0,0);g.arc(0,0,425,-Math.PI/2-step/2,-Math.PI/2+step/2);g.closePath()
  g.fillStyle=r?(i===0?'#00885a':i%2?'#c02a37':'#161322'):['#3a193e','#c6395e','#211936','#197c76'][i%4];g.fill();g.lineWidth=3;g.strokeStyle='#efc574';g.stroke()
  g.textAlign='center';g.font='900 '+(r?43:51)+'px Georgia';g.fillStyle='#fff8db';g.fillText(list[i]+(r?'':'×'),0,-363)
  g.fillStyle='#ffeda7';g.beginPath();g.arc(0,-437,5,0,7);g.fill();g.restore()
 }
 for(let [radius,colors] of [[r?290:168,['#f6bf5e','#4c1416','#9f4d2a','#320e11']],[83,['#fff5b3','#9f5e15','#ffd88a','#744110']]]){
 let fill=g.createRadialGradient(-16,-17,3,0,0,radius);colors.forEach((v,i)=>fill.addColorStop(i/3,v));g.fillStyle=fill;g.beginPath();g.arc(0,0,radius,0,7);g.fill();g.strokeStyle='#ffde84';g.lineWidth=6;g.stroke()}
 g.textAlign='center';g.fillStyle='#47231a';g.font='bold 82px Georgia';g.fillText('♛',0,26)
 c.style.transform='rotate('+angle+'deg)';if(r)q('.ball').style.transform='rotate('+ball+'deg)'
}
function roulette(){
 let cells=''
 function spot(v,name,col,row,w=1,h=1){
  let a=bets.filter(t=>t.spot===v).reduce((s,b)=>s+b.amount,0)
  cells+='<button aria-label="'+name+' '+money(a)+'" data-a="bet'+v+'" style="grid-area:'+row+' / '+col+' / span '+h+' / span '+w+'" class="'+(Rr.includes(v)||v==='Red'?'red':v>0||v==='Black'?'black':'')+(history[0]===v?' land':'')+'">'+name+(a?'<i class="mark">'+a+'</i>':'')+'</button>'
 }
 spot(0,'0',1,1,1,3)
 for(let i=1;i<=36;i++)spot(i,i,2+Math.floor((i-1)/3),3-(i-1)%3)
 for(let i=1;i<=3;i++){spot('C'+i,'2∶1',14,4-i);spot('D'+i,((i-1)*12+1)+' – '+i*12,2+(i-1)*4,4,4)}
 ;['Low','Even','Red','Black','Odd','High'].forEach((k,i)=>spot(k,['1–18','Even','Red','Black','Odd','19–36'][i],2+i*2,5,2))
 return '<div style="text-align:center"><div class="mat">'+cells+'</div><div class="history">'+(history.length?'RECENT　'+history.join('　'):'Single zero　 ·　 Straight 35 to 1')+'</div></div>'
}
function card(c,hidden,hold,i){
 let txt=sp(c),suit=txt.slice(-1),held=round?.held?.includes(i)&&hold
 let html=hidden?'♛':txt.slice(0,-1)+'<i>'+suit+'</i>'
 let cls='card '+(hidden?'back':'♦♥'.includes(suit)?'red':'')+(held?' held':'')
 return hold?btn('hold'+i,html,cls):'<div class="'+cls+'">'+html+'</div>'
}
function hand(dealer){
 const a=(dealer?round?.dealer:round?.player)||[],hide=dealer&&bank.round,draw=kind==='draw'
 let label=dealer?(kind==='baccarat'?'Banker':'Dealer'):(kind==='baccarat'?'Player':'You')
 let score=a.length?(kind==='blackjack'?' · '+Si(hide?a.slice(0,1):a):kind==='baccarat'?' · '+el(a):''):''
 return '<div class="hand"><b>'+label+score+'</b>'+(a.length?a:Array(draw?5:kind==='poker'?3:2).fill(0)).map((c,i)=>card(c,!a.length||hide&&(kind==='poker'||i>0),draw&&bank.round,i)).join('')+'</div>'
}
function jewel(i){
 let col=['#f43f79','#2cd488','#32a6ff','#fc8531','#f8c637'][i],t=tokens[kind][i]
 return '<div class="symbol"><svg viewBox="0 0 140 100"><defs><radialGradient id="gl'+i+'" cx=".32" cy=".17" r=".94"><stop stop-color="#fff"/><stop offset=".32" stop-color="'+col+'"/><stop offset=".78" stop-color="'+col+'"/><stop offset="1" stop-color="#4a112b"/></radialGradient></defs><path d="M70 4 Q112 4 119 42 Q123 80 75 92 L79 98 H61 L65 92 Q18 83 21 42 Q28 4 70 4" fill="url(#gl'+i+')" stroke="#ffe5a3" stroke-width="3"/><path d="M33 34 Q37 19 57 15" fill="none" stroke="#fff9" stroke-width="5" stroke-linecap="round"/><text x="70" y="69" text-anchor="middle" font-family="Georgia,serif" font-size="61" font-weight="900" stroke="#68260d" stroke-width="3" paint-order="stroke" fill="#fff4c8">'+t+'</text></svg></div>'
}
function reels(){
 return '<div class="frame"><div class="lamps"></div><div class="reels">'+grid.map(a=>'<div class="reel"><div class="strip">'+a.map(jewel).join('')+'</div></div>').join('')+wins.map(j=>'<svg class="line" viewBox="0 0 300 300" preserveAspectRatio="none"><polyline points="'+lines[j].map((y,x)=>(x*145+5)+','+(y*100+50)).join(' ')+'" stroke="#ffed87" fill="none" stroke-width="4"/></svg>').join('')+'</div><div class="lamps"></div></div>'
}
const tips={blackjack:'Blackjack pays 3 to 2. Dealer stands on all 17s. Hit for another card, stand to finish or double on your first two cards for one final draw.',roulette:'Pick a chip and tap as many numbers or groups as you like. Tap again to add chips. Single numbers return 36×, dozens and columns 3×, outside bets 2×. Zero only pays on zero.',festival:'One stake covers all five lines. Match three across any row or either diagonal. Each line returns J 2×, Q 3×, K 4×, A 5× or crown 9×. Winning lines add together.',dice:'Two dice. Choose under seven or over seven for a 2× total return, or exactly seven for 5×.',wheel:'Each of the 16 sectors is equally likely. Your stake is multiplied by the number under the pointer.',poker:'Play matches your ante. Fold gives it up. Dealer needs queen high or better to qualify. Beat a qualifying dealer to win both bets.',draw:'Select cards to hold before drawing. A pair of jacks or better returns your stake. Two pair pays 2×, trips 3×, straight 4×, flush 6×, full house 9×, quads 25×, straight flush 50× and royal flush 250×.',baccarat:'Bet on the hand nearest nine. Player returns 2× and Banker 1.95×. A tie returns 9× on Tie and refunds other bets.'}
function guide(){return tips[kind]||'Centre line only. Three matching symbols return 10× or 25× for the top symbol. A matching pair on the left returns 2×. '+({prism:'Three different symbols including the diamond return the stake.',orchard:'A cherry on the left returns at least your stake.',lunar:'A left pair gets a second chance on the final reel.',corsair:'The star is wild for a 5× return with matching symbols.'})[kind]}
function render(){
 const r=kind==='roulette',slot=tokens[kind],w=kind==='wheel',d=kind==='dice',bj=kind==='blackjack',open=!!bank.round
 let cost=r?sum():stake,free=bank.credits-(r?cost:0)
 main.style.setProperty('--wash',themes[kind]||'#116046')
 let head='<header><strong>♛ KILN & CROWN</strong><b>'+money(free)+'</b>'+btn('menu',mode==='menu'?'Back':'Games','',busy||open)+btn('info','Rules','',busy)+btn('sound',muted?'Muted':'Sound')+btn('exit','Leave','',busy)+'</header>'
 let title='<h1>'+nl[kind]+'</h1>'
 let desc=message||({roulette:'Choose a chip and place bets',blackjack:'Blackjack pays 3 to 2　 ·　 Dealer stands on 17',draw:'Hold your cards after the deal',poker:'Ante up　 ·　 Dealer qualifies with a queen',baccarat:'Closest to nine wins',wheel:'16 sectors　 ·　 Up to 5×',festival:'5 lines　 ◆　 3 rows + 2 diagonals',dice:'Choose your prediction'})[kind]||'Centre line　 ◆　 Triple '+tokens[kind][4]+' pays 25×'
 if(mode){
 let html=mode==='menu'?'<div class="menu">'+Object.keys(nl).map((k,i)=>btn('pick'+k,'<b>'+['◆','⚓','☾','7','♠','◉','21','♣','♦','♛','✧','⚄'][i]+'</b>'+nl[k],k===kind?'sel':'').replace('<button','<button style="--h:'+(themes[k]||'#13503d')+'"')).join('')+'</div>':'<article>'+(mode==='info'?guide()+'<br><br>Use arrows or D-pad to move, Enter or ✕ to select, L1 / R1 to change chips and ○ to go back.':'Leave this hand and lose your current stake?')+'</article>'
 main.innerHTML=head+'<h1>'+(mode==='menu'?'Gaming floor':nl[kind])+'</h1><div class="stage">'+html+'</div><div class="actions">'+btn('back','Back','go')+(mode==='quit'?btn('quit','Forfeit hand'):'')+'</div>';return
 }
 let content=r||w?'<div class="wheel"><canvas width="900" height="900"></canvas><div class="'+(r?'ball':'pin')+'"></div></div>'+(r?roulette():''):slot?'<div class="cabinet">'+reels()+'<div class="pay"><small>Triple pays</small>'+slot.map((v,i)=>'<div><b>'+v+v+v+'</b>'+ (kind==='festival'?[2,3,4,5,9][i]:i===4?25:10)+'×</div>').reverse().join('')+'</div></div>':d?'<div class="felt"><div class="dice">'+dice.map(n=>'<span>'+String.fromCodePoint(9855+n)+'</span>').join('')+'</div></div>':'<div class="felt">'+(kind==='draw'?'':hand(true))+'<div class="label">◆　 KILN & CROWN　 ◆</div>'+hand(false)+'</div>'
 let options=d?['Under 7','Seven','Over 7']:kind==='baccarat'?['Player','Banker','Tie']:[]
 let chips=open?'':steps.map((n,i)=>btn('cash'+n,n,n===stake?'sel':'',busy||n>free).replace('<button','<button style="--h:'+paints[i]+'"')).join('')
 let actions=open?bj?btn('Hit','Hit','go',busy)+btn('Stand','Stand','',busy)+btn('Double','Double','',busy||round.player.length!==2||bank.credits<round.stake):kind==='poker'?btn('Play','Play '+money(round.ante),'go',busy||bank.credits<round.ante)+btn('Fold','Fold','',busy):btn('Draw','Draw','go',busy):(r?btn('undo','Undo','',!bets.length||busy)+btn('clear','Clear','',!bets.length||busy)+btn('repeat','Repeat','',busy||!last.length||$i(last)>bank.credits):'')+btn('go',(slot||w||r?'Spin':d?'Roll':'Deal')+' '+money(cost),'go',busy||!cost||cost>bank.credits)
 main.innerHTML=head+title+'<div class="stage">'+content+'</div>'+(options.length?'<div class="row">'+options.map(v=>btn('side'+v,v,v===side?'sel':'',busy)).join('')+'</div>':'')+'<div class="status" aria-live="polite">'+desc+'</div><footer><div class="rack">'+chips+'</div><div class="actions">'+actions+'</div></footer>'
 if(r||w)wheel();if(busy)main.querySelectorAll('button:not([data-a=sound])').forEach(o=>o.disabled=true)
}
function select(k){
 kind=k;mode=message='';round=null;bets=[];wins=[];grid=[[1,3,0],[2,4,1],[3,0,2]];dice=[5,2];side=k==='dice'?'Under 7':'Player'
 if(kind==='roulette'){angle=0;ball=history.length?Xa.indexOf(history[0])*360/37:0}else angle=0
 render()
}
const wait=ms=>new Promise(f=>setTimeout(f,ms)),rand=n=>Math.floor(Math.random()*n)
function settle(total,stake,message){bank.credits+=total-stake;return {payout:total,stake,message,done:true}}
async function play(id){
 let r=kind==='roulette',w=kind==='wheel',slot=tokens[kind],d=kind==='dice',cost=r?sum():stake
 if(id==='go'&&(!cost||cost>bank.credits))return
 const before=bank.credits,was=round&&{p:round.player?.length,d:round.dealer?.length},old=grid
 let target=0
 wins=[]
 if(slot){
 grid=Array.from({length:3},()=>[rand(5),rand(5),rand(5)])
 if(kind==='festival'){
 let pay=0;lines.forEach((l,i)=>{let [a,b,c]=l.map((y,x)=>grid[x][y]);if(a===b&&b===c){pay+=[2,3,4,5,9][a];wins.push(i)}})
 round=settle(pay*stake,stake,wins.length?wins.length+' winning line'+(wins.length>1?'s':''):'No matching lines')
 }else{
 round=bank.start(kind,null,stake)
 round.message.split(/\s*·\s*/).forEach((v,i)=>grid[i][1]=ip[kind].indexOf(v))
 round.message=round.feature||(round.payout?'Centre line':'No match');if(round.payout)wins=[0]
 }
 }else if(w){target=rand(16);round=settle(prizes[target]*stake,stake,prizes[target]+'× sector')}
 else if(d){dice=[1+rand(6),1+rand(6)];let n=dice[0]+dice[1],choice=n===7?'Seven':n>7?'Over 7':'Under 7';round=settle(side===choice?stake*(n===7?5:2):0,stake,'Total '+n)}
 else if(r){last=bets.slice();round=bank.start(kind,bets);target=Xa.indexOf(round.number)}
 else{round=id==='go'?bank.start(kind,side,stake):bank.action(id);if(kind==='blackjack'&&bank.round&&Si(round.player)===21)round=bank.action('Stand')}
 if(!round)return
 busy=true
 if(slot||r||w||d){
 q('.status').textContent=d?'Dice rolling…':r?'No more bets':'Spinning…'
 q('header b').textContent=money(before-cost)
 main.querySelectorAll('button').forEach(b=>b.disabled=true)
 if(slot){
 rustle(1.43,0,440);
 q('.line')?.parentElement.querySelectorAll('.line').forEach(o=>o.remove())
 main.querySelectorAll('.strip').forEach((s,i)=>{
 let n=12+3*i,ms=930+i*325
 s.innerHTML=[...grid[i],...Array.from({length:n-3},()=>rand(5)),...old[i]].map(jewel).join('')
 s.animate([{transform:'translateY(-'+n*100/3+'%)'},{transform:'translateY(1%)',offset:.94},{transform:'translateY(0)'}],{duration:ms,easing:'cubic-bezier(.24,.18,.16,1)',fill:'forwards'})
 tone(130+i*60,.2,ms/1000,'triangle',.2,75);tone(440*2**(i/3),.2,ms/1000+.04)
 })
 roll(1.53,24);await wait(1680)
 }else if(d){
 for(let i=0;i<10;i++){for(let el of main.querySelectorAll('.dice span')){el.textContent=String.fromCodePoint(9856+rand(6));el.style.transform='rotate('+rand(90)+'deg)'}tone(320+rand(400),.075,0,'triangle',.13,130);await wait(45+i*9)}
 }else{
 let arc=target*360/(r?37:16),end=r?angle-1080:angle-1440-((angle+arc)%360+360)%360
 const spin=(el,from,to,duration)=>el.animate([{transform:'rotate('+from+'deg)'},{transform:'rotate('+to+'deg)'}],{duration,easing:'cubic-bezier(.14,.48,.24,1)',fill:'forwards'})
 spin(q('canvas'),angle,end,2950)
 if(r){let stop=ball+1800+((arc-ball)%360+360)%360;spin(q('.ball'),ball,stop,2760);q('.ball').animate([{scale:1.22},{scale:1.22,offset:.49},{scale:.97,offset:.89},{scale:1}],{duration:2760});ball=arc}
 angle=end%360;rustle(2.45,0,r?880:360);if(r){rustle(.26,2.24,3100);tone(1640,.17,2.57,'triangle',.11)}roll(2.86,r?46:28);await wait(3000)
 if(r){history=[round.number,...history].slice(0,9);bets=[]}
 }
 }else{
 message='Dealing…';render();q('header b').textContent=money(bank.credits-(round.payout||0))
 if(id==='go')rustle(.21,0,1200);let cards=[...main.querySelectorAll('.card')]
 if(id==='go'&&kind!=='draw'){let mid=round.dealer.length;cards=[cards[mid],cards[0],cards[mid+1],cards[1],...cards.slice(2,mid),...cards.slice(mid+2)].filter(Boolean)}
 else if(id==='Draw')cards=cards.filter((_,i)=>!round.held.includes(i))
 else if(id!=='go'){cards=[...cards.slice(round.dealer.length+was.p),...(round.done?cards.slice(kind==='poker'?0:1,round.dealer.length):[])]}
 cards.forEach((c,i)=>{c.classList.add('deal');c.style.animationDelay=i*135+'ms';rustle(.16,i*.135);tone(165,.09,i*.135+.13,'triangle',.06,85)})
 await wait(260+cards.length*135)
 }
 bank.credits=Math.round(bank.credits*100)/100
 busy=false
 let net=round.payout-round.stake
 message=round.done?round.message+'　·　'+(net>0?'+'+money(net):net===0?'Stake returned':'−'+money(-net)):kind==='draw'?'Select cards to hold':kind==='blackjack'?'Your move　 ·　 '+Si(round.player):'Match the ante or fold'
 if(round.done)paid();if(!bank.round&&stake>bank.credits)stake=steps.filter(v=>v<=bank.credits).pop()||2
 render();focusBtn()
}
function focusBtn(id){
 const a=[...main.querySelectorAll('button:not(:disabled)')]
 const node=a.find(o=>o.dataset.a===id)||q('.go:not(:disabled)')||q('.mat button')||q('.menu button')||a[0]
 if(node&&document.body.classList.contains('pad'))node.focus()
}
function act(id){
 if(!active||busy||!id)return
 try{if(!ctx)ctx=new AudioContext();if((!muted||id==='sound')&&ctx.state==='suspended')ctx.resume()}catch{}
 if(id==='sound'){muted=!muted;localStorage.kcSilent=muted?'1':'0';if(muted)ctx?.suspend();else chip();q('[data-a=sound]').textContent=muted?'Muted':'Sound';return}
 if(id==='exit'||id==='quit'){
 if(bank.round&&id!=='quit'){mode='quit';render();focusBtn();return}
 active=false;clearInterval(padTimer);bank.round=null;main.replaceChildren();ctx?.suspend();parent.postMessage({kilnDone:bank.credits},location.origin);return
 }
 if(id==='back')mode=''
 else if(id==='info'||id==='menu'){if(bank.round&&id==='menu')return;mode=mode===id?'':id}
 else if(id.startsWith('pick')){select(id.slice(4));chip();focusBtn();return}
 else if(mode)return
 else if(id.startsWith('cash')){if(bank.round)return;let n=+id.slice(4);if(n>bank.credits-sum())return;stake=n;chip()}
 else if(id.startsWith('side')){side=id.slice(4);chip()}
 else if(id.startsWith('bet')){
 if(sum()+stake>bank.credits||bets.length>=512){q('.status').textContent='Choose a smaller chip or undo a bet';return}
 let v=id.slice(3);bets.push({spot:isNaN(+v)?v:+v,amount:stake});message='On table　'+money(sum());chip()
 }else if(id==='clear'||id==='undo'||id==='repeat'){
 if(id==='repeat'&&$i(last)>bank.credits)return
 bets=id==='clear'?[]:id==='repeat'?last.slice():bets.slice(0,-1);message=bets.length?'On table　'+money(sum()):'';chip()
 }else if(id.startsWith('hold')){round=bank.action(+id.slice(4));rustle(.09)}
 else {play(id);return}
 render();focusBtn(['menu','info','back'].includes(id)?'':id)
}
main.onclick=e=>act(e.target.closest('button')?.dataset.a)
function key(k){
 if(!active||busy)return
 document.body.classList.add('pad')
 let a=document.activeElement
 if(k==='Escape')act(mode?'back':'exit')
 else if(k==='Enter'){if(a?.matches('button'))a.click();else focusBtn()}
 else if(k===' '&&!mode)q('.go')?.click()
 else if(k==='stand'&&!mode)q('[data-a=Stand], [data-a=Fold]')?.click()
 else if(k==='+'||k==='-')act('cash'+steps[Math.min(5,Math.max(0,steps.indexOf(stake)+(k==='+'?1:-1)))])
 else if(k.startsWith('Arrow')){
 if(!a?.matches('button'))return focusBtn()
 let b=a.getBoundingClientRect(),best=Infinity,node
 for(let o of main.querySelectorAll('button:not(:disabled)')){
 let z=o.getBoundingClientRect(),dx=z.x+z.width/2-b.x-b.width/2,dy=z.y+z.height/2-b.y-b.height/2
 let along={ArrowRight:dx,ArrowLeft:-dx,ArrowUp:-dy,ArrowDown:dy}[k],cross=Math.abs(k==='ArrowUp'||k==='ArrowDown'?dx:dy)
 if(along>3&&along+cross*2<best){node=o;best=along+cross*2}
 }
 node?.focus()
 }
}
window.onkeydown=e=>{if(active&&e.key!=='Tab'){e.preventDefault();if(!e.repeat||e.key.startsWith('Arrow'))key(e.key)}}
function poll(){
 const p=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
 if(!p){prev=[];return}
 let a=p.buttons.map(o=>o.pressed);if(p.axes.length>=2){a[12]||=p.axes[1]<-.6;a[13]||=p.axes[1]>.6;a[14]||=p.axes[0]<-.6;a[15]||=p.axes[0]>.6}
 ;['Enter','Escape','stand',' ','-','+',null,' ',null,null,null,null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].forEach((k,i)=>{if(k&&prev.length&&a[i]&&!prev[i])key(k)})
 prev=a
}
window.addEventListener('message',e=>{
 const t=e.data?.kilnPlay
 if(e.source!==parent||e.origin!==location.origin||active||!t||!Object.hasOwn(nl,t.kind)||!Number.isFinite(t.cash))return
 bank.credits=Math.max(0,t.cash);stake=bank.credits>=10?10:bank.credits>=5?5:2;active=true;prev=[];select(t.kind);padTimer=setInterval(poll,45);focusBtn()
})
