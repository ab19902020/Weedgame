import sys;sys.path.insert(0,'/tmp/claude-0/s/402911906921/scratchpad/dexlook/pyl')
from loguru import logger;logger.remove()
from androguard.core.dex import DEX
for f in ['classes.dex','classes2.dex','classes3.dex']:
    d=DEX(open('/tmp/claude-0/s/402911906921/scratchpad/dexlook/'+f,'rb').read())
    o=open('/tmp/claude-0/s/402911906921/scratchpad/dexlook/'+f+'.txt','w')
    for c in d.get_classes():
        o.write(f'\n=== {c.get_name()} extends {c.get_superclassname()}\n')
        for m in c.get_methods():
            o.write(f'--- {m.get_name()} {m.get_descriptor()}\n')
            if m.get_code():
                for i in m.get_instructions():o.write('  '+i.get_name()+' '+i.get_output()+'\n')
