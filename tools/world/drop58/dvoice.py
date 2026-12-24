# dvoice.py : the jumpmaster and the match announcer, recorded with Fish Audio (the proxy adds the key)
import sys,os;sys.path.insert(0,'/home/user/Weedgame/tools/audio');os.environ.setdefault('FISH_KEY','x')
import fish_vo as F
from concurrent.futures import ThreadPoolExecutor
V=F.VOICES
JM='BRIAN' if 'BRIAN' in V else list(V)[0];AN='F3'
T=[('jm1',JM,"[shouting over loud engines, bossy] Right, you lot! Stand up! Hook up! And shut up!"),('jm2',JM,"[shouting, annoyed] Red light! Nobody moves until it's green. Dave. Dave! Sit down!"),('jm3',JM,"[shouting] Check the parachute on the person in front! If they haven't got one... say nothing."),
('go1',JM,"[shouting, urgent] Green light! Go! Go! Go!"),('go2',JM,"[shouting, urgent] Green light! Out you get! Mind the gap!"),('go3',JM,"[shouting, impatient] Go on, get out! This isn't a bus!"),
('late1',JM,"[shouting, sarcastic] What are you waiting for? A written invitation? Jump!"),('late2',JM,"[shouting, fed up] Right, that's it. Out!"),
('ring0',AN,"[calm announcement] The static is coming. Check your map."),('ring1',AN,"[calm announcement, serious] The static is closing. Move."),('ringx',AN,"[calm announcement, tense] Final ring. No more running."),
('sup1',AN,"[cheerful announcement] Supply drop on its way. Finders, keepers."),('ten',AN,"[calm announcement] Ten left."),('five',AN,"[calm announcement, tense] Five left."),('two',AN,"[calm announcement, amused] Just two of you now. No pressure."),
('win1',AN,"[delighted, triumphant] Winner, winner, chippy dinner!"),('win2',AN,"[delighted, proud] Last one standing! Drinks are on you."),('out1',AN,"[sympathetic, amused] You're out. Better luck next time, sunshine."),('out2',AN,"[amused] Oh dear. Straight back to the departure lounge."),
('london',AN,"[playful announcement] London. Mind the doors. And the snipers."),('manchester',AN,"[playful announcement] Manchester. Expect heavy rain. Bullets, mostly."),('liverpool',AN,"[playful announcement] Liverpool. You'll never walk alone. There are fifty of you."),
('bristol',AN,"[playful announcement] Bristol. A gert lush place for a fight."),('county',AN,"[playful announcement] Berkshire. It was a quiet county. Until now.")]
def go(x):n,v,t=x;o=f'raw/{n}.mp3';return n,os.path.exists(o) or F.tts(t,V[v],o,temp=.85)
print(JM,list(V)[:30])
with ThreadPoolExecutor(5) as ex:
    for r in ex.map(go,T):print(*r,end=' | ')
