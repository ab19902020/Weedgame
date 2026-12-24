# Twice as much to say for the people in the street (24 December), in each city's own way of talking, and what they shout
# when the dead walk ('zed'). Same cast as street_cities.py; recorded by cal_more.py with SCRIPT=street_more59.
from street_cities import CAST, TAG as T0
TAG = {**T0, 'zed': 'terrified, screaming, running for their life', 'angry': 'furious, squaring up', 'beeped': 'startled by a car horn, annoyed'}
L = {}
L['london'] = {
 'greet': ["Alright, sunshine?", "Afternoon, guv'nor.", "How do, mate? Keeping well?", "Hello, trouble.", "Mind how you go, sweetheart.", "Easy, bruv. You good?", "Lovely evening, innit?", "Oh, hello, stranger."],
 'chat': ["I paid nine pound for a sandwich today. Nine pound! It didn't even have a pickle.", "He's bought himself an electric scooter. He's fifty-four.", "She said meet me at Bank. Which exit? There's about thirty of 'em.", "They've turned the old boozer into a yoga studio. Broke my heart.", "I got a seat on the Central line this morning. I nearly cried.", "My landlord calls it a garden flat. It's a window box.", "There's a fox lives behind our bins. I call him Gary.", "He told the copper his name was Mickey Mouse. Cost him eighty quid.", "I ain't been to the West End in years. It's all tourists and hot dogs.", "Did you hear them sirens last night? Never stopped.",
  "I said one lump, not five. It was like drinking a sweet shop.", "My cousin drives a black cab. He knows everything and he won't shut up about it.", "You want a proper bagel, you gotta go Brick Lane.", "He's always on the rob, that one. Lovely mum, though.", "We used to have a milkman. Now I've got an app.", "I ain't saying he's tight, but he brought his own teabag.", "They're digging up the road again. Found a Roman, apparently.", "Nah, I don't do Mondays. I told 'em at the interview."],
 'row': ["You've been telling porkies about me!", "I lent you that drill two years ago!", "Oh, change the record, will ya!", "Don't you point that finger at me, sunshine!", "You parked across my drive! Again!", "I know what you did, and so does your mother!", "Go on, run off home, like you always do!"],
 'drunk': ["I'm not lost. I'm exploring.", "Who wants to sing? [singing badly] Maybe it's because I'm a Londoner!", "This lamp post is the only one who listens to me.", "I've been barred from better places than this!", "Is it Tuesday? It feels like a Tuesday."],
 'bump': ["You're walking like you own the gaff!", "Easy, tiger!", "Mind me coffee!", "There's a whole pavement, love!"],
 'hit': ["Ow! Me back's gone!", "You could've killed me, you lunatic!", "Agh! Call an ambulance, someone!"],
 'flee': ["Get inside! Lock the door!", "He's off his rocker! Run!", "Down the tube, quick!", "Oh my God, get the kids!"],
 'horn': ["Are you waiting for an invitation?", "That's a red light, you numpty!", "Get off your phone!", "I've got a fare in the back, mate, come on!", "Oh, nice one! Very clever!"],
 'phone': ["No, I'm not at the pub. [pause] That's the telly.", "Tell him I'm in a meeting. No, tell him I've died.", "I've been on hold for an hour. They're playing the same song.", "If it don't fit, take it back, I've got the receipt.", "I'll be there in ten. Put the kettle on."],
 'watch': ["Ooh, that one connected!", "My money's on the little fella!", "Oi, pack it in, there's kids about!"],
 'thief': ["Me phone! He's got me phone!"],
 'rain': ["That's it, I'm moving to Spain.", "Me hair took an hour, this morning!"],
 'zed': ["He's eating him! He's actually eating him!", "They're dead! They're dead and they're walking!", "That's Terry! Terry, it's me! Terry, no!", "Get off me! Get it off me!", "Leg it! They're coming out the ground!", "Don't let 'em bite ya!"]}
