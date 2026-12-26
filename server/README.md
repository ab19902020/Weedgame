# Party server for Run the County

Friends share one world of up to 8, the lead picks a game, everybody accepts, all start together. See [PROTOCOL.md](PROTOCOL.md).

    npm install
    npm test          # all the rules, with pretend players
    npm start         # port 8787, http://localhost:8787/healthz shows it is alive

Settings (environment variables): `PORT`, `DATA_DIR` (waiting friend requests and reports, two small files), `TRUST_PROXY=1` when the host
puts its own proxy in front.

## Putting it on the internet
It is one small Node process that has to stay on all the time and keep its connections, so a service that sleeps when idle does not fit.
Any host that runs a Node 20 process or the `Dockerfile` will do; one small machine is enough to begin with. The host has to provide `wss://`
(TLS), which the usual app hosts do by themselves. Run **one** instance: worlds live in memory.

The game gets the address at build time (`NET63=wss://your-server` when building). Without an address the Online window says that online play is
not switched on.

What it keeps: friend requests that wait for somebody who is offline (7 days) and reports. No accounts, e-mail addresses or passwords.
