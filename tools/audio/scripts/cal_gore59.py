"""More for Cal to say over the dead and with a blade in his hand (dev-59, second helping)."""
import cal_more59 as M
VOICE = M.VOICE
D = {
 'zed_kill': [('disgusted', "Oh, that's minging."), ('disgusted', "Ugh, it's leaking."), ('laughing', "Ha! Did you see him drop?"), ('disgusted', "Oh, that stinks! What did you eat?"),
  ('confident', "Next customer, please!"), ('disgusted', "It's got under my fingernails. Lovely."), ('sarcastic', "Get well soon, mate."), ('angry', "Stay down! How hard is that?"),
  ('disgusted', "I just ate, man. I just ate."), ('sarcastic', "He was looking a bit peaky anyway."), ('excited', "Get in! One less!"), ('nervous', "Is he dead? Is he dead dead?"),
  ('sarcastic', "No flowers, by request."), ('confident', "Bite that, bruv."), ('disgusted', "Oh, he's gone all runny."), ('laughing', "He went down like a sack of spuds!"),
  ('sad', "He had a work badge on. Poor Keith."), ('angry', "That's for the jacket!"), ('sarcastic', "Ashes to ashes, mate. Mostly mush."), ('confident', "Too slow, stinker. Way too slow."),
  ('disgusted', "Why are they always wet?"), ('excited', "And he's off! And he's down!"), ('relieved', "Close. That was far too close."), ('sarcastic', "Don't get up on my account."),
  ('disgusted', "Oh, that's nasty. That's really nasty."), ('confident', "Back in your box."), ('laughing', "Should have called in sick, mate!"), ('disgusted', "I can taste that. Why can I taste that?")],
 'zed_gore': [('shocked', "His arm! His arm's come clean off!"), ('disgusted', "Oh, he's still blinking. Stop blinking!"), ('disgusted', "That's lasagne. That is just lasagne."), ('shocked', "You can see right through him!"),
  ('disgusted', "There's a bit on my lip. There's a bit on my lip!"), ('sarcastic', "Anyone lose a leg? Going spare."), ('disgusted', "Oh, that's nasty! It's all hanging out!"), ('laughing', "He's legless! Literally!"),
  ('disgusted', "That's never coming out of these jeans."), ('shocked', "Half of him's still crawling! Half!")],
 'zed_head': [('excited', "Pop! Like a melon!"), ('disgusted', "Oh, there's teeth everywhere."), ('laughing', "Use your head, mate. Oh, you can't!"), ('confident', "That's how you do it. In the head."), ('excited', "Bang on! Right in the face!"),
  ('sarcastic', "Paracetamol won't touch that."), ('disgusted', "His eye's rolled off. Leave it, Cal. Leave it."), ('confident', "Headache's gone now, innit?")],
 'zed_melee': [('angry', "Get off me, you rotter!"), ('disgusted', "It's stuck! The knife's stuck in him!"), ('angry', "In you go!"), ('confident', "Sliced and diced, bruv."), ('disgusted', "I felt that crunch. Oh, I felt that."), ('angry', "Want some more? Have some more!"),
  ('confident', "Straight through. Like butter."), ('excited', "Rambo, eat your heart out!"), ('disgusted', "Up close is worse. Up close is so much worse."), ('sarcastic', "Just a little off the top, sir?")],
 'stab': [('whispering', "Easy. Easy. Down you go."), ('cold', "You should have walked away."), ('disgusted', "Oh, that's a lot of blood. That's a lot."), ('nervous', "Wipe the handle, Cal. Wipe the handle."), ('cold', "Nothing personal, mate."),
  ('whispering', "Not a sound."), ('disgusted', "Ugh, it's all warm."), ('confident', "In and out. Clean."), ('nervous', "Right in the ribs. Oh, God."), ('angry', "Told you I'd cut you!")],
 'headshot': [('shocked', "Oh! That took his hat off!"), ('confident', "Between the eyes. Every time."), ('sarcastic', "Didn't need that head anyway."), ('shocked', "Blimey, that was messy.")],
 'kill_multi': [('excited', "That's three! That's three!"), ('confident', "Bring your mates, there's plenty to go round."), ('laughing', "Dropping like flies!"), ('angry', "Who else wants it?")],
 'melee_ko': [('laughing', "One punch! One punch, that was!"), ('confident', "Good night, princess."), ('sarcastic', "He'll feel that on Monday."), ('confident', "Down in one.")],
}
def lines():
    return [{'id': f'CAL_{c}_59b{i + 1:02d}', 'voice': 'CAL', 'cat': c, 'tag': g + (', shouting, in a fight' if c == 'zed_melee' else '') + ', young London street accent', 'text': t} for c, L in D.items() for i, (g, t) in enumerate(L)]
