function refreshLayer() {
  document.body.classList.toggle('fine', activeLayers.includes('verbal'));
  const menu = $('explore');
  menu.disabled = !Object.keys(links).length;
  menu.replaceChildren(
    new Option(
      !activeLayers.length
        ? 'Comparisons off'
        : menu.disabled
          ? 'No shared episode'
          : 'Explore comparisons…',
      '',
    ),
  );
  const byKey = new Map(units.map((el) => [el.dataset.key, el]));
  for (const unit of units) {
    delete unit.dataset.links;
    unit.classList.remove('assigned');
  }
  for (const name of activeLayers) {
    const group = document.createElement('optgroup');
    group.label = layerLabel(name);
    for (const [key, item] of Object.entries(layers[name])) {
      group.append(new Option(item.title, key));
      if (name === 'verbal') continue;
      for (const p of item.parts) {
        const unit = byKey.get(p.parent);
        unit.dataset.links = [...ids(unit), key].join(' ');
        unit.classList.add('assigned');
      }
    }
    if (group.childElementCount) menu.append(group);
  }
  selectedLink = '';
  if (pinned && activeLayers.length) paint(pinned);
  else clear();
}
// Keep word anchors precise. A word inherits the event and themes of its own
// parent, never the other verbal links or the links of a second matched span.
function comparisonKeys(source) {
  if (selectedLink) return [selectedLink];
  return localKeys(source).filter((k) => Object.hasOwn(links, k));
}
function localKeys(el) {
  return el?.matches('.bit') ? [...ids(el), ...ids(hostUnit(el))] : ids(el);
}
function markLayers(el, keys) {
  const names = activeLayers.filter((name) => keys.some((k) => Object.hasOwn(layers[name], k)));
  if (names.length) el.dataset.hit = names.join(' ');
  else if (el.hasAttribute('data-hit')) delete el.dataset.hit;
}
function describe(source, keys) {
  const enabled = activeLayers.length;
  $('mode').textContent = pinned ? 'Pinned' : keys.length ? 'Comparing' : 'Reading';
  $('explore').value = selectedLink;
  const title = $('title');
  title.textContent = '';
  if (!keys.length) {
    title.textContent = !enabled
      ? 'Comparisons off'
      : source
        ? 'No selected links here'
        : 'Hover to compare. Click or tap to pin.';
    $('reason').textContent = !enabled
      ? 'Turn on a layer to see its links.'
      : enabled === 1
        ? layerHelp[activeLayers[0]]
        : 'Choose a comparison in the menu to isolate it.';
    return;
  }
  for (const key of keys) {
    const tag = document.createElement('span');
    tag.className = 'layer-tag';
    tag.dataset.kind = layerOf.get(key);
    tag.textContent = layerLabel(tag.dataset.kind);
    title.append(tag, links[key].title + ' ');
  }
  $('reason').textContent =
    keys.length === 1 ? links[keys[0]].note : 'Choose a comparison in the menu for its note.';
}
