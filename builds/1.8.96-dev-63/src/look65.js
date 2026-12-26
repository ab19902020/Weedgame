// Scratched on the wall, one for every wave or round: ||||, and a stroke through every fifth. n up to 60
function tally65(after,n){
 if(!after||!(n>0)||n>60||after.parentNode.querySelector('.tally65'))return
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),j=i=>Math.sin(i*12.9898)*43758.5453%1*2.4,groups=Math.ceil(n/5)
 let x=4
 for(let i=0;i<n;i++){
  const p=document.createElementNS(ns,'path'),cross=i%5===4
  p.setAttribute('d',cross?`M${x-45} ${27+j(i)}Q${x-24} ${16+j(i+7)} ${x-3} ${5+j(i+3)}`:`M${x+j(i)} ${3+j(i+5)}Q${x+j(i+9)} 16 ${x+j(i+2)} ${30+j(i+4)}`)
  if(cross){p.setAttribute('class','x');x+=9}else x+=10
  svg.append(p)
 }
 svg.setAttribute('class','tally65');svg.setAttribute('viewBox',`0 0 ${x} 33`);svg.setAttribute('aria-hidden','true');svg.style.aspectRatio=x+'/33'
 after.after(svg)
}
