# the screens with text: look64.css and look64.js (docs/chatgpt/SCREENS-TASKS.md). Runs last
A='app.js'
F['hud.css']+='\n'+src('look64.css')
before(A,'var duty32=null;const calls32=',src('look64.js'))
rep(A,'new Play63(P.net63);','new Play63(P.net63);look64(P);')
