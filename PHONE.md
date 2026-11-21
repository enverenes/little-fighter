# Little Fighter for Android and iOS

The same local game bundle runs in both Capacitor apps. Solo play requires no connection. Online 1v1 and six-player 3v3 use a shared WebSocket matchmaking server. See MATCHMAKING.md for local testing and public server configuration.

## Phone experience

- Landscape in either direction, with safe-area spacing for display cutouts and home indicators.
- Left thumbstick: eight-way movement, a center dead zone, and an outer running ring. Bring the stick inward to walk; release to stop.
- Right thumb: hold Attack to chain normal attacks, tap Jump, and hold Guard. Pointer capture keeps simultaneous actions independent and prevents stuck controls when a finger leaves a button.
- Three one-tap specials use the local fighter's facing and energy. Unavailable moves explain whether they need energy, recovery, or the start of the round.
- Pause button in the HUD, first-fight coaching, larger controls, swapped control sides, native haptics, music, and effects/voice switches. Preferences are saved locally.
- Solo pauses when the app loses focus. Returning requires an explicit resume. Inputs are cleared on interruptions and rotation. Audio suspends in the background and resumes on a user gesture.
- Online fights continue while the pause/settings sheet is open. Queue matches get a short reconnect window when backgrounded; inputs are cleared and the server pauses until reconnection or expiry. Each player has 15 seconds total per match. Legacy peer-hosted matches still end when backgrounded.
- Android Back closes a sheet, pauses a fight, or returns to the title. Back from the title minimizes the app.
- Phone menus omit keyboard-only local versus. Local versus remains available on desktop.

## Phone performance and artwork

The October 8, 2026 phone build ships finished, losslessly cropped fighter frames instead of the source art sheets. Fighter frames use about 16.4 MiB decoded, versus 134 MiB before cropping; their timing, palettes, feet and hand sockets are preserved. The debug APK is about 31.6 MiB, versus 225.9 MiB previously.

Local combat waits for complete artwork, with a retry if loading fails. Missing poses use the fighter’s actual idle art. Phones render at most 60 frames per second and use a backing store of at most roughly 600,000 pixels; combat simulation remains at 60 Hz. HUD/menu updates run at 30 Hz. The story guide installs its toggle listener once per element.

After changing sprite sources, run `npm run art:bake` before a production build. The authoring tool uses Google Chrome with Playwright and Sharp; it can use the Codex bundled packages, or locally installed packages (`npm install --no-save playwright sharp`). Normal builds need no browser or image tooling. Builds check the authoring fingerprint and reject stale artwork. Keep `public/sprites/runtime/` with the source project. Review pages still support the source-art loaders.

`node tools/phone-smoke.mjs` checks the production bundle at a phone viewport with a four-times slower CPU and deliberately delayed sprite loading. Its screenshots and report are saved under `artwork/reviews/phone-performance/`. Use a clean Android build after removing bundled assets so the packager does not retain files from its incremental cache.

## Development and checks

```sh
npm install
npm run check
npm test
npm run dev -- --port 5199
```

Open `http://localhost:5199/?touch` to force phone controls on a desktop browser. Check landscape sizes such as 844×390 and 667×375, portrait recovery, and both control-side settings. Browser emulation cannot validate real-device touch latency, haptic strength, or every system gesture.

The input regression suite covers dead zones, diagonal movement, run hysteresis, multitouch release, quick taps, hold-to-combo, interruption cleanup, mixed input sources, walking out of a run, and spending energy on a special while running.

## Android

```sh
npm run native:sync
cd android
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew assembleDebug
```

Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
The root `Kessai-debug.apk` is a convenient copy of the latest verified build.
Use `npm run android:open` to configure a physical device or a signed release in Android Studio.

## iOS

```sh
npm run native:sync
npm run ios:open
```

The project is `ios/App/App.xcodeproj`. It uses Swift Package Manager; CocoaPods is not required. Select the **App** scheme and an iPhone simulator to run locally. For a physical iPhone, select your signing team and a compatible provisioning profile in Xcode. Store distribution is a separate signed archive step.

An unsigned simulator build can be checked with:

```sh
xcodebuild -project ios/App/App.xcodeproj -scheme App \
  -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath /tmp/little-fighter-ios-build \
  CODE_SIGNING_ALLOWED=NO build
```

## Key implementation files

- `src/touch-input.ts`: platform-independent input model and stick math.
- `src/touch.ts`: pointer capture and onscreen controls.
- `src/mobile.ts` / `src/mobile.css`: HUD, coaching, pause, settings, and phone layouts.
- `src/platform.ts`: Capacitor lifecycle, status bar, and haptics. Landscape support is declared in each native project.
- `src/preferences.ts`: version-independent boolean preference storage.
- `tests/touch-input.test.ts`: meaningful input/state-machine regression tests.
- `tools/app-icon.swift`: reproducible vector-based native app icon.

Native APIs follow the official [Capacitor 7 App](https://capacitorjs.com/docs/v7/apis/app) and [iOS setup](https://capacitorjs.com/docs/v7/ios) documentation.

Before store submission, test simultaneous touches, gesture-edge behavior, thermal performance, audio interruption, and online disconnect recovery on physical Android and iPhone hardware. Haptics and touch ergonomics need real-device validation; simulator success is not a substitute.

## Verification status

Verified on October 8, 2026: TypeScript checks, 217 tests, production asset validation, Android debug packaging, and browser checks at 844×390 with 4× CPU throttling passed. The deliberately delayed-artwork check held local combat, every spawned fighter used real artwork, the story guide had exactly one handler, and no authoring sprite sheets were requested. Median canvas draw time was 1.3 ms and the 95th percentile was 2.0 ms in that browser run. Android and iOS assets are synced. Physical-phone frame rate and thermal behavior still require device testing.


Verified on September 17, 2026: TypeScript checks, all eight input regression tests, the Android debug build, and the unsigned iOS simulator build passed. Browser checks covered phone menus, coaching, controls, pause/settings, enlarged and swapped controls, and portrait recovery. The native iPhone simulator opened the menu correctly in landscape with safe-area spacing. Full native gameplay and physical-device validation remain to be completed; the final simulator gameplay check was interrupted by a simulator restart.

Production checklist and signing instructions: [PRODUCTION-TR.md](PRODUCTION-TR.md). Environment-based Android release signing is optional; no signing key or store archive has been created by this work.
