export const GAMES = {
  prism:'Prism Vale', corsair:'Corsair Gold', lunar:'Lunar Vault', orchard:'Orchard Sevens',
  draw:'Crown Draw', roulette:'European Roulette', blackjack:'Blackjack', poker:'Three Card Poker', baccarat:'Baccarat'
};
const reels = {
  prism:['Amber','Jade','Opal','Ruby','Rainbow'], corsair:['Anchor','Compass','Sail','Map','Chest'],
  lunar:['Moon','Orbit','Comet','Nova','Vault'], orchard:['Cherry','Plum','Lemon','Bell','Seven']
};
export const RED = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
export const STAKE = 10;
export const STAKES = [5, 10, 25, 50, 100];
const rank = card => card%13+2;
export const label = c => ('23456789TJQKA'[c%13].replace('T','10'))+'♣♦♥♠'[Math.floor(c/13)];
function deck(random) {
  const cards=Array.from({length:52},(_,i)=>i);
  for(let i=51;i>0;i--){const j=Math.floor(random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
  return cards;
}
export function total(cards) {
  let sum=0, aces=0;
  for(const c of cards){const r=rank(c);sum+=Math.min(r,10);if(r===14){sum++;aces++;}}
  while(sum>21 && aces>0){sum-=10;aces--;}return sum;
}
function hand(cards) {
  const r=cards.map(rank).sort((a,b)=>b-a), flush=cards.every(c=>Math.floor(c/13)===Math.floor(cards[0]/13));
  const low=r[0]===14 && r.slice(1).every((v,i)=>v===cards.length-i);
  const straight=r.every((v,i)=>v===r[0]-i)||low;
  const groups=[...new Set(r)].map(v=>[r.filter(n=>n===v).length,v]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const [count,high]=groups[0], three=cards.length===3;
  const cat=straight&&flush?8:count===4?7:count===3&&groups[1]?.[0]===2?6:
    straight&&three?5:flush?4:straight?3:count===3?(three?7:2.5):count===2&&groups[1]?.[0]===2?2:count===2?1:0;
  const order=straight?[low?cards.length:r[0]]:groups.map(g=>g[1]);
  return {cat,high,score:cat*16**5+order.reduce((sum,v,i)=>sum+v*16**(4-i),0)};
}
const bacValue=c=>rank(c)===14?1:Math.min(rank(c),10)%10;
const bac=cards=>cards.reduce((s,c)=>s+bacValue(c),0)%10;
// All balances are session-only play chips. Resolve each round exactly once.
export class CasinoSession {
  constructor(random=Math.random){this.random=random;this.credits=500;this.round=null;}
  start(kind,bet,stake=STAKE){
    if(!Number.isInteger(stake) || stake<1) return null;
    const STAKE=stake;
    if(this.round || !Object.hasOwn(GAMES,kind) || this.credits<STAKE) return null;
    if(kind==='roulette' && !['Red','Black','Odd','Even'].includes(bet) && !(Number.isInteger(bet)&&bet>=0&&bet<=36)) return null;
    if(kind==='baccarat' && !['Player','Banker','Tie'].includes(bet))return null;
    this.credits-=STAKE;
    const cards=deck(this.random),r=this.round={kind,bet,cards,player:[],dealer:[],stake:STAKE,ante:STAKE,held:[]};
    if(reels[kind]){
      const symbols=reels[kind], picks=Array.from({length:3},()=>symbols[Math.floor(this.random()*symbols.length)]);
      // Each cabinet has its own feature and pays once for its final reels.
      let feature='';
      if(kind==='lunar' && picks[0]===picks[1] && picks[2]!==picks[0]){
        picks[2]=symbols[Math.floor(this.random()*symbols.length)]; feature='Orbit re-spin';
      }
      const triple=picks.every(v=>v===picks[0]);
      let mult=triple?(picks[0]===symbols[4]?25:10):picks[0]===picks[1]?2:0;
      if(kind==='corsair' && !triple && picks.includes('Compass') && new Set(picks.filter(v=>v!=='Compass')).size===1){
        mult=5;feature='Wild compass';
      }
      if(kind==='prism' && new Set(picks).size===3 && picks.includes('Rainbow')){mult=1;feature='Rainbow scatter';}
      if(kind==='orchard' && !mult && picks[0]==='Cherry'){mult=1;feature='Cherry return';}
      const result=this.finish(mult*STAKE,picks.join('   ·   '));result.feature=feature;return result;
    }
    if(kind==='roulette'){
      const n=Math.floor(this.random()*37),red=RED.includes(n);
      const won=typeof bet==='number'?bet===n:n!==0&&({Red:red,Black:!red,Odd:n%2===1,Even:n%2===0}[bet]);
      return this.finish(won?STAKE*(typeof bet==='number'?36:2):0,n+'  '+(n===0?'Green':red?'Red':'Black'));
    }
    if(kind==='draw'){r.player=cards.splice(-5);return r;}
    if(kind==='poker'){r.player=cards.splice(-3);r.dealer=cards.splice(-3);return r;}
    r.player=cards.splice(-2);r.dealer=cards.splice(-2);
    if(kind==='blackjack'){
      const player=total(r.player),dealer=total(r.dealer);
      if(player===21||dealer===21)return this.finish(player===dealer?STAKE:player===21?2.5*STAKE:0,player===dealer?'Both blackjack':player===21?'Blackjack':'Dealer blackjack');
      return r;
    }
    let a=bac(r.player),b=bac(r.dealer);
    if(a<8&&b<8){
      let third=null;
      if(a<=5){const c=cards.pop();r.player.push(c);third=bacValue(c);}
      const bankDraw=third===null?b<=5:b<=2||(b===3&&third!==8)||(b===4&&third>=2&&third<=7)||(b===5&&third>=4&&third<=7)||(b===6&&third>=6&&third<=7);
      if(bankDraw)r.dealer.push(cards.pop());
    }
    a=bac(r.player);b=bac(r.dealer);const winner=a===b?'Tie':a>b?'Player':'Banker';
    return this.finish(winner===bet?STAKE*(bet==='Tie'?9:bet==='Banker'?1.95:2):winner==='Tie'?STAKE:0,winner+' · '+a+' / '+b);
  }
  finish(payout,message){const r=this.round;this.credits+=payout;this.round=null;return {...r,cards:undefined,done:true,payout,message};}
  action(action){
    const r=this.round;if(!r)return null;
    const STAKE=r.ante||r.stake;
    if(r.kind==='blackjack'){
      if(action==='Hit'){r.player.push(r.cards.pop());if(total(r.player)>21)return this.finish(0,'Bust');return r;}
      if(action!=='Stand')return r;
      while(total(r.dealer)<17)r.dealer.push(r.cards.pop());
      const a=total(r.player),b=total(r.dealer);
      return this.finish(b>21||a>b?2*STAKE:a===b?STAKE:0,'Player '+a+' · Dealer '+b);
    }
    if(r.kind==='poker'){
      if(action==='Fold')return this.finish(0,'Folded');
      if(action!=='Play'||this.credits<STAKE)return r;
      this.credits-=STAKE;r.stake+=STAKE;
      const a=hand(r.player),b=hand(r.dealer),qualifies=b.cat>0||b.high>=12;
      const result=!qualifies?'Dealer does not qualify':a.score>b.score?'Player wins':a.score===b.score?'Push':'Dealer wins';
      return this.finish(!qualifies?3*STAKE:a.score>b.score?4*STAKE:a.score===b.score?2*STAKE:0,result);
    }
    if(r.kind==='draw'){
      if(Number.isInteger(action)&&action>=0&&action<5){r.held=r.held.includes(action)?r.held.filter(i=>i!==action):[...r.held,action];return r;}
      if(action!=='Draw')return r;
      r.player=r.player.map((c,i)=>r.held.includes(i)?c:r.cards.pop());
      const h=hand(r.player),royal=h.cat===8&&Math.min(...r.player.map(rank))===10;
      const mult=royal?250:({8:50,7:25,6:9,4:6,3:4,2.5:3,2:2,1:h.high>=11?1:0}[h.cat]||0);
      return this.finish(mult*STAKE,mult?'Winning hand':'No paying hand');
    }
    return r;
  }
}

