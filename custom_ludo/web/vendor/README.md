# Runtime dependencies

Locally served copies of the two explicitly approved frontend packages. No runtime CDN is required and no photos are sent to their publishers.

- MediaPipe Tasks Vision 1.1.1, Apache 2.0: `mediapipe/vision_bundle.mjs`, WASM and the versioned Face Landmarker task model.
- Google model-viewer 4.4.0, Apache 2.0: `model-viewer/model-viewer.min.js`.

See `manifest.json` for npm integrity values, source URL and model checksum. Package tarballs were verified against their npm SHA-512 integrity before copying. Licenses are included in each package directory. Load the optional non-SIMD WASM only when selected by FilesetResolver.
