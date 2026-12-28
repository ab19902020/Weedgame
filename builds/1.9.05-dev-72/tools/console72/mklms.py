# takes the rules, bots and characters out of the owner's own game (Index.html) and makes plain functions of them
import re
L=open('/home/user/ab19902020/lastmanstanding/Index.html',encoding='utf8').read().split('\n')
T='\n'.join(L)
def cut(a,b,frm=0):
    i=T.index(a,frm); j=T.index(b,i); return T[i:j]
con=cut("const MAP_SIZES = {","const vibrate =")
juice=cut("const GameJuice = {","// 🧠 HUNTER AI")
bot=cut("const BotAI = {","// 🎮 GAMEPAD INTEGRATION")
ren=cut("const Renderer = {","function App() {")
rules=cut("const initGame = (","const renderGame = () =>")
s=con+juice+bot+ren+rules
s=s.replace('state.current','G.s').replace('customRef.current','G.cust').replace('hitStopRef.current','G.stop').replace('vibrate(','G.buzz(')
s=s.replace('enabledPowerups[','G.drops[').replace('humanCount','G.humans').replace('botCount','G.bots')
s=s.replace('"Press Start 2P", monospace','RG,sans-serif').replace('"Press Start 2P"','RG,sans-serif')
s=re.sub(r"^\s*//.*$",'',s,flags=re.M)
s=re.sub(r"\n\s*\n+",'\n',s)
s=re.sub(r"^ {8}",'',s,flags=re.M)
open('lms_raw.js','w',encoding='utf8').write(s)
print(len(s),s.count('\n'))
