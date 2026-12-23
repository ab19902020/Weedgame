# What people say in the street, city by city, in the local way of talking. Each line is recorded by one man and one
# woman from that city's cast (Fish Audio library voices picked for the accent), with the category's delivery as an
# expression tag. tools/audio/city_vo.py records them.
CAST = {
    'london': {'m': ['12b9cf3b5adf4071a123c19cba476437', '2dce723ccdb24788a6b982cac31f0ff1', 'fa0e8bf1078d4e86bc86f18a2f32bb41', '69b4978330e142b78a5d056641f95e1d', '221432b38e1143f3b343f0b3ab995b5e'],
               'f': ['98778b2066ea4b078b8311f33a9df74e', '3a3a07b7371c4f36910dcc2bb5879cd1', '6bc2c35614c34088b8d3f41495a6fa1d']},
    'liverpool': {'m': ['5fb8ae1a91bc40c5b373130b36008cef', '76582e37d2b34a1ba6b59b9384f4f799', '466c0945d7134fc6b6b287b17b28c42b', '2a19b951c7dc46519af1cf15853f33d4', '05228c00cb8343309c6de3ba57c2b849'],
                  'f': ['b97e849ccb5c47f099911d1d2d9ac5c2', 'df26723678a54124b3f7a75d766653b0', '176ced24de294f519d72dfb5a13c3bce']},
    'manchester': {'m': ['34c476fd20854f4ba7c64e0900263b6a', '634e6629202a4dd3980042fc8008e88f', '1b2b946ae6ec4929918b4c5cecff9932', 'bcfabf166caa49f38cecc206ef0a1bda', '956dee2956e24cf9a2034a56149bb9ce'],
                   'f': ['8d9036ef62504f079589e308dfb99378', '1dc4d62d246b409aa4c54ae4bcefc065', '614ceb2e6e8d48b7b5037acc4340b0f3']},
    'bristol': {'m': ['abf854320b8c4da68418b4d3643b1ed4', '01a62e214c94414c8a264a624575b423', 'cb748f9e68804ca48b178d2ee99c866a', 'f70c2536ce3f41938b83a1090c6e5490', 'd9a969bfdaa74762b53396210077a92c'],
                'f': ['6d9425bc5d334699b295e2bcfcc48f04', 'd41afa19ce67410aa166cba260999630', '1dbdca147eca46e992a63b8d0ebe5755']},
    '': {'m': ['704c5fae399d423ab34cddfef5730b6f', 'a458fc6851c740308317659373976025', '8edb4df634734ed9aaf6eedb96f50879', 'b5106807aff24e78b870598961af8e93', '08b4100b4c3747fe84ed8b57d26a95ba'],
         'f': ['6d5bb0acab55498783ab00bacef0c700', 'bebd3797a58b4b3d9934bf86776b7d2b', '7c071b6011834577bd104f3ee8127011']},
}
TAG = {'greet': 'friendly, passing in the street', 'chat': 'chatting to a friend, natural, animated', 'row': 'furious, shouting, arguing in the street', 'drunk': 'very drunk, slurring, cheerful',
       'bump': 'annoyed, startled', 'hit': 'in pain, shocked', 'flee': 'terrified, screaming', 'horn': 'angry driver, shouting out of the car window', 'phone': 'talking on the phone, natural',
       'watch': 'excited, calling out, watching a street fight', 'thief': 'panicked, shouting for help', 'rain': 'grumbling, caught in the rain'}
