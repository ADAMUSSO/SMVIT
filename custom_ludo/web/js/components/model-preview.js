import '/vendor/model-viewer/model-viewer.min.js';
import { escapeHtml } from '../utils.js';

export function modelPreview(player, label, size = 190, orbit = 0) {
  const figureColor = player.modelKind === 'catalog' ? ` data-figure-color="${escapeHtml(player.color)}"` : '';
  const src = `${player.modelUrl}?v=${encodeURIComponent(player.scanVersion || 0)}`;
  return `<span class="model-preview" style="--model-size:${size}px">
    <model-viewer${figureColor} src="${escapeHtml(src)}" alt="${escapeHtml(label)}" camera-controls
      camera-orbit="${orbit}deg 80deg auto" interaction-prompt="none" shadow-intensity="0.6"
      loading="lazy" touch-action="pan-y"></model-viewer>
    <span class="model-preview__error small" hidden>3D model sa nepodarilo načítať. Obnov stránku.</span>
  </span>`;
}

export function wireModelErrors(root) {
  root.querySelectorAll('model-viewer').forEach((viewer) => {
    const colorFigure = () => {
      if (viewer.dataset.figureColor && viewer.model) {
        for (const material of viewer.model.materials) {
          material.pbrMetallicRoughness.setBaseColorFactor(viewer.dataset.figureColor);
        }
        viewer.setAttribute('data-color-ready', '');
      }
    };
    if (viewer.loaded) colorFigure();
    viewer.addEventListener('load', colorFigure);
    viewer.addEventListener('error', () => {
      viewer.hidden = true;
      viewer.nextElementSibling.hidden = false;
    }, { once: true });
  });
}