L['liverpool'] = {
 'greet': ["Hiya, lad, you sound?", "Alright, girl? You look gorgeous.", "How's your mum, love?", "Now then, la.", "Alright, kidda?", "Afternoon, love. Mind how you go.", "Y'alright there, mate? Boss.", "Ta-ra, love. See you after."],
 'chat': ["Our kid's bought a boat. He can't even swim, la.", "I queued two hours for them trainers. Two hours! They don't even fit.", "She's got a voice like an angel, that girl. Face like thunder, like.", "They want to charge you to park at the seaside now. Cheeky beggars.", "Me nan's eighty-six and she still goes the bingo three nights a week.", "I told him, you can't wear shorts to a christening, lad.", "He's made a holy show of himself again. At a funeral and all.", "There's a fella on Bold Street plays the spoons. He's boss, him.", "The wind down by the Pier Head took me hat clean off.", "I only went out for a loaf. Got back at midnight.",
  "She talks to everyone, me mum. Takes an hour to buy milk.", "It's not a proper night out without a kebab, is it?", "He's got the gift of the gab, him. He'd sell you your own shoes.", "They did a film here last week. Shut the whole street for a car.", "I'm on a diet. I've only had one cake.", "We're goin' Wales for the weekend. It'll rain. I don't care.", "That jigger's always full of cats. Hundreds of them.", "Honest to God, I laughed that much I was cryin'."],
 'row': ["You're a liar, lad! A bare-faced liar!", "Get out me road before I lose it!", "I'll tell your ma! I will! I'll tell her!", "You ate me butty! It had me name on it!", "Oh, shut up, you big soft get!", "You never even said sorry! Never even said it!", "Look at you, stood there like a spare part!"],
 'drunk': ["I've lost me shoes, me coat, and me brother.", "I could walk home from here. Which way's here?", "[singing badly] You'll never... [hiccups] what's the next bit?", "I love everyone in this queue! Every one of yous!", "That seagull's had me chips. All of them."],
 'bump': ["Ay ay, watch me bevvy!", "What's your rush, lad?", "You nearly had me over then!", "Are you for real?"],
 'hit': ["Agh! Me leg, me leg!", "What have I ever done to you, lad?", "Oh, me head. Me poor head."],
 'flee': ["Get in the house! Get in the house!", "He's lost it! Everyone, run!", "Jesus, Mary and Joseph! Run!", "Where's our Katie? Katie!"],
 'horn': ["Are you askin' for it, lad?", "Any chance of an indicator, love?", "It's not a car park!", "You drive like me nan! And she's dead!", "Go 'ed, then! After you, your majesty!"],
 'phone': ["I am listenin'. I'm just listenin' while I walk.", "Tell our Paul it's his turn to ring her.", "I've put the bins out, yeah. No. No, I'll do it now.", "He said what? He never! He never said that!", "Get us a pint of milk and some ciggies. Ta, love."],
 'watch': ["Ooh, that's got to hurt, la!", "Go 'ed, lad! Don't take that!", "Somebody get his mum!"],
 'thief': ["He's robbed me bag! Get him, lads!"],
 'rain': ["It's lashin' it down. Again.", "Me trabs are ruined, look."],
 'zed': ["It's bit him! It's bit him on the neck!", "They're dead, la! They're all dead!", "Get away! Get away from her!", "Dad? Dad, what's wrong with your face?", "Leg it! Leg it to the ferry!", "Oh my God, he's gettin' back up!"]}
