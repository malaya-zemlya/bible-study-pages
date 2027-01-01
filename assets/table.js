const C = D.cells;
const names = D.codes.map((c) => D.columns[c].name),
  ranges = D.codes.map((c) => D.columns[c].refs.join(' · '));
const pad = (n) => String(n).padStart(2, '0');
const group = (i) => D.columns[D.codes[i]].group;
const name = (i) => names[i] + (group(i) ? ' · ' + group(i) : '');
const label = (i) => (group(i) ? name(i) : names[i] + ' · ' + ranges[i]);
$('heads').innerHTML = names
  .map(
    (n, i) =>
      '<th scope="col">' +
      n +
      (group(i) ? '<span class="group">' + group(i) + '</span>' : '') +
      '<small>' +
      ranges[i] +
      ' ' +
      D.columns[D.codes[i]].role +
      '</small></th>',
  )
  .join('');
function offsets() {
  document.body.style.setProperty('--bar', $('bar').offsetHeight + 'px');
  document.body.style.setProperty('--heads', $('heads').offsetHeight + 'px');
}
new ResizeObserver(offsets).observe($('bar'));
window.addEventListener('resize', offsets);
function text(s, mode = $('lang').value) {
  const lang = s.lang === 'he' ? 'lang="he" dir="rtl"' : 'lang="grc"';
  return (
    (mode === 'en'
      ? ''
      : '<span ' + lang + ' class="greek">' + (s.origHTML || s.greek) + '</span>') +
    (mode === 'gr' ? '' : '<span class="en">' + (s.enHTML || s.en) + '</span>')
  );
}
function entry(k) {
  if (typeof k === 'object') return excerpt(k);
  const s = C[k],
    move = s.moved && $('order').value === 'parallel';
  return (
    '<button type="button" class="entry" data-key="' +
    k +
    '"><span class="ref">' +
    s.ref +
    '</span><span class="sequence">№ ' +
    pad(s.seq) +
    (s.edition ? ' · ' + s.edition : s.whole ? '' : ' · custom span') +
    '</span>' +
    (move ? '<span class="moved">Order differs</span>' : '') +
    text(s) +
    '</button>'
  );
}
function render() {
  const rows = $('order').value === 'parallel' ? D.rows : D.natural;
  const arr = layers ? comparisonRows(rows) : rows;
  document.querySelectorAll('#grid tbody').forEach((b) => b.remove());
  $('jump').innerHTML = '<option value="">Choose a row</option>';
  arr.forEach((r, i) => {
    const count = r.cols.filter((x) => x.length).length;
    if (
      $('shared').checked &&
      (layers
        ? r.kind === 'narrative' && Object.keys(layers.narrative).length && !links['event-' + r.n]
        : count < 2)
    )
      return;
    const tb = document.createElement('tbody');
    tb.id = 'r' + i;
    if (layers) tb.dataset.kind = r.kind;
    const title = (layers ? layerLabel(r.kind) + ' ' : '') + pad(r.n) + ' · ' + r.title;
    $('jump').add(new Option(title, tb.id));
    tb.innerHTML =
      '<tr class="band"><th colspan="' +
      D.codes.length +
      '" scope="rowgroup"><div><span class="badge">' +
      (layers ? '<span class="layer-tag">' + layerLabel(r.kind) + '</span>' : '') +
      pad(r.n) +
      '</span>' +
      r.title +
      ($('notes').checked && r.note ? '<div class="reason">' + r.note + '</div>' : '') +
      '</div></th></tr><tr>' +
      r.cols
        .map((col) =>
          col.length
            ? '<td>' + col.map(entry).join('') + '</td>'
            : '<td class="empty" aria-label="No aligned span">—</td>',
        )
        .join('') +
      '</tr>';
    $('grid').append(tb);
  });
  offsets();
}
function jump(el) {
  document.querySelectorAll('tbody.active').forEach((e) => e.classList.remove('active'));
  if (!el) return;
  el.classList.add('active');
  el.scrollIntoView({ block: 'start' });
}
function go(key) {
  if (layers && !activeLayers.includes('narrative')) changeLayers([...activeLayers, 'narrative']);
  $('detail').close();
  $('shared').checked = false;
  render();
  const el = document.querySelector(
    (layers ? 'tbody[data-kind=narrative] ' : '') + '[data-key="' + key + '"]',
  );
  jump(el.closest('tbody'));
  el.focus({ preventScroll: true });
  if (el.getBoundingClientRect().right > innerWidth || el.getBoundingClientRect().left < 0)
    window.scrollTo(Math.max(0, el.getBoundingClientRect().left + scrollX - 12), scrollY);
}
function candidate(pair, role, showGreek) {
  const [k, v] = pair,
    s = C[k];
  return (
    '<div class="top">' +
    role +
    ' · cosine ' +
    v.toFixed(3) +
    ' &nbsp; <button class="link" data-go="' +
    k +
    '">' +
    (layers ? 'Narrative row ' : 'Row ') +
    pad(s.row) +
    ' · ' +
    s.ref +
    ' ↗</button></div>' +
    (showGreek ? text(s) : '')
  );
}
function inspect(key) {
  const s = C[key],
    i = D.codes.indexOf(s.code),
    r = D.rows[s.row - 1];
  const location = s.edition
    ? s.edition + ' · verse words ' + s.first + '–' + s.last
    : 'Book words ' +
      s.first +
      '–' +
      s.last +
      ' · ' +
      s.macula +
      ' · ' +
      (s.whole ? 'whole sentence' : 'custom span');
  const info = s.edition
    ? 'This scripture excerpt has editorial links only.'
    : 'The model ranks Greek spans within the other Gospel columns. Every column has a nearest result, even when there is no plausible parallel.';
  let out =
    '<div class="kicker">' +
    (layers ? 'Narrative row ' : 'Row ') +
    pad(s.row) +
    ' · ' +
    r.title +
    '</div><h2 id="heading">' +
    name(i) +
    ' &nbsp; ' +
    s.ref +
    '</h2>' +
    text(s, 'both') +
    '<p class="top">' +
    location +
    '</p><p>' +
    r.note +
    '</p><p class="top">' +
    info +
    '</p>';
  const details = Object.entries(!layers || activeLayers.includes('verbal') ? D.links : {}).filter(
    ([id, x]) => x.parts.some((p) => p.parent === key),
  );
  if (details.length) {
    out += layers ? '<h3>Verbal links in this passage</h3>' : '<h3>Phrase links</h3>';
    for (const [id, x] of details) {
      out +=
        '<div class="match"><a href="' +
        D.reader +
        (layers ? '?layer=' + activeLayers.join(',') : '') +
        '#' +
        id +
        '">' +
        x.title +
        ' ↗</a><p>' +
        x.note +
        '</p>';
      for (const p of x.parts) {
        const ref =
          name(D.codes.indexOf(p.account)) +
          ' · ' +
          p.start_ref +
          (p.start_ref === p.end_ref ? '' : '–' + p.end_ref.split('!')[1]) +
          ' · row ' +
          p.row;
        out +=
          '<div class="top">' +
          (p.parent === key ? '<b>' + ref + '</b>' : ref) +
          '</div>' +
          text({ lang: C[p.parent].lang, greek: p.greek, en: p.english }, 'both');
      }
      out += '</div>';
    }
    if (!s.edition) out += '<h3>Model rankings for the full span</h3>';
  }
  D.codes.forEach((code, n) => {
    if (!s.matches[code]) return;
    const l = s.matches[code],
      same = l.filter((p) => C[p[0]].row === s.row);
    out += '<div class="match"><strong>' + label(n) + '</strong>';
    if (!same.length) out += '<div class="top">No proposed parallel on this row</div>';
    for (const p of same)
      out += candidate(
        p,
        (layers ? 'Same narrative row · rank ' : 'Proposed · rank ') + (l.indexOf(p) + 1),
        true,
      );
    if (!same.includes(l[0])) out += candidate(l[0], 'Model’s first choice', true);
    out +=
      '<details><summary>All ' +
      l.length +
      ' candidates</summary>' +
      l.map((p, j) => candidate(p, 'Rank ' + (j + 1), false)).join('') +
      '</details></div>';
  });
  show(out);
}
function show(html) {
  $('content').innerHTML = html;
  $('detail').showModal();
  $('detail').scrollTop = 0;
}
$('grid').onclick = (e) => {
  const b = e.target.closest('[data-key]');
  if (b) inspect(b.dataset.key);
};
$('content').onclick = (e) => {
  const b = e.target.closest('[data-go]');
  if (b) go(b.dataset.go);
};
$('how').onclick = () => show($('method').innerHTML);
$('detail').querySelector('.close').onclick = () => $('detail').close();
for (const id of ['lang', 'order', 'notes', 'shared'])
  $(id).onchange = () => {
    const old = [...document.querySelectorAll('#grid tbody')].find(
      (el) =>
        el.getBoundingClientRect().bottom > $('bar').offsetHeight + $('heads').offsetHeight + 10,
    );
    const first = old?.querySelector('[data-key]');
    const key = first?.dataset.key,
      top = scrollY;
    render();
    if (top > 180 && key) {
      const selector = first.dataset.id
        ? '[data-id="' + first.dataset.id + '"]'
        : (layers ? 'tbody[data-kind=narrative] ' : '') + '[data-key="' + key + '"]';
      jump(document.querySelector(selector)?.closest('tbody'));
    }
  };
if (!layers) {
  $('jump').onchange = (e) => jump($(e.target.value));
  render();
}
