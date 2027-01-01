function refreshLayer() {
  document.body.classList.toggle('fine', layer === 'verbal');
  const empty = !Object.keys(links).length;
  $('explore').disabled = empty;
  $('explore').replaceChildren(
    new Option(empty ? 'No shared episode' : 'Explore ' + layer + ' links…', ''),
  );
  for (const unit of units) {
    delete unit.dataset.links;
    unit.classList.remove('assigned');
  }
  for (const [key, item] of Object.entries(links)) {
    $('explore').add(new Option(item.title, key));
    if (layer === 'verbal') continue;
    for (const p of item.parts) {
      const unit = units.find((u) => u.dataset.key === p.parent);
      unit.dataset.links = [...ids(unit), key].join(' ');
      unit.classList.add('assigned');
    }
  }
  clear();
}
function describe(source, keys) {
  $('mode').textContent = pinned ? 'Pinned' : layer;
  if (keys.length > 1) {
    $('title').textContent = 'Choose one comparison in the menu';
    $('reason').textContent = keys.map((k) => links[k].title).join(' · ');
    $('explore').value = '';
    return;
  }
  $('title').textContent = keys.length
    ? keys.map((k) => links[k].title).join(' · ')
    : source
      ? 'No ' + layer + ' link here'
      : 'Hover to compare. Click or tap to pin.';
  $('reason').textContent = keys.length
    ? keys.map((k) => links[k].note).join(' ')
    : layerHelp[layer];
  $('explore').value = selectedLink;
}
