# Tasks for ChatGPT: make every screen with text look like a finished game

> **Done on 26 December 2026.** All tasks are in the game (see `DONE.md`). The zombie screens got a look of their own afterwards: `builds/1.8.96-dev-63/src/look65.css`.

*Run the County* 1.8.96. The 3D world is in good shape. The **screens with text** are not: win and lose cards, statistics, game menus, phone apps, big words and
short messages. They work, but they look plain, and every game has its own style. Your job is to turn them into one strong, finished look, the kind of
presentation a big console game has. **Looks only.** What the screens say, what the buttons do, the rules, the money and the save stay as they are.

Pictures of every screen as it is now: [`now/`](now/), most of them on one page: [`overview-now.jpg`](overview-now.jpg). Read this file to the end before you start.

## The look

Follow the title page and the loading screen ([`now/menu.jpg`](now/menu.jpg), `game/www/menu/`). They are the best looking screens and set the brand:

- **Type:** `RG` (heavy, condensed, italic) for titles, places, scores and buttons. `GCSans` for reading text and tables. Numbers in tables with
  `font-variant-numeric: tabular-nums`. Nothing in plain Arial.
- **Colour:** near-black asphalt (`--road` `#101117`, `--steel` `#23252e`), acid green (`--acid` `#b1ff00`) as **the** accent, white text. One extra colour per game, used
  sparingly: race orange, zombie red, Drop Zone amber, football green, online blue. Gold, silver and bronze only for places 1, 2 and 3.
- **Shape:** slanted cuts (`--cut`), a thick accent edge, layered dark panels, a picture or a soft glow behind. No row of identical grey boxes.
- **Order on the screen:** first the result in one glance (won or lost, place, wave), then what you earned, then two to six statistics, then the buttons. The main button is
  clearly the biggest.
- **Movement:** panels arrive in 0.2 to 0.4 s, rows one after another, money and scores count up once, a new record gets a stamp. A press skips all of it.
  With `prefers-reduced-motion` nothing moves.
- **Drawn symbols, not emoji** (the race result uses 🏆 and 🥈 now): small inline SVG, in the style of the icons already on the phone.

## The tasks

Do them in this order, one commit per task. The name in the first column is the picture in `now/` and also the name for the picture tool.

### 1. One shared kit

In `look64.css`: the colours, type sizes, spacing, and ready-made parts: result card, title bar, place badge, statistic tile, table row, money line, "new record" stamp, main and
second button, tab, empty state. In `look64.js`: small helpers (count up, rows one after another, skip on press). Everything below uses these parts.

### 2. The end of a game: the most important group

| Picture | Now | Wanted |
|---|---|---|
| `race_won`, `race_lost` | The best one so far, but small, with emoji and a button behind it | Podium feeling for 1, 2, 3; big place; gap to the winner; best lap and record stamp; losing must look good too |
| `swarm_end` | Grey boxes on dark red | Wave number as the hero, record stamp, six statistics as proper tiles, blood and night mood |
| `lastlight_end` | Centred lines of text | Same family as `swarm_end`, "You made it out" as a real victory |
| `nightbus_end`, `works_end` | A list of words; the big start title still shines through behind it | Same zombie family; rounds survived as the hero; city picture; hide the old title |
| `drop_end` | Good order, plain | Place as the hero (`#4 of 20`), island picture behind, statistics as tiles |
| `ship_board` | Looks like a spreadsheet | Two team columns in team colours, your row marked, best player card |
| `fight_end` | Five lines in a big empty box | Knockout or decision as the hero, both fighters' hits side by side as bars, prize |
| `fish_catch` | Small card in the corner | Trophy card: fish, weight, record, lake |
| `online_result` | Plain table | Podium for the first three with their names, everybody else below, up to **eight** players |
| Football, full time (no picture: play the match with 3 minutes per half) | Only the scoreboard says "Full time" | Score, scorers, cup or league position. The data is in the `County` class and `book28.season84` |

### 3. Big words and short messages

`nicked` and `merked` (arrested and killed: they must hit hard, each with its own colour, stripe and movement), `banner_toast` (the banner on top covers the round buttons at the
top right on small screens: fix that; the message at the bottom needs the same family), `leave_question`.
Also the wave titles of the zombie games (`nightbus_play`, `works_play`).

### 4. Choosing a game

`ship_menu` (does not fit on the screen, much too much small text), `drop_lobby` (good base: bring it into the family), `stadium_menu`, `stadium_season` (thirty equal
pills: make two leagues with club colours), `online_games` (cards with a picture or symbol per kind of game), `online_friends`.

### 5. Menu, settings, shops

`menu` (**fault:** the logo in the background picture stands behind the title "RUN THE COUNTY", so it is there twice), `settings` (good base, needs room and clearer groups),
`shop_guns` (good base). Also the car dealer (`#gc-dealer`), the tuning garage (`#gc-garage-ui`) and the shop counters (`#counterPanel`, `#techPanel`): no pictures, they open at the place itself.

### 6. The phone

