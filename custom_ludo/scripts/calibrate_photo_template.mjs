// Development only. Uses an existing Playwright installation; no runtime dependency.
// PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node scripts/calibrate_photo_template.mjs https://localhost:8444
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ ignoreHTTPSErrors: true });
  await page.goto(`${process.argv[2] || 'https://localhost:8444'}/sken.html?mock`);
  const encoded = fs.readFileSync(root + 'backend/assets/photo_template_front.png').toString('base64');
  const reference = await page.evaluate(async (encoded) => {
    const { faceFromImage } = await import('/js/components/face-capture.js');
    const image = new Image();
    image.src = 'data:image/png;base64,' + encoded;
    await image.decode();
    return faceFromImage(image);
  }, encoded);
  reference.templateSha256 = createHash('sha256').update(fs.readFileSync(root + 'backend/assets/photo_template.npz')).digest('hex');
  fs.writeFileSync(root + 'backend/assets/photo_template_landmarks.json', JSON.stringify(reference) + '\n');
  console.log(`Calibrated ${reference.points.length} template landmarks.`);
} finally { await browser.close(); }
