window.RES=null;const S=GC.silo72,m=GC.brothers.me,O=[];const T0=performance.now();
const A=l=>((l-1)%3)*Math.PI*2/3,P=[];const r=window.SR||4.6;const L0=window.SL||1,L1=window.SE||3;
m.inside='silo';{const a=A(window.SUP?L1:L0);m.x=-2061.4-22*Math.cos(a);m.z=-3747-22*Math.sin(a);m.y=33.97-((window.SUP?L1:L0)-1)*10;for(let i=0;i<30;i++){MY(1/30,false);if(i%6===0)await PF.wait(3)}}
for(let l=L0;l<L1;l++){const a=A(l);P.push([22*Math.cos(a),22*Math.sin(a)],[8*Math.cos(a),8*Math.sin(a)]);for(let i=0;i<=24;i++){const b=a-i/24*Math.PI*4/3;P.push([r*Math.cos(b),r*Math.sin(b)])}const e=A(l+1);P.push([8*Math.cos(e),8*Math.sin(e)],[22*Math.cos(e),22*Math.sin(e)])}
if(window.SUP)P.reverse();const L=await WALK72(P,6);O.push(L.filter((s,i)=>i%6===0||/stuck/.test(s)).slice(0,30));O.push((performance.now()-T0|0)+'ms');window.RES=JSON.stringify(O);return window.RES;
