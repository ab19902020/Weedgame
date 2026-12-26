# the screens with text: look64.css and look64.js (docs/chatgpt/SCREENS-TASKS.md). Runs last
A='app.js'
F['hud.css']+='\n'+src('look64.css')
before(A,'var duty32=null;const calls32=',src('look64.js'))
rep(A,'new Play63(P.net63);','new Play63(P.net63);look64(P);')
# Result nodes reused between games need a hook each time their content changes.
rep(A,'this.kick(e,"show"),e.querySelector(".rcAgain")','this.kick(e,"show"),race64(e,t),e.querySelector(".rcAgain")')
rep(A,'e.end.hidden=false;e.el.classList.add("over")','e.end.hidden=false;e.el.classList.add("over");drop64(e.end.firstElementChild,R.arena)')
rep(A,'this.sel=0;E.classList.add("on");document.exitPointerLock','this.sel=0;E.classList.add("on");round64(d,this);document.exitPointerLock')
before(A,'\n    }\n    if(!e.over&&performance.now()>this.until&&a.textContent)','\n      county64.show(a.querySelector(".report26"),null,"div",null)')
rep(A,'this.panel=ui2.querySelector("article");const lift','this.panel=ui2.querySelector("article");watchFight64(this.panel);const lift')
