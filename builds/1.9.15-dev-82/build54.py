"""Rebuild the game from dev-81. The creator is editable source under game/www/maker."""
from pathlib import Path
import subprocess,sys
here=Path(__file__).resolve().parent
def bump(app):
    s=app.read_text()
    for prefix in ['var bht=', 'AS=', 'version:']:
        before=prefix+'"1.9.14"'
        assert s.count(before)==1,prefix
        s=s.replace(before,prefix+'"1.9.15"')
    app.write_text(s)
if __name__=='__main__':
    if sys.argv[1]!='--from81':
        subprocess.run([sys.executable,str(here.parent/'1.9.14-dev-81'/'build54.py'),*sys.argv[1:]],check=True)
    bump(Path(sys.argv[2])/'app.js')
