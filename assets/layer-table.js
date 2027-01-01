const grid = $('grid');
let pinned = null;
function comparisonRows() {
  return Object.entries(links).map(([id, item], i) => ({
    n: i + 1,
    title: item.title,
    note: item.note,
    cols: D.codes.map((code) =>
      item.parts.filter((p) => p.account === code).map((p) => ({ ...p, id })),
    ),
  }));
}
function excerpt(p) {
  const s = C[p.parent];
  const verbal = layer === 'verbal';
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
  pin(null);
  const narrative = layer === 'narrative';
  $('order').closest('label').hidden = !narrative;
  $('shared').closest('label').hidden = !narrative || !Object.keys(links).length;
  $('layerNote').textContent = layerHelp[layer];
  $('download').href = (narrative ? 'concordance' : layer) + '.csv';
  $('download').textContent = layer[0].toUpperCase() + layer.slice(1) + ' CSV ↓';
  render();
  if (scrollY > $('bar').offsetTop) window.scrollTo(0, $('bar').offsetTop);
}
function highlight(source) {
  for (const el of grid.querySelectorAll('.lit')) el.classList.remove('lit', 'source');
  if (!source) return;
  for (const el of grid.querySelectorAll('.entry')) {
    const same =
      layer === 'narrative'
        ? el === source ||
          ('event-' + C[source.dataset.key].row in links &&
            C[el.dataset.key].row === C[source.dataset.key].row)
        : el.dataset.id === source.dataset.id;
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
    grid.querySelector('[data-key="' + links[id].parts[0].parent + '"]');
  if (item) jump(item.closest('tbody'));
}
startLayers();
