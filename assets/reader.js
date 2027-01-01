const reader = $('reader'),
  units = [...reader.querySelectorAll('.unit')],
  columns = [...reader.querySelectorAll('article')];
const groups = new Map();
for (const el of units) {
  const id = el.dataset.row;
  if (!groups.has(id)) groups.set(id, []);
  groups.get(id).push(el);
}
const bits = [...reader.querySelectorAll('.bit')];
const ids = (el) => el?.dataset.links?.split(' ') || [];
const hostUnit = (el) => el?.closest('.unit');
const visible = (el) =>
  el.classList.contains('unit') ||
  (el.closest('[lang]').lang === 'en') === (document.body.dataset.lang === 'en');
const targets = layers ? [...reader.querySelectorAll('.unit,.bit')] : bits;
if (!layers)
  for (const [key, item] of Object.entries(links)) $('explore').add(new Option(item.title, key));
let pinned = null,
  active = null,
  timer,
  selectedLink = '';
function related(source, chosen) {
  if (!chosen.length) {
    if (layers) return source && activeLayers.length ? [hostUnit(source)] : [];
    return groups.get(source?.dataset.row) || [];
  }
  return targets.filter((el) => visible(el) && ids(el).some((id) => chosen.includes(id)));
}
function reveal(source, includeSource = false) {
  const byColumn = new Map();
  for (const el of reader.querySelectorAll('.match')) {
    const panel = el.closest('.text');
    if (!includeSource && panel === source.closest('.text')) continue;
    if (!byColumn.has(panel)) byColumn.set(panel, []);
    byColumn.get(panel).push(el);
  }
  for (const [panel, parts] of byColumn) {
    const frame = panel.getBoundingClientRect();
    const top = parts[0].getBoundingClientRect().top - frame.top;
    const bottom = Math.max(...parts.map((el) => el.getBoundingClientRect().bottom)) - frame.top;
    if (top >= 3 && bottom <= panel.clientHeight - 3) continue;
    const space = panel.clientHeight - (bottom - top);
    panel.scrollTop += top - Math.max(10, space * 0.4);
  }
}
function paint(source) {
  clearTimeout(timer);
  active = source;
  const row = hostUnit(source)?.dataset.row,
    keys = layers ? comparisonKeys(source) : selectedLink ? [selectedLink] : ids(source),
    group = related(source, keys);
  const matches = new Set(group.map((el) => el.closest('article')));
  for (const el of [...units, ...bits]) {
    el.classList.toggle('match', group.includes(el));
    el.classList.toggle('from', group.includes(el) && hostUnit(el) === hostUnit(source));
    if (layers && (group.includes(el) || el.hasAttribute('data-hit'))) {
      markLayers(el, group.includes(el) ? localKeys(el).filter((k) => keys.includes(k)) : []);
    }
    if (el.dataset.key) el.setAttribute('aria-pressed', String(el === hostUnit(pinned)));
  }
  for (const col of columns) {
    col.classList.toggle('linked', matches.has(col));
    col.classList.toggle('origin', source?.closest('article') === col);
  }
  $('release').disabled = !pinned;
  if (layers) describe(source, keys);
  else {
    $('mode').textContent = pinned ? 'Pinned' : keys.length ? 'Phrase' : source ? 'Row' : 'Reading';
    $('title').textContent = keys.length
      ? keys.map((k) => links[k].title).join(' · ')
      : source
        ? String(row).padStart(2, '0') + '  ·  ' + D.titles[row]
        : 'Hover to highlight parallels. Click or tap to pin.';
    $('reason').textContent =
      keys.length && pinned
        ? keys.map((k) => links[k].note).join(' ')
        : !source && $('phrases').checked
          ? 'Dotted underlines mark phrases with their own links.'
          : '';
    $('explore').value = selectedLink;
  }
  $('count').textContent =
    !source || !matches.size
      ? ''
      : matches.size === 1
        ? ' · This ' + D.unit + ' only'
        : ' · ' + matches.size + ' of ' + columns.length + ' ' + D.unit + 's';
  if (source && $('follow').checked) {
    if (pinned) reveal(source);
    else timer = setTimeout(() => reveal(source), 240);
  }
}
function clear() {
  selectedLink = '';
  pinned = null;
  paint(null);
}
function pin(el) {
  if (el === pinned || (layers && !activeLayers.includes('verbal') && el === hostUnit(pinned))) {
    clear();
    return;
  }
  selectedLink = '';
  pinned = el;
  paint(el);
}
function target(e) {
  if (layers && !activeLayers.length) return null;
  return e.target.closest(
    (layers ? activeLayers.includes('verbal') : $('phrases').checked) ? '.bit,.unit' : '.unit',
  );
}
reader.addEventListener('pointerover', (e) => {
  if (pinned || e.pointerType === 'touch') return;
  const node = target(e);
  if (node && active !== node) paint(node);
});
reader.addEventListener('pointerout', (e) => {
  if (pinned || e.pointerType === 'touch') return;
  const from = target(e),
    to = e.relatedTarget?.closest?.('.unit');
  if (from === active && from && !to) paint(null);
});
reader.addEventListener('click', (e) => {
  const el = target(e);
  if (!el || !window.getSelection().isCollapsed) return;
  pin(el);
});
reader.addEventListener('focusin', (e) => {
  const el = target(e);
  if (!pinned && el && el.matches(':focus-visible')) paint(el);
});
reader.addEventListener('focusout', (e) => {
  if (!pinned && target(e) === active) paint(null);
});
reader.addEventListener('keydown', (e) => {
  const el = target(e);
  if (el && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    if (!e.repeat) pin(el);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('guide').open) clear();
});
$('release').onclick = clear;
$('reset').onclick = () => {
  clear();
  for (const col of columns) col.querySelector('.text').scrollTop = 0;
  reader.scrollLeft = 0;
};
function reflow() {
  if (!pinned) return;
  if (ids(pinned).length && !visible(pinned)) {
    const key = pinned.dataset.links;
    const peers = bits.filter(
      (el) => hostUnit(el) === hostUnit(pinned) && el.dataset.links === key,
    );
    const index = peers.filter((el) => !visible(el)).indexOf(pinned);
    const candidates = peers.filter(visible);
    pinned = candidates[index] || candidates[0] || hostUnit(pinned);
  }
  paint(pinned);
  if (pinned) reveal(pinned, true);
}
const views = ['grc', 'interlinear', 'en'];
function setView(view) {
  // Keep the first visible text in each independently scrolled column in view.
  const lang = view === 'en' ? 'en' : 'grc';
  const positions = columns.map((col) => {
    const panel = col.querySelector('.text');
    if (!panel.scrollTop) return null;
    const top = panel.getBoundingClientRect().top;
    const selector = lang === 'grc' && document.body.dataset.lang === 'grc' ? 'ruby' : '.unit';
    const first = [...panel.querySelectorAll(selector)].find(
      (el) => el.getBoundingClientRect().bottom > top,
    );
    return first && { panel, first };
  });
  document.body.dataset.lang = lang;
  document.body.classList.toggle('interlinear', view === 'interlinear');
  for (const choice of views) $(choice).setAttribute('aria-pressed', String(choice === view));
  for (const pos of positions)
    if (pos) {
      const { panel, first } = pos;
      panel.scrollTop += first.getBoundingClientRect().top - panel.getBoundingClientRect().top - 4;
    }
  reflow();
}
for (const view of views)
  $(view).onclick = () => {
    if ($(view).getAttribute('aria-pressed') === 'true') return;
    setView(view);
    const url = new URL(location.href);
    if (view === 'interlinear' && !$('lineage')) url.searchParams.delete('view');
    else url.searchParams.set('view', view);
    if (location.protocol.startsWith('http')) history.replaceState(null, '', url);
  };