L['manchester'] = {
 'greet': ["Alright, our kid?", "Y'alright, cock?", "How's it going, mate? Sound?", "Hiya, chuck.", "Now then, pal. You good?", "Ey up, you alright?", "Mornin', love. Bit fresh, innit?", "Safe, bro. Take it easy."],
 'chat': ["I got the tram to Bury for some black pudding. Worth it.", "He says he was in the band. He carried an amp once.", "They're building another tower. There'll be no sky left, mate.", "It's not proper gravy if you can see the plate.", "I've been barred from the chippy. Long story. Involves a pickled egg.", "She's mad for it, my nan. Seventy-nine and still raving.", "You can't get a table in the Northern Quarter unless you've got a beard.", "I told me boss I had a dentist. I was at the cricket.", "That bee on the bin's nicer than anything in my house.", "We had four seasons this morning, and that was before ten.",
  "I'm buzzin' for Friday. Absolutely buzzin'.", "He's from Stockport, but we don't hold it against him.", "Two quid for a barm cake! It used to be fifty pence.", "I walked down the canal and a goose had a go at me.", "I've been up since five. I'm hanging, mate.", "Me brother swears he saw a UFO over Oldham.", "The bus said two minutes for about half an hour.", "Curry mile later? Go on, then. Twist me arm."],
 'row': ["You're doing me head in, mate! Give over!", "I saw you with me own two eyes!", "Don't talk to me like I'm thick!", "That's my jacket! You're wearing my jacket!", "You said you'd be ten minutes! It's been four hours!", "Get lost! Go on, get lost!", "I've had enough of you and your lies, pal!"],
 'drunk': ["I'm absolutely mint. [hiccups] Mint, me.", "Has this street always been on a slope?", "I'm going to start a band. You're on drums.", "I've got a kebab in me pocket. Emergency kebab.", "Tell that bouncer I'm not angry. I'm just disappointed."],
 'bump': ["Oi, dozy! Eyes!", "Steady, pal!", "Give us some room, will ya?", "Mind me brew!"],
 'hit': ["Ah! Me knee! Me good knee!", "What's up with you, you psycho?", "Ow! I'm bleeding, mate!"],
 'flee': ["Do one! Everyone, do one!", "He's gone mental! Run!", "Get in the shop, quick! Get in!", "Ring the police! Ring anyone!"],
 'horn': ["Shift your backside!", "What is this, a funeral?", "That's a bus lane, you muppet!", "Hello? It's green, mate! Green!", "Where did you get that licence, a cracker?"],
 'phone': ["I'm outside. No, outside outside. By the tram.", "Nah, it's fine. It's only a bit on fire.", "I'll sort it, mum. I said I'll sort it.", "Can you put me tea in the microwave? Cheers, love.", "I can't talk, I'm in the quiet carriage. [whispers] I'm in the quiet carriage."],
 'watch': ["Have that! Did you see that?", "Pack it in, you pair of clowns!", "Go on, lad! Get in there!"],
 'thief': ["Oi! That's me wallet! Come here!"],
 'rain': ["It's that fine rain that soaks you through.", "Welcome to Manchester, mate."],
 'zed': ["He's got no legs and he's still coming!", "It bit me! It's only gone and bit me!", "They're zombies! Actual zombies, mate!", "Run! Get on the tram! Get on the tram!", "That's me next-door neighbour! Kev! Kev, stop it!", "Don't look at it! Just leg it!"]}
L['bristol'] = {
 'greet': ["Alright, my luvver?", "Wasson, me babber?", "Alright, mate? Gert lovely day.", "How bist, mate?", "Alright, my babs?", "Cheers, drive. Oh, sorry. Force of habit.", "Mornin', me old mucker.", "Mind how you go, my love."],
 'chat': ["Gert big queue for the pasties today. Right round the corner, it was.", "I cycled up Park Street once. Never again, mind.", "He lives on a boat now. Says it's freedom. It's damp, that's what it is.", "Where's that to, then? I never heard of it.", "That's a new mural, that is. Last week it was a badger.", "Did you see the balloons this mornin'? One of 'em nearly had our chimney.", "I likes a cider, but that cloudy stuff'll take your legs.", "They tried to sell me a coffee with mushrooms in it.", "Me uncle works down the docks. Hands like shovels, he's got.", "It's all uphill, this city. Even the way back.",
  "She's gone vegan. Lasted till the bacon came out.", "That suspension bridge gives me the willies, that does.", "I had the bus driver's life story this mornin'.", "Seagull nicked me whole sausage roll. Paper bag and all.", "He's got a gert posh house up Clifton now.", "It's macky, that thing. Absolutely macky.", "We'm off down Weston Sunday, if it don't rain.", "I asked for a cheese toastie. He gave me a lecture."],
 'row': ["You're talkin' out your hat, you are!", "That was mine and you knows it!", "I int movin' till you says sorry!", "Don't you dare walk off on me!", "You great daft lump! Look what you done!", "Every time! Every single time, you does this!", "Go on, then! Take it! Choke on it!"],
 'drunk': ["I've only had two. [hiccups] Two jugs.", "This here cider's got bits in. I likes the bits.", "Who's turned the hill up?", "I loves you, I do. I loves that wall and all.", "I'm gonna swim home. Which way's the harbour?"],
 'bump': ["Mind out, my babber!", "Watch where you'm goin'!", "Oi! That's me foot, that is!", "Easy now!"],
 'hit': ["Argh! Me arm! That's me pint arm!", "What was that in aid of?", "Ow! You great bully!"],
 'flee': ["He's got a gun! Get in, get in!", "Run, my love, run!", "Somebody get help! Anybody!", "Get away from the road! Get away!"],
 'horn': ["Shift that heap, will you!", "I int got all day, my luvver!", "Have you got the handbrake on or what?", "There's a pedal for that!", "You'm on the wrong side, you daft beggar!"],
 'phone': ["Yeah, I'm down the harbourside. By the big crane.", "No, the other one. The other one, mum.", "I'll be back for tea. What is it? Oh. I might be late.", "Hang on, there's a bloke on a unicycle.", "He's what? Up a tree? Again?"],
 'watch': ["Gert big punch, that was!", "Leave him be, he's had enough!", "Ooh, I felt that from here!"],
 'thief': ["Stop her! She's had me purse away!"],
 'rain': ["That's come in off the channel, that has.", "I only just put the washin' out."],
 'zed': ["It's eatin' him! It's eatin' him alive!", "They'm dead! They'm all dead!", "Get off my husband! Get off him!", "Oh, that's Sandra. Sandra, love, put him down!", "Run for the boats! Quick!", "He's bit me! He's only gone and bit me!"]}
