# Getting Run the County online: the multiplayer plan

This is a plan only. Nothing in it is built yet. It describes how the game would get an online mode, what would be
built and in what order, and what has to be decided first.

## 1. The two modes

| | **Story** (solo) | **Online** (multiplayer) |
|---|---|---|
| Who | You alone, as now | You and other players in the same county |
| Missions | Episode 1 (the call from cousin Ollie) and every later episode | **None.** The cousin rescue and all story missions are switched off |
| Everything else | Everything | Everything: driving, cars and dealers, garages and mods, weapons and fights, police, burglary, grow houses, bank jobs, drugs trade, fishing, casino, races, motocross, karting, drones, aircraft, boats, Sonning house, radio |
| Save | On the device, as now (`greenCounty.sandbox.v1`) | A separate online character kept on the server, so the story save is never touched |
| Pause | Yes | No (the world keeps going for everyone) |

On the cousin mission: I've read "everything apart from the first mission to rescue your cousin" as *online has
everything except missions*. The cousin rescue is the only mission in the game now, so online has none. If you meant
the opposite (keep the cousin rescue as the one mission online), it can be done as a co-op job later. Tell me which.

The main menu gets two buttons, **Story** and **Online**. Inside the code this is one switch, `G.mode = 'story' | 'online'`.
Online mode turns off the episode system, the developer menu and pausing, and loads the online character instead of
the local save.

## 2. How it works, in one picture

```
  Players (browser on Netlify / Android APK)            Game server (Node.js, one box)
  ┌───────────────────────────┐   WebSocket (wss://)   ┌───────────────────────────────┐
  │ the whole game, as now:   │ <────────────────────> │ rooms of up to 16 players     │
  │ world, traffic, peds,     │  20 updates a second   │ who's where, who's in what car│
  │ physics, rendering        │                        │ money, cars owned, wanted     │
  └───────────────────────────┘                        │ hits and damage checked       │
                                                       │ time of day and weather       │
                                                       └──────────────┬────────────────┘
                                                                      │
                                                         Database (Postgres): accounts,
                                                         online characters, cars, cash
```

- The game itself stays a static site on Netlify, exactly as now. The only new piece is a small server that the game
  connects to over a secure WebSocket (`wss://`).
- Each player's own computer or phone keeps running the world: the map, traffic, pedestrians, physics and graphics.
  The server does **not** simulate the county. That keeps the server cheap and the game running at its current speed.
- The server is the referee for anything shared or worth cheating on: positions it passes on, money, what you own,
  damage, deaths and wanted levels.

## 3. What gets shared between players, and what doesn't

**Shared (sent over the network):**
- **Players:** position, facing, speed, animation state (walk, run, crouch, aim, swim, ride), weapon in hand, outfit,
  name, health. Sent 20 times a second. Other players see them smoothed out about 100 ms behind.
- **Cars, bikes, boats and aircraft a player is in, or has touched:** position, rotation, speed, steering, lights,
  damage, paint and mods. The player driving it "owns" it and sends its state; everyone else shows a smoothed copy.
- **Events:** shots fired, hits, explosions, doors kicked in, cars stolen, deaths, chat messages.
- **The world clock and weather:** set by the server, so everyone has the same time of day and the same rain.
- **Police:** each player has their own wanted level, held by the server. Police only chase the player who's wanted.
  Other players can see the chase.

