// the dark bars and the empty screen that a wordless scene needs (the light over Barkham Wood)
function cine61(){if(cine61.on)return;cine61.on=1;const s=document.createElement("style"),d=c=>{const e=document.createElement("div");e.className=c;document.body.appendChild(e)};s.textContent=`
.ep-bar{position:fixed;left:0;right:0;height:10.5vh;background:linear-gradient(180deg,#000,#050608);z-index:60;pointer-events:none;transition:transform .65s cubic-bezier(.2,.7,.2,1)}
.ep-bar.top{top:0;transform:translateY(-100%)}.ep-bar.bot{bottom:0;transform:translateY(100%);background:linear-gradient(0deg,#000,#050608)}
.ep-cine .ep-bar{transform:none}
.ep-vig{position:fixed;inset:0;z-index:59;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 48%,transparent 52%,rgba(0,0,0,.55) 100%);transition:opacity .7s ease}
.ep-cine .ep-vig{opacity:1}
body.ep-cine #hud,body.ep-cine #gcRadioButton,body.ep-cine #gcRadioNow,body.ep-cine .reticle,body.ep-cine #reticle,body.ep-cine #wheel,body.ep-cine #speedo,body.ep-cine #touch,body.ep-cine #btns,body.ep-cine #bSpecial,body.ep-cine #banner,body.ep-cine #countyMeter,body.ep-cine #countyObjective,body.ep-cine #county .gate{display:none!important}`;document.head.appendChild(s);d("ep-vig");d("ep-bar top");d("ep-bar bot")}
