// Local inference only; model and WASM are served by our backend.
const detectors = {};
let filesPromise;

async function vision() {
  const module = await import('/vendor/mediapipe/vision_bundle.mjs');
  filesPromise ??= module.FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm');
  return { ...module, files: await filesPromise };
}

function loadDetector(runningMode) {
  if (!detectors[runningMode]) detectors[runningMode] = (async () => {
    const { FaceLandmarker, files } = await vision();
    return FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: '/vendor/mediapipe/face_landmarker.task', delegate: 'CPU' },
      runningMode, numFaces: 2,
      outputFacialTransformationMatrixes: true,
      minFaceDetectionConfidence: 0.6, minFacePresenceConfidence: 0.6, minTrackingConfidence: 0.6,
    });
  })().catch((error) => { delete detectors[runningMode]; throw error; });
  return detectors[runningMode];
}

export const loadFaceDetector = () => loadDetector('IMAGE');

/** Vlasy a človek vs. pozadie (video sken): dva malé segmentery, výstup je pravdepodobnosť na pixel. */
let segmentersPromise;
export function loadHairSegmenters() {
  segmentersPromise ??= (async () => {
    const { ImageSegmenter, files } = await vision();
    const make = (name) => ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: `/vendor/mediapipe/${name}.tflite`, delegate: 'CPU' },
      runningMode: 'VIDEO', outputCategoryMask: false, outputConfidenceMasks: true,
    });
    const [hair, person] = await Promise.all([make('hair_segmenter'), make('selfie_segmenter')]);
    return { hair, person };
  })().catch((error) => { segmentersPromise = null; throw error; });
  return segmentersPromise;
}

/** Video mode tracks the face between frames: faster and steadier while the head turns. */
export const loadVideoDetector = () => loadDetector('VIDEO');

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
