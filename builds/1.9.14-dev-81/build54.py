from pathlib import Path
import subprocess,sys
here=Path(__file__).resolve().parent
subprocess.run([sys.executable,str(here.parent/'1.9.13-dev-80'/'build54.py'),*sys.argv[1:]],check=True)
app=Path(sys.argv[2])/'app.js'
subprocess.run([sys.executable,str(here/'update.py'),str(app),str(app)],check=True)
