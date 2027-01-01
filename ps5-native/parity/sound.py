import subprocess,sys,struct,pathlib
base=pathlib.Path(sys.argv[1])/'sfx'
with open(sys.argv[2],'wb') as out:
 for f,d in [('street.ogg',12),('inline4.ogg',6),('guns/9mm-single.mp3',1),('explosion.ogg',3)]:
  pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(base/f),'-t',str(d),'-f','s16le','-ar','48000','-ac','1','-'])
  assert 0<len(pcm)<=1200000
  out.write(struct.pack('<I',len(pcm)//2))
  out.write(pcm)
