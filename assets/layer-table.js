const grid = $('grid');
let pinned = null;
function comparisonRows(narrativeRows) {
  return activeLayers.flatMap((kind) => {
    if (kind === 'narrative') return narrativeRows.map((row) => ({ ...row, kind }));
    return Object.entries(layers[kind]).map(([id, item], i) => ({
      kind,
      n: i + 1,
      title: item.title,
      note: item.note,
      cols: D.codes.map((code) =>
        item.parts.filter((p) => p.account === code).map((p) => ({ ...p, id })),
      ),
    }));
  });
}
function excerpt(p) {
  const s = C[p.parent];
  const verbal = layerOf.get(p.id) === 'verbal';
  const ref = verbal
    ? p.start_ref + (p.start_ref === p.end_ref ? '' : '–' + p.end_ref.split('!')[1])
    : s.ref;
  const words = verbal ? { greek: p.greek, en: p.english } : { greek: s.greek, en: s.en };
  return (
    '<button type="button" class="entry" data-key="' +
    p.parent +
    '" data-id="' +
    p.id +
    '"><span class="ref">' +
    ref +
    '</span>' +
    text(words) +
    '</button>'
  );
}
function refreshLayer() {
  const narrative = activeLayers.includes('narrative');
  $('order').closest('label').hidden = !narrative;
  $('shared').closest('label').hidden = !narrative || !Object.keys(layers.narrative).length;
  $('layerNote').textContent =
    activeLayers.length === 1
      ? layerHelp[activeLayers[0]]
      : activeLayers.length
        ? 'Each layer has its own rows. Order and shared rows apply to Narrative.'
        : 'Select a layer to show comparisons.';
  const download = $('download');
  for (const extra of document.querySelectorAll('a.extra-download')) extra.remove();
  download.hidden = !activeLayers.length;
  let last = download;
  for (const [i, name] of activeLayers.entries()) {
    const link = i ? document.createElement('a') : download;
    link.href = (name === 'narrative' ? 'concordance' : name) + '.csv';
    link.textContent = layerLabel(name) + ' CSV ↓';
    if (i) {
      link.className = 'extra-download';
      last.after(link);
    }
    last = link;
  }
  $('jump').disabled = !activeLayers.length;
  render();
  if (!activeLayers.length) window.scrollTo(0, 0);
  else if (scrollY > $('bar').offsetTop) window.scrollTo(0, $('bar').offsetTop);
}
function highlight(source) {
  for (const el of grid.querySelectorAll('.lit')) el.classList.remove('lit', 'source');
  if (!source) return;
  // A phrase can be part of a narrative row and several themes. Follow the
  // source span across sections without propagating to further neighbours.
  const key = source.dataset.key;
  const kind = source.closest('tbody').dataset.kind;
  const linked = new Set();
  for (const el of grid.querySelectorAll('.entry')) {
    if (el.dataset.key !== key) continue;
    if (
      el.dataset.id &&
      (el.closest('tbody').dataset.kind !== kind || el.dataset.id === source.dataset.id)
    )
      linked.add(el.dataset.id);
  }
  for (const el of grid.querySelectorAll('.entry')) {
    const same = el.dataset.id
      ? linked.has(el.dataset.id)
      : el.dataset.key === key ||
        (Object.hasOwn(layers.narrative, 'event-' + C[key].row) &&
          C[el.dataset.key].row === C[key].row);
    if (same) el.classList.add('lit');
  }
  source.classList.add('source');
}
function pin(source) {
  pinned = source;
  $('release').hidden = !pinned;
  highlight(source);
  offsets();
}
grid.onpointerover = (e) => {
  if (!pinned && e.pointerType !== 'touch') highlight(e.target.closest('.entry'));
};
grid.onpointerleave = () => {
  if (!pinned) highlight(null);
};
grid.onfocusin = (e) => {
  if (!pinned) highlight(e.target.closest('.entry'));
};
grid.onfocusout = () => {
  if (!pinned) highlight(null);
};
grid.onclick = (e) => {
  const el = e.target.closest('.entry');
  if (!el) return;
  if (e.detail === 0 || e.target.closest('.ref,.sequence')) inspect(el.dataset.key);
  else if (window.getSelection().isCollapsed) pin(pinned === el ? null : el);
};
$('release').onclick = () => pin(null);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('detail').open) pin(null);
});
new MutationObserver(() => {
  if (!pinned || pinned.isConnected) return;
  pin(
    [...grid.querySelectorAll('.entry')].find(
      (el) => el.dataset.key === pinned.dataset.key && el.dataset.id === pinned.dataset.id,
    ) || null,
  );
}).observe(grid, { subtree: true, childList: true });
$('jump').onchange = (e) => {
  pin(null);
  jump($(e.target.value));
};
function explore(id) {
  const item =
    grid.querySelector('[data-id="' + id + '"]') ||
    grid.querySelector('tbody[data-kind=narrative] [data-key="' + links[id].parts[0].parent + '"]');
  if (item) jump(item.closest('tbody'));
}
startLayers();
