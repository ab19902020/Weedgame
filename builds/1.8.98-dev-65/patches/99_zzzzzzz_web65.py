# the same game as a website: the cinema's films only exist inside the Android app, a phone held upright gets a hint, and "Add to Home screen" gives a full-screen landscape game
A='app.js'
rep(A,'command(mode){\n if(window.cinema38)return','command(mode){\n if(location.hostname!=="appassets.androidplatform.net"&&mode!=="remote"){P.hud.toast("Films and live TV only work in the Android app",4);return}\n if(window.cinema38)return')
F['hud.css']+='''
@media(orientation:portrait) and (pointer:coarse) and (max-width:700px){html::after{content:"Turn your phone sideways";position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#0d100c;color:#fff;font:600 22px/1.3 GCSans,system-ui,sans-serif}}
'''
rep('index.html','<link rel="icon" href="data:,">','<link rel="icon" type="image/png" href="icon192.png">\n<link rel="apple-touch-icon" href="icon192.png">\n<link rel="manifest" href="game.webmanifest">\n<meta name="theme-color" content="#0d100c">\n<meta name="description" content="Run the County: an open-world game. Drive, race, fight zombies and play with friends.">')
