import '/vendor/model-viewer/model-viewer.min.js';
import { escapeHtml } from '../utils.js';

export function modelPreview(player, label, size = 190, orbit = 0) {
  const src = `${player.modelUrl}?v=${encodeURIComponent(player.scanVersion || 0)}`;
  return `<span class="model-preview" style="--model-size:${size}px">
    <model-viewer src="${escapeHtml(src)}" alt="${escapeHtml(label)}" camera-controls
      camera-orbit="${orbit}deg 80deg auto" interaction-prompt="none" shadow-intensity="0.6"
      loading="lazy" touch-action="pan-y"></model-viewer>
    <span class="model-preview__error small" hidden>3D model sa nepodarilo načítať. Obnov stránku.</span>
  </span>`;
}

export function wireModelErrors(root) {
  root.querySelectorAll('model-viewer').forEach((viewer) => {
    viewer.addEventListener('error', () => {
      viewer.hidden = true;
      viewer.nextElementSibling.hidden = false;
    }, { once: true });
  });
}