**Not shared at first (each player's own copy):**
- **Background traffic and pedestrians.** Syncing hundreds of AI cars and people is the expensive part of any online
  open-world game. At first each player has their own. The moment a player hits, steals or shoots one, that car or
  person becomes shared. This is how most games of this kind start. Fully shared traffic can come later if it's wanted.
- Breakable street furniture, litter, birds and other small effects.

## 4. Netcode in plain terms

- **Your own character and car react instantly** (client prediction). You never wait for the server to move.
- **Other players are interpolated:** shown slightly in the past and smoothed between updates, so they glide instead of
  jumping. If an update is late, the game guesses ahead from their last speed for a moment.
- **Only nearby things are sent.** The server sends you updates for players within about 400 m, or 1 km when you're
  flying. It sends players further away less often. This keeps a phone's data use low: roughly 5–15 KB a second.
- **Binary messages, not text,** to keep packets small.
- **Shots are checked by the server.** Your game says "I shot at player B from here". The server checks that B was
  really near that line a moment ago (lag compensation), then applies the damage. You can't damage someone just by
  saying you did.
- **The server holds money and ownership.** Buying a car, selling stolen goods and bank job payouts all go through it,
  so editing the game in a browser can't print money.

## 5. The server

**What I'd recommend:** Node.js with the **Colyseus** framework. It's open source, designed for exactly this (rooms,
matchmaking, state sync, reconnects), and uses the same JavaScript as the game. Plain `ws` or uWebSockets.js would
also work, with more written by hand.

**Rooms:** each room is one county session with up to 16 players (a sensible first target). When it's full, a new
room opens. Races, motocross, karting and the Shipment 4v4 become lobbies inside a room. The 4v4 can then be real
players instead of bots, with bots filling the empty slots.

**Hosting options and rough costs:**

| Option | What it is | Rough cost |
|---|---|---|
| **Hetzner Cloud VPS** (CX22: 2 vCPU, 4 GB) | Your own small Linux server in Germany or Finland; good for UK players | about £4–6 a month; enough for several rooms of 16 |
| **Fly.io** | Run the server close to players, scales up and down | about £5–15 a month at small scale |
| **Railway / Render** | Easiest to set up, push the code and it runs | about £5–20 a month |
| Database (Postgres) | Accounts and online characters | Free tier on Supabase or Neon to start |

You'll also want a domain or subdomain for the server (e.g. `play.yourdomain.com`), with HTTPS. Browsers require
`wss://` from an `https://` page. Fly, Railway and Render handle the certificate themselves; on Hetzner it's a free
Let's Encrypt certificate.

The Android APK needs no new store work. It already has internet access, and it connects to the same server.

## 5b. Going online for free (or nearly free)

The goal: no monthly bill to start with, and a cheap, simple upgrade if lots of people play.
These prices and limits were checked in December 2026. Free tiers change, so check them again before relying on them.

### Recommended: Cloudflare Workers + Durable Objects (free plan, then $5 a month)

- Each online room is one **Durable Object**: a small JavaScript program on Cloudflare's network that players
  connect to over a WebSocket. It's the same language as the game, with no server to rent, patch or keep running.
- **Free plan:** 100,000 requests a day. Incoming WebSocket messages count 20 to 1, which works out at about
  **2 million player messages a day for free**. The allowance resets at midnight UTC.
- What 2 million messages a day means in play, with each player sending 10 updates a second (others still look
  smooth, because the game fills in between updates):
  - 4 players: about 14 hours of play a day, free;
  - 8 players: about 7 hours a day;
  - 16 players: about 3.5 hours a day.
- **When it outgrows that:** the Workers Paid plan is **$5 a month** with a big allowance, then a few pence per
  million extra messages.
- No domain needed: you get a free `something.workers.dev` address with HTTPS. Cloudflare has servers in London,
  so the lag for UK players is low.
- Online characters (cash, cars, outfit) are saved in the Durable Object's own storage or Cloudflare D1. Both are free
  at this size.
- The game's website stays on Netlify for free, and the APK connects to the same address.

### Also free: one player hosts (peer to peer)

- One player's phone or PC is the "server" for a friends' session, connected over WebRTC. A tiny free Cloudflare
  Worker (or PeerJS's free service) just introduces the players to each other.
- **Cost: £0**, whatever the play time.
- **Downsides:**
  - the session ends when the host leaves;
  - the host's phone works harder;
  - a host could cheat;
  - some home and mobile networks need a relay (TURN) server, and its free tiers are small.
- Good for "play with your mates", not for a public game.

### Free virtual server: Oracle Cloud "Always Free"

- A free Linux server that could run the Colyseus server from section 5.
- **Downsides:**
  - signing up needs a bank card;
  - the free servers in London are often "out of capacity";
  - the Always Free allowance is reported to have been cut in 2026 to 2 CPUs and 12 GB (still plenty for this).
- Worth trying, but not something to rely on.

### Cheapest paid fallback

A Hetzner VPS at about €4–5 a month (section 5). It costs the same however much people play.

### What this changes in the plan

- Updates at **10 a second** instead of 20, smoothed on screen.
- **Only nearby players' updates sent** (section 4). Both keep the free allowance going much further.
- Start with **guest names** (no sign-in service needed). Add accounts later on Cloudflare or Supabase's free tier.
- Build the room code so it can move from Cloudflare to a VPS later if needed. The game doesn't care which one it's
  talking to.

## 6. Accounts and the online character

- **Start simple:** pick a name and play as a guest. The device remembers your online character's ID.
- **Then proper accounts** (email or Google sign-in through Supabase Auth or Firebase Auth), so a character follows
  you between phone and PC and can't be lost.
- The online character has its own cash, cars, garages, weapons, outfit and stats, all stored on the server. A fresh
  online character starts with a small amount of cash and the starter flat.

## 7. Changes needed in the game's code

1. **Mode split:** a menu choice; `G.mode`; turn off `Episodes`, the developer menu and pausing online; load the online
   character instead of `save.js`.
2. **A network layer** (`src/net/`): connect, join a room, send and receive player and vehicle state, and a smoothing
   buffer for everyone else.
3. **Other players on screen:** Cal's rigged character (riggedPeople.js) used for other players with their own outfits,
   name tags above their heads, and blips on the minimap and phone map.
4. **Shared vehicles:** a "network owner" on each vehicle; others show a smoothed copy using the existing vehicle
   renderer (as traffic cars are already drawn).
5. **Combat over the network:** shots and hits as events; damage and deaths from the server; respawn at a hospital.
6. **Economy through the server:** buying, selling, payouts and garages call the server instead of changing local cash.
7. **Police per player:** the wanted level comes from the server; the police chase whoever it belongs to.
8. **Shared time and weather** from the server clock.
9. **Activities as lobbies:** races (the new matched-rival system can match players' cars), motocross, karting and
   Shipment 4v4 with real players.
10. **Text chat**, with voice chat as a later option.

## 8. Order of work

| Phase | What you'd be able to do | Rough size |
|---|---|---|
| **0. Prep** | Story / Online menu; online mode with missions off; server project set up and deployed | about 1 week |
| **1. See each other** | Join a room, walk around the county together, see each other move smoothly, chat, map blips | 1–2 weeks |
| **2. Drive and fight** | Get in cars and bikes and see each other drive; shoot and fight, server-checked damage, respawns | 2–3 weeks |
| **3. Your own stuff** | Accounts; online cash, cars, garages, weapons and outfit saved on the server; dealers, burglary and bank jobs online | 2–3 weeks |
| **4. Play together** | Race each other; motocross and karting lobbies; Shipment 4v4 with real players; police per player | 2–3 weeks |
| **5. Make it solid** | Testing with real players on phones, reconnects, anti-cheat checks, server monitoring, more players per room | ongoing |

Each phase ends with a playable build and a new APK, the same as now.

## 9. What I need from you before building

1. **The cousin mission online:** no missions at all (my reading), or keep the cousin rescue as a co-op job?
2. **Players per room:** 8, 16 or more? 16 is a good first target on phones.
3. **Player vs player:** can players shoot each other anywhere, only in certain areas, or only when both turn it on
   (a "passive mode" toggle)?
4. **Hosting:** which option from section 5 (Hetzner is cheapest; Railway is easiest). You'd create the account and
   give the session access, as was done with the Meshy key.
5. **Sign-in:** guest names only to start, or accounts from day one?
6. **A domain** for the server, if you have one.
