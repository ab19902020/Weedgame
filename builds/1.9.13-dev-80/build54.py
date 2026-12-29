"""Run via game/build.sh or python3 -I build54.py game/base game/www."""
import pathlib, subprocess,sys
here=pathlib.Path(__file__).resolve().parent
out=pathlib.Path(sys.argv[2])/'app.js'
subprocess.run([sys.executable,str(here.parent/'1.9.12-dev-79'/'build54.py'),*sys.argv[1:]],check=True)
subprocess.run([sys.executable,str(here/'sports.py'),str(out),str(out)],check=True)
