# Weedgame: Chapter 1 Opening Scene, Build Prompt for Claude

**Repo:** `ab19902020/Weedgame` · **Stack:** Three.js (WebGPU with WebGL2 fallback), shipped as an Android APK
**Scope:** the **opening** of Chapter 1 only, **not** the whole chapter.

---

## Overview

When the game opens, the player is in **free roam**. They can drive about, do races and side activities, and pick up side quests for as long as they like. **Chapter 1 is optional and never has to be started.** It starts only when the player goes to Dez's work, the pub by Shepherd's Hill, which is the first main-story marker on the map.

Entering the pub marker starts the opening. **Dez**, a likeable, skint cow who works behind the bar, gets sacked by the landlord **Brian**. Outside, he rings his old school cousin **Kez**. Kez tells him he needs to make money and quick, sends him to a road in **Whitley** to pick up some stuff, and says he can run one of his lines for a few weeks until he gets his feet sorted and his job sorted. Dez gets into a really basic car, drives to Whitley, goes inside and meets Kez's guy **Smudge**.

Dez then works his first day: **six quick, close-together drops** around south Reading. The weather turns from **sunshine to overcast, then rain, then dusk and night**, starting when the chapter is triggered at the pub. On the **sixth drop** the police spot him. That sets off a **fully scripted chase** that builds to **three police cars**: car 1, a bit of breathing room, car 2 from a different road, then car 3 joins. It should be tough but beatable. After escaping, the game prompts the player to open the phone and call **the same cousin, Kez**. Kez checks he's good and asks if he can go again tomorrow, and Dez says yes. Fade to black, save, Chapter 1 title card.

Tone: British, comedic, parody. Use the game's parody brands only, never real brands. All dialogue is in the **Appendix: Voice Script**, written for AI voice cloning with a proper British accent and natural British slang.

---

## 1. Read the codebase first

