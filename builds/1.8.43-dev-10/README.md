# Run the County 1.8.43 dev-10

This update adds 69 British football calls and 36 Cal lines. The MP3s play offline. Cal uses the project's existing voice. The commentator uses the Fish Audio British Football Commentator model. Confirm voice rights before public distribution.

To build, place the signed Run-the-County-1.8.42-dev-9.apk from the previous release here. Supply the existing private development keystore locally as .key and its password through RTC_PASS. Use Python 3 with NumPy, FFmpeg, Node, Java and Android SDK build tools in PATH. Run bash build.sh. The included audio is already generated. Do not run gen.py unless deliberately regenerating the recordings. The credentials are excluded.

The signed output tested here has version code 10850 and SHA-256 fc372cb74580a86739f911e6eeabdce0e2faa4f11c4efa06d9051d80abf12734. Rebuild timestamps can affect the digest. The stadium Voice button mutes or enables commentary. Check playback and volume balance on a device before release.
