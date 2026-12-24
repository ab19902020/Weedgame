// who sounds like what: people speak the way their city does, and each keeps one voice
const OLDV58=new Set(["956dee2956e24cf9a2034a56149bb9ce","01a62e214c94414c8a264a624575b423","12b9cf3b5adf4071a123c19cba476437","1dbdca147eca46e992a63b8d0ebe5755","b97e849ccb5c47f099911d1d2d9ac5c2","6bc2c35614c34088b8d3f41495a6fa1d","M3","F3"]);
Object.assign(t$t,{row:1.3,drunk:2.6,watch:4.5,thief:1.5,phone:8,greet:4,chat:4.5});
function bark58(B,who,cat){const sx=who.look?.female?"f":"m",pol=cat.startsWith("police")||cat==="cop_zed",city=who.x!=null?isle57(Math.floor(who.x/256),Math.floor(who.z/256)):"";let all=B.lines.filter(l=>l.cat===cat);
 if(pol){const L=all.filter(l=>!l.city||l.city===city);return L.length?said59(B,L):null}
 let L=city?all.filter(l=>l.city===city&&l.sex===sx):[];if(!L.length&&city&&cat==="angry"){all=B.lines.filter(l=>l.cat==="row");L=all.filter(l=>l.city===city&&l.sex===sx)}
 if(!L.length)L=all.filter(l=>!l.city&&l.sex===sx);if(!L.length)L=all.filter(l=>!l.city);if(!L.length)return null;
 if(cat==="zed"||cat==="saved"||cat==="bitten"){const T=B.said59||=[],un=x=>x.filter(l=>!T.includes(l.text));let F=un(L);if(!F.length)F=un(all.filter(l=>!l.city&&l.sex===sx));if(!F.length)F=un(all.filter(l=>(!l.city||l.city===city)));if(F.length){const own=F.filter(l=>l.voice===who.vo58);return said59(B,own.length?own:F)}return bag59(B,all.filter(l=>(!l.city||l.city===city)&&l.sex===sx))}
 // everybody keeps one voice; a new face gets the voice of a line that has not been heard yet
 if(who.look){let V=who.vo58&&L.filter(l=>l.voice===who.vo58);if(!V?.length){const old=!!PPL58?.st.get(who)?.old,O=L.filter(l=>OLDV58.has(l.voice)===old),l=said59(B,O.length?O:L,true);if(!who.vo58||!B.lines.some(q=>q.voice===who.vo58&&q.city===city))who.vo58=l.voice;V=L.filter(q=>q.voice===l.voice)}L=V}
 return said59(B,L)}
// the same words from another mouth count as said, too
function said59(B,L,look){const T=B.said59||=[];const F=L.filter(l=>!T.includes(l.text));if(!F.length||look)return look?(F.length?F:L)[Math.floor(Math.random()*(F.length||L.length))]:bag59(B,L);const l=bag59(B,F);T.push(l.text);if(T.length>160)T.shift();return l}
// what this person would come out with, left to themselves
function amb58(p){const s=PPL58?.st.get(p);if(!s)return null;if(p.drunk58||s.drunk)return Math.random()<.75?"drunk":null;return/phone|call/.test(s.clip||"")||s.prop==="phone"&&Math.random()<.5?"phone":null}