L = {}
L['london'] = {
 'greet': ["Alright, guv?", "Wotcha, mate.", "Morning, treacle.", "'Ow's it going, geezer?", "Alright, darlin'? Lovely day for it.", "You alright, bruv?", "Evening, squire.", "Oi oi! How's tricks?"],
 'chat': ["I said to him, you're having a giraffe, mate. Four pound eighty for a coffee!", "Northern line's up the spout again. Forty minutes I stood there.", "She's moved out to Essex now. Says she can't sleep without the traffic.",
  "I'm cream crackered, I am. Been up since four for the market.", "Did you see West Ham Saturday? Absolute pony.", "Have a butcher's at that! That weren't there last week.", "Me old man's on the dog and bone all day long. Does my head in.",
  "They want two grand a month for that flat. You couldn't swing a cat in it.", "He's brown bread if his missus finds out, I'm telling ya.", "Pie and mash, and don't forget the liquor. Proper grub, that.",
  "I ain't being funny, but that congestion charge is daylight robbery.", "Thames looks lovely this time of day, don't it? Till you smell it.", "My nan was born in the sound of Bow Bells. Proper old school.",
  "He come round ours for a cuppa and stopped till midnight.", "Nah, south of the river? This time of night? You must be joking.", "You going down the boozer later? First round's yours, sunshine."],
 'row': ["You're having a laugh, ain't ya?", "Do me a favour and jog on, you mug!", "You owe me two hundred quid, you slippery git!", "Don't you mug me off! Not on my own street!", "Say that again! Go on, say it to me boat race!",
  "You lying toerag! I saw you with me own eyes!", "Leave it out! I never touched your motor!", "You couldn't lie straight in bed, you melt!", "Shut your north and south for one minute, will ya?", "Oh, it's always somebody else's fault with you, innit!",
  "I ain't scared of you, you muppet! Come on then!", "Get out my face before I lose my temper!"],
 'drunk': ["I love this city, I do. I bloody love it.", "Who moved the tube station? [hiccups] It was right here.", "One more pint. Just the one. Then I'm off home, honest.", "Taxi! Oi, taxi! [laughs] That's a bus, innit.",
  "You're my best mate, you are. What's your name again?", "I ain't drunk. The pavement's wonky.", "Where's me kebab? [gasps] Somebody's nicked me kebab!", "Shhh! Don't tell the missus!", "I could have been a professional, you know. Had trials at Orient."],
 'bump': ["Oi! Watch it, mate!", "You got eyes, ain't ya?", "Mind out, you plonker!", "What's your game, eh?", "Do you mind? Cheeky sod!"],
 'hit': ["Argh! You're off your nut!", "Ow! Me Gregory!", "What was that for, you nutter?", "Agh! Leave off!"],
 'flee': ["He's got a shooter! Leg it!", "Run! Bloody hell, run!", "Somebody call the Old Bill!", "Get away from him! He's lost the plot!"],
 'horn': ["Shift it, you doughnut!", "Some of us have got jobs to go to!", "Get out the bleedin' road!", "Oi! It's green, sunshine! Green!", "Where'd you learn to drive, the dodgems?"],
 'phone': ["Yeah, I'm five minutes away. [pause] Alright, I ain't left yet.", "Nah, nah, listen. Listen. Put your mum on.", "I'm on the high street, by the station. You can't miss me.", "What do you mean you've sold it? That was me dad's!", "Yeah, love. Milk, bread and a bit of ham. Got it."],
 'watch': ["Go on, my son! Give it some!", "Oi, they're having a right punch-up!", "Leave it, lads! It ain't worth it!", "Quick, get your phone out. This is going online.", "Somebody break it up before he gets hurt!"],
 'thief': ["Oi! Stop him! He's nicked me bag!", "Thief! Come back here, you toerag!"],
 'rain': ["It's coming down in stair rods, innit.", "Typical. Left me brolly on the tube."]}
