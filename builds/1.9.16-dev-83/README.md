# Run the County 1.9.16 dev-83

## Private online playtest

On each device, open Online and choose Go online. One player opens a private room and gives the six-character code to friends. The other players select Join. The lead chooses a game and the others accept. The header shows round-trip time and the You tab shows latency variation. Retry now skips the reconnect delay. The server normally holds a lost player's place for 90 seconds. Spotty mobile data and a sleeping server can extend connection times.

Protocol 1 remains compatible. Server changes include capacity reporting on GET /readyz, handling for superseded connections, and limits on queued outgoing messages. The existing GET /healthz endpoint remains available. Keep one server process. Restarting interrupts active rooms. A code push alone does not confirm server deployment.

## Police

Five stars can dispatch 14 cars subject to available roads and safe spawn sites. Faster response, staggered intercepts, traffic yielding, alternate passing lanes and blocked-route recovery use the existing road and vehicle systems. Officers check sight lines even at short range. Break contact, hide or leave the search circle and watch the escape hints. The perimeter expands initially, then contracts as the search goes cold.

## Reproduction and checks

From a clean checkout use bash game/build.sh. Alternatively run python builds/1.9.16-dev-83/build54.py --from82 game/www once on a clean dev-82 web bundle. The checked-in game already has the update.

```sh
node builds/1.9.16-dev-83/test.cjs game/www/app.js
node builds/1.9.14-dev-81/test.cjs game/www/app.js game/www/world/manifest.json
(cd server && npm ci && npm test)
python builds/1.9.16-dev-83/package83.py /path/to/Run-the-County-1.9.15-dev-82.apk unsigned.apk
zipalign -c -p 4 unsigned.apk
apksigner sign --ks /path/to/local.keystore --out dev83.apk unsigned.apk
apksigner verify --verbose dev83.apk
```

The repacker checks the full dev-82 (B) source digest. Dev-83 uses its own Android sandbox, uk.greencounty.sports0083. Keep signing credentials outside the repository.

Before wider release, drive through a rush-hour queue, alley and motorway junction at five stars. Check frame times, thermal load, repeated respawns and line of sight. Use two real phones on different networks to check private invites, a Wi-Fi to mobile handover, host departure, a full match and clean return to solo play. Local tests exercise the bundled logic and a local server, not these device conditions.
