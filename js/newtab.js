import { load, update, onChange, favicon, esc, safeUrl, TAB_COLORS } from './storage.js';
import { parseICS, eventsBetween } from './ical.js';
import { renderPanel, openPanel, closePanel, isPanelOpen } from './panel.js';
import { getScene, setScene, announceScene, onSceneChange, SCENE_TYPES, SCENE_MAX_BYTES } from './scene-store.js';

const $ = (id) => document.getElementById(id);
let state = null;
let events = [];          // iCal'den okunan ham etkinlikler
let counts = { gmail: null, calendar: null };
let monthOffset = 0;      // takvimde gösterilen ay (0 = bu ay)

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const WDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const hhmm = (d) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

/* ---------- Arama ---------- */
$('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('q').value.trim();
  if (!q) return;
  const looksLikeUrl = /^[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(q) || /^https?:\/\//i.test(q);
  const url = looksLikeUrl ? safeUrl(q) : 'https://www.google.com/search?q=' + encodeURIComponent(q);
  if (!url) return;
  if (state.settings.newTabResults) chrome.tabs.create({ url }); else location.href = url;
});
$('aiBtn').addEventListener('click', (e) => {
  const q = $('q').value.trim();
  if (q) { e.preventDefault(); location.href = 'https://www.google.com/search?udm=50&q=' + encodeURIComponent(q); }
});

/* ---------- Uygulama ızgarası ---------- */
$('appsBtn').addEventListener('click', () => {
  const open = $('appsMenu').hidden;
  $('appsMenu').hidden = !open;
  $('appsBtn').setAttribute('aria-expanded', String(open));
});
document.addEventListener('click', (e) => {
  if (!$('appsMenu').hidden && !e.target.closest('.apps-wrap')) {
    $('appsMenu').hidden = true;
    $('appsBtn').setAttribute('aria-expanded', 'false');
  }
});

function renderApps() {
  const s = state.settings;
  const dotFor = (a) => (a.kind === 'gmail' && s.notifyGmail && counts.gmail > 0) || (a.kind === 'calendar' && s.notifyCalendar && counts.calendar > 0);
  const urlFor = (a) => (a.kind === 'gmail' ? `https://mail.google.com/mail/u/${s.gmailAccount}/` : a.url);
  $('appsMenu').innerHTML = `<div class="apps-grid">${state.apps.map((a) => `
    <a class="app" href="${esc(urlFor(a))}"><span class="app-icon"><img src="${esc(favicon(a.url, 32))}" alt="">${dotFor(a) ? '<span class="app-dot"></span>' : ''}</span>${esc(a.name)}</a>`).join('')}
    </div><div class="apps-foot"><span>${s.refreshMin} dk'da bir yenilenir</span><button type="button" data-open-tab="Bildirimler">Izgarayı düzenle</button></div>`;
  $('gmailLink').href = urlFor({ kind: 'gmail' });

  const total = (s.notifyGmail ? counts.gmail || 0 : 0) + (s.notifyCalendar ? counts.calendar || 0 : 0);
  const badge = $('appsBadge');
  badge.hidden = total === 0;
  const dotOnly = s.badgeType === 'Sadece nokta';
  badge.classList.toggle('dot', dotOnly);
  badge.textContent = dotOnly ? '' : total > 99 ? '99+' : String(total);
  $('appsBtn').setAttribute('aria-label', total ? `Uygulamalar, ${total} bildirim` : 'Uygulamalar');
  document.title = s.titleBadge && total ? `(${total}) Yeni Sekme` : 'Yeni Sekme';
}

async function fetchGmail() {
  if (!state.settings.notifyGmail) { counts.gmail = null; return; }
  try {
    const r = await fetch(`https://mail.google.com/mail/u/${state.settings.gmailAccount}/feed/atom`, { credentials: 'include' });
    const t = r.ok ? await r.text() : '';
    const m = t.match(/<fullcount>(\d+)<\/fullcount>/);
    counts.gmail = m ? +m[1] : null;
  } catch { counts.gmail = null; }
}

