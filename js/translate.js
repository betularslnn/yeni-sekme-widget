// Çeviri paneli: sağ kenardaki "Çeviri" çerçevesiyle açılır, Google Çeviri ile metin çevirir.
// Düzenle paneliyle aynı anda açık kalmaz; biri açılınca diğeri kapanır.
import { isPanelOpen, closePanel } from './panel.js';

const LANGS = [
  ['tr', 'Türkçe'], ['en', 'İngilizce'], ['de', 'Almanca'], ['fr', 'Fransızca'], ['es', 'İspanyolca'],
  ['it', 'İtalyanca'], ['pt', 'Portekizce'], ['nl', 'Felemenkçe'], ['ru', 'Rusça'], ['uk', 'Ukraynaca'],
  ['ar', 'Arapça'], ['fa', 'Farsça'], ['az', 'Azerbaycanca'], ['ku', 'Kürtçe (Kurmanci)'], ['el', 'Yunanca'],
  ['bg', 'Bulgarca'], ['ro', 'Romence'], ['pl', 'Lehçe'], ['sv', 'İsveççe'], ['ka', 'Gürcüce'],
  ['hi', 'Hintçe'], ['ja', 'Japonca'], ['ko', 'Korece'], ['zh-CN', 'Çince (Basitleştirilmiş)']
];
const NAMES = Object.fromEntries(LANGS);
const MAX = 5000;      // tek seferde çevrilebilecek en fazla karakter
const CHUNK = 1800;    // uzun metinler bu boyutta parçalara bölünerek gönderilir

const tab = document.getElementById('trTab');
const box = document.getElementById('trPanel');
const editPanel = document.getElementById('panel');
const close = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const opts = (sel, withAuto) => (withAuto ? `<option value="auto"${sel === 'auto' ? ' selected' : ''}>Dili algıla</option>` : '') +
  LANGS.map(([c, n]) => `<option value="${c}"${c === sel ? ' selected' : ''}>${n}</option>`).join('');

let langs = { sl: 'auto', tl: 'tr' };
let detected = null;
let timer = null;
let seq = 0;
let built = false;
const el = {};

export const isTranslateOpen = () => !box.hidden;

function build() {
  box.innerHTML = `
    <div class="p-head"><h2>Çeviri</h2><button class="icon-btn" style="background:transparent" data-tr="close" aria-label="Çeviri panelini kapat">${close}</button></div>
    <div class="p-body tr-body">
      <div class="tr-langs">
        <label class="sr" for="trFrom">Kaynak dil</label><select id="trFrom" class="sel">${opts(langs.sl, true)}</select>
        <button class="icon-btn tr-swap" data-tr="swap" aria-label="Dilleri değiştir" title="Dilleri değiştir">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4L3 8l4 4"/><path d="M3 8h14"/><path d="M17 20l4-4-4-4"/><path d="M21 16H7"/></svg>
        </button>
        <label class="sr" for="trTo">Hedef dil</label><select id="trTo" class="sel">${opts(langs.tl, false)}</select>
      </div>
      <div class="tr-field">
        <label class="sr" for="trIn">Çevrilecek metin</label>
        <textarea id="trIn" class="txt tr-in" rows="7" maxlength="${MAX}" placeholder="Çevirmek istediğin metni yaz ya da yapıştır"></textarea>
        <div class="tr-meta"><span id="trCount">0 / ${MAX}</span><button class="btn link" data-tr="clear">Temizle</button></div>
      </div>
      <div class="tr-field">
        <div id="trOut" class="box tr-out" aria-live="polite"><span class="tr-ph">Çeviri burada görünecek</span></div>
        <div class="tr-meta"><span id="trNote"></span><button class="btn link" data-tr="copy">Kopyala</button></div>
      </div>
      <a id="trOpen" class="btn tr-ext" href="https://translate.google.com/" target="_blank" rel="noopener">Google Çeviri'de aç</a>
      <p class="info">Yazdığın metin çevrilmek için Google Çeviri'ye gönderilir. Yazmayı bıraktığında çeviri kendiliğinden yapılır; <kbd>Ctrl+Enter</kbd> ile hemen çevirebilirsin.</p>
    </div>`;
  for (const id of ['trFrom', 'trTo', 'trIn', 'trCount', 'trOut', 'trNote', 'trOpen']) el[id] = box.querySelector('#' + id);
  built = true;

  el.trIn.addEventListener('input', () => { counter(); schedule(600); });
  el.trIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); schedule(0); } });
  el.trFrom.addEventListener('change', () => { langs.sl = el.trFrom.value; saveLangs(); schedule(0); });
  el.trTo.addEventListener('change', () => { langs.tl = el.trTo.value; saveLangs(); schedule(0); });
  box.addEventListener('click', onClick);
  counter();
  link();
}

function counter() { el.trCount.textContent = `${el.trIn.value.length} / ${MAX}`; }

function link() {
  const q = new URLSearchParams({ sl: langs.sl, tl: langs.tl, op: 'translate' });
  const t = el.trIn.value.trim();
  if (t) q.set('text', t.slice(0, MAX));
  el.trOpen.href = 'https://translate.google.com/?' + q.toString();
}

function saveLangs() { chrome.storage.local.set({ translate: { sl: langs.sl, tl: langs.tl } }); }

