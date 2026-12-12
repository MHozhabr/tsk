let DATA = [];
let mode = 'fi';
let cardIndex = 0;
let flipped = false;
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};
let saved = store.get('tsk-saved', []);
let recent = store.get('tsk-recent', []);

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function norm(s) { return s.trim().toLowerCase(); }

function renderChips(el, items, empty) {
  el.innerHTML = items.length ? items.map(w => `<button class="chip" type="button" data-word="${esc(w)}">${esc(w)}</button>`).join('') : `<span class="status">${empty}</span>`;
  el.querySelectorAll('[data-word]').forEach(b => b.onclick = () => { $('q').value = b.dataset.word; search(); });
}
function renderLists() {
  renderChips($('saved'), saved, 'No saved words yet. Tap Save on a result.');
  renderChips($('recent'), recent, 'Nothing here yet.');
  renderCard();
}
function addRecent(word) {
  recent = [word, ...recent.filter(w => w !== word)].slice(0, 12);
  store.set('tsk-recent', recent); renderLists();
}
function toggleSave(word) {
  saved = saved.includes(word) ? saved.filter(w => w !== word) : [word, ...saved];
  store.set('tsk-saved', saved); renderLists(); search(false);
}
function speak(word) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(word); u.lang = 'fi-FI'; speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function entryHtml(e) {
  const [word, pos, meanings] = e;
  const isSaved = saved.includes(word);
  return `<article class="result"><h3>${esc(word)}<span class="pos">${esc(pos)}</span></h3>
    <ul>${meanings.map(m => `<li>${esc(m)}</li>`).join('')}</ul>
    <div class="row"><button class="listen" type="button" data-listen="${esc(word)}">Listen</button>
    <button class="save" type="button" data-save="${esc(word)}">${isSaved ? 'Saved' : 'Save'}</button></div></article>`;
}
function bindResults() {
  document.querySelectorAll('[data-listen]').forEach(b => b.onclick = () => speak(b.dataset.listen));
  document.querySelectorAll('[data-save]').forEach(b => b.onclick = () => toggleSave(b.dataset.save));
}
function closeBase(q) {
  // Simple help for common inflected forms, for example kissaa -> kissa.
  const tries = [q.replace(/(aa|ää)$/, 'a'), q.replace(/(ta|tä)$/, ''), q.replace(/(ssa|ssä|sta|stä|lla|llä|lta|ltä|lle|ineen)$/, ''), q.replace(/n$/, ''), q.slice(0, -1), q.slice(0, -2)];
  for (const t of tries) { const hit = DATA.find(e => e[0] === t); if (hit) return hit; }
  return null;
}
function scoreEn(e, q) {
  // Prefer short, direct meanings so cat finds kissa before compounds.
  let best = 999;
  for (const m of e[2]) {
    const clean = m.toLowerCase().replace(/\([^)]*\)/g, '').trim();
    if (clean === q) best = Math.min(best, 0);
    else if (clean.startsWith(q + ',') || clean.startsWith(q + ' ')) best = Math.min(best, 10 + clean.length);
    else if (new RegExp('\\b' + q + '\\b').test(clean)) best = Math.min(best, 100 + clean.length);
  }
  return best + e[0].length / 100;
}
function search(record = true) {
  const q = norm($('q').value);
  const box = $('results');
  if (!DATA.length) { box.innerHTML = ''; return; }
  if (!q) { box.innerHTML = '<p class="status">Start typing. Exact matches come first.</p>'; return; }
  let hits = [];
  if (mode === 'fi') {
    const exact = DATA.filter(e => e[0] === q);
    const starts = DATA.filter(e => e[0].startsWith(q) && e[0] !== q);
    const contains = q.length > 2 ? DATA.filter(e => e[0].includes(q) && !e[0].startsWith(q)) : [];
    hits = [...exact, ...starts, ...contains].slice(0, 30);
    if (!exact.length) {
      const base = closeBase(q);
      if (base && !hits.includes(base)) hits = [base, ...hits].slice(0, 30);
    }
  } else {
    const re = new RegExp('\\b' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    hits = DATA.filter(e => e[2].some(m => re.test(m)))
      .sort((a, b) => scoreEn(a, q) - scoreEn(b, q)).slice(0, 30);
    if (!hits.length) hits = DATA.filter(e => e[2].join(' ').toLowerCase().includes(q)).slice(0, 30);
  }
  box.innerHTML = hits.length ? hits.map(entryHtml).join('') : '<p class="status">No matches in this web data set. Try the base form of the word.</p>';
  bindResults();
  if (record && hits.length) addRecent(mode === 'fi' ? hits[0][0] : q);
}
function renderCard() {
  const card = $('card');
  if (!saved.length) { card.textContent = 'Save a word first, then review it here.'; $('card-count').textContent = ''; return; }
  cardIndex = Math.max(0, Math.min(cardIndex, saved.length - 1));
  const word = saved[cardIndex];
  const e = DATA.find(x => x[0] === word);
  card.textContent = flipped && e ? `${word}\n${e[2].join('\n')}` : `${word}\nTap to flip`;
  $('card-count').textContent = `${cardIndex + 1} / ${saved.length}`;
}

$('q').addEventListener('input', () => search());
document.querySelectorAll('[data-key]').forEach(b => b.onclick = () => { $('q').value += b.dataset.key; $('q').focus(); search(); });
$('tab-fi').onclick = () => setMode('fi');
$('tab-en').onclick = () => setMode('en');
function setMode(m) {
  mode = m;
  $('tab-fi').classList.toggle('active', m === 'fi');
  $('tab-en').classList.toggle('active', m === 'en');
  $('q').placeholder = m === 'fi' ? 'Try kissa or työpaikka' : 'Try cat or workplace';
  search(false);
}
$('review-btn').onclick = () => { $('review').classList.toggle('hidden'); flipped = false; renderCard(); };
$('card').onclick = () => { flipped = !flipped; renderCard(); };
$('prev').onclick = () => { cardIndex--; flipped = false; renderCard(); };
$('next').onclick = () => { cardIndex++; flipped = false; renderCard(); };

renderLists();
async function loadData() {
  const r = await fetch('data.json.gz.b64');
  if (!r.ok) throw new Error(r.status);
  const b64 = (await r.text()).replace(/\s/g, '');
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}
loadData().then(d => {
  DATA = d;
  $('status').textContent = `Ready. ${DATA.length.toLocaleString('en-GB')} entries loaded.`;
  search(false); renderLists();
}).catch(err => { $('status').textContent = 'Could not load the dictionary data. Serve this folder over http, for example with python3 -m http.server, and use a current browser.'; console.error(err); });
