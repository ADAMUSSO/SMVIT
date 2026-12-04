const assets = new URL('../assets/catalog/', import.meta.url);

export const catalog = await fetch(new URL('catalog.json', assets), { cache: 'no-cache' })
  .then((response) => response.ok ? response.json() : [])
  .catch(() => []);

const variants = new Map(catalog.flatMap((character) => character.variants.map((variant) => [
  variant.id, { ...variant, character: character.id, name: character.name }
])));

export function catalogVariant(id) {
  return variants.get(id);
}

export function figureFor(player, figureMode) {
  if (figureMode !== 'catalog') return player;
  const variant = catalogVariant(player.catalogId);
  return {
    ...player,
    status: variant ? 'done' : 'waiting',
    modelUrl: variant ? new URL(`${variant.id}.glb`, assets).pathname : null,
    stlUrl: variant ? new URL(`${variant.id}.stl`, assets).pathname : null,
    modelKind: 'catalog',
    scanVersion: 0,
    figureName: variant ? `${variant.name} · ${variant.hair} · ${variant.glasses ? 's okuliarmi' : 'bez okuliarov'}` : ''
  };
}
