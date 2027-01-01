import subprocess,sys,struct,pathlib
base=pathlib.Path(sys.argv[1])/'sfx'
with open(sys.argv[2],'wb') as out:
 for f,d in [('street.ogg',12),('inline4.ogg',6),('guns/9mm-single.mp3',1),('explosion.ogg',3),
             ('guns/20-gauge-single.mp3',1.4),('guns/308-single.mp3',1.2),
             ('guns/pistol-reload-1.mp3',1.3),('guns/shotgun-load.mp3',1.5),
             ('guns/ar-mag-in.mp3',1.5),('guns/ak-mag-in.mp3',1.5)]:
  pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(base/f),'-t',str(d),'-f','s16le','-ar','48000','-ac','1','-'])
  assert 0<len(pcm)<=1200000
  out.write(struct.pack('<I',len(pcm)//2))
  out.write(pcm)
