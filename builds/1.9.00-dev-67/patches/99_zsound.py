# speech and the last five songs as Opus, like the other radio tracks: same sound, half the space
A='app.js'
rep(A,'fetch("audio/barks/"+t+".mp3")','fetch("audio/barks/"+t+".opus")')
rep(A,'fetch("audio/cal/"+t+".mp3")','fetch("audio/cal/"+t+".opus")')
rep(A,r'(/^rg\d/.test(e)?e:e.replace(/\.\w+$/,".opus"))',r'e.replace(/\.\w+$/,".opus")')