/* ---------- Takvim ---------- */
async function fetchCalendar(force = false) {
  const url = state.settings.ical;
  if (!url) { events = []; return; }
  const { icsCache } = await chrome.storage.local.get('icsCache');
  const fresh = icsCache && icsCache.url === url && Date.now() - icsCache.at < state.settings.refreshMin * 60e3;
  let text = icsCache && icsCache.url === url ? icsCache.text : '';
  if (force || !fresh) {
    try {
      const r = await fetch(url, { credentials: 'omit' });
      if (r.ok) {
        text = await r.text();
        await chrome.storage.local.set({ icsCache: { url, at: Date.now(), text, ok: true } });
      } else {
        await chrome.storage.local.set({ icsCache: { url, at: Date.now(), text, ok: false } });
      }
    } catch { /* çevrimdışıysa önbellek kullanılır */ }
  }
  events = text ? parseICS(text) : [];
}

// Google Takvim'de verilen günü açan adres. iCal adresindeki e-posta ile doğru hesap seçilir.
function calDayUrl(date) {
  const m = (state.settings.ical || '').match(/\/calendar\/ical\/([^/]+)\//);
  const user = m ? decodeURIComponent(m[1]) : '';
  const base = `https://calendar.google.com/calendar/r/day/${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
  return user.includes('@') ? `${base}?authuser=${encodeURIComponent(user)}` : base;
}

function renderCalendar() {
  const s = state.settings;
  const card = $('calCard');
  card.hidden = !s.showCalendar;
  if (!s.showCalendar) { counts.calendar = null; return; }

  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const rangeDays = s.calRange === 'Bu hafta' ? 7 : s.calRange === '3 gün' ? 3 : 1;
  const rangeEnd = new Date(dayStart.getTime() + rangeDays * 864e5);
  const list = eventsBetween(events, dayStart, rangeEnd);
  const todayLeft = eventsBetween(events, now, new Date(dayStart.getTime() + 864e5)).filter((e) => e.start >= now);
  counts.calendar = s.ical ? todayLeft.length : null;

  const subtitle = s.ical
    ? `${now.getDate()} ${MONTHS[now.getMonth()]} ${WDAYS[now.getDay()]} · ${todayLeft.length ? todayLeft.length + ' etkinlik kaldı' : 'bugün başka etkinlik yok'}`
    : `${now.getDate()} ${MONTHS[now.getMonth()]} ${WDAYS[now.getDay()]}`;

  let html = `<div class="cal-head"><div><div class="cal-title">${rangeDays === 1 ? 'Bugün' : s.calRange}</div><div class="muted">${esc(subtitle)}</div></div>
    <button class="icon-btn" id="calToggle" aria-expanded="${s.calOpen}" aria-label="Takvimi aç veya kapat">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${s.calOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg></button></div>`;

  if (s.calOpen) {
    if (s.showMonth) {
      // monthOffset: 0 = bu ay, -1 = önceki ay, 1 = sonraki ay ...
      const first = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
      const next = new Date(first.getFullYear(), first.getMonth() + 1, 1);
      const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const busy = new Set(eventsBetween(events, first, next).map((e) => e.start.getDate()));
      const label = `${MONTHS[first.getMonth()]} ${first.getFullYear()}`;
      const chev = (d) => `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${d}"/></svg>`;
      html += `<div class="month-nav">
        <button class="month-btn" id="monthPrev" aria-label="Önceki ay">${chev('M15 6l-6 6 6 6')}</button>
        <span class="month-label" aria-live="polite">${label}</span>
        ${monthOffset !== 0 ? '<button class="month-today" id="monthToday">Bugün</button>' : ''}
        <button class="month-btn" id="monthNext" aria-label="Sonraki ay">${chev('M9 6l6 6-6 6')}</button></div>`;
      html += `<div class="month" aria-label="${label}">${['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pa'].map((d) => `<span class="wd">${d}</span>`).join('')}`;
      for (let i = 0; i < (first.getDay() + 6) % 7; i++) html += '<span></span>';
      for (let d = 1; d <= daysIn; d++) {
        const day = new Date(first.getFullYear(), first.getMonth(), d);
        const cls = ['d', day.getTime() === dayStart.getTime() ? 'today' : day < dayStart ? 'past' : '', busy.has(d) ? 'has' : ''].join(' ');
        html += `<a class="${cls}" href="${esc(calDayUrl(day))}" target="_blank" rel="noopener" aria-label="${d} ${MONTHS[first.getMonth()]}, Google Takvim'de aç">${d}<i></i></a>`;
      }
      html += '</div>';
    }
    html += '<div class="divider"></div><div class="cal-up"><div class="muted" style="font-size:12px;margin-bottom:10px">Yaklaşanlar</div>';
    if (!s.ical) {
      html += `<p class="muted" style="margin:0 0 12px">Takvimini bağlamak için panelde <button class="btn link" data-open-tab="Takvim">Takvim</button> sekmesine iCal adresini ekle.</p>`;
    } else {
      const shown = list.filter((e) => s.dimPast || e.end > now);
      if (!shown.length) html += '<p class="muted" style="margin:0 0 12px">Bu aralıkta etkinlik yok.</p>';
      else {
        html += '<ol class="timeline">' + shown.slice(0, 60).map((e) => {
          const past = e.end <= now, isNow = e.start <= now && e.end > now;
          const mins = Math.round((e.start - now) / 60e3);
          const dayLabel = e.start >= new Date(dayStart.getTime() + 864e5) ? WDAYS[e.start.getDay()] + ' · ' : '';
          const time = e.allDay ? dayLabel + 'Tüm gün' : isNow ? 'Şimdi · ' + hhmm(e.start) + '–' + hhmm(e.end)
            : dayLabel + hhmm(e.start) + (mins > 0 && mins <= 90 ? ` · ${mins} dk sonra` : '');
          return `<li class="${past ? 'past' : isNow ? 'now' : ''}"><div class="rail"><span class="node"></span><span class="bar"></span></div>
            <a class="body" href="${esc(calDayUrl(e.start))}" target="_blank" rel="noopener" title="Google Takvim'de aç"><div class="time">${esc(time)}</div><div class="ttl">${esc(e.title)}</div></a></li>`;
        }).join('') + '</ol>';
      }
    }
    html += `</div><div class="cal-src">${s.ical ? `<a href="${esc(calDayUrl(now))}" target="_blank" rel="noopener">Google Takvim</a> · iCal bağlantısı` : 'Takvim bağlı değil'}</div>`;
  }
  card.innerHTML = html;
  // Yaklaşanlar: kaydırmadan sadece ilk 3 etkinlik görünsün, fazlası listede kaydırılır.
  const up = card.querySelector('.cal-up');
  const items = up ? up.querySelectorAll('.timeline li') : [];
  if (up) up.style.maxHeight = items.length > 3 ? Math.ceil(items[3].getBoundingClientRect().top - up.getBoundingClientRect().top) + 'px' : 'none';
  $('calToggle').addEventListener('click', () => update((st) => { st.settings.calOpen = !st.settings.calOpen; }));
  $('monthPrev')?.addEventListener('click', () => { monthOffset--; renderCalendar(); $('monthPrev').focus(); });
  $('monthNext')?.addEventListener('click', () => { monthOffset++; renderCalendar(); $('monthNext').focus(); });
  $('monthToday')?.addEventListener('click', () => { monthOffset = 0; renderCalendar(); $('monthNext').focus(); });
}

