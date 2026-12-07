import { load, update, favicon, esc, safeUrl, hostOf, uid } from './storage.js';

const $ = (id) => document.getElementById(id);
let mode = 'group';
let groupId = null;
let page = null;
let existing = null;   // bu adres daha önce kaydedildiyse o bağlantı

// Ana ekranda nasıl görüneceğini gösterir: otomatik başlıklar 15 karakterde kısalır.
function previewTitle() {
  const typed = $('titleInput').value.trim();
  const base = existing ? existing.title : page ? page.title : '';
  const title = typed || base;
  const auto = existing ? (typed && typed !== existing.title ? false : existing.auto !== false) : !(typed && typed !== page.title);
  const chars = [...title];
  const shown = auto && chars.length > 15 ? chars.slice(0, 15).join('').trimEnd() + '...' : title;
  $('titlePreview').textContent = title ? `Ana ekranda: ${shown}` : '';
}

function drawChips(state) {
  const groups = state.groups.filter((g) => g.id !== 'inbox');
  if (!groupId && groups[0]) groupId = groups[0].id;
  $('chips').innerHTML = groups.map((g) => `<button class="gchip" data-gid="${esc(g.id)}" aria-pressed="${g.id === groupId}">${esc(g.name)}</button>`).join('')
    + `<button class="gchip" data-gid="__new" aria-pressed="${groupId === '__new'}">+ Yeni grup</button>`;
  $('newRow').hidden = groupId !== '__new';
}

function setMode(m) {
  mode = m;
  $('modeSolo').setAttribute('aria-checked', String(m === 'solo'));
  $('modeGroup').setAttribute('aria-checked', String(m === 'group'));
  $('groupBox').hidden = m === 'solo';
}

async function saveLink() {
  if (!page) return window.close();
  const note = $('note').value.trim();
  const newName = $('newName').value.trim();
  if (mode === 'group' && groupId === '__new' && !newName) { $('newName').focus(); return; }
  const typed = $('titleInput').value.trim();
  await update((s) => {
    let lid = Object.values(s.links).find((l) => l.url === page.url)?.id;
    if (!lid) {
      lid = uid();
      const custom = typed && typed !== page.title;
      s.links[lid] = { id: lid, title: custom ? typed : page.title, url: page.url, note: '', auto: !custom };
    } else if (typed && typed !== s.links[lid].title) {
      s.links[lid].title = typed;
      s.links[lid].auto = false;
    }
    if (note) s.links[lid].note = note;
    let gid = mode === 'solo' ? 'inbox' : groupId;
    if (gid === '__new') { gid = uid(); s.groups.push({ id: gid, name: newName, linkIds: [], visible: true, note: '' }); }
    const g = s.groups.find((x) => x.id === gid);
    if (g && !g.linkIds.includes(lid)) g.linkIds.push(lid);
  });
  $('saveBtn').textContent = 'Kaydedildi ✓';
  setTimeout(() => window.close(), 500);
}

(async function init() {
  const state = await load();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab && safeUrl(tab.url);
  if (url && /^https?:/.test(tab.url)) {
    page = { url, title: tab.title || hostOf(url) };
    $('ptitle').textContent = page.title;
    $('purl').textContent = hostOf(url) + new URL(url).pathname;
    $('fav').src = favicon(url, 32);
    existing = Object.values(state.links).find((l) => l.url === url) || null;
    $('titleInput').value = existing ? existing.title : page.title;
    $('titleInput').addEventListener('input', previewTitle);
    previewTitle();
  } else {
    $('ptitle').textContent = 'Bu sayfa kaydedilemez';
    $('purl').textContent = 'Sadece http ve https sayfaları kaydedilebilir';
    $('saveBtn').disabled = true;
    $('titleInput').disabled = true;
    $('fav').hidden = true;
  }
  drawChips(state);

  const cmds = await chrome.commands.getAll();
  const { noteMode } = await chrome.storage.session.get('noteMode');
  if (noteMode) {
    await chrome.storage.session.remove('noteMode');
    $('heading').textContent = 'Not ekle';
    $('key').textContent = cmds.find((c) => c.name === 'add-note')?.shortcut || 'Alt+N';
    const existing = page && Object.values(state.links).find((l) => l.url === page.url);
    if (existing) $('note').value = existing.note || '';
    $('note').focus();
  } else {
    $('key').textContent = cmds.find((c) => c.name === '_execute_action')?.shortcut || 'Alt+S';
    $('saveBtn').focus();
  }

  $('chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-gid]');
    if (!b) return;
    groupId = b.dataset.gid;
    drawChips(state);
    if (groupId === '__new') $('newName').focus();
  });
  $('modeSolo').addEventListener('click', () => setMode('solo'));
  $('modeGroup').addEventListener('click', () => setMode('group'));
  $('cancel').addEventListener('click', () => window.close());
  $('saveBtn').addEventListener('click', saveLink);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); saveLink(); }
  });
})();
