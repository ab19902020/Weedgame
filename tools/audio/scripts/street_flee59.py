"""A crowd that runs should not shout the same thing twice (25 December): more to say when people flee, when the dead walk and
when somebody walks into them. The first half of each list is men's, the second women's, so no two people share a line."""
from street_cities import CAST
from street_more59 import TAG
L = {
 'london': {
  'flee': ["Nah, I'm off! I'm off!", "Move it, bruv, move it!", "Sod the shopping! Run!", "He's coming! Don't stop!", "Leave the bags, Dave! Leave 'em!", "Not today! Not today, mate!",
           "Taxi! Taxi! Oh, just run!", "Mum! Mum, this way!", "Get off the street, now!", "I'm too young for this!", "Round the corner! Quick, babe!", "Someone stop him! Please!"],
  'zed': ["That ain't a drunk! That ain't a drunk!", "His jaw's hanging off! Run!", "Shut the gates! Shut the bloody gates!", "Every man for himself, bruv!",
          "Don't you touch me! Don't you touch me!", "She bit him! She just bit him!", "They don't stop! Why don't they stop?", "Get on the bus! Get on the bus!"],
  'bump': ["Two feet, two eyes, use 'em!", "You want to pay for this suit?", "Steady on, Usain!", "Ow! These are new shoes!", "Manners cost nothing, darling!", "Oi! I'm walking 'ere!"]},
 'liverpool': {
  'flee': ["I'm not stoppin' round for this, la!", "Go 'ed, run! Go 'ed!", "Down the jigger! Quick, lad!", "He's off his cake! Move!", "Me knees! I can't run on these knees!", "Get to the docks! Go on!",
           "Oh my days, get in the car, Shaz!", "I've left me bag! Forget the bag!", "Somebody do somethin'!", "Me heels! Hold me heels!", "Run, love, don't look at him!", "I'm ringin' me brother!"],
  'zed': ["He's got no face, lad! No face!", "They've got Tommo! They've got Tommo!", "Get on the ferry! They can't swim!", "Batter it! Batter it with somethin'!",
          "It's got me sleeve! Get it off!", "That's Mrs Doyle from the bakery!", "Lock the chippy! Lock the door!", "Oh God, there's loads of them!"],
  'bump': ["Do you mind, soft lad?", "Easy, la, I'm made of glass!", "Were you born in a barn?", "Eh! You've squashed me cob!", "Watch me hair, will ya!", "Oh, don't mind me, love!"]},
 'manchester': {
  'flee': ["Nah, I'm not havin' this! Run!", "Shift! Shift, shift, shift!", "Get on that tram! Go!", "He's proper lost it, him!", "Leg it down the ginnel!", "Forget your pint! Move!",
           "Oh my God, Becky, run!", "Don't film it! Run!", "He's comin' this way! Move!", "I can't breathe! Keep goin'!", "Not the kids! Get the kids in!", "Someone help us!"],
  'zed': ["He's been dead a week, him!", "It's bit me coat! It's bit me coat!", "They're all over Piccadilly!", "Don't let it get up! Don't let it up!",
          "That's our Karen! Karen, stop it!", "Its arm's come off and it's still comin'!", "Barricade the door! Quick!", "They're runnin'! Since when do they run?"],
  'bump': ["Where's the fire, pal?", "You're stood on me foot, mate!", "Behave yourself!", "Excuse me, I've a bad hip!", "Ow! Pack it in!", "Is this pavement not big enough?"]},
 'bristol': {
  'flee': ["I'm gone! I'm proper gone!", "Down the harbour! Go on!", "He's gert mental! Run!", "Drop it and run, mind!", "Up the hill! Oh, not the hill!", "Get in the van! Get in!",
           "Run, my babber, run!", "Where to? Anywhere! Go!", "Don't just stand there, love!", "I'm shakin'! Keep runnin'!", "Get the little ones in!", "Oh, I don't like this one bit!"],
  'zed': ["That's never human, that ain't!", "He's eatin' Gary! He's eatin' Gary!", "Over the bridge! Get over the bridge!", "They'm everywhere! They'm all over!",
          "Its eyes! Look at its eyes!", "Don't let it bite you, my love!", "She was dead! I seen her dead!", "In the pub! Get in the pub!"],
  'bump': ["Watch my cider!", "Oh, cheers for that, drive!", "Where's you off to in such a rush?", "Ow! Mind my elbow!", "Slow down, my lover!", "That was my good foot!"]},
}
def lines():
    out = []
    for city, cats in L.items():
        pre = {'london': 'lon', 'liverpool': 'liv', 'manchester': 'man', 'bristol': 'bri'}[city]; n = {'m': 1, 'f': 0}
        for cat, T in cats.items():
            for i, t in enumerate(T):
                sx = 'm' if i < len(T) // 2 else 'f'; v = CAST[city][sx]; k = n[sx] % len(v); n[sx] += 1
                out.append({'id': f'{pre}_{cat}_{sx}59c{i + 1:02d}', 'voice': v[k], 'sex': sx, 'cat': cat, 'tag': TAG[cat], 'text': t, 'city': city})
    return out
if __name__ == '__main__':
    a = lines(); print(len(a), sum(len(l['text']) for l in a), len({l['id'] for l in a}), len({l['text'] for l in a}))