const requested = new URLSearchParams(location.search).get('view');
setView(views.includes(requested) ? requested : 'interlinear');
window.addEventListener('resize', () => {
  if (pinned) reflow();
});
$('verses').onchange = () => {
  document.body.classList.toggle('clean', !$('verses').checked);
  reflow();
};
$('follow').onchange = () => {
  clearTimeout(timer);
  if ($('follow').checked && pinned) reveal(pinned);
};
if (!layers)
  $('phrases').onchange = () => {
    document.body.classList.toggle('fine', $('phrases').checked);
    if (pinned) {
      selectedLink = '';
      pinned = hostUnit(pinned);
      paint(pinned);
    } else clear();
  };
function explore(key) {
  if (!Object.hasOwn(links, key)) {
    clear();
    return;
  }
  if (!layers) $('phrases').checked = true;
  if (!layers || activeLayers.includes('verbal')) document.body.classList.add('fine');
  selectedLink = key;
  const first = links[key].parts[0].parent;
  pinned = targets.find(
    (el) => visible(el) && ids(el).includes(key) && hostUnit(el).dataset.key === first,
  );
  paint(pinned);
  reveal(pinned, true);
  const box = pinned.getBoundingClientRect();
  if (box.left < 0 || box.right > innerWidth) reader.scrollLeft += box.left - 22;
}
$('explore').onchange = (e) => explore(e.target.value);
if (layers) startLayers();
else {
  window.addEventListener('hashchange', () => explore(location.hash.slice(1)));
  if (location.hash) explore(location.hash.slice(1));
}
$('info').onclick = () => $('guide').showModal();
$('close').onclick = () => $('guide').close();

const at = new URLSearchParams(location.search).get('at');
if (at && !location.hash) {
  const first = units.find((el) => el.dataset.key.startsWith(at + '-'));
  if (first) {
    // A verse may introduce several generations. Focus the selected word without
    // activating the broader passage alignment of its whole clause.
    const word = Number(new URLSearchParams(location.search).get('word'));
    const offset = word - Number(at.split('.')[1]);
    const selected = word > 0 && first.querySelectorAll('ruby')[offset];
    if (!selected) {
      pin(first);
    } else {
      selected.classList.add('selected-name');
      const remove = () => selected.classList.remove('selected-name');
      document.addEventListener('pointerdown', remove, { once: true });
      document.addEventListener('keydown', remove, { once: true });
    }
    const panel = first.closest('.text');
    panel.scrollTop += first.getBoundingClientRect().top - panel.getBoundingClientRect().top - 15;
    reader.scrollLeft = first.closest('article').offsetLeft;
  }
}