/* ---------- Gruplar ---------- */
// Başlığı elle verilmemiş (sayfadan otomatik alınmış) bağlantılarda sadece ilk 15 karakter gösterilir.
// Varsayılan bağlantılar (eski sürümün ve şimdiki sürümün) elle verilmiş başlık sayılır.
const SEEDED = new Set(['btk', 'w3s', 'gy', 'lh', 'au', 'li', 'bi', 'er', 'kick', 'eko', 'd-wiki', 'd-yt', 'd-gh', 'd-tr']);
const isAutoTitle = (l) => (l.auto !== undefined ? l.auto : !SEEDED.has(l.id));
function tileLabel(l) {
  const chars = [...(l.title || '')];
  return isAutoTitle(l) && chars.length > 15 ? chars.slice(0, 15).join('').trimEnd() + '...' : l.title;
}
function renderGroups() {
  const visible = state.groups.filter((g) => g.visible);
  const tile = (l) => `
    <a class="tile" href="${esc(l.url)}" title="${esc(l.note ? l.title + ' — ' + l.note : l.title)}">
      <span class="tile-icon"><img src="${esc(favicon(l.url, 32))}" alt="">${l.note ? '<span class="tile-note" aria-label="Notu var"></span>' : ''}</span><span class="tile-label">${esc(tileLabel(l))}</span></a>`;
  // Her grup 6 bağlantılık sayfalara bölünür; 6'dan fazlası sağa sola kaydırılarak görülür.
  const pages = (g) => {
    const links = g.linkIds.map((id) => state.links[id]).filter(Boolean);
    if (!links.length) return { html: '<div class="gpage"><span class="muted gempty">Henüz bağlantı yok</span></div>', count: 1 };
    const out = [];
    for (let i = 0; i < links.length; i += PAGE_SIZE) out.push(`<div class="gpage">${links.slice(i, i + PAGE_SIZE).map(tile).join('')}</div>`);
    return { html: out.join(''), count: out.length };
  };
  const nav = (g, n) => n < 2 ? '<div class="gnav" aria-hidden="true"></div>' : `
      <div class="gnav">
        <button class="gnav-btn" data-gnav="prev" aria-label="${esc(g.name)}: önceki sayfa"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>
        <span class="gdots">${Array.from({ length: n }, (_, i) => `<button class="gdot-btn" data-gpage="${i}" aria-label="Sayfa ${i + 1} / ${n}"></button>`).join('')}</span>
        <button class="gnav-btn" data-gnav="next" aria-label="${esc(g.name)}: sonraki sayfa"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>
      </div>`;
  $('groups').innerHTML = `<div class="drop-zone" id="dropZone"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>Bırak: grup ana ekrana eklenir</div>`
    + visible.map((g) => { const p = pages(g); return `
    <article class="group" data-group="${esc(g.id)}">
      <div class="group-head"><h3>${esc(g.name)} <span class="count">· ${g.linkIds.length}</span></h3>
        <button class="x-btn" data-hide="${esc(g.id)}" aria-label="${esc(g.name)} grubunu ana ekrandan kaldır" title="Ana ekrandan kaldır">
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      ${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}
      <div class="gtrack" data-pages="${p.count}">${p.html}</div>${nav(g, p.count)}
    </article>`; }).join('')
    + (visible.length ? '' : '<div class="empty">Ana ekranda grup yok. Düzenle panelinden bir grubu buraya sürükle.</div>');

  // Her grubun açık olduğu sayfa yeniden çizimden sonra korunur
  $('groups').querySelectorAll('.group[data-group]').forEach((card) => {
    const track = card.querySelector('.gtrack');
    const n = +track.dataset.pages;
    const i = Math.min(groupPage.get(card.dataset.group) || 0, n - 1);
    track.scrollLeft = i * track.clientWidth;
    markPage(card, i);
    track.addEventListener('scroll', () => {
      const cur = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (cur !== groupPage.get(card.dataset.group)) { groupPage.set(card.dataset.group, cur); markPage(card, cur); }
    }, { passive: true });
  });

  const dz = $('dropZone');
  dz.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; });
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/x-group-id');
    document.body.classList.remove('dragging');
    if (id) update((st) => { const g = st.groups.find((x) => x.id === id); if (g) g.visible = true; });
  });
}
const PAGE_SIZE = 6;
const groupPage = new Map();
function markPage(card, i) {
  const n = +card.querySelector('.gtrack').dataset.pages;
  card.querySelectorAll('.gdot-btn').forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
  const prev = card.querySelector('[data-gnav="prev"]'), next = card.querySelector('[data-gnav="next"]');
  if (prev) prev.disabled = i <= 0;
  if (next) next.disabled = i >= n - 1;
}
function goPage(card, i) {
  const track = card.querySelector('.gtrack');
  const n = +track.dataset.pages;
  i = Math.max(0, Math.min(n - 1, i));
  groupPage.set(card.dataset.group, i);
  markPage(card, i);
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.scrollTo({ left: i * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
}
$('groups').addEventListener('click', (e) => {
  const card = e.target.closest('.group[data-group]');
  const nb = e.target.closest('[data-gnav]');
  if (card && nb) return goPage(card, (groupPage.get(card.dataset.group) || 0) + (nb.dataset.gnav === 'next' ? 1 : -1));
  const db = e.target.closest('[data-gpage]');
  if (card && db) return goPage(card, +db.dataset.gpage);
  const b = e.target.closest('[data-hide]');
  if (b) update((st) => { const g = st.groups.find((x) => x.id === b.dataset.hide); if (g) g.visible = false; });
});

/* ---------- Hızlı başlat ---------- */
function renderLaunchers() {
  $('launchers').innerHTML = state.launchers.map((b) => {
    const links = b.linkIds.map((id) => state.links[id]).filter(Boolean);
    const color = (TAB_COLORS.find((c) => c[0] === b.color) || TAB_COLORS[1])[2];
    return `<button class="launcher" data-launch="${esc(b.id)}" aria-label="${esc(b.name)}: ${links.length} sekme aç">
      <span class="gdot" style="background:${color}"></span>
      <span class="stack">${links.slice(0, 3).map((l) => `<img src="${esc(favicon(l.url, 32))}" alt="">`).join('')}</span>
      <span><b>${esc(b.name)}</b><small>${links.length} sekme</small></span></button>`;
  }).join('') + '<button class="add-launcher" data-open-tab="Butonlar">+ Buton ekle</button>';
}
$('launchers').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-launch]');
  if (!btn) return;
  const b = state.launchers.find((x) => x.id === btn.dataset.launch);
  const urls = b.linkIds.map((id) => state.links[id]).filter(Boolean).map((l) => l.url);
  if (!urls.length) return;
  const current = await chrome.tabs.getCurrent();
  const ids = [];
  for (const url of urls) ids.push((await chrome.tabs.create({ url, active: false })).id);
  if (state.settings.groupTabs) {
    const gid = await chrome.tabs.group({ tabIds: ids });
    await chrome.tabGroups.update(gid, { title: b.name, color: b.color || 'blue' });
  }
  await chrome.tabs.update(ids[0], { active: true });
  if (state.settings.closeOld && current) chrome.tabs.remove(current.id);
});

