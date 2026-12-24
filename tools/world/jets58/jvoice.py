# jvoice.py : cabin announcements of the five airlines, recorded with Fish Audio (the proxy adds the key)
import sys,os;sys.path.insert(0,'/home/user/Weedgame/tools/audio');os.environ.setdefault('FISH_KEY','x')
import fish_vo as F
from concurrent.futures import ThreadPoolExecutor
V=F.VOICES
if len(sys.argv)<2:print(list(V));sys.exit()
W=dict(a.split('=') for a in sys.argv[1:]);H=os.path.dirname(os.path.abspath(__file__))+'/raw/'
T=dict(
sleazy=dict(hi="[smooth, charming, over-confident] Well, hello there. Welcome aboard Sleazy Jet. I'm Keith. I'll be your captain, your host, and your biggest fan.",cruise="[smooth, charming] You may now unfasten your seat belts. I've already unfastened my top button.",bump="[smooth, slightly worried] Ooh. That wasn't me. That was the weather. Probably.",good="[smooth, very pleased with himself] And we're down. Like silk. Don't all clap at once.",bad="[smooth, embarrassed] Right. We don't talk about that one."),
ruin=dict(hi="[very cheerful announcement] Welcome aboard Ruin Air! Today's flight is completely free. Seats, oxygen and landing are extra!",cruise="[very cheerful sales pitch] We are now selling scratch cards, perfume, and your window back!",bump="[very cheerful] That was turbulence. It has been added to your bill!",good="[triumphant, very cheerful] Another on-time arrival, only eighty miles from where you wanted to go!",bad="[very cheerful] That was the budget landing. The soft one was thirty-five euros!"),
pui=dict(hi="[chirpy holiday rep] Welcome aboard Pooey! If you smell anything during the flight, please, do not look at your neighbour.",cruise="[chirpy, nasal, as if holding her nose] We're at cruising height, so it's a good time to say: shoes back on, row fourteen.",bump="[nervous, chirpy] Ooh, hold on to your lunches. Really. Hold on to them.",good="[chirpy, relieved] Lovely landing! Windows open, everybody!",bad="[shocked, breathless] Well. That cleared the air."),
brutish=dict(hi="[very posh, weary announcement] Good day. This is Brutish Airways. We apologise for the delay, the queue, and the sandwich.",cruise="[very posh] Cabin crew will shortly be passing through with one biscuit. Please share it.",bump="[very posh, unbothered] Bit of weather. Stiff upper lips and lower trays, please.",good="[very posh, quietly proud] We have landed. Please remain seated, and form an orderly queue.",bad="[very posh, strained] Ah. One does apologise. One has bent it slightly."),
verging=dict(hi="[relaxed, cool announcement] Hi. You're nearly on Verging Atlantic. We're nearly ready, and I've nearly finished my training.",cruise="[relaxed, cool] We're nearly there. We've been nearly there for quite a while.",bump="[relaxed, slightly concerned] A seagull has taken the co-pilot's chips. Please stay calm.",good="[relaxed, surprised] Oh. That was nearly perfect.",bad="[relaxed, deadpan] We nearly missed the ground. Nearly."))
def go(x):k,n,t=x;o=H+f'{k}_{n}.mp3';return k+'_'+n,os.path.exists(o) or F.tts(t,V[W[k]],o,temp=.85)
with ThreadPoolExecutor(5) as ex:
    for r in ex.map(go,[(k,n,t) for k,d in T.items() for n,t in d.items()]):print(*r,end=' | ')
