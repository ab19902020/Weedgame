# Run the County 1.9.17 dev-84

## Stability audit

| Area | Failure | Change |
|---|---|---|
| Traffic | The engine mixer assigned to undeclared variables in a JavaScript module | Declare speed and type locally, use absolute speed |
| Pursuits | The police radio read an undefined flag | Pass the radio line through the existing voice mixer |
| Football arcade game | Goalkeeper logic overwrote the settings save method | Give the two methods separate names |
| Parked vehicles | A stationary driver exited on the same side even against a wall | Check clearance on both sides, including the corners, nearby vehicles and height. Stay in the car when blocked |
| Streaming | A missing ground sample could leave movement disabled | After a sustained failure in free roam, retry on a loaded road, with a fallback to the starting area |
| Saves | Invalid collections could break startup, and a full store could make saving retry every frame | Validate loaded slots, ignore damaged weather state, limit retries and alert the player |
| Import | A partial write or the old session saving on page hide could undo a restore | Validate both slots, roll back writes on an error and suspend the outgoing save |
| Frame loop | Repeated synchronous errors could leave the game unplayable | After three consecutive exceptions pause writes and offer retry or reload |

Open the pause menu and choose **Unstick me** in free roam. Stop the car first. Recovery searches for a clear, loaded spot near you. Ordinary interiors use their exit. It does not clear wanted stars or repair damage. Special modes and active races retain their own rules.

This preview installs separately as uk.greencounty.sports0084. Keep dev-83 until the new installation works. Use Settings → Save & backups to transfer the main save by file. A full Android app data migration is outside that export.

## Repeat the checks

Run these from the root on a complete checkout. The app bundle is already updated. To regenerate, run bash game/build.sh or apply build54.py --from83 game/www once to a clean dev-83 bundle.

```sh
node --input-type=module --check < game/www/app.js
node builds/1.9.17-dev-84/test.cjs game/www/app.js
node builds/1.9.16-dev-83/test.cjs game/www/app.js
node builds/1.9.15-dev-82/test.mjs
node builds/1.9.14-dev-81/test.cjs game/www/app.js game/www/world/manifest.json
(cd server && npm ci && npm test)
python builds/1.9.17-dev-84/check_tiles.py
python builds/1.9.17-dev-84/package84.py /path/to/Run-the-County-1.9.16-dev-83.apk unsigned.apk
zipalign -c -p 4 unsigned.apk
apksigner sign --ks /path/to/local.keystore --out dev84.apk unsigned.apk
apksigner verify --verbose dev84.apk
```

The packaging script checks the dev-83 digest before replacing the web bundle and updating the Android manifest. Keep keys outside the repository.

## Coverage and remaining checks

The automated tests exercise game methods, including mocked collisions and storage, and a local WebSocket server. All 6,035 terrain files in the supplied manifest decompressed with the expected header. That check cannot establish road continuity or guarantee every location is walkable. Browser tests use the WebGL backend. Before public release test on real Android hardware, especially WebGPU, long sessions, low storage, backgrounding, dense five-star chases and multiplayer handovers. The frame recovery dialog cannot intercept a native process crash or GPU driver failure.

### Browser recovery follow-up

A WebGL run reached free roam in Woodley. The pause action placed the player on a clear roadside, recovered a vehicle with zero residual velocity and allowed a clear exit. In a separate fault-injection test, three deliberate failures during startup opened the recovery dialog. Try again resumed play and the next save succeeded. When the same faults were injected after the vehicle recovery sequence, the dialog appeared but the browser test timed out after 145 seconds waiting for the next completed frame. The cause is unresolved. Repeat on real hardware. If retry fails, restart from the previous save.
