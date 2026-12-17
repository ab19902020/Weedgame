import concurrent.futures,json,subprocess,pathlib,time
def render(item):
 name,line=item
 path=pathlib.Path('audio/'+name+'.mp3')
 if path.exists():return
 data={'text':line,'reference_id':'fa0e8bf1078d4e86bc86f18a2f32bb41' if name.startswith('CAL_') else '4641ea18829c4640a2a89061a42086d6','format':'mp3','mp3_bitrate':128,'normalize':True}
 for k in range(3):
  p=subprocess.run(['curl','-sS','--max-time','55','-H','@.auth','-H','Content-Type: application/json','-H','model: s2-pro','-d',json.dumps(data),'https://api.fish.audio/v1/tts'],capture_output=True)
  if len(p.stdout)>3900 and p.stdout[:1] in (b'\xff',b'I'):
   path.write_bytes(p.stdout);print(name,len(p.stdout),flush=True);return
  if b'limit' not in p.stdout.lower() and p.stdout.startswith(b'{'):break
  time.sleep(3+k)
 print(name,'FAILED',len(p.stdout),flush=True)
d={}
for row in open('lines'):
 k,*lines=row.strip().split('|')
 for i,line in enumerate(lines):d[k+'_gc'+str(i)]=line
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(render,d.items()))
