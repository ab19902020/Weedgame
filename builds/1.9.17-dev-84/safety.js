// If a subsystem repeatedly throws, stop mutating the world and give the player
// a way out. A single transient exception does not force a restart.
function frame916(G,step){
  let strikes=0,blocked=false
  return time=>{
    if(blocked)return
    try{step(time);strikes=0}
    catch(err){
      if(!strikes)console.error("Run the County frame",err)
      if(++strikes<3)return
      blocked=true
      const save=G.save,was=save?.wiped
      if(save)save.wiped=true
      const panel=document.createElement("dialog")
      panel.style.cssText="background:#121914;color:white;border:1px solid #516054;border-radius:16px;max-width:min(85vw,430px);font:16px/1.4 system-ui;padding:22px"
      panel.innerHTML='<strong>Game paused</strong><p>The game hit a repeated error. Saving is paused to protect your progress.</p><button>Try again</button> <button>Reload last save</button>'
      const [resume,reload]=panel.querySelectorAll("button")
      for(const btn of [resume,reload])btn.style.cssText="min-height:46px;padding:10px 14px;border:0;border-radius:8px;background:#c9fb48;color:#141a12;font-weight:bold"
      resume.onclick=()=>{panel.remove();if(save)save.wiped=was;strikes=0;blocked=false}
      reload.onclick=()=>location.reload()
      panel.oncancel=e=>e.preventDefault()
      document.body.append(panel)
      if(panel.showModal)panel.showModal();else panel.open=true
      resume.focus()
    }
  }
}
