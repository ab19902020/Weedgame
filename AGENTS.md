# Start here (for ChatGPT, Codex, Claude, Gemini and every other helper)

**Run the County**: an open-world game for Android (Three.js in a WebView). Current version: **1.8.96 dev-63**.

- The current game is in **`game/`**. Read `game/README.md` first: how to run, build and photograph it.
- The current code is in `builds/1.8.96-dev-63/` (`src/`, `patches/`). `src/` and `www/` at the top are the **old 1.7.23 game**: do not work there.
- The server for playing with friends is in `server/`.
- **Open tasks for ChatGPT: `docs/chatgpt/SCREENS-TASKS.md`** (better looking screens with text).

Rules for everybody

- Work on your own branch, made from `main`. No force-push. Do not push to `main` unless the owner asks for it.
- Never put keys, passwords, signing files or private details of the owner into the repository. It is public.
- Never change `game/www/app.js`, `worker.js`, `hud.css` or `index.html` by hand: `game/build.sh` overwrites them.
- Players' saves must keep working. Do not change the names or shapes of saved data.
- Parody names only, no real brands.
- Say plainly what you tested and what you could not test.