/* ---------- Küçük pencere ---------- */
let scenePaused = false;
let custom = null; // kullanıcının seçtiği görsel: { url, kind: 'image' | 'video' }
const DEFAULT_VIDEO = 'widgets/scene/scene.mp4';

function syncScene() {
  const v = $('sceneVideo'), img = $('sceneImg'), freeze = $('sceneFreeze');
  const isImg = custom && custom.kind === 'image';
  const hasMedia = custom ? true : v.dataset.missing !== '1';
  $('scene').hidden = !state.settings.showScene;
  $('sceneEmpty').hidden = hasMedia;
  $('scenePause').hidden = !hasMedia;
  $('sceneChange').hidden = !hasMedia;
  v.hidden = isImg || !hasMedia;
  const run = !scenePaused && !document.hidden && !$('scene').hidden;
  if (!isImg && hasMedia && run) v.play().catch(() => {}); else v.pause();
  if (isImg) {
    // GIF durdurulamadığı için duraklatınca o anki kare bir tuvale çizilip gösterilir.
    if (scenePaused && img.naturalWidth) {
      freeze.width = img.naturalWidth; freeze.height = img.naturalHeight;
      freeze.getContext('2d').drawImage(img, 0, 0);
    }
    freeze.hidden = !scenePaused;
    img.hidden = scenePaused;
  } else { img.hidden = true; freeze.hidden = true; }
  $('scenePause').innerHTML = scenePaused
    ? '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#111"><path d="M7 4l13 8-13 8z"/></svg>'
    : '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#111"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
  $('scenePause').setAttribute('aria-label', scenePaused ? 'Animasyonu başlat' : 'Animasyonu durdur');
}

