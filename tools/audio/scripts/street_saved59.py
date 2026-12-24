# The outbreak out in the open town: thanks from people pulled out of its jaws ('saved'), people who have been bitten and
# know what comes next ('bitten'), and police holding the line ('cop_zed'). Same cast as street_cities.py; recorded by
# cal_more.py with SCRIPT=street_saved59.
from street_cities import CAST
TAG = {'saved': 'breathless, shaking with relief', 'bitten': 'weak, in pain, terrified', 'cop_zed': 'shouting over gunfire, urgent', 'zed': 'terrified, screaming, running for their life'}
L = {
 '': {'zed': ["What is that? What is that thing?", "Lock the doors! Lock the doors!", "She was dead! I saw her, she was dead!", "Don't stop! Don't look back!", "It's got my sleeve! It's got my sleeve!", "Mum! Mum, run!", "Is this a film? Tell me this is a film!", "They bite! Don't let them near you!"],
      'saved': ["Oh, thank God. Thank you. Thank you!", "It had me. It actually had me!", "You saved my life! Behind you, mind!", "I owe you a pint. I owe you a whole pub.", "Is it dead? Is it properly dead?", "I thought that was it. I thought I was dinner."],
      'bitten': ["It's only a scratch. It's only a scratch, I swear.", "I feel cold. Why am I so cold?", "Don't tell my kids. Please.", "It's in my arm. I can feel it moving."],
      'cop_zed': ["Aim for the head! Aim for the head!", "Contact front! They're not going down!", "Fall back! Fall back to the van!", "Get indoors! Lock your doors!", "Control, we're being overrun!", "That's Sergeant Miller! Hold your fire! No, don't hold it!", "Reloading! Cover me!", "Get behind the line! Behind the line!", "Where's our backup? Where is everybody?", "I did not sign up for this!", "One more on your left! Your left!", "They never covered this at Hendon!", "Sir! Madam! Whatever you are! Stay back!", "I've got half a mag left!", "Keep them off the crowd!", "That one's still got his lanyard on!"]},
 'london': {'zed': ["That's my postman! He's lost half his face!", "Down the Tube! No, not down the Tube!", "Call the Old Bill! They are the Old Bill?", "I only popped out for milk!", "His arm's come off, look! His arm!", "He's munching on her like a kebab!"], 'saved': ["Cheers, geezer! I was a goner!", "You're a diamond, you are! A proper diamond!", "Bless ya, darling. Now let's scarper!", "He was gonna have me face off! Ta, mate!"], 'bitten': ["Little nip, that's all. I've had worse on the Central line.", "Oh, I don't feel too clever."]},
 'liverpool': {'zed': ["Me nan's one of them! Me nan!", "They're eating everyone on Bold Street!", "Shut the door, lad! Shut the door!", "Its jaw's hanging off, la!", "I've got a bad knee! Wait for me!", "Get up the cathedral! Go, go, go!"], 'saved': ["Ah, you're boss, lad! You're an absolute hero!", "Jesus, I nearly died then! Ta, love!", "He tried to eat me, la! Eat me!", "Sound, that. Proper sound. Now run!"], 'bitten': ["It's only nipped me, lad. I'm fine. I'm fine.", "Tell me ma I love her, will ya?"]},
 'manchester': {'zed': ["It's worse than a Saturday on Deansgate!", "He's chewing his leg! He's chewing it!", "Our Darren's gone! He's gone grey!", "Get in the Arndale! Shut the shutters!", "They don't stop! Why don't they stop?", "I knew that kebab van were dodgy!"], 'saved': ["Nice one, pal! I thought I was brown bread!", "You absolute legend! Come here! No, don't, run!", "Ta, our kid. I owe you big time.", "He had me by the hood! By the actual hood!"], 'bitten': ["It's nowt. It's just a bite. It's nowt.", "I'm not right, me. I'm really not right."]},
 'bristol': {'zed': ["They'm all dead, my babber! All of 'em!", "'E's got 'is guts out! 'Is actual guts!", "Get up Park Street! They can't do hills!", "Where's our mum to? Mum!", "That int cider, that's blood, that is!", "Gurt big teeth, look! Run!"], 'saved': ["Cheers, my luvver! You saved me bacon!", "Gert lush, that was! Thank you!", "I were nearly 'is tea, I were!", "Proper job, mate! Now leg it!"], 'bitten': ["'E's only gone an' bit me, 'ant he.", "I d'feel ever so queer, my babber."]}}
def lines():
    out = []
    for city, cats in L.items():
        n = {'m': 0, 'f': 2}; pre = {'london': 'lon', 'liverpool': 'liv', 'manchester': 'man', 'bristol': 'bri', '': 'cty'}[city]
        for cat, texts in cats.items():
            for i, t in enumerate(texts):
                for sx in ('mf' if cat != 'zed' or not city else 'mf'[i % 2]):
                    v = CAST[city][sx]; k = n[sx] % len(v); n[sx] += 1
                    d = {'id': f'{pre}_{cat}_{sx}5{"8" if cat == "zed" else "9"}{i + 1:02d}', 'voice': v[k], 'sex': sx, 'cat': cat, 'tag': TAG[cat], 'text': t}
                    if city: d['city'] = city
                    out.append(d)
    return out
if __name__ == '__main__': print(len(lines()), len({l['id'] for l in lines()}))