L[''] = {
 'greet': ["Hello there. Lovely morning.", "Alright, my friend?", "Hi. You okay?", "Good afternoon to you.", "Nice day, isn't it?", "Hello, love.", "Alright, buddy?", "Evening, all.", "Hiya!", "You keeping well?", "Hey, how are you doing?", "Morning, neighbour."],
 'chat': ["The Oracle's packed today. You can't move in there.", "I'm only popping in for one thing. Famous last words.", "They've changed the bus times again. Nobody told the driver.", "I've got a dentist at three and I've just eaten a toffee.", "He's doing up the bathroom. It's been two years.", "I saw a heron by the canal this morning. Just standing there, judging me.", "My neighbour's got a new drum kit. I've got a new headache.", "Festival weekend's coming. Hide your wellies.", "She's started baking. Our kitchen looks like a snowstorm.", "Did I turn the iron off? I did. Did I?", "The dog ate my parking ticket. He's never been more use.", "I had a salad for lunch. I'm still thinking about chips.",
  "I've been trying to cancel that gym for three years.", "There's a new coffee place. It's next to the other two new coffee places.", "I told the kids five minutes. That was an hour ago.", "It's always the self-checkout. Unexpected item, my foot.", "I walked past my old school. It looked so small.", "He's learning the bagpipes. Pray for us.", "I'm not lost. I'm just taking the scenic route.", "Do you think that cloud looks like a duck?", "I bought a plant yesterday. It's already given up.", "Everyone's on their phone. Me too, to be fair.", "I found a tenner in my coat. Best day of the week.", "They're having another baby. That's five. Five!", "I said I'd be there at eight. I didn't say which day.", "My train was cancelled because of a leaf. One leaf."],
 'row': ["That is not what I said and you know it!", "I am not shouting! This is my normal voice!", "You forgot my birthday! Again!", "Give me one good reason. One!", "Oh, very mature! Very grown up!", "I waited two hours for you in the rain!", "You always do this! Always!", "It was one job! You had one job!", "Don't you dare bring my sister into this!", "Fine! Fine! We'll do it your way, then!"],
 'drunk': ["I think I left my dignity in the kebab shop.", "Is it me, or is everything a bit wobbly?", "I'm not singing. This is just how I breathe.", "Somebody's moved my house.", "One more for the road. Where's the road?", "You've got lovely eyebrows, you have.", "I'm going to call her. I shouldn't call her. I'm calling her."],
 'bump': ["Oh! Sorry. Actually, no, that was you.", "Hey! Some of us are walking here!", "Personal space, please!", "Did you just push me?", "Slow down, will you?", "Ouch, my toe!", "Honestly! Some people!", "Look up from your phone!"],
 'hit': ["Agh! What is the matter with you?", "My arm! I think it's broken!", "Please, somebody help me!", "Ow! That really hurt!", "I'm calling the police on you!", "Why would you do that?"],
 'flee': ["Get out of here! Everybody, get out!", "He's coming this way! Run!", "Oh no, oh no, oh no!", "Hide! Quick, hide!", "Someone stop him!", "Leave us alone!", "Keep running! Don't look back!"],
 'horn': ["Move! The light's green!", "Unbelievable! Did you see that?", "Use your mirrors!", "I'm late enough as it is!", "Where on earth are you going?", "That's my lane! My lane!", "Did you even look?", "Thank you! Finally!"],
 'beeped': ["All right, all right! I'm going!", "You nearly gave me a heart attack!", "Beep yourself!", "I've got right of way, mate!", "What? What did I do?", "Is that thing stuck?", "Yes, very loud. Well done.", "There's no need for that!"],
 'phone': ["I'm on the bus. No, the other bus.", "Can I call you back? I'm in the middle of the road.", "It's under the sink. Behind the thing. No, the other thing.", "Yes, I'd like to speak to a human, please.", "I sent you a photo. Is that a rash or is that jam?", "You're on mute. You're on mute! You're... oh, it's me.", "I'm two minutes away. Order me the usual."],
 'watch': ["Somebody stop them!", "Oh, that looked painful.", "I'm filming this. I'm definitely filming this.", "Break it up, you two!", "Is this for a film?"],
 'thief': ["Hey! That's mine! Come back!", "Stop! He's taken my bag!"],
 'rain': ["I hung the washing out. Of course I did.", "There goes the barbecue.", "The forecast said sunny. Sunny!", "I should have stayed in bed."],
 'angry': ["You have picked the wrong person today!", "Right, that's it!", "Push me again! Go on!", "Do you know who I am?", "I've been waiting all week for this!", "Let's go, then! Right here!"],
 'zed': ["Oh my God, what is that thing?", "It's biting her! Do something!", "They're coming back to life! Run!", "Don't let it touch you!", "Mum! Mum, get in the car!", "He was dead! I saw him! He was dead!", "Help me! Please, help me!", "Get it off! Get it off!", "Shut the door! Shut the door, they're coming!", "What's happening to everyone?"]}