L['liverpool'] = {
 'greet': ["Alright, la?", "Y'alright, love?", "Alright, lad?", "Y'alright, queen?", "Alright, mate, how's it goin'?", "Hiya, babe. You okay, hun?", "Sound, lad. You?", "Mornin', love. Boss day, isn't it?"],
 'chat': ["It was boss, la. Proper boss. Best night I've had in ages.", "I'm made up for her, honest. Dead made up.", "He's only gone and got a job on the docks, hasn't he?", "I'm not goin' all the way to town for that. Get it in the Asda.",
  "Were you at the match? Me voice is gone, lad.", "You can't beat a bowl of scouse with red cabbage. Me nan's, like.", "She was in her rollers, doin' the big shop, not a care in the world.", "That ferry was freezin'. I thought me ears were comin' off.",
  "Red or blue? Go 'ed, then. Choose your words carefully.", "Me head's wrecked, la. The kids were up at five.", "He gave it loads, then he went home to his mum.", "It's dead expensive, that. I said, you're jokin', aren't you?",
  "We went for a bevvy on Mathew Street and never got in till four.", "The Liver Birds have got a better view than my flat, I'll tell you that.", "Giz a bit of your butty, will ya? I'm starvin'.", "Ah, he's sound, him. Do anythin' for anyone."],
 'row': ["Are you messin', lad? Are you actually messin'?", "Do one! Go 'ed, do one!", "You're a proper whopper, you!", "Who d'you think you're talkin' to, soft lad?", "That's me money and you know it!", "Don't be gettin' wide with me, lad!",
  "I'll knock you into the Mersey, I swear down!", "You've got some cheek, you have! Some cheek!", "Behave yourself! I never said nothin' of the sort!", "You're doin' my head in, la! Proper doin' it in!", "Say it to me face! Go 'ed, I'm stood here!", "Calm down? I'll give you calm down!"],
 'drunk': ["I'm not even bevvied, la. [hiccups] I've only had nine.", "Eh. Eh. You're sound, you. You're dead sound.", "Where's the chippy? Which way's the chippy, lad?", "We're the best team in the wooorld! [laughs]", "Me shoes are killin' me. I'm walkin' home barefoot, I don't care.",
  "Tell our Kev I love him. [sniffs] I never tell him.", "Who put that lamp post there? That's dead dangerous, that.", "One more, go 'ed. One more and I'm gettin' off.", "I'm the king of this city, me! Ask anyone!"],
 'bump': ["Eh, watch where you're goin', lad!", "Are you blind or what?", "Calm down, soft lad!", "Ay! Me arm!", "'Scuse you, love!"],
 'hit': ["Ah, ay! What was that for?", "You're not right in the head, you!", "Ow! Get off us!", "Agh! Me nose!"],
 'flee': ["He's got a gun! Leg it, la!", "Run, for God's sake, run!", "Somebody ring the bizzies!", "Get off! Get away from us!"],
 'horn': ["Shift, will ya? Me tea's goin' cold!", "Come 'ead! Move it!", "Are you parkin' there or what, lad?", "What are you doin', you whopper?", "Learn to drive, soft lad!"],
 'phone': ["I'm by the Liver Building. The Liver Building! With the birds on!", "No, Mum. No. I've had me tea, honest.", "He never! He never said that! What did you say?", "Tell him he can do one. No, actually, put him on.", "I'll be there in ten, la. Get us a bevvy in."],
 'watch': ["Go 'ed, lad! Go 'ed!", "Ay, it's kickin' off over here!", "Leave him, he's not worth it!", "Are you filmin' this? Tell me you're filmin' this.", "Someone split them up, will ya?"],
 'thief': ["Stop him! He's robbed me bag!", "Come back here, you little scally!"],
 'rain': ["Ah, it's lashin' down now, la.", "Me hair! It took me an hour, this!"]}
