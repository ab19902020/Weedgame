"""Extract code literals only, without executing the handoff."""
from ast import parse,literal_eval,Assign
from pathlib import Path
from patch import patch
import sys
tree=parse(Path(sys.argv[1]).read_text())
js=next(literal_eval(n.value) for n in tree.body if isinstance(n,Assign) and n.targets[0].id=='WATER_RACE_JS')
fixture=js+'''
var bht="1.9.12",AS="1.9.12",v={version:"1.9.12"};
const oo=[],P={};P.waterRace79=new WaterRace79(P);
const menu=[['wr_thames_ski','🌊']];
function launch(g,id){if(id&&id.startsWith('wr_')){return g.waterRace79?.start(id)}}
'''
print(patch(fixture))
