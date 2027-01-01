const layerHelp = {
  verbal:
    'Compare marked Greek words and formulas. The notes distinguish exact wording from related forms.',
  narrative: Object.keys(layers.narrative).length
    ? 'Compare reports about the same event, circumstance or family relationship.'
    : 'No shared episode across these columns. Each passage is shown separately.',
  thematic:
    'Compare recurring motifs and literary structures. A shared theme alone gives no evidence of shared wording.',
};
const layerNames = Object.keys(layerHelp);
const layerLabel = (name) => name[0].toUpperCase() + name.slice(1);
const layerOf = new Map(
  layerNames.flatMap((name) => Object.keys(layers[name]).map((id) => [id, name])),
);
let activeLayers = [];
function toggleLayer(names, name) {
  return layerNames.filter((k) => names.includes(k) !== (k === name));
}
function showToggles(group, names) {
  for (const button of group.querySelectorAll('button[data-layer]'))
    button.setAttribute('aria-pressed', String(names.includes(button.dataset.layer)));
}
const layerButtons = document.querySelector('header .layers,#bar .layers');
function changeLayers(names, updateUrl = true) {
  activeLayers = layerNames.filter((name) => names.includes(name));
  links = Object.assign({}, ...activeLayers.map((name) => layers[name]));
  const value = activeLayers.join(',') || 'none';
  document.body.dataset.layer = value;
  showToggles(layerButtons, activeLayers);
  for (const a of document.querySelectorAll('header nav a,footer nav a,#guide a')) {
    const href = a.getAttribute('href');
    if (!/^(index|concordance)\.html(\?|$)/.test(href) || a.textContent === 'Generations') continue;
    const params = new URLSearchParams(a.search);
    params.set('layer', value);
    a.setAttribute('href', href.split('?')[0] + '?' + params);
  }
  if (updateUrl && location.protocol.startsWith('http')) {
    const url = new URL(location.href);
    url.searchParams.set('layer', value);
    // A menu shortcut isolates a comparison. Toggling returns to all active matches.
    url.hash = '';
    history.replaceState(null, '', url);
  }
  refreshLayer();
}
function openComparison() {
  const hash = location.hash === '#after-david' ? 'theme-after-david' : location.hash.slice(1);
  const requested = new URLSearchParams(location.search).get('layer');
  const chosen = (requested || '').split(',').filter((name) => layerNames.includes(name));
  if (layerOf.has(hash)) chosen.push(layerOf.get(hash));
  if (!chosen.length && requested !== 'none') chosen.push('verbal');
  changeLayers(chosen, false);
  if (Object.hasOwn(links, hash)) explore(hash);
}
function startLayers() {
  for (const button of layerButtons.querySelectorAll('button'))
    button.onclick = () => changeLayers(toggleLayer(activeLayers, button.dataset.layer));
  window.addEventListener('hashchange', openComparison);
  openComparison();
}
