'use strict';
const choices = document.querySelectorAll('.choices button');
function setReadingView(view) {
  document.body.dataset.lang = view === 'en' ? 'en' : 'grc';
  document.body.classList.toggle('interlinear', view === 'interlinear');
  for (const choice of choices) choice.setAttribute('aria-pressed', String(choice.id === view));
}
const request = new URL(location.href);
const initial = request.searchParams.get('view');
if (['interlinear', 'en', 'grc'].includes(initial)) setReadingView(initial);
for (const choice of choices) {
  choice.onclick = () => {
    setReadingView(choice.id);
    if (choice.id === 'interlinear') request.searchParams.delete('view');
    else request.searchParams.set('view', choice.id);
    if (location.protocol.startsWith('http')) history.replaceState(null, '', request);
  };
}
document.getElementById('verses').onchange = (e) =>
  document.body.classList.toggle('clean', !e.target.checked);
