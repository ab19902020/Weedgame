# radio tracks are stored as Opus (tools/radio_opus.sh); the track names the save remembers stay as they were. The nightclub's rg0 to rg4 stay MP3.
rep('app.js','s="radio/"+e,i=this.loadTok=(this.loadTok||0)+1,n=e.endsWith(".mp3")?"audio/mpeg":"audio/mp4"',
 's="radio/"+(/^rg\\d/.test(e)?e:e.replace(/\\.\\w+$/,".opus")),i=this.loadTok=(this.loadTok||0)+1,n=s.endsWith(".mp3")?"audio/mpeg":"audio/ogg"')
