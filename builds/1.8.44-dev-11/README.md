# Run the County 1.8.44 dev-11

Use the signed Run-the-County-1.8.43-dev-10.apk in this directory. Supply the matching development keystore privately as .key and export RTC_PASS. Run bash build.sh with Python 3, Node, JDK and Android build tools on PATH. Keep credentials out of version control.

The player car now leaves a crest when the road falls away faster than the launch trajectory. The flight uses gravity, inherited velocity, limited yaw, pitch and roll controls, with impact-dependent speed loss and damped suspension compression on landing. Motorbikes keep their existing solver. Close chase targets the body centre with camera distance based on dimensions and aspect ratio. The original obstruction checks, manual camera, drive-by aim, cockpit and far camera remain.

The Node test extracts the actual solver and view functions. It checks 20–120 Hz flat ground, mild ripples, ledges, ramp takeoff, reset after a teleport and idealised rear bounding boxes with a 54-degree vertical field of view. Run an additional device check in traffic, tunnels and near walls before release.
