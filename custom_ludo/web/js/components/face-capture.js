// Local inference only; model and WASM are served by our backend.
let detectorPromise;

export function loadFaceDetector() {
  if (!detectorPromise) detectorPromise = (async () => {
    const { FaceLandmarker, FilesetResolver } = await import('/vendor/mediapipe/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm');
    return FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: '/vendor/mediapipe/face_landmarker.task', delegate: 'CPU' },
      runningMode: 'IMAGE', numFaces: 2,
      outputFacialTransformationMatrixes: true,
      minFaceDetectionConfidence: 0.6, minFacePresenceConfidence: 0.6,
    });
  })().catch((error) => { detectorPromise = null; throw error; });
  return detectorPromise;
}

export async function faceFromImage(image) {
  const detector = await loadFaceDetector();
  const result = detector.detect(image);
  if (result.faceLandmarks.length !== 1) throw new Error('V zábere musí byť práve jedna dobre viditeľná tvár.');
  const matrix = result.facialTransformationMatrixes[0]?.data;
  if (!matrix) throw new Error('Natočenie tváre sa nepodarilo určiť. Skús záber znova.');
  return {
    schema: 1,
    width: image.naturalWidth || image.videoWidth || image.width,
    height: image.naturalHeight || image.videoHeight || image.height,
    points: result.faceLandmarks[0].map(({ x, y, z }) => [x, y, z]),
    matrix: Array.from(matrix),
  };
}

export async function faceFromBlob(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return await faceFromImage(image);
  } finally { URL.revokeObjectURL(url); }
}
