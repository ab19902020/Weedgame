// LAST MAN STANDING: the owner's own game (github: LastManStanding), its rules, bots, mounts, boss and characters as they are there.
// New here: the arena and its crowd, matches over several rounds, up to four people on one sofa, controllers.
let G=null;const TILE_SIZE=48;
const shade=(hex,f)=>{let h=hex.replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');const n=parseInt(h,16);return`rgb(${(n>>16&255)*f|0},${(n>>8&255)*f|0},${(n&255)*f|0})`};
const Sfx={
 get S(){return!G||G.mute?null:G.os.snd},
 playTone(f,t,d,v,s){Sfx.S?.tone(f,t,d,v*1.1,s||0)},playUI(){Sfx.S?.ui('ok')},playDrop(){const S=Sfx.S;if(S){S.tone(170,'triangle',.14,.16,55);S.noise(.05,.06,'bandpass',900,300,1)}},
 playBossWarn(){Sfx.S?.tone(100,'sawtooth',.55,.2,320,0,{wet:.3})},playRoar(){const S=Sfx.S;if(S){S.tone(120,'sawtooth',.45,.16,55,0,{wet:.3});S.noise(.4,.12,'bandpass',420,160,1.2)}},
 playNeigh(){const S=Sfx.S;if(S)for(let i=0;i<5;i++)S.tone(620-i*45,'triangle',.08,.09,520-i*50,i*.06)},playSplash(){const S=Sfx.S;if(S){S.noise(.45,.3,'lowpass',900,250);S.noise(.3,.12,'highpass',2500,900,.7,.05)}},
 updateFuseSound(n){const S=Sfx.S;if(!S||!S.ok){return}if(n>0&&!G.fuse)G.fuse=S.loop('noise',{type:'bandpass',f:7600,q:2});if(G.fuse)G.fuse.set(n>0?Math.min(.05,.014+n*.006):0)},
 playExplosion(dirty,mega,r=1){const S=Sfx.S;if(!S)return;const v=Math.min(1.5,1+r*.05);if(mega){S.tone(85,'sine',1.2,.6*v,18);S.noise(.9,.4*v,'lowpass',1800,90,.7,0,{wet:.35})}else if(dirty){S.tone(190,'square',.6,.15*v,28);S.noise(.8,.32*v,'bandpass',700,120,1.4,0,{wet:.4});S.tone(70,'sine',.7,.4,20)}else{S.noise(.42,.34*v,'lowpass',3200,160,.7,0,{wet:.22});S.tone(120,'sine',.3,.34*v,32)}},
 playPowerup(id){const S=Sfx.S;if(!S)return;const hi=id>=16||id===6||id===9;[0,4,7,hi?12:0].forEach((n,i)=>n||!i?S.tone(660*Math.pow(2,n/12),'square',.09,.05,0,i*.055):0);S.tone(1320,'sine',.2,.05,0,.16)},
 playDeath(){const S=Sfx.S;if(S){S.tone(420,'sawtooth',.75,.16,45);S.tone(300,'square',.4,.06,60,.08)}},playShieldBreak(){const S=Sfx.S;if(S){S.tone(900,'square',.18,.09,220);S.noise(.25,.16,'highpass',3500,1500)}}};
