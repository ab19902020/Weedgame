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
# Give each division a container while preserving data-act and the club order.
rep(A,"for(let d of [1,0]){html+='<h3>'","html+='<div class=leagues64>';for(let d of [1,0]){html+='<section><h3>'")
rep(A,"◆</span> '+club[1]))}","◆</span> '+club[1]));html+='</section>'}html+='</div>'")
rep(A,'<div class="games63">','<div class="games63" data-sport64="\'+this.cat+\'">')
# Style once, when the phone replaces page markup.
rep(A,'this.body.innerHTML=e,i&&this.filter41()', 'this.body.innerHTML=e,phone64(this),i&&this.filter41()')
# Add an ordinary app link at the end so existing tile positions stay fixed.
rep(A,'${d("radio","radio",Ql.radio,"Radio")}', '''${d("radio","radio",Ql.radio,"Radio")}${d("record64","record64",county64.icon("M4 20V9h4v11ZM10 20V4h4v16ZM16 20v-7h4v7Z").outerHTML,"My record")}''')
rep(A,"groups={play:['quick84',","groups={play:['quick84','record64',")
before(A,'s_quick84(){return rides84()}', 's_record64(){return record64(this.G)}')