# the police, in the accent of their city; the chase through a loudhailer
PT = {'police_chase': 'urgent, shouting, through a loudhailer', 'police_foot': 'shouting, running, out of breath', 'police_radio': 'flat police radio', 'police_shots': 'panicked, shouting', 'police_hit': 'in pain, gasping'}
COP = {
 '': {'police_chase': ["Pull over! We have your registration!", "Slow down! There are children about!", "Stop the car, now! This ends here!", "You're going to hurt someone! Pull over!", "Last warning! Stop the vehicle!", "Lose the attitude and pull over!", "All units are behind you! Give it up!", "Hands on the wheel and stop!", "We can do this all day, mate! Can you?", "Brake! Brake, you lunatic!", "You just hit a police car! Are you mad?", "Take the next left and stop!"],
  'police_foot': ["He's gone down the alley! Cut him off!", "You can't outrun a radio, mate!", "Stop! I've got a dodgy knee!", "Stay down! Do not move!", "That's far enough! Stop!", "Come here, you!", "Show me your hands! Both of them!", "Give it up! You're surrounded!", "I am not running any further! Stop!", "Turn around! Slowly!", "Don't even think about it!", "Get on the floor, face down!", "You're under arrest! Obviously!", "Right, you've done it now!"],
  'police_radio': ["Control, he's just driven over a roundabout. Over the actual roundabout.", "All units, be aware, suspect has done this before.", "Any unit near the station, respond please.", "Suspect's description: male, twenties, terrible driver.", "Control, I've lost a wing mirror. And a wing.", "Roger that. Two minutes away.", "Suspect has changed vehicle. Repeat, changed vehicle.", "Be advised, he's going the wrong way down a one-way street."],
  'police_shots': ["Get down! Everybody down!", "He's reloading! Move, move!", "We need more people here, now!", "Cover me! I'm going round the side!", "Where's that armed unit?", "Drop the gun! Drop it!"],
  'police_hit': ["Ah! My shoulder!", "I'm down! I'm down!", "Man hit! Man hit!", "Tell my wife... I'm going to be late.", "Argh! He got me!"]},
 'london': {'police_chase': ["Oi! Lewis Hamilton! Pull it over!", "You're nicked, son! Stop the motor!", "Stop the car, sunshine! You ain't going nowhere!", "Leave it out and pull over!", "This is the Met! Stop your vehicle!", "You've got half of London behind you, mate!"],
  'police_foot': ["Oi! You! Stop right there!", "Come 'ere, you little toerag!", "You're having a laugh, ain't ya? Stop!", "Get on the deck! Now!", "Gotcha! No, I ain't. Stop!", "You're nicked, my son!"]},
 'liverpool': {'police_chase': ["Pull over, lad! Pull over now!", "Stop the car, soft lad! It's over!", "You're goin' nowhere, la! Stop!", "Ease off, will ya? You'll kill someone!", "Merseyside Police! Stop the vehicle!", "Are you tapped, lad? Pull over!"],
  'police_foot': ["Eh! You! Stand still!", "Stop runnin', lad! I've just had me dinner!", "Get down! Get on the floor, lad!", "Hands up! Go 'ed, get them up!", "I'm warnin' ya, lad! Stop!", "Don't be a divvy! Give it up!"]},
 'manchester': {'police_chase': ["Pull over, pal! You're done!", "Greater Manchester Police! Stop the car!", "Give over and stop, will you?", "You're doing my head in! Pull over!", "Nowhere left to go, mate! Stop!", "Slow down, you absolute lunatic!"],
  'police_foot': ["Oi, our kid! Stop right there!", "Stand still! Stand still, you muppet!", "I'm not chasing you all the way to Bolton!", "Get on the floor! Now, pal!", "You're nicked, mate! Behave!", "Stop, or you're getting tasered!"]},
 'bristol': {'police_chase': ["Pull 'er over, my babber! Now!", "Avon and Somerset Police! Stop the vehicle!", "Where's you off to, then? Stop the car!", "You int gettin' away! Pull over!", "Slow down, you daft beggar!", "That's enough! Stop the motor!"],
  'police_foot': ["Oi! Where you goin' to? Stop!", "Get down on the floor, my luvver! Now!", "I int runnin' up that hill after you!", "Stop right there, mind!", "You'm nicked! Stay still!", "Hands up! Both of 'em!"]}}
