from pathlib import Path
s=Path('app.js').read_text()
i=s.index('{"id": 8801,');j=s.index('"club": 6}',i)+10
base=s[:s.index('var P=await V1t()')]+'\n'+s[s.index('function rgSettings46'):]
Path('stage.js').write_text(base+'\nconst sites53=['+s[i:j]+'];\nfunction check53(){}')
