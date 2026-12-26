// Presentation only. Never consume a press or change the game's focus.
const county64 = (() => {
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e}
 const icon=path=>{
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path')
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','icon64');svg.setAttribute('aria-hidden','true')
  for(const [k,v] of Object.entries({d:path,fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linejoin':'round'}))p.setAttribute(k,v)
  svg.append(p);return svg
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const active=new Set()
 function skip(){for(const finish of active)finish();active.clear()}
 function show(root,primary,rows,counts){
  if(!root)return
  root.classList.add('card64')
  if(primary)root.querySelector(primary)?.classList.add('primary64')
  if(motion.matches)return
  const anim=[],values=[]
  const enter=(el,delay,transform)=>anim.push(el.animate([{opacity:0,transform},{opacity:1,transform:'none'}],{duration:240,delay,easing:'ease-out',fill:'backwards'}))
  if(rows)Array.from(root.querySelectorAll(rows)).slice(0,12).forEach((el,i)=>enter(el,Math.min(i*32,225),'translateY(9px)'))
  for(const el of root.querySelectorAll('.stamp64'))enter(el,220,'scale(1.6) rotate(-9deg)')
  if(counts)for(const el of root.querySelectorAll(counts)){
   const node=el.firstChild
   if(node?.nodeType!==3)continue
   const s=node.data,m=s.match(/^([+£ ]*)([\d,]+)(!?| WON!)$/)
   if(m)values.push({node,s,m})
  }
  let id,step=0
  const finish=()=>{clearInterval(id);for(const a of anim)a.cancel();for(const {node,s} of values)node.data=s;active.delete(finish)}
  active.add(finish)
  id=setInterval(()=>{
   if(++step>=12||!root.isConnected||motion.matches)return finish()
   for(const {node,m} of values)node.data=m[1]+Math.round(Number(m[2].replaceAll(',',''))*(1-(1-step/12)**3)).toLocaleString('en-GB')+m[3]
  },42)
 }
 return {make,icon,show,skip}
})()
function look64(P){
 for(const type of ['pointerdown','keydown'])window.addEventListener(type,county64.skip,true)
}
