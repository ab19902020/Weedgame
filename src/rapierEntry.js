// (v1.7.21) Rapier, built on its own into www/rapier.js (tools/build.mjs) and only loaded once the game's running
// (physics.js), so the 2 MB of it never holds up the start
import RAPIER from '@dimforge/rapier3d-compat';
export default RAPIER;
