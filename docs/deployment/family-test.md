# Family test build

A private, temporary build for family to try Wonderlings on their own phones and tablets, before any
store release. It is the same game as the web build; nothing is collected (no accounts, no analytics,
CSP `connect-src 'self'`), and progress stays on each device.

## What gets published

| Piece | For | How it installs |
|---|---|---|
| The web app (PWA) at the channel URL | iPhone, iPad, Android | Open the link, then **Add to Home Screen** (Safari: Share button; Chrome: menu). It then opens full screen and plays offline. |
| The signed Android app (APK) from a Google Drive share link | Android phones and tablets | Open the link, download, allow the browser (or Files app) to install apps when Android asks, then open **Wonderlings**. |

Firebase's free Spark plan rejects executable files (`HTTP 400: Executable files are forbidden on the
Spark billing plan`), so the APK is shared from Google Drive (`gdrive:Wonderlings/`, uploaded with
rclone, link from `rclone link`) instead of the hosting channel.

A native iPhone app needs an Apple Developer account and a macOS build (TestFlight); until then the
web app is the iPhone version.

## Publish it

```bash
npm run mobile:sync            # build the web app, copy it into android/ and ios/, prune the narration per platform
# signed release APK (key and password from Tools/dotfiles/secrets, never committed):
cd android && MATHLINGS_ANDROID_KEYSTORE_PATH=<path to mathlings-upload.jks> MATHLINGS_ANDROID_KEYSTORE_PASSWORD=<from secrets.env> ./gradlew assembleRelease
cd .. && npm run build && npm run deploy:family   # deploys dist/ to the "family" preview channel for 30 days
rclone copyto android/app/build/outputs/apk/release/app-release.apk gdrive:Mathlings/Wonderlings-family-test-<date>.apk
rclone link gdrive:Mathlings/Wonderlings-family-test-<date>.apk   # anyone-with-the-link download URL
```

Current build (2026-11-02 late, `main` at `7e02b50`: every land has its own animals and voices, all 13 lands painted
like the Jungle): web app `https://lundeen-labs-mathlings--family-v8b17xca.web.app` (expires 2026-12-02) and the same
build on the public site `https://lundeen-labs-mathlings.web.app` (`firebase deploy --only hosting`); APK
`Wonderlings-family-test-2026-11-02b.apk`, 103 MB, signed by CN=Lundeen Labs
(`https://drive.google.com/open?id=1zNaLUTH4HXiC6PFXTxzQ7YGJNxGINX72`). The earlier build of the same day,
`Wonderlings-family-test-2026-11-02.apk` (98 MB, the World, name and rewards release), stays on the Drive beside it.

A device that already has the app installed shows the previous build on the first open after a deploy:
the service worker installs the new one in the background, and the next open runs it.

`npm run build` runs again before the deploy because `mobile:sync`'s copy into `android/` prunes audio
there only; `dist/` keeps both narration encodings for browsers.

## The configuration files, explained

`firebase.json` (JSON cannot hold comments):

- `hosting.public: "dist"`: publish the Vite build output.
- `ignore`: never upload `firebase.json`, dot-files or `node_modules`.
- Header rule 1: HTML, JavaScript and the web manifest are revalidated on every load (`no-cache`), so a
  new deploy reaches devices on their next visit.
- Header rule 2: the service worker `sw.js` is never cached by the browser's HTTP cache, so updates install.
- Header rule 3: an APK under `/download/` would be served with Android's package type as a download
  named `Wonderlings.apk`. It only takes effect on the paid Blaze plan, which allows executables.
- `rewrites`: every path serves `index.html` (the app has one page and its own screens).

`.firebaserc`: the default Firebase project is `lundeen-labs-mathlings` (created 2026-10-31, Spark plan,
no billing).

## Limits worth knowing

- Firebase's free Spark plan allows 360 MB of downloads a day. The first visit downloads the narration
  (87 MB WebM or 124 MB MP3), so about three first-time installs fit in a day; repeat visits come
  from the device's cache.
- The preview channel expires 30 days after each deploy; redeploying extends it.