COPV = {'': ['3a0ee8957c9340b1bdeea180d72692a4', '8edb4df634734ed9aaf6eedb96f50879', 'bebd3797a58b4b3d9934bf86776b7d2b']}
def lines():
    out = []
    for city, cats in COP.items():
        pre = {'london': 'lon', 'liverpool': 'liv', 'manchester': 'man', 'bristol': 'bri', '': 'cty'}[city]; k = 0
        for cat, texts in cats.items():
            for i, t in enumerate(texts):
                sx = 'f' if k % 3 == 2 else 'm'; v = COPV[city][k % 3] if not city else CAST[city][sx][(k // 3 + 1) % 3]; k += 1
                d = {'id': f'{pre}_{cat}_59{i + 1:02d}', 'voice': v, 'sex': sx, 'cat': cat, 'tag': PT[cat], 'text': t}
                if city: d['city'] = city
                out.append(d)
    for city, cats in L.items():
        n = {'m': 2, 'f': 1}; pre = {'london': 'lon', 'liverpool': 'liv', 'manchester': 'man', 'bristol': 'bri', '': 'cty'}[city]
        for cat, texts in cats.items():
            for i, t in enumerate(texts):
                for sx in 'mf':
                    v = CAST[city][sx]; k = n[sx] % len(v); n[sx] += 1
                    d = {'id': f'{pre}_{cat}_{sx}59{i + 1:02d}', 'voice': v[k], 'sex': sx, 'cat': {'horn': 'driver', 'beeped': 'horn'}.get(cat, cat), 'tag': TAG[cat], 'text': t}
                    if city: d['city'] = city
                    out.append(d)
    return out
if __name__ == '__main__':
    from collections import Counter
    a = lines(); print(len(a), Counter(l.get('city', 'county') for l in a), sum(len(l['text']) for l in a), 'characters', len({l['id'] for l in a}))