L['manchester'] = {
 'greet': ["Alright, our kid?", "Y'alright, cock?", "Now then, pal.", "Hiya, love. Y'alright?", "How do, mate?", "Safe, our kid.", "Mornin', chuck.", "Ey up, pal. You good?"],
 'chat': ["It's mint, that place. Proper mint.", "I'm not bein' funny, but it's always rainin' when I've washed me hair.", "The tram were rammed. I had some lad's armpit in me face.", "He thinks he's proper mad for it, him. He's forty-six.",
  "I'm just nippin' to the shop for some barms. You want owt?", "Are you red or blue, then? Don't say neither.", "They've built another tower. That's about nine this week.", "Me mam says it were better when it were all mills.",
  "I've got a right cob on today. Don't talk to me till I've had a brew.", "Chips, cheese and gravy, that's all I want from life.", "We saw this band down the Northern Quarter. Dead good, they were.", "I were sweatin' cobs on that dance floor.",
  "She's buzzin', her. Got that job in Salford.", "It's only drizzle. That's not rain. Take your hood down.", "He give it the big I am, then he legged it.", "Sorted, that. I'll see you at the Arndale at two."],
 'row': ["You what? You what, pal?", "Do one, you absolute helmet!", "Are you for real? Are you actually for real?", "You're windin' me up now, our kid. Pack it in!", "Where's me money, you muppet?", "Don't you dare talk about me mam!",
  "You're a wrong 'un, you! Always have been!", "Come on then, big man! Let's have it!", "Shut your cakehole and listen!", "That were my parkin' space and you know it!", "I'm not havin' it! I'm just not havin' it!", "You've got a face like a slapped backside and all!"],
 'drunk': ["I'm buzzin', me. [hiccups] I'm absolutely buzzin'.", "Who's mad for it? [laughs] Me!", "Have you got a light, our kid? Have you got a kebab?", "I'm not steamin'. You're steamin'.", "I've lost me coat. [sighs] I loved that coat.",
  "Come 'ere. Come 'ere. You're a top lad, you.", "Last tram's gone, hasn't it? Right. We're walkin' to Bury.", "Shall we go to another one? Shall we? Let's go another one!", "I can dance, me. Watch this. Watch. [grunts] Ow."],
 'bump': ["Oi, watch it, pal!", "You what, mate?", "Mind where you're goin', you helmet!", "Flippin' 'eck, careful!", "Are you blind, love?"],
 'hit': ["Ow! What you doin', you nutter?", "Argh! Me jaw!", "You're off your head, pal!", "Get off me!"],
 'flee': ["He's got a gun! Leg it!", "Run, our kid! Run!", "Someone ring the police! Quick!", "Get away! He's lost it!"],
 'horn': ["Come on, pal, it's not a car park!", "Shift your motor!", "What you doin', you muppet?", "I've got frozen food in here!", "Green means go, love!"],
 'phone': ["I'm outside the Arndale. No, the other side.", "What d'you mean, you're in Leeds? Why are you in Leeds?", "Yeah, put kettle on, I'm ten minutes off.", "He said what? No. No way. He's dead, him.", "Mam, I can't talk, I'm on me way to work."],
 'watch': ["Go on, our kid! Chin him!", "It's all kickin' off here, this is mint.", "Leave it, lads! It's not worth it!", "Get it on your phone, quick!", "Someone stop them, honestly, grown men!"],
 'thief': ["Stop him! He's had me bag away!", "Oi! Come back, you robbin' little scrote!"],
 'rain': ["It's rainin'. What a shock.", "It's that fine rain. The sort that soaks you through."]}