function schedule(ms) {
  clearTimeout(timer);
  link();
  timer = setTimeout(run, ms);
}

function chunks(text) {
  const out = [];
  let rest = text;
  while (rest.length > CHUNK) {
    let cut = rest.lastIndexOf('\n', CHUNK);
    if (cut < CHUNK / 2) cut = Math.max(rest.lastIndexOf('. ', CHUNK), rest.lastIndexOf('? ', CHUNK), rest.lastIndexOf('! ', CHUNK)) + 1;
    if (cut < CHUNK / 2) cut = rest.lastIndexOf(' ', CHUNK);
    if (cut < CHUNK / 2) cut = CHUNK;
    out.push(rest.slice(0, cut + 1));
    rest = rest.slice(cut + 1);
  }
  if (rest) out.push(rest);
  return out;
}

async function request(text, sl, tl) {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t' +
    `&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  return { text: (data[0] || []).map((p) => (p && p[0]) || '').join(''), lang: data[2] || null };
}

async function run() {
  const text = el.trIn.value;
  const my = ++seq;
  if (!text.trim()) { detected = null; show(''); el.trNote.textContent = ''; return; }
  el.trOut.classList.add('busy');
  try {
    const parts = [];
    let lang = null;
    for (const c of chunks(text)) {
      const r = await request(c, langs.sl, langs.tl);
      if (my !== seq) return;            // bu arada yeni bir çeviri istendi
      parts.push(r.text);
      lang = lang || r.lang;
    }
    detected = lang;
    show(parts.join(''));
    note();
  } catch (e) {
    if (my !== seq) return;
    show('');
    el.trNote.textContent = 'Çeviri yapılamadı. İnternet bağlantını kontrol et ya da "Google Çeviri\'de aç" ile dene.';
  } finally {
    if (my === seq) el.trOut.classList.remove('busy');
  }
}

function show(t) {
  el.trOut.textContent = '';
  if (t) el.trOut.textContent = t;
  else el.trOut.innerHTML = '<span class="tr-ph">Çeviri burada görünecek</span>';
}

function note() {
  const d = detected && (NAMES[detected] || NAMES[detected.split('-')[0]]);
  if (langs.sl === 'auto' && detected && detected.split('-')[0] === langs.tl.split('-')[0]) {
    el.trNote.textContent = `Metin zaten ${NAMES[langs.tl]}. Hedef dili değiştirebilirsin.`;
  } else el.trNote.textContent = langs.sl === 'auto' && d ? `Algılanan dil: ${d}` : '';
}

async function onClick(e) {
  const b = e.target.closest('[data-tr]');
  if (!b) return;
  const act = b.dataset.tr;
  if (act === 'close') closeTranslate();
  if (act === 'clear') { el.trIn.value = ''; counter(); schedule(0); el.trIn.focus(); }
  if (act === 'copy') {
    const t = el.trOut.querySelector('.tr-ph') ? '' : el.trOut.textContent;
    if (!t) return;
    try { await navigator.clipboard.writeText(t); b.textContent = 'Kopyalandı'; setTimeout(() => (b.textContent = 'Kopyala'), 1500); } catch (err) { /* pano izni yok */ }
  }
  if (act === 'swap') {
    const from = langs.sl === 'auto' ? (detected && NAMES[detected] ? detected : null) : langs.sl;
    if (!from) return;
    const out = el.trOut.querySelector('.tr-ph') ? '' : el.trOut.textContent;
    langs = { sl: langs.tl, tl: from };
    el.trFrom.value = langs.sl; el.trTo.value = langs.tl;
    if (out) { el.trIn.value = out.slice(0, MAX); counter(); }
    saveLangs();
    schedule(0);
  }
}

export function openTranslate() {
  if (!built) build();
  if (isPanelOpen()) closePanel();
  box.hidden = false;
  document.body.classList.add('tr-open');
  tab.setAttribute('aria-expanded', 'true');
  el.trIn.focus();
}

export function closeTranslate() {
  if (box.hidden) return;
  box.hidden = true;
  document.body.classList.remove('tr-open');
  tab.setAttribute('aria-expanded', 'false');
  tab.focus();
}

export function toggleTranslate() { isTranslateOpen() ? closeTranslate() : openTranslate(); }

// Düzenle paneli açılırsa çeviri paneli kapanır
new MutationObserver(() => {
  if (!editPanel.hidden && isTranslateOpen()) {
    box.hidden = true;
    document.body.classList.remove('tr-open');
    tab.setAttribute('aria-expanded', 'false');
  }
}).observe(editPanel, { attributes: true, attributeFilter: ['hidden'] });

tab.addEventListener('click', toggleTranslate);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isTranslateOpen()) closeTranslate(); });
chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  if (msg && msg.type === 'toggle-translate' && document.visibilityState === 'visible') {
    toggleTranslate();
    reply({ ok: true });
  }
});

chrome.storage.local.get('translate').then(({ translate }) => {
  if (translate && translate.tl) langs = { sl: translate.sl || 'auto', tl: translate.tl };
  if (built) { el.trFrom.value = langs.sl; el.trTo.value = langs.tl; link(); }
});
if (location.hash === '#translate') openTranslate();