- Before writing anything, find the existing systems:
  - the phone (`src/phone.js`)
  - vehicles and driving
  - police and AI traffic
  - the weather and time-of-day systems
  - the dev menu
  - the map (Woodley/Reading, including the pub by the Shepherd's Hill bridge, and Whitley)
  - building interiors (v0.54)
  - parody brands and signage
  - any existing mission, marker, dialogue, save or cutscene code
  - existing races and side activities
- Build on what exists. Only add new systems where none exist, and keep them data-driven so the rest of Chapter 1 and later chapters can reuse them.

## 2. Game start: free roam and mission markers

- **The game opens in free roam.** Chapter 1 does **not** start automatically.
- **Chapter 1 is entirely optional.** The player never *has* to start it, and can ignore it forever. The only thing that starts the opening cutscene and the chapter is the player going, as the character, to the work location (the pub by Shepherd's Hill) and entering its marker.
- **Free roam stays fully available** without ever starting Chapter 1. That includes races, side activities and side-quest markers. Nothing is locked behind the story.
- **No nagging.** No forced prompts, timers, pop-ups, repeated phone calls or texts pushing the player to start the chapter. A single, unobtrusive map marker is the only pointer.
- **Main story marker (GTA-style):**
  - a distinct main-story icon on the full map and minimap, at the pub
  - an in-world marker at the pub door (e.g. a glowing ground ring or corona and a floating icon, visible from a distance and readable in all weather)
  - walking into the trigger radius shows a short "Start mission" prompt. Confirming, or entering, starts the **"Last Orders"** cutscene (Scene 1).
- **Side-quest markers:** the first mission of each side quest also gets a GTA-style marker on the map, minimap and in world. Give them their own icon and colour, clearly different from the main story marker.
- **Data-driven:** each marker is a definition with an ID, marker type (main / side / activity), icon, colour, world position, trigger radius, the mission it starts, visibility conditions (e.g. hidden while another mission is active, removed once complete) and an optional label. Races and side activities keep their existing entry points and can use the same marker system.
- While a mission is active, hide or dim other mission start markers. Restore them when the mission ends or fails.
- **The weather timeline is tied to the chapter, not to boot.** In free roam, the existing weather and time systems behave as normal. When Chapter 1 is triggered at the pub, the opening sets a bright sunny morning, and the opening's weather timeline (section 4) starts from there.
- **Dev menu:** list all markers, teleport to each one, force-trigger any marker's mission, and show/hide markers. Also add a toggle that resets Chapter 1 to "not started" to test the free-roam start.
- **Save:** store whether Chapter 1 has started or been completed, and the state of each marker, so loading a save restores the right markers.

## 3. Voiceover (important)

- **The developer has an official audio API for voiceovers.** If you (Claude) have access to it, use it to generate all the voiceovers yourself from the script below. Use the voice profiles and delivery notes for AI voice cloning with a proper British accent, and save each line as `www/audio/vo/<id>.mp3`.
- **If you do not have access, do not generate audio by other means.** Instead, provide all dialogue as voice-ready script data (the JSON + `.md` export below) so the developer can generate it.
- Either way, this build task must not be blocked waiting on audio. The game has to work fully with the timed-subtitle fallback.
- Use the **Appendix: Voice Script** verbatim as the dialogue. Keep the line IDs, speakers, voice profiles, delivery notes and wording. Add short incidental lines (extra police radio, barks) only where gameplay needs them. Write them in the same style, with authentic British slang and the same delivery-note format.
- Every character speaks with a proper British accent and natural British slang (see the voice profiles). **No Americanisms** ("trunk", "cop", "awesome", "gotten", "gas", etc.).
- **Export** every line to `www/data/vo/chapter1_opening.json` with these fields: `id`, `speaker`, `voiceProfile`, `delivery`, `text`, `scene`. Also export a readable `www/data/vo/chapter1_opening.md`. Delivery notes go only in `delivery`, never in `text`. Lines must be natural to speak aloud: short sentences, clear punctuation, no stage directions inside the spoken text.
- **In engine,** each line plays by ID. If `www/audio/vo/<id>.mp3` exists, load it. If not, show the subtitle on a timed fallback based on text length. Subtitles are on by default.

## 4. Weather and time of day (opening day)

- The timeline starts **when Chapter 1 is triggered at the pub** (see section 2), not when the game boots. The opening day begins on a **bright sunny morning**, so the player sees the weather system in action.
- Progression, driven by story progress (scene and drops completed), with smooth blends:
  **sunny → clouds building to overcast → light rain → steady rain → dusk → night.**
- No sudden switches. Blend the sky, sun/light colour and intensity, fog, cloud cover, wet road reflections and puddles, rain particles, wipers and headlights, and streetlights switching on at dusk.
- Use the existing weather and time systems if present. Otherwise, build a small data-driven weather timeline. Keep it performant: pool the rain particles, and avoid hitches during transitions.
- Characters comment on the weather in dialogue for flavour (already in the script).
- Weather mapping: Scene 1, the call and Part 1 are sunny. Drops 1–2 are sunny, drop 3 is overcast (clouds rolling in on the way), drop 4 is rain at dusk, and drops 5–6 (and the chase) are night in the rain.

## 5. Scene 1: cutscene "Last Orders" (inside the pub by Shepherd's Hill, sunny morning)

- Triggered by entering the main story marker at the pub (section 2).
- **Characters:** Dez (Desmond "Dez" Udderton, the cow protagonist: likeable, down on his luck, funny), Brian (the pub landlord and boss), Terry (Brian's best mate, in his good jacket, no lines), and optional non-speaking regulars for colour.
- **Beats:** an ordinary shift, then the last straw (Dez spills a tray of three pints for table six over Terry), then Brian sacks him in a funny but slightly painful exchange.
- Direction: a wide establishing shot of the pub interior, close-ups for reactions, over-the-shoulder shots for the firing, and blocking for each character. All dialogue is in the appendix. Use parody brand names only (pumps, beer mats, signage).
- **Implement:** camera keyframes, character positions and simple animations, subtitles, hold-to-skip, then a fade out to the car park.

## 6. Scene 2: the phone call (pub car park, through the in-game phone UI)

- Dez calls his **old school cousin Kez** (Kieran), who is confident, streetwise, family-loyal and funny. Kez is the **one recurring contact for the whole opening**. He sets up the Whitley pickup and the drops, and he's who Dez calls at the end.
- **Content:** Kez hears Dez has been sacked. He says Dez needs to make money and quick, and tells him to go to an address on a road in **Whitley** to pick up some stuff. He offers Dez one of his lines for a **few weeks, until he gets his feet sorted and his job sorted**.
- Show the call in the phone UI (contact card, call timer, subtitles), using the existing `src/phone.js`.
- After the call (CALL1_001–CALL1_011), a **text from Kez** arrives with the Whitley location, which sets the waypoint.

## 7. Part 1: "Feet Sorted"

- Dez gets into a **really basic car**: a tired old parody-brand hatchback (silver). It's slow and rattly, with handling to match. Make it noticeably worse than average traffic, but still fun.
- Drive to the marked road in **Whitley**. Use a real road that exists in the map data, with a waypoint, route guidance and HUD objective text.
- Park, **go inside** (a real or simple interior consistent with v0.54), and **meet Kez's guy, Smudge**, in a short cutscene (SMUDGE_001–SMUDGE_006) where he hands over the bits and explains the routine. Play the ambient DRIVE_001–DRIVE_003 lines on the drive.
- If the car is wrecked, retry from a checkpoint. Save when this part completes.

## 8. Part 2: "Six Drops"

- **Six drops**, given by Kez one at a time by text through the phone. They're kept **close together across south Reading** (Whitley and the surrounding streets), so each is roughly **1–3 minutes' drive** from the last and the whole run can be done quickly.
- Each drop: a waypoint to a real location, park or stop in a marked zone, a short hand-over with the recipient (dialogue from the appendix), then the next text from Kez.
- Give each drop a small twist so they don't feel the same. Follow the appendix: an easy first one, a timed rush (drop 2, with a forgiving timer), a stealthy park-round-the-back one with a paranoid recipient, a grumpy one in rush-hour rain, a missing recipient with a redirect, and the sixth one that goes wrong.
- The weather and time advance with each drop (section 4).
- Save after each drop. Each drop is data-driven (location, recipient, lines, weather stage, next step).

## 9. Part 3: the police chase (drop 6, night, rain), fully scripted

- The chase is **fully scripted, not AI-driven**. Police cars follow authored pursuit splines and triggers, so the chase plays out the same, readable way every time while the player still drives freely.
- **Beat 1, spotted:** at the sixth drop, a police car rolls up during the hand-over. Headlights sweep, the siren starts, the recipient legs it, and Dez panics with a funny line. Police car 1 starts the chase from directly behind.
- **Beat 2, a little breathing room:** the player gets slightly away from car 1, which is scripted to fall back a bit after the first corners. Then a radio line plays.
- **Beat 3, car 2:** a second police car cuts in from a **different side road** ahead of or beside the player. It's triggered when the player passes a scripted point. Pick the spawn from 2–3 authored options, depending on which way the player went.
- **Beat 4, car 3:** a third car joins from another road, so **three police cars are chasing at once**. Hold this peak for a tuned stretch.
- **Beat 5, escape:** the player escapes by keeping enough distance from all three cars for a set time, or by reaching a scripted escape zone (e.g. a tight alley, an underpass, or a cut-through the police cars are scripted to miss or overshoot). The sirens fade and "You lost them" appears.
- **Difficulty: challenging but not too hard.**
  - Police speed is capped relative to the basic car, with gentle rubber-banding, so they press without becoming unbeatable.
  - Contact causes bumps and pressure, not instant fails.
  - The bust condition is forgiving (e.g. boxed in and stopped for a few seconds).
  - An escape should be achievable on the first or second try.
  - Expose all tuning (speeds, spawn triggers, catch-up strength, escape distance and time) in data.
- Use real side streets and shortcuts around the drop 6 location, with wet-road handling. Add sirens, light bars, minimap markers and police radio chatter (with VO IDs).
- **Fail** (busted or car wrecked) gives a quick retry from the start of the chase, with Dez's fail bark.

## 10. Part 4: the call after the escape

- Once the player escapes, **prompt them to open their phone** with a HUD prompt and a phone notification or icon pulse. Then they **call Kez**, the **same old school cousin** who set up the Whitley pickup and the drops, to tell him what happened.
- **The call:** Dez tells him he got seen and had to lose three police cars. Kez checks he's alright and asks if he's good, then asks whether he can **go again tomorrow**. Dez says **yes**. Keep it funny, a bit warm and a little ominous (lines in the appendix).
- End the opening with a **fade to black, a save, and a title card** for the rest of Chapter 1 (e.g. "Chapter 1" plus the chapter title) as a hook. Then return the player to free roam. **Don't build the rest of the chapter.**

## 11. Implementation

- Use data-driven definitions for every marker, scene, part, drop and chase beat: objectives, triggers, waypoints, spawn points, pursuit splines, dialogue line IDs, weather stage, tuning values and the next step.
- Build a mission manager with objective tracking, HUD text, waypoint markers, checkpoint/retry, and a save after each drop and each part. It must handle optional mission start markers and the free-roam state (section 2).
- Add dev menu entries to jump to free roam (Chapter 1 not started), each marker, each scene, each part, each drop, each chase beat, the final call and each weather stage.
- Avoid hitches when markers trigger, cutscenes start, missions load, the weather changes or police cars spawn.

## 12. Verify and deliver

- Confirm the game boots into free roam with Chapter 1 not started. Check that races, side activities and side-quest markers all work without ever starting it, and that no prompts nag the player to start it.
- Play through the opening from the pub marker to the end. Take screenshots of:
  - the free-roam map with the main and side-quest markers
  - the in-world pub door marker
  - the firing cutscene
  - the first phone call
  - the basic car
  - the Whitley meeting with Smudge
  - drops in sun, overcast, rain and at night
  - each chase beat (1, 2 and 3 cars)
  - the final call
- Play the chase several times to confirm it's tough but beatable, and report how many attempts each test run took.
- Include a small map image or a list of the six drop locations with the measured drive time between each, plus the chase route and spawn points.
- Add tests for marker triggers and free-roam state, mission and drop state transitions, chase beat triggers and escape logic, the weather timeline and the VO fallback. Make sure the existing test suite passes.
- Make small, focused commits. Bump the version in `package.json`, update `builds/README.md`, and add a README "New in vX" section.
- Write a short report covering the script file location, whether VO was generated through the audio API or left as script data, the drop list, the chase tuning and the screenshots.

---

## Appendix A: Voice profiles (for AI voice cloning)

All voices use a proper British accent and natural British slang. Use these profile keys as the `voiceProfile` field.

| Profile | Character | Voice and delivery |
|---|---|---|
| `DEZ` | Desmond "Dez" Udderton, the cow, late 20s | Reading/Berkshire working-class accent, warm, a bit hapless, self-deprecating, quick nervous humour. Natural slang: mate, proper, gutted, skint, knackered, cheers, sorted, innit, bloody. |
| `KEZ` | Kieran "Kez", Dez's old school cousin, early 30s | South-East/London-influenced street accent (light MLE), confident, laid back, sharp, family-loyal, funny. Slang: bruv, cuz, fam, wagwan, bare, peak, allow it, say less, the feds/old bill, bits, the line, sweet. |
| `BRIAN` | Pub landlord, 50s | Gruff older Berkshire, exasperated, sarcastic. Slang: lad, sunshine, bloody hell, do one, taking the mick. |
| `SMUDGE` | Kez's guy in Whitley, 40s | Low, calm, dry Reading street voice, unimpressed. Slang: alright, sound, don't be a mug, on your bike. |
| `R1`–`R6` | Drop recipients | Varied British voices, noted per line. |
| `POLICE` | Radio and loudhailer | Flat, procedural British police radio. |

**Delivery-note format:** a short note in `delivery` describing emotion, pace and any action context. It is never included in `text`.

## Appendix B: Voice script

Each table gives the line ID, speaker, delivery note and the spoken text.

### Scene 1: pub, "Last Orders" (sunny morning)

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| PUB_001 | BRIAN | bellowing across the bar, impatient | "Dez! Table six has been waiting ten minutes for three pints. Today, sunshine, not next Tuesday." |
| PUB_002 | DEZ | flustered, cheerful | "Coming, Brian! Coming. Three pints, easy peasy." |
| PUB_003 | DEZ | panicked, rising | "Oh no. No no no. Mind your backs, mind your... oh, bloody hell." |
| PUB_004 | BRIAN | stunned, then slow seething | "That was Terry. That was my best mate Terry. In his good jacket." |
| PUB_005 | DEZ | wincing, apologetic | "Brian, mate, I'm proper sorry. I'll get him a towel. I'll get him two towels." |
| PUB_006 | BRIAN | sarcastic, tired | "Third time this month, Dez. Third time. You've had more pints on the floor than in the glasses." |
| PUB_007 | DEZ | pleading, light laugh | "Come on, it's a slippy floor. That's a health and safety thing, that is." |
| PUB_008 | BRIAN | firm, final | "No, lad. That's a you thing. Get your coat. You're sacked." |
| PUB_009 | DEZ | gutted, quiet | "You're having a laugh." |
| PUB_010 | BRIAN | dry, pointing to the door | "Do I look like I'm laughing? Go on. Do one." |
| PUB_011 | DEZ | muttering to himself, walking out, deflated | "Brilliant. Skint, sacked, and smelling of lager. Cracking start to the day, Dez." |

### Scene 2: phone call to Kez (pub car park)

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| CALL1_001 | KEZ | warm, surprised, laid back | "Cuz! Wagwan? You don't ring me for time, man. What's happened?" |
| CALL1_002 | DEZ | sheepish, sigh | "Brian sacked me, Kez. Just now. Spilled a tray on his mate." |
| CALL1_003 | KEZ | laughing, then sympathetic | "Nah, you never. Bruv. That's peak. You alright though?" |
| CALL1_004 | DEZ | honest, worried | "Not really. Rent's due, I'm proper skint, and I've got about four quid to my name." |
| CALL1_005 | KEZ | switching to business, confident | "Right, listen. You need to make money and quick, yeah? I can sort that." |
| CALL1_006 | DEZ | wary | "Go on. What's the catch?" |
| CALL1_007 | KEZ | casual, smooth | "No catch, fam. Head down to Whitley. I'll text you the road. There's some stuff waiting for you to pick up." |
| CALL1_008 | KEZ | reassuring, generous | "You can run one of my lines for a few weeks. Just till you get your feet sorted, get your job sorted. Easy money." |
| CALL1_009 | DEZ | hesitant, then giving in | "A few weeks. Just a few weeks, yeah?" |
| CALL1_010 | KEZ | grinning | "Say less. Family looks after family. Ask for Smudge. Don't be late, and don't be weird." |
| CALL1_011 | DEZ | to himself after hanging up, nervous laugh | "Don't be weird. Right. Course. Totally normal day, this." |

### Part 1: driving to Whitley (ambient, in car)

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| DRIVE_001 | DEZ | sizing up the car, unimpressed | "Look at the state of you. Held together with tape and prayers." |
| DRIVE_002 | DEZ | as the engine rattles, pleading | "Come on, girl. Just get me to Whitley. That's all I'm asking." |
| DRIVE_003 | DEZ | sunny, mildly cheerful | "At least the sun's out. Small wins, Dez. Small wins." |

### Part 1: meeting Smudge (Whitley interior)

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| SMUDGE_001 | SMUDGE | flat, looking him up and down | "You Kez's cousin? Thought you'd be taller." |
| SMUDGE_002 | DEZ | nervous chuckle | "I get that a lot. Well, not really. But, you know." |
| SMUDGE_003 | SMUDGE | dry, sliding a bag across | "Here's your bits. Six drops today. Kez'll text you each one." |
| SMUDGE_004 | SMUDGE | serious, low | "Drive normal. Don't speed, don't chat, don't be a mug. Hand it over, get gone." |
| SMUDGE_005 | DEZ | trying to sound confident | "Sound. Drive normal. I can do normal. I'm well normal." |
| SMUDGE_006 | SMUDGE | unimpressed, turning away | "Course you are. On your bike." |

### Part 2: "Six Drops"

**Drop 1 (sunny)**

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| KEZ_TXT_D1 | KEZ | quick, upbeat voice note | "First one's round the corner, cuz. Easy start. Text's on your phone." |
| D1_001 | R1 (cheery older Reading woman, chatty) | friendly, oblivious | "Ooh, you must be the new lad. Lovely day for it, innit? Ta-ra, darling." |
| D1_002 | DEZ | relieved, chuffed | "Well, that was easy. One down." |

**Drop 2 (sunny, timed)**

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| KEZ_TXT_D2 | KEZ | urgent but chilled | "Next one's in a rush, bruv. Get there sharpish." |
| D2_001 | R2 (impatient young bloke, fast talker) | tapping his watch | "Took your time, didn't you? Kez said you'd be quick. Go on, hurry up." |
| D2_002 | DEZ | out of breath | "Mate, my car does nought to sixty in a fortnight." |

**Drop 3 (clouds rolling in, stealthy park-up)**

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| KEZ_TXT_D3 | KEZ | low, careful | "This one's a bit nosy round there. Park round the back, keep it lowkey." |
| D3_001 | R3 (paranoid bloke, whispering, Brummie edge) | whispering, jumpy | "Keep your voice down. The bloke at number twelve watches everything. Everything." |
| D3_002 | DEZ | whispering back, looking at the sky | "Right. Lovely. And now it's clouding over. Course it is." |

**Drop 4 (rain starting, dusk, heavy traffic)**

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| KEZ_TXT_D4 | KEZ | amused | "Traffic's gonna be bait this time of day, cuz. Just stay patient." |
| D4_001 | R4 (soaked, grumpy middle-aged man, Northern) | moaning, drenched | "Absolutely chucking it down and you've kept me stood here twenty minutes. Unbelievable." |
| D4_002 | DEZ | flicking the wipers on, deadpan | "Wipers work. Barely. Living the dream." |

**Drop 5 (night, rain, recipient missing then redirect)**

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| KEZ_TXT_D5 | KEZ | casual | "Next one's at the shop on the corner. Ask for Jase." |
| D5_001 | DEZ | arriving, confused | "No Jase. No anyone. Where's he gone?" |
| KEZ_CALL_D5 | KEZ | apologetic, quick | "My bad, cuz, he's moved. Two streets over by the bus stop. Go, go." |
| D5_002 | R5 (Jase, laid-back student type, giggly) | chilled, unbothered | "Ah, safe, safe. Sorry, man, it's raining, innit. I was getting chips." |

**Drop 6 (night, rain, police chase starts)**

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| KEZ_TXT_D6 | KEZ | upbeat | "Last one, cuz. Do this and you're done for the day. Proper proud of you." |
| D6_001 | R6 (twitchy lad in a hoodie, fast) | nervous, eyes everywhere | "Quick, quick, give it here, man. I don't like it out here tonight." |
| D6_002 | R6 | panicking, already running | "Is that the feds? That's the feds! I'm off!" |
| D6_003 | DEZ | full panic | "Oh, you are joking. Oh no, oh no, oh no!" |

### Part 3: police chase (night, rain)

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| POLICE_001 | POLICE (loudhailer) | firm, procedural | "Driver of the silver hatchback, pull over now." |
| DEZ_CHASE_001 | DEZ | gripping the wheel, terrified | "Not today, not today, not in this car. Come on!" |
| POLICE_002 | POLICE (radio) | flat, crackly | "Control, we're in pursuit of a silver hatchback heading south. Requesting assistance." |
| DEZ_CHASE_002 | DEZ | brief relief after losing car 1 slightly | "Yes! Lost him. I think. Did I lose him?" |
| POLICE_003 | POLICE (radio) | flat | "Unit two joining from the side road. We've got eyes on him." |
| DEZ_CHASE_003 | DEZ | horrified, as car 2 appears | "Where did you come from? That's not fair, that is!" |
| POLICE_004 | POLICE (radio) | flat, slightly urgent | "Unit three en route. Box him in at the junction." |
| DEZ_CHASE_004 | DEZ | screaming, half laughing | "Three of you? Three? I've only got four quid!" |
| DEZ_CHASE_005 | DEZ | mid-escape, through the cut-through | "Squeeze, squeeze, you beautiful rust bucket!" |
| POLICE_005 | POLICE (radio) | flat, defeated | "Suspect lost. Repeat, we've lost visual. Standing down." |
| DEZ_CHASE_006 | DEZ | breathless, shaking | "I'm alive. I'm actually alive. My hands won't stop shaking." |
| DEZ_CHASE_FAIL | DEZ | busted, despairing (retry bark) | "Well, that's me done. Mum's gonna kill me." |

### Part 4: call to Kez after the escape

| ID | Speaker | Delivery | Text |
|---|---|---|---|
| CALL2_001 | DEZ | still breathless, wound up | "Kez. Kez! The old bill saw me on the last drop!" |
| CALL2_002 | KEZ | sitting up, serious | "Wait, what? Talk to me, cuz. What happened?" |
| CALL2_003 | DEZ | rambling, high energy | "One car, then two, then three of them, bruv! Sirens, lights, the lot. I went down an alley I didn't even know existed." |
| CALL2_004 | KEZ | concerned, softer | "Are you good though? You hurt? They get a look at you?" |
| CALL2_005 | DEZ | calming, shaky laugh | "I'm good. I'm good. Car's had a rough night, but I'm good." |
| CALL2_006 | KEZ | relieved, then impressed laugh | "Three feds in that banger? Nah, that's legendary, bruv. Legendary." |
| CALL2_007 | KEZ | casual, a little ominous | "So, listen. Can you go again tomorrow?" |
| CALL2_008 | DEZ | long pause, then decisive | "...Yeah. Yeah, I'll go again tomorrow." |
| CALL2_009 | KEZ | warm, smiling | "That's my cousin. Get some sleep, yeah? Big day tomorrow." |
| CALL2_010 | DEZ | to himself, rain on the windscreen, tired | "Just a few weeks, Dez. Just till you get your feet sorted." |
