// The text pins a row or phrase. Keep the reference button for the full details.
const grid = $('grid');
let pinned = null;
function targetOf(el) {
  if (!el?.closest) return null;
  return el.closest($('phrases').checked ? '.bit,.entry' : '.entry');
}
function highlight(source) {
  for (const lit of grid.querySelectorAll('.lit')) lit.classList.remove('lit', 'source');
  if (!source) return;
  const owner = source.closest('.entry');
  const links = source.dataset.links?.split(' ');
  const row = C[owner.dataset.key].row;
  const parts = grid.querySelectorAll(links ? '.bit' : '.entry');
  for (const part of parts) {
    const entry = part.closest('.entry');
    if (
      links
        ? part.dataset.links.split(' ').some((id) => links.includes(id))
        : C[entry.dataset.key].row === row
    ) {
      part.classList.add('lit');
      if (entry === owner) part.classList.add('source');
    }
  }
}
function setPin(node) {
  pinned = node;
  $('release').hidden = !pinned;
  highlight(node);
  offsets();
}
grid.classList.add('fine');
grid.onpointerover = (e) => {
  if (!pinned && e.pointerType !== 'touch') highlight(targetOf(e.target));
};
grid.onpointerout = (e) => {
  if (!pinned && !targetOf(e.relatedTarget)) highlight(null);
};
grid.onfocusin = (e) => {
  if (!pinned) highlight(targetOf(e.target));
};
grid.onfocusout = () => {
  if (!pinned) highlight(null);
};
grid.onclick = (e) => {
  const el = targetOf(e.target);
  if (!el) return;
  if (e.detail === 0 || e.target.closest('.ref,.sequence')) {
    inspect(el.closest('.entry').dataset.key);
  } else if (window.getSelection().isCollapsed) setPin(pinned === el ? null : el);
};
$('release').onclick = () => setPin(null);
$('phrases').onchange = () => {
  grid.classList.toggle('fine', $('phrases').checked);
  setPin(null);
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('detail').open) setPin(null);
});
function preservePin() {
  if (!pinned) return;
  const key = pinned.closest('.entry').dataset.key;
  const entry = grid.querySelector('[data-key="' + key + '"]');
  const links = pinned.dataset.links;
  setPin((links && entry?.querySelector('[data-links="' + links + '"]')) || entry || null);
}
new MutationObserver(preservePin).observe(grid, { subtree: true, childList: true });
