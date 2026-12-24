# credits for the map, the people and the cars go above the sound credits; the link in the settings says so
rep('app.js','g.textContent="Sound recording credits"','g.textContent="Credits"')
if (out/'sfx').is_dir():
    c=out/'sfx/CREDITS.txt';t=c.read_text();k='Berkshire sandbox sound recordings';t=src('credits58.txt')+t[t.index(k):]
    if c.read_text()!=t:c.unlink();c.write_text(t)      # a new file: the old one is shared with the untouched release
