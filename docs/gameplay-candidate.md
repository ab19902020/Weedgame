# Run the County gameplay source candidate

This branch changes the modular GitHub game source at fc0ef01f1470b7aefcbc59abe877d17a78aed3da. It does not replace the later dev-8 Android bundle. The dev-9 wardrobe patch is separate in docs/dev9. Do not promote a build from this branch as a dev-8 upgrade until it has been reconciled with that bundle and tested.

## Controls

Equip a handgun, Uzi, suppressed SMG or sawn-off. Hold L1 to aim, move the right stick toward a side window and press R1 to fire. Circle reloads while aiming. Cross remains the handbrake. R2 and L2 remain accelerator and brake. On keyboard and mouse hold right click to aim, left click or J to fire, R to reload. Key K also aims.

When moving forward on a mapped road, assistance follows the current road segment and slows for vehicles ahead. Steering, braking, handbrake and races take precedence. The assist does not choose routes at intersections or handle every obstacle. No passenger seat or passenger launcher mode has been added.

## Integration checks

Run node tests/street-and-room.mjs. Check controller disconnect, controller and mouse changes, armed and unarmed states, both side windows, doors and manual override on Android. Confirm HUD, procedurally generated car glass and imported models on the target GPU.

Repeat a window jump while the plan is loaded. The pane should disappear once, leaving the frame and adjacent glass. Destruction is session-local. Check rooms with stairs, low beds, rotated furniture, closed doorways and thin corridors. Drop Zone pickups need a clear line of sight. In free roam the first successful residential search rolls extra gear. House armour is separate from match armour.

Do not commit a signing key. Retain the existing dev-8 package identifier and certificate. Verify the final APK and test an in-place upgrade before release.
