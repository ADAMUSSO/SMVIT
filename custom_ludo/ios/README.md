# iOS / App Clip experiment

This folder preserves an experimental native scanner and App Clip. The StandardCyborg SDK integration did not work reliably for this project, so the iOS scanner is not part of the supported run path and is not buildable from a fresh checkout. The SDK checkout was local only and is intentionally not included in this repository.

The project was based on [StandardCyborgCocoa](https://github.com/StandardCyborg/StandardCyborgCocoa). Keep this folder as a record of the experiment; do not enable `APP_CLIP_INVOCATION_URL` or rely on these Xcode targets for the working prototype.

The web prototype works without StandardCyborg or an iOS app. Run the Flask backend and use the three-photo flow described in [`../web/README.md`](../web/README.md) and [`../backend/README.md`](../backend/README.md). Its browser-side MediaPipe assets are vendored in `../web/vendor/`.

The source here may be revisited if the SDK integration is repaired. A public App Clip would also need valid Apple signing, domain association, App Store Connect configuration, and a device test.
