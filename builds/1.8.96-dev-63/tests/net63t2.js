// net63t2.js: phrases, emotes, my gun and car as the others see them, friend requests, the window (bots Zed and Mia)
const g=GC,N=g.net63,B=g.brothers,m=B.me,R=[];const ok=(n,v,x)=>R.push((v?'ok   ':'FAIL ')+n+(x!==undefined?' · '+(typeof x==='string'?x:JSON.stringify(x)):''));
m.vehicle=null;m.x=-2148;m.z=-15512;m.y=34.23;await W8(300);N.ui.sayQ(0);N.ui.emote(0);await W8(500);ok('dance on',g.people.rigs.heroSlot?.clip==='dance_04',g.people.rigs.heroSlot?.clip);window._cl=[N.ui.emo?.clip];
return R.join('\n')
