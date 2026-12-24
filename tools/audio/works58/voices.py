# voices.py : raw material for the infected and the tannoy, recorded with Fish Audio (the proxy adds the key)
import sys,os;sys.path.insert(0,'/home/user/Weedgame/tools/audio');os.environ.setdefault('FISH_KEY','x')
import fish_vo as F
from concurrent.futures import ThreadPoolExecutor
V=F.VOICES;print(list(V)[:40])
M=[k for k in V];a,b=M[0],M[1 if len(M)>1 else 0]
R=[('groan1','[groaning in pain, low and hoarse] Uuuuuuhhh... hhhhhnnnngh... uuuuhhh.'),('groan2','[moaning, exhausted] Mmmmmhhh... aaauuuuhh... hhhhhh.'),('groan3','[wheezing] Hhhhhhhaaaa... uuuuuuurrrgh...'),
('alert1','[screaming, furious] Rrraaaaaaaaargh!'),('alert2','[shouting, enraged] Hhhhaaaaaaaaah! Aaaaaargh!'),('alert3','[screaming in agony] Aaaaaaaaaaaaaaaaaah!'),
('snarl1','[growling, angry] Grrrraaagh! Rrraagh!'),('snarl2','[growling through teeth] Hrrrrgh! Grrrraah!'),('snarl3','[grunting with effort] Huuuaaargh! Raaagh!'),
('die1','[groaning in pain, dying] Uuuuaaaagh... hhhhhh...'),('die2','[choking, gasping] Hhhk... kkkhh... aaaahhh...'),('gurgle1','[choking, gurgling] Hhhhkkk... ggghhhllll... blllgghh...'),
('oof1','[grunting in pain] Aagh!'),('oof2','[grunting in pain] Ugh!'),('oof3','[gasping in pain] Hah... argh!'),('breath1','[panting, out of breath, scared] Hah... hah... hah... hah...')]
def go(x):
    n,t,v=x;o=f'raw/{n}_{v}.mp3'
    return o,os.path.exists(o) or F.tts(t,V[v],o,temp=.9)
if __name__=='__main__':
    use=sys.argv[1:];J=[(n,t,v) for n,t in R for v in use]
    with ThreadPoolExecutor(5) as ex:
        for o,ok in ex.map(go,J):print(o,ok,os.path.getsize(o) if ok else 0)
