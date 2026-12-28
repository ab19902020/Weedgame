# The Android shell

The app's own program is small: three `classes*.dex` files in the APK, taken over from the first installer (1.8.86). The start class is `Theatre`, then `CountyGame`, then `Main`; `Screen` is the cinema. The `Main.java` in the old part of this repository is **not** the one in the app. `dis.py` prints what is in the dex files.

What a page inside the app has to know:

- `https://appassets.androidplatform.net/…` is answered with the file from `assets/www/` in the APK, or an empty 404.
- **Every other http(s) address is answered with an empty 403.** Web sockets are not asked, so playing with friends works.
- The file chooser accepts every kind of file.

`CountyGame$1.shouldInterceptRequest` is where outside addresses are refused. Until 1.9.02 it refused all of them, so the character maker could never fetch its big files on a phone. Since 1.9.03 it lets one address through: `https://raw.githubusercontent.com/ab19902020/Weedgame/`. The other change is the title of the file chooser ("Choose a file"). Nothing else differs; both files here were made with baksmali/smali 3.0.9 (`-a 26`) and compared with the originals line by line.

`pack54.py` puts `classes.dex` and `classes2.dex` from this folder into the APK. `tests/apkshell.cjs` opens a finished APK in a browser by these same rules, reading the open address out of the APK itself: use it for everything that loads files.