// Kayıtlı görsel varsa onu, yoksa eklentideki varsayılan videoyu gösterir.
async function loadScene() {
  const rec = await getScene();
  if (custom) URL.revokeObjectURL(custom.url);
  custom = rec && rec.blob ? { url: URL.createObjectURL(rec.blob), kind: rec.type.startsWith('video/') ? 'video' : 'image' } : null;
  const v = $('sceneVideo'), img = $('sceneImg');
  delete v.dataset.missing;
  if (custom && custom.kind === 'image') {
    v.pause(); v.removeAttribute('src'); v.removeAttribute('poster'); v.load();
    img.src = custom.url;
  } else {
    img.removeAttribute('src');
    if (custom) { v.removeAttribute('poster'); v.src = custom.url; }
    else { v.poster = 'widgets/scene/scene-poster.jpg'; v.src = DEFAULT_VIDEO; }
  }
  if (state) syncScene();
}

function sceneToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

$('sceneVideo').addEventListener('error', () => { if ($('sceneVideo').getAttribute('src')) { $('sceneVideo').dataset.missing = '1'; syncScene(); } });
$('sceneImg').addEventListener('load', () => syncScene());
$('scenePause').addEventListener('click', () => { scenePaused = !scenePaused; syncScene(); });
$('sceneChange').addEventListener('click', () => $('sceneFile').click());
$('sceneEmpty').addEventListener('click', () => $('sceneFile').click());
$('sceneFile').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (!SCENE_TYPES.includes(file.type)) return sceneToast('Desteklenmeyen dosya. GIF, PNG, JPG, WebP, MP4 veya WebM seç.');
  if (file.size > SCENE_MAX_BYTES) return sceneToast('Dosya çok büyük. En fazla 25 MB olabilir.');
  try {
    await setScene(file);
    await loadScene();
    announceScene();
    sceneToast('Hareketli görsel değiştirildi');
  } catch { sceneToast('Dosya kaydedilemedi'); }
});
window.addEventListener('scene-changed', () => { loadScene(); announceScene(); });
onSceneChange(() => loadScene());
document.addEventListener('visibilitychange', syncScene);

