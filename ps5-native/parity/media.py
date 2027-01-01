"""Convert the user's local dev-87 recordings, preserving the source playlists."""
import audioop, json, re, struct, subprocess, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root=Path(sys.argv[1])
js=(root/'app.js').read_text()
metadata=json.loads(js.split('var pZ=',1)[1].split(',ept=',1)[0])
stations=js.split('hc=[{id:"shart"',1)[1].split('{id:"off"',1)[0]
paths=[]
def clip(p):
    assert p.is_file(),p
    if p not in paths: paths.append(p)
    return paths.index(p)
def field(s,n):
    b=s.encode('ascii','replace')[:n-1]
    return b.ljust(n,b'\0')
catalog=b''
for name,colour,tracks in re.findall(r'name:"([^"]+)",short:.*?color:"#(\w+)".*?tracks:(?:YF\()?(\[.*?\])',stations):
    songs=json.loads(tracks)
    assert 0<len(songs)<=16
    catalog+=field(name,32)+struct.pack('<II',int(colour,16),len(songs))
    for song in songs:
        title,level=metadata[song]
        title=title.split(' – ')[-1].replace(' (Remastered)','')
        gain=10**(((-16.5 if len(songs) in (5,11) else -16)-level)/20)
        catalog+=field(title,64)+struct.pack('<If',clip((root/'radio'/song).with_suffix('.opus')),gain)
    print(name,len(songs),flush=True)
assert len(paths)==len(list((root/'radio').rglob('*.opus')))
for group in ['cal/CAL_drive_','cal/CAL_hurt_','cal/CAL_fight_start_','cal/CAL_headshot_','barks/greet_','barks/flee_','barks/chat_','shart_dj/SH_IDENT_','radio_dj/DJ_ID_']:
    files=sorted((root/'audio').glob(group+'*.opus'))
    if 'barks' in group: files=files[:3]+[f for f in files if '_m' in f.name][:3]
    assert len(files)>=6,group
    catalog+=struct.pack('<6I',*(clip(f) for f in files[:6]))
def encode(p):
    pcm=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-threads','1','-i',str(p),'-ac','1','-ar','24000','-f','s16le','-'])
    encoded,_=audioop.lin2adpcm(pcm,2,None)
    assert encoded and len(encoded)<32000000
    return encoded
with open(sys.argv[2],'wb') as out,ThreadPoolExecutor(4) as pool:
    out.write(b'RTC9'+struct.pack('<I',len(paths))+catalog)
    for data in pool.map(encode,paths):
        out.write(struct.pack('<I',len(data))+data)
    print(len(paths),'recordings',out.tell(),'bytes')
