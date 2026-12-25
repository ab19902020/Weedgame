# Room in the APK: the last MP3 voices become Opus, and two songs go (asked for on 24 December)
A='app.js'
rep(A,'{url:"audio/news/"+t+".mp3"','{url:"audio/news/"+t+".opus"')
rep(A,'{url:"audio/"+t.dj+"/"+l+".mp3"','{url:"audio/"+t.dj+"/"+l+".opus"')
rep(A,'new Blob([n],{type:"audio/mpeg"})','new Blob([n],{type:"audio/ogg"})')
rep(A,"fetch('audio/gantry/'+id+'.mp3')","fetch('audio/gantry/'+id+'.opus')")
rep(A,'fetch("audio/ep1/"+t+".mp3")','fetch("audio/ep1/"+t+".opus")')
rep(A,'"feel-it.mp3":["Feel It",-13.9],"manchester-trap.mp3":["Manchester Is Red (UK Trap Remix)",-13.9],','')
rep(A,'YF(["running-county.mp3","feel-it.mp3",','YF(["running-county.mp3",')
rep(A,'YF(["manchester-trap.mp3","the-wolves.mp3"','YF(["the-wolves.mp3"')
# a save that opens with a gun in the hand left the buttons saying "Hit" and "Weapons" until the next change of weapon
rep(A,'weaponChanged(){let t=this.G.combat?.status(),e=this.el("bHit");','weaponChanged(){let t=this.G.combat?.status(),e=this.el("bHit");this.wk59=t?.key||"";')
rep(A,'{let F=this.G.combat?.status(),N=R||C||!!a.swimming||!(F&&!F.melee),I=this.el("bAim");','{let F=this.G.combat?.status(),N=R||C||!!a.swimming||!(F&&!F.melee),I=this.el("bAim");if((F?.key||"")!==(this.wk59??"")){this.toast=()=>{};try{this.weaponChanged()}finally{delete this.toast}}')
