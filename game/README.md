# The game: Run the County 1.9.17 (dev-84)

This folder holds the **complete current game**. (The folders `www/` and `src/` at the top of the repository are the old 1.7.23 game, kept only as history.)

| Folder | What it is |
|---|---|
| `www/` | The finished game, ready to run: code, styles, world, models, sounds. About 500 MB |
| `base/` | The four text files of 1.8.86 that the build starts from. Never change them |
| `build.sh` | Builds `app.js`, `worker.js`, `hud.css` and `index.html` in `www/` again, about 5 seconds |
| `tools/screens.cjs` | Photographs every screen with text, over a real picture of the game |

Start with [dev-84](../builds/1.9.17-dev-84/). The earlier foundation is in `builds/1.9.05-dev-72/`: `src/` (new parts of the game) and `patches/` (changes to the older code).
What each version changed is in the `README.md` of its folder in `builds/`.

## Play it on a computer

```
python3 -m http.server 8080 --directory game/www
```

Open `http://localhost:8080` in Chrome or Edge. Handy additions: `?fresh=1` (a new save), `?time=22` (the hour), `?weather=rain`, `?quality=low`.

## Change something

1. For dev-84 edit recovery.js, safety.js, save.js or build54.py in the build folder. The creator lives under `game/www/maker/`. See the dev-84 build notes for packaging. For dev-72 only, change or add files in `builds/1.9.05-dev-72/src/` and `patches/`. The patches run in the order of their names. `rep(file, old, new)` replaces text and stops with an error if the old text
   is not there exactly once. `before(file, marker, text)` puts text in front of a marker. `src('name')` reads a file from `src/`.
2. `game/build.sh`
3. Look at it in the browser, or `node game/tools/screens.cjs OUT_FOLDER [names]`.

To read the code: `npx prettier --parser babel --print-width 200 game/www/app.js > /tmp/app.js`.

`game/base` plus the patches gives exactly the four files in `game/www`; this was checked byte for byte. The world, models and sounds are finished files, made with
`tools/world`, `tools/pipeline` and the `tools` folders of the versions.

## Play with friends

The small server is in `server/` (how to start it: `server/README.md`, for Render: `render.yaml`). On your own computer: `cd server && npm install && npm start`, then open the game with
`?net=ws://127.0.0.1:8787` in two windows.

## The Android app

`builds/1.9.05-dev-72/pack54.py` puts `game/www` into the previous APK. Signing needs the owner's key, which is **not** in this repository and must never be put here.

Inside the app every outside address is refused, except this repository's public files. `builds/1.9.05-dev-72/shell/README.md` explains the rules, and `tests/apkshell.cjs` beside it opens a finished APK by the same rules. Test everything that loads files with it: an ordinary browser does not show the difference.
