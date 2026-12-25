# profline.py FILE FRAMES [N] [fnfilter]: self time per source line (needs the formatted copy)
import json,sys,collections
p=json.load(open(sys.argv[1]));n=int(sys.argv[2]);top=int(sys.argv[3]) if len(sys.argv)>3 else 60
tot=sum(p['timeDeltas'])/1000;hits=sum(x.get('hitCount',0) for x in p['nodes']);ms=tot/hits
L=collections.Counter();FN={}
for x in p['nodes']:
    for t in x.get('positionTicks',[]):
        if 'app.js' in x['callFrame']['url']:L[t['line']]+=t['ticks'];FN[t['line']]=x['callFrame']['functionName']
src=open('/tmp/claude-0/s/402911906921/scratchpad/www_fmt/app.js').read().split('\n')
for l,c in L.most_common(top):print('%.3f %6d %-16s %s'%(c*ms/n,l,FN[l][:16],src[l-1].strip()[:130]))