/* ---------- Panel ---------- */
$('edgeTab').addEventListener('click', () => (isPanelOpen() ? closePanel() : openPanel()));
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-open-tab]');
  if (t) { e.preventDefault(); $('appsMenu').hidden = true; openPanel(t.dataset.openTab); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isPanelOpen()) closePanel(); });
chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  if (msg && msg.type === 'toggle-panel' && document.visibilityState === 'visible') {
    isPanelOpen() ? closePanel() : openPanel();
    reply({ ok: true });
  }
});

/* ---------- Genel akış ---------- */
function renderAll() {
  $('aiBtn').hidden = !state.settings.aiButton;
  renderCalendar();
  renderApps();
  renderGroups();
  renderLaunchers();
  syncScene();
  renderPanel(state);
}

async function refresh(force = false) {
  await Promise.all([fetchGmail(), fetchCalendar(force)]);
  renderAll();
}

(async function init() {
  state = await load();
  scenePaused = state.settings.scenePaused || matchMedia('(prefers-reduced-motion: reduce)').matches;
  await loadScene();
  renderAll();
  if (location.hash === '#panel') openPanel();
  await refresh();
  setInterval(() => refresh(), Math.max(1, state.settings.refreshMin) * 60e3);
  setInterval(renderCalendar, 60e3); // "x dk sonra" ifadeleri güncel kalsın
})();

onChange((s) => {
  if (!state) { state = s; renderAll(); return; }
  const icalChanged = s.settings.ical !== state.settings.ical;
  const gmailChanged = s.settings.gmailAccount !== state.settings.gmailAccount || s.settings.notifyGmail !== state.settings.notifyGmail;
  state = s;
  renderAll();
  if (icalChanged || gmailChanged) refresh(true);
});

window.addEventListener('calendar-refresh', () => refresh(true));