L['bristol'] = {
 'greet': ["Alright, my luvver?", "Alright, me babber?", "Alright, mind?", "How bist, me old mucker?", "Where's you to, then?", "Mornin', my lover. Gert lush day.", "Alright, bud?", "Wasson, me babber?"],
 'chat': ["That cider was gert lush, mind.", "Where's that to, then? Up Clifton?", "I walked all the way up Park Street. My legs is gone.", "Cheers, drive! That's what I says every time. Costs nothin'.", "They've gone and painted another house pink. I likes it, mind.",
  "He only went over the bridge the once, and he hated it. Couldn't look down.", "See them balloons this mornin'? Hundreds of 'em. Proper job.", "I'm goin' down the harbour for a bit of fish. You comin' or what?", "Somebody's done a gert mural on the end of our house. I never asked for it, mind.",
  "He's on the boats, inne? Been on 'em years.", "I can't be doin' with that hill again. I'll get the bus.", "That's an ideal idea, that is.", "Our mum makes proper faggots and peas, she do.", "Rovers or City? Careful how you answers that.",
  "You wants to see the price of a pint on the waterfront. Disgustin'.", "Slider's broke at the park, so all the kids is mopin'."],
 'row': ["Don't you come the big 'un with me, mind!", "You owes me money, and I wants it now!", "You're doin' my head in, you are!", "Get on out of it, you gert lummox!", "I never said that! You knows I never!", "You're a liar, and your brother's a liar and all!",
  "You wants to calm down, my babber, before I calms you down!", "What's you lookin' at, eh? What's you lookin' at?", "That's my spot! I always parks there!", "Come on then! I'll have you, mind!", "You're takin' the mick, you are! Proper takin' it!", "Shut your gob for one minute and listen!"],
 'drunk': ["I only had a couple of ciders, mind. [hiccups] Couple of gallons.", "I loves it here, I do. I proper loves it.", "Where's I to? Where's home to?", "Zider! I wants more zider!", "That bridge is movin'. I'm tellin' you, that bridge is movin'.",
  "Cheers, drive! [giggles] This int a bus, is it?", "You're lush, you are. You're all lush.", "I'm just goin' to have a little sit down. Right here.", "Don't tell our mum, mind."],
 'bump': ["Oi, mind out, my babber!", "Watch where you're to!", "Steady on, mind!", "You walked right into I!", "Careful, you gert lump!"],
 'hit': ["Ow! What's that for, then?", "Argh! You're cracked, you are!", "Get off, mind! Get off!", "Ow, my head!"],
 'flee': ["He's got a gun! Run, mind!", "Get out of it, quick!", "Somebody ring the police!", "Leg it! He's lost his mind!"],
 'horn': ["Come on, my luvver, shift it!", "What's you doin', you gert wazzock?", "Some of us got to get up Gloucester Road!", "Mind out, will you!", "You drives like my nan, and she's dead!"],
 'phone': ["I'm down the harbourside. Where's you to?", "No, the big bridge. The big 'un. You can't miss it.", "I'll be back for my tea, mind. Don't let the dog have it.", "He never! Well, I'll go to the foot of our stairs.", "Yeah, get us a pasty, would you? Get us two."],
 'watch': ["Go on, my babber, get stuck in!", "Ooh, it's all goin' off down here, mind.", "Leave it out, you two! Grown men!", "I'm gettin' this on my phone.", "Somebody wants to stop they two."],
 'thief': ["Stop him! He've took my bag!", "Come back here, you thievin' toad!"],
 'rain': ["It's tippin' down, mind.", "That's a proper Bristol drizzle, that is."]}
L[''] = {   # the county: the moments it had no words for
 'row': ["You are unbelievable, do you know that?", "Don't walk away from me when I'm talking to you!", "I want my money back, and I want it today!", "You said Thursday! It's always Thursday with you!", "How dare you! How dare you say that!", "I have had it up to here with you!",
  "Oh, give it a rest! You're embarrassing yourself!", "Come on then, if you think you're hard enough!"],
 'drunk': ["I'm fine. I'm absolutely fine. [hiccups] Which way's the floor?", "Best night ever. Best night ever, mate.", "I'm never drinking again. [pause] What time do they open?", "Has anyone seen my other shoe?", "You know what your problem is? [pause] I've forgotten.", "Last train's gone. Brilliant. Absolutely brilliant."],
 'watch': ["Whoa, they're actually fighting!", "Leave it! He's not worth it!", "Are you getting this on video?", "Someone should call the police."],
 'thief': ["Stop! He's got my bag! Stop him!", "Thief! Somebody stop him!"],
 'phone': ["Hiya. Yeah, just walking into town now.", "No, I sent it Tuesday. Check your junk.", "Can you hear me? You're breaking up. Hello?", "I'll ring you back, I'm just going in the shop."]}

def lines():
    """[{id, voice, sex, cat, city, tag, text}] : each text by one man and one woman, the voices taken in turn"""
    out = []
    for city, cats in L.items():
        n = {'m': 0, 'f': 0}; pre = {'london': 'lon', 'liverpool': 'liv', 'manchester': 'man', 'bristol': 'bri', '': 'cty'}[city]
        for cat, texts in cats.items():
            for i, t in enumerate(texts):
                for sx in 'mf':
                    v = CAST[city][sx]; k = n[sx] % len(v); n[sx] += 1
                    d = {'id': f'{pre}_{cat}_{sx}{i + 1:02d}', 'voice': v[k], 'sex': sx, 'cat': 'driver' if cat == 'horn' else cat, 'tag': TAG[cat], 'text': t}
                    if city: d['city'] = city
                    out.append(d)
    return out

if __name__ == '__main__':
    from collections import Counter
    a = lines(); print(len(a), Counter(l.get('city', 'county') for l in a), sum(len(l['text']) for l in a), 'characters')
