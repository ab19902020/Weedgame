# Start here (for ChatGPT, Codex, Claude, Gemini and every other helper)

**Run the County**: an open-world game for Android (Three.js in a WebView). Current version: **1.9.16 dev-83**.

- The current game is in **`game/`**. Read `game/README.md` first: how to run, build and photograph it.
- The current code is in `builds/1.9.16-dev-83/` (see README.md, build54.py and package83.py, layered on dev-82. Edit the character creator under game/www/maker/). `src/` and `www/` at the top are the **old 1.7.23 game**: do not work there.
- The server for playing with friends is in `server/`.
- The website <https://runthecounty.netlify.app> is `game/www` of `main` (`netlify.toml`). Each deploy costs the owner credits: end commit messages with `[skip ci]` except for the last commit of a finished version, which gets `[skip actions]` (Netlify publishes, the old GitHub workflows stay off).
- The same website on GitHub Pages: <https://ab19902020.github.io/Weedgame/>. It is published by hand: Actions, "Publish to GitHub Pages", Run workflow (free, about 100 GB of downloads a month).
- The tasks for ChatGPT in `docs/chatgpt/SCREENS-TASKS.md` (better looking screens with text) are **done** and in the game. There are no open tasks right now.
- **The zombie games have their own gritty look** (`src/look65.css`: grime, dried blood, bone, worn letters). No lime and no clean panels there; everything else keeps the clean look of `src/look64.css`.

Rules for everybody

- Work on your own branch, made from `main`. No force-push. Do not push to `main` unless the owner asks for it.
- Never put keys, passwords, signing files or private details of the owner into the repository. It is public.
- Never change `game/www/app.js`, `worker.js`, `hud.css` or `index.html` by hand: `game/build.sh` overwrites them.
- Players' saves must keep working. Do not change the names or shapes of saved data.
- Parody names only, no real brands.
- Say plainly what you tested and what you could not test.
