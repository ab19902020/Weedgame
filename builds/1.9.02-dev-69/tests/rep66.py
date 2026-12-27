import sys,json
s=sys.stdin.read()
try:
    o=json.loads(s)
    if isinstance(o,str):o=json.loads(o)
    if isinstance(o,list):print('\n'.join(x if isinstance(x,str) else json.dumps(x) for x in o));sys.exit()
    w=o.pop('who');e=o.pop('ev',[]);print(json.dumps(o));print('\n'.join(e))
    for x in w:print(x['id'],'police' if x['o'] else 'person',x['k'],'%ss up %s shots %s loads %s crouch %s cover %s moved %s (side %s back %s) %s'%(x['s'],x['up'],x['shots'],x['loads'],x['crouch'],x['cover'],x['m'],x['side'],x['back'],x['poses']))
except Exception as ex:print('ERR',ex,s[:1500])
