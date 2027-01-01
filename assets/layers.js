const layerHelp = {
  verbal:
    'Compare marked Greek words and formulas. The notes distinguish exact wording from related forms.',
  narrative: 'Compare reports about the same event, circumstance or family relationship.',
  thematic:
    'Compare recurring motifs and literary structures. A shared theme alone gives no evidence of shared wording.',
};
if (!Object.keys(layers.narrative).length) {
  layerHelp.narrative =
    'No shared episode across these columns. Each passage is shown separately. Choose Thematic to compare their structure.';
}

function changeLayer(next) {
  if (!Object.hasOwn(layers, next)) return;
  layer = next;
  links = layers[layer];
  document.body.dataset.layer = layer;
  for (const button of document.querySelectorAll('.layers button')) {
    button.setAttribute('aria-pressed', String(button.dataset.layer === layer));
  }
  for (const a of document.querySelectorAll('header nav a,footer nav a,#guide a')) {
    const href = a.getAttribute('href');
    if (!/^(index|concordance)\.html(\?|$)/.test(href) || a.textContent === 'Generations') continue;
    const params = new URLSearchParams(a.search);
    params.set('layer', layer);
    a.setAttribute('href', href.split('?')[0] + '?' + params);
  }
  refreshLayer();
}
function openComparison() {
  const hash = location.hash === '#after-david' ? 'theme-after-david' : location.hash.slice(1);
  const requested = new URLSearchParams(location.search).get('layer');
  changeLayer(
    Object.keys(layers).find((k) => Object.hasOwn(layers[k], hash)) ||
      (Object.hasOwn(layers, requested) ? requested : 'verbal'),
  );
  if (Object.hasOwn(links, hash)) explore(hash);
}
function startLayers() {
  for (const button of document.querySelectorAll('.layers button'))
    button.onclick = () => changeLayer(button.dataset.layer);
  window.addEventListener('hashchange', openComparison);
  openComparison();
}
