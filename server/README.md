# Party server for Run the County

Friends share one world of up to 8, the lead picks a game, everybody accepts, all start together. See [PROTOCOL.md](PROTOCOL.md).

    npm install
    npm test          # all the rules, with pretend players
    npm start         # port 8787, http://localhost:8787/healthz shows it is alive

Settings (environment variables): `PORT`, `DATA_DIR` (waiting friend requests and reports, two small files), `TRUST_PROXY=1` when the host
puts its own proxy in front.

## Putting it on the internet
It is one small Node process. It needs `wss://` (TLS), which the usual app hosts do by themselves. Run **one** instance: worlds live in memory.

**Free, good for a group of friends: Render.** [`render.yaml`](../render.yaml) has all the settings.
1. Make an account at render.com with the GitHub account that owns this repository.
2. New, Blueprint, pick this repository and the branch, Apply.
3. The address is shown at the top, something like `https://run-the-county-online.onrender.com`.

The free service goes to sleep after 15 minutes without players and takes a minute or two to get up. The game knocks as soon as the Online window
opens and says so while it waits. While somebody is playing it stays awake. Waiting friend requests are lost when it sleeps (there is no disk).

**Always on, a few dollars a month:** any host that runs a Node 20 process or the `Dockerfile` (Fly.io, Railway, Render's paid plan, a small server).

If it is ever started again in the middle of play, everybody is back in the same room with the same code within seconds; only a running game ends.

## Telling the game where it is
The game reads `server/address.json` from the main branch of this repository, so the address can change without a new version of the game:

    {"url":"wss://run-the-county-online.onrender.com"}

Without that file the Online window says that the server is not open yet, everything else works as always. For testing: `?net=ws://localhost:8787`,
or `NET63=wss://...` when building to fix one address.

What it keeps: friend requests that wait for somebody who is offline (7 days) and reports, only with `DATA_DIR`. No accounts, e-mail addresses or
passwords.
