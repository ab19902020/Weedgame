// who sounds like what: people speak the way their city does, and each keeps one voice
const OLDV58=new Set(["956dee2956e24cf9a2034a56149bb9ce","01a62e214c94414c8a264a624575b423","12b9cf3b5adf4071a123c19cba476437","1dbdca147eca46e992a63b8d0ebe5755","b97e849ccb5c47f099911d1d2d9ac5c2","6bc2c35614c34088b8d3f41495a6fa1d","M3","F3"]);
Object.assign(t$t,{row:1.3,drunk:2.6,watch:4.5,thief:1.5,phone:8,greet:4,chat:4.5});
function bark58(B,who,cat){const sx=who.look?.female?"f":"m",pol=cat.startsWith("police")||cat==="cop_zed",city=who.x!=null?isle57(Math.floor(who.x/256),Math.floor(who.z/256)):"";let all=B.lines.filter(l=>l.cat===cat);
 if(pol){const L=all.filter(l=>!l.city||l.city===city);return L.length?said59(B,L):null}
 let L=city?all.filter(l=>l.city===city&&l.sex===sx):[];if(!L.length&&city&&cat==="angry"){all=B.lines.filter(l=>l.cat==="row");L=all.filter(l=>l.city===city&&l.sex===sx)}
 if(!L.length)L=all.filter(l=>!l.city&&l.sex===sx);if(!L.length)L=all.filter(l=>!l.city);if(!L.length)return null;
 if(cat==="zed"||cat==="saved"||cat==="bitten"){const un=x=>x.filter(l=>age59(B,l)>160);let F=un(L);if(!F.length)F=un(all.filter(l=>!l.city&&l.sex===sx));if(!F.length)F=un(all.filter(l=>(!l.city||l.city===city)));if(F.length){const own=F.filter(l=>l.voice===who.vo58);return said59(B,own.length?own:F)}return said59(B,all.filter(l=>(!l.city||l.city===city)&&l.sex===sx))}
 // a person keeps their voice while it has something new to say, and always when they spoke a moment ago; otherwise somebody
 // nobody has listened to yet borrows a neighbour's voice rather than shout what was just shouted
 if(who.look){const now=B.G?.time||0,own=who.vo58?L.filter(l=>l.voice===who.vo58):[];if(own.length&&(own.some(l=>age59(B,l)>160)||own.length>1&&now-(who.vt59??-99)<45)){who.vt59=now;return said59(B,own)}
  const old=!!PPL58?.st.get(who)?.old,O=L.filter(l=>OLDV58.has(l.voice)===old),l=said59(B,O.some(l=>age59(B,l)>160)||O.length>7?O:L);who.vo58=l.voice;who.vt59=now;return l}
 return said59(B,L)}
// how many lines ago these words were last heard; the same words from another mouth count too
function age59(B,l){const n=B.tx59?.get(l.text);return n===undefined?1e9:B.nt59-n}
function said59(B,L){if(!L.length)return null;const U=B.tx59||=new Map;let F=L.filter(l=>age59(B,l)>160);if(!F.length)F=[...L].sort((a,b)=>U.get(a.text)-U.get(b.text)).slice(0,Math.max(1,Math.ceil(L.length*.3)));const l=F[Math.floor(Math.random()*F.length)];U.set(l.text,B.nt59=(B.nt59||0)+1);return l}
// what this person would come out with, left to themselves
function amb58(p){const s=PPL58?.st.get(p);if(!s)return null;if(p.drunk58||s.drunk)return Math.random()<.75?"drunk":null;return/phone|call/.test(s.clip||"")||s.prop==="phone"&&Math.random()<.5?"phone":null}