`phone_home` is good: leave it. Bring the apps up to it: `phone_quickplay`, `phone_races`, `phone_outbreak`, `phone_brawl`, `phone_dropzone`, `phone_bank`, `phone_house`,
`phone_homes`, `phone_dealers`, `phone_techzone`, `phone_angler`, `phone_messages`, `phone_contacts`. Each game app needs a cover picture, your record and one clear start button. Empty pages
(`phone_messages`, `phone_contacts`) need a proper empty state. In `phone_brawl` and `phone_dropzone` cards touch the edge of the screen and text runs into other text: fix that.

### 7. New: a page "My record"

The game already saves wins, best times, best waves, fish and matches, but nowhere shows them together. Add one phone app that does: races (best time, wins and runs per course: search for
`.races ||= {}`), zombies, brawls and the league (`book28`), Night Bus (`lastbus58best()`), Drop Zone (search for `royale ||= {`), fishing (`P.fishing.kit().pb`). **Only read** what is saved. Do not add or change saved data. If a number does not
exist, leave the line out; never invent one.

## Where to work

Only in these three files. They are empty starters and already wired in, so our work cannot collide:

- `builds/1.8.96-dev-63/src/look64.css`: added after all other styles.
- `builds/1.8.96-dev-63/src/look64.js`: `look64(P)` runs once when everything exists. `P` is the running game. You can wrap a drawing function here, for example
  `const H=P.racing.hud,old=H.results;H.results=function(t){old.call(this,t);/* build the new card from t */}`.
- `builds/1.8.96-dev-63/patches/99_zzzzzz_look64.py`: only when a wrap is not possible. `rep(A,'old text','new text')` changes the game code and stops if the old text is not there
  exactly once.

New pictures go to `game/www/menu/look64/` (webp, together at most 3 MB; made by you or free to use, with the source in a `SOURCES.txt` beside them). Never edit `game/www/app.js` or
`game/www/hud.css` by hand: the build overwrites them. The folders `src/` and `www/` at the top of the repository are the **old 1.7 game**: do not touch them.

Where the screens are drawn (make the code readable first: `npx prettier --parser babel --print-width 200 game/www/app.js > /tmp/app.js`, then search):

| Screen | Search for | Style |
|---|---|---|
| Race result | `results(t) {`, `.rcResults` | `hud.css`, `.rs…` |
| Swarm, Last Light | `lastLightEnd`, `class="swStats"` | `hud.css` |
| Night Bus, Works | `panel(t, p, rows, btn)` | `css58` inside the code |
| Drop Zone | `d58end`, `d58lobby` | `hud.css` (from `src/drop58.css`) |
| Shipment | `shipBoard`, `shipMenu` | a style text inside the code (`shipCss`) |
| Fight | `class Fight28` | `hud.css`, `#fight28` |
| Fish | `openPanel(` with `"catch"` | `hud.css`, `#fishHud` |
| Football | `class County`, `seasonMenu84` | `hud.css`, `#county` |
| Online | `builds/1.8.96-dev-63/src/netui63.js` | `src/net63.css` |
| Big words, banner, message | `bigText(`, `banner(`, `toast(` | `hud.css` |
| Phone apps | `s_races()`, `s_outbreak()` and so on | `hud.css`, `#phone` |

## Build and look

```
npm install playwright && npx playwright install chromium     # once
game/build.sh                                                 # about 5 seconds
node game/tools/screens.cjs /tmp/after                        # all screens
W=800 H=360 node game/tools/screens.cjs /tmp/small race_won   # one screen, small phone
python3 -m http.server 8080 --directory game/www              # play it in a browser
```

The picture tool opens each screen with made-up numbers over a real picture of the game. It needs no graphics card. More in `game/README.md`.

## Rules

1. **Landscape phones first.** Everything readable and pressable at 800×360, 960×443 and 1170×540, and good on a tablet (1280×800). Title and buttons are always visible: if there is too
   much, only the middle part scrolls. Keep clear of the camera hole: `env(safe-area-inset-*)`.
2. **Buttons at least 44×44 px.** Text at least 12 px, and at least 4.5:1 contrast.
3. **The controller must keep working.** Every panel keeps `data-pad="menu"` (or the marks it has), every button stays a real `<button>`, and its class and `data-…` names stay,
   because the game listens to them. The selected button must be clearly visible.
4. **Keep it fast.** Only `transform` and `opacity` may move. No `backdrop-filter`, no big blurs and no running animation while the player is playing. Nothing that runs every frame.
5. **Text comes in safely.** Names of players come from other phones: put them in with `textContent`, or through the escape function the screen already uses.
6. **Plain British English**, short sentences. Keep the existing words unless a task says otherwise.
7. No new libraries, no fonts from the internet, nothing loaded from other websites. The game must work offline.
8. No real brand names or logos. The game uses parody names.
9. Never commit keys, passwords or signing files. Do not make an APK: the owner has that done with the original key.

## Finished means

- `game/build.sh` says `OK`, and `node game/tools/screens.cjs` shows every screen as `ok`, without errors on the page.
- New pictures of all changed screens at 960×443 **and** 800×360 in `docs/chatgpt/after/`.
- Every button of the changed screens tried once, with touch or mouse and with the keyboard or controller.
- A short `docs/chatgpt/DONE.md`: per task what changed, what is not done, and what you could not test.
- Work on the branch `chatgpt/screens`, made from `main`, and push that branch. Do not push to `main`: Claude checks it, merges it and makes the next version.
