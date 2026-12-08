import { update, favicon, esc, safeUrl, hostOf, uid, importState, save, TAB_COLORS } from './storage.js';
import { clearScene } from './scene-store.js';

const TABS = ['Gruplar', 'Butonlar', 'Takvim', 'Bildirimler', 'Genel'];
const panel = document.getElementById('panel');
let state = null;
const ui = {
  tab: 'Gruplar', expanded: null, confirm: null, newGroup: false, showIcal: false,
  draft: { id: null, name: '', color: 'purple', linkIds: [] }, cmds: null, cache: null
};

export const isPanelOpen = () => !panel.hidden;

export function openPanel(tab) {
  if (tab && TABS.includes(tab)) ui.tab = tab;
  panel.hidden = false;
  document.body.classList.add('panel-open');
  document.getElementById('edgeTab').setAttribute('aria-expanded', 'true');
  draw();
  panel.querySelector('.p-tab[aria-selected="true"]')?.focus();
}

export function closePanel() {
  panel.hidden = true;
  document.body.classList.remove('panel-open');
  document.getElementById('edgeTab').setAttribute('aria-expanded', 'false');
  document.getElementById('edgeTab').focus();
}

export function renderPanel(s) {
  state = s;
  if (!panel.hidden) draw();
}

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

/* ---------- Küçük yardımcılar ---------- */
const sw = (key, title, hint) => `<div class="switch-row"><div><div class="t">${title}</div><div class="h">${hint}</div></div>
  <button class="switch" role="switch" aria-checked="${!!state.settings[key]}" aria-label="${title}" data-set="${key}" data-fk="sw-${key}"><span></span></button></div>`;
const seg = (key, opts, label) => `<div class="seg" role="radiogroup" aria-label="${label}">${opts.map((o) => {
  const [val, text] = Array.isArray(o) ? o : [o, o];
  return `<button role="radio" aria-checked="${String(state.settings[key]) === String(val)}" data-seg="${key}" data-val="${val}" data-fk="seg-${key}-${val}">${text}</button>`;
}).join('')}</div>`;
const x = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const grip = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#8A8D96"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
const confirmBtn = (key, label) => ui.confirm === key
  ? `<button class="btn danger" data-act="confirm" data-key="${key}" data-fk="c-${key}">Emin misin? Sil</button>`
  : `<button class="btn danger" data-act="ask" data-key="${key}" data-fk="a-${key}">${label}</button>`;

/* ---------- Sekme içerikleri ---------- */
function tabGruplar() {
  const options = state.groups.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
  const rows = state.groups.map((g) => {
    const open = ui.expanded === g.id;
    const links = g.linkIds.map((id) => state.links[id]).filter(Boolean);
    return `<li>
      <div class="item" draggable="true" data-gid="${esc(g.id)}">${grip}
        <span class="name">${esc(g.name)} <small>· ${links.length}</small></span>
        <button class="chip ${g.visible ? 'on' : ''}" data-act="vis" data-gid="${esc(g.id)}" data-fk="vis-${esc(g.id)}" title="Ana ekranda göster/gizle">${g.visible ? 'Ana ekranda' : 'Gizli'}</button>
        <button class="x-btn" data-act="expand" data-gid="${esc(g.id)}" data-fk="exp-${esc(g.id)}" aria-expanded="${open}" aria-label="${esc(g.name)} ayrıntıları">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg></button>
      </div>
      ${open ? `<ul class="sublist">
        <li><label class="lbl" style="margin-top:0" for="gn-${esc(g.id)}">Grup notu</label>
          <textarea id="gn-${esc(g.id)}" class="txt" rows="2" data-act="group-note" data-gid="${esc(g.id)}" placeholder="Bu grup için not">${esc(g.note)}</textarea></li>
        ${links.map((l) => `<li><div class="lk"><img src="${esc(favicon(l.url, 32))}" alt="" width="16" height="16"><input class="inp" style="height:34px;flex:1;min-width:0;font-size:13px" data-act="link-title" data-lid="${esc(l.id)}" value="${esc(l.title)}" title="${esc(l.url)}" aria-label="${esc(l.title)} başlığı" placeholder="Başlık">
          <button class="x-btn" data-act="del-link" data-gid="${esc(g.id)}" data-lid="${esc(l.id)}" aria-label="${esc(l.title)} bağlantısını gruptan çıkar">${x}</button></div>
          <textarea class="txt" rows="1" style="margin-top:8px" data-act="link-note" data-lid="${esc(l.id)}" aria-label="${esc(l.title)} notu" placeholder="Not ekle">${esc(l.note)}</textarea></li>`).join('')}
        ${g.id !== 'inbox' ? `<li style="background:transparent;border:0;padding:0">${confirmBtn('group-' + g.id, 'Grubu sil')}</li>` : ''}
      </ul>` : ''}
    </li>`;
  }).join('');
  return `<section><h3>Bağlantı ekle</h3>
      <label class="lbl" for="p-url" style="margin-top:0">Bağlantıyı yapıştır</label>
      <input id="p-url" class="inp" placeholder="https://" data-fk="p-url">
      <label class="lbl" for="p-title">Başlık (isteğe bağlı)</label>
      <input id="p-title" class="inp" placeholder="Boş bırakırsan site adı kullanılır" data-fk="p-title">
      <div class="row" style="margin-top:10px"><label class="sr" for="p-group">Grup</label><select id="p-group" class="sel">${options}</select>
        <button class="btn primary" data-act="add-link" data-fk="add-link">Ekle</button></div>
    </section>
    <section><div class="row" style="justify-content:space-between"><h3 style="margin:0">Tüm gruplar</h3>
        <button class="btn link" data-act="new-group" data-fk="new-group">+ Yeni grup</button></div>
      ${ui.newGroup ? `<div class="row" style="margin:10px 0"><label class="sr" for="p-gname">Grup adı</label><input id="p-gname" class="inp" placeholder="Grup adı" data-fk="p-gname"><button class="btn primary" data-act="save-group">Oluştur</button></div>` : ''}
      <ul class="list" style="margin-top:10px">${rows}</ul>
      <p class="info">Sırayı değiştirmek için grupları bu listede tutup yukarı ya da aşağı sürükle; ana ekran aynı sırayı izler. Bir grubu ana ekrana eklemek için sol taraftaki alana bırak ya da "Gizli" etiketine tıkla.</p>
    </section>`;
}

function tabButonlar() {
  const d = ui.draft;
  const all = Object.values(state.links);
  return `<section><h3>${d.id ? 'Butonu düzenle' : 'Yeni buton'}</h3>
      <label class="lbl" for="b-name" style="margin-top:0">Buton adı</label>
      <input id="b-name" class="inp" value="${esc(d.name)}" data-draft="name" data-fk="b-name" placeholder="Örn. Ders başla">
      <div class="p-sub">Sekme grubu rengi</div>
      <div class="swatches">${TAB_COLORS.map(([id, name, hex]) => `<button class="swatch" data-act="color" data-color="${id}" aria-pressed="${d.color === id}" aria-label="${name}" data-fk="col-${id}"><span style="background:${hex}"></span></button>`).join('')}</div>
      <div class="p-sub">Bağlantılar · ${d.linkIds.length} seçili</div>
      <div class="checks">${all.map((l) => `<label><input type="checkbox" data-act="pick" data-lid="${esc(l.id)}" ${d.linkIds.includes(l.id) ? 'checked' : ''}><img src="${esc(favicon(l.url, 32))}" alt="" width="16" height="16">${esc(l.title)} <span class="muted" style="font-size:11px">${esc(hostOf(l.url))}</span></label>`).join('')}</div>
      <label class="lbl" for="b-url">veya bağlantı yapıştır</label>
      <div class="row"><input id="b-url" class="inp" placeholder="https://" data-fk="b-url"><button class="btn" data-act="add-burl">Ekle</button></div>
      <div style="margin-top:8px">${sw('groupTabs', 'Sekme grubunda aç', 'Bağlantılar butonun adı ve rengiyle gruplanır')}${sw('closeOld', 'Bu sekmeyi kapat', 'Butona basınca yeni sekme sayfası kapanır')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn" data-act="clear-draft">${d.id ? 'Vazgeç' : 'Temizle'}</button><button class="btn primary" data-act="save-launcher" data-fk="save-launcher">Kaydet</button></div>
    </section>
    <section><h3>Butonlarım</h3>
      <ul class="list">${state.launchers.map((b) => {
        const hex = (TAB_COLORS.find((c) => c[0] === b.color) || TAB_COLORS[1])[2];
        return `<li class="item"><span style="width:10px;height:10px;border-radius:5px;background:${hex}"></span>
          <span class="name">${esc(b.name)} <small>· ${b.linkIds.length} sekme</small></span>
          <button class="btn link" style="padding:0 8px" data-act="edit-launcher" data-bid="${esc(b.id)}">Düzenle</button>
          ${confirmBtn('launcher-' + b.id, 'Sil')}</li>`;
      }).join('') || '<li class="muted">Henüz buton yok.</li>'}</ul>
    </section>`;
}

function tabTakvim() {
  const s = state.settings;
  const c = ui.cache;
  const synced = c && c.url === s.ical ? new Date(c.at) : null;
  const status = !s.ical ? '<div class="status off"><i></i>Takvim bağlı değil</div>'
    : c && c.url === s.ical && c.ok === false ? '<div class="status off"><i></i>Adrese ulaşılamadı</div>'
    : '<div class="status"><i></i>Google Takvim bağlı</div>';
  return `<section><h3>Bağlantı</h3>
      <div class="box">${status}
        <div class="muted" style="font-size:12px;margin-top:4px">${synced ? 'Son eşitleme ' + synced.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : 'Henüz eşitlenmedi'}</div>
        ${s.ical ? `<div class="row" style="margin-top:12px"><button class="btn" data-act="cal-refresh">Şimdi yenile</button>${confirmBtn('ical', 'Bağlantıyı kaldır')}</div>` : ''}
      </div>
      <label class="lbl" for="p-ical">Gizli iCal adresi</label>
      <div class="row"><input id="p-ical" class="inp" type="${ui.showIcal ? 'text' : 'password'}" value="${esc(s.ical)}" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" data-fk="p-ical">
        <button class="btn" data-act="show-ical">${ui.showIcal ? 'Gizle' : 'Göster'}</button></div>
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn primary" data-act="save-ical">Kaydet</button></div>
      <details><summary>Bu adresi nasıl bulurum?</summary><ol>
        <li>Google Takvim'de sağ üstteki dişliden Ayarlar'ı aç.</li>
        <li>Sol menüden takvimini seç, "Takvimi entegre et" bölümüne in.</li>
        <li>"Gizli iCal adresi" bağlantısını kopyalayıp buraya yapıştır.</li></ol></details>
      <p class="info">Bu adres gizli tutulmalı. Sadece bu bilgisayarda saklanır.</p>
    </section>
    <section><h3>Görünüm</h3>
      ${sw('showCalendar', 'Takvim kartını göster', 'Ana ekranın sol sütununda')}
      ${sw('showMonth', 'Ay görünümü', 'Kartın üstündeki küçük takvim')}
      ${sw('dimPast', 'Geçmiş etkinlikleri soluk göster', 'Kapalıyken biten etkinlikler gizlenir')}
      <div class="p-sub">Yaklaşanlar aralığı</div>${seg('calRange', ['Bugün', '3 gün', 'Bu hafta'], 'Yaklaşanlar aralığı')}
    </section>`;
}

function tabBildirimler() {
  const s = state.settings;
  return `<section><h3>Izgaradaki uygulamalar</h3>
      <ul class="list">${state.apps.map((a) => {
        const key = a.kind === 'gmail' ? 'notifyGmail' : a.kind === 'calendar' ? 'notifyCalendar' : null;
        const hint = a.kind === 'gmail' ? 'Okunmamış e-postalar' : a.kind === 'calendar' ? 'Bugün kalan etkinlikler' : hostOf(a.url);
        return `<li class="item"><img src="${esc(favicon(a.url, 32))}" alt="">
          <span class="name">${esc(a.name)}<br><small>${esc(hint)}</small></span>
          ${key ? `<button class="switch" role="switch" aria-checked="${!!s[key]}" aria-label="${esc(a.name)} bildirimleri" data-set="${key}" data-fk="sw-${key}"><span></span></button>`
                : `<span class="chip">Desteklenmiyor</span><button class="x-btn" data-act="del-app" data-aid="${esc(a.id)}" aria-label="${esc(a.name)} uygulamasını ızgaradan kaldır">${x}</button>`}
        </li>`;
      }).join('')}</ul>
      <div class="p-sub">Izgaraya uygulama ekle</div>
      <div class="row"><label class="sr" for="p-aname">Ad</label><input id="p-aname" class="inp" placeholder="Ad" style="flex:0 1 120px">
        <label class="sr" for="p-aurl">Adres</label><input id="p-aurl" class="inp" placeholder="https://"><button class="btn" data-act="add-app">Ekle</button></div>
      <p class="info">Drive, YouTube gibi uygulamaların bildirimleri eklentilere açık değil. Sadece Gmail ve Takvim sayı verebiliyor.</p>
    </section>
    <section><h3>Rozet</h3>${seg('badgeType', ['Sayı göster', 'Sadece nokta'], 'Rozet türü')}
      ${sw('titleBadge', 'Sekme başlığında göster', 'Sekme adına (5) gibi sayı ekler')}</section>
    <section><h3>Yenileme</h3>${seg('refreshMin', [[1, '1 dk'], [5, '5 dk'], [15, '15 dk']], 'Yenileme sıklığı')}
      <label class="lbl" for="p-acct">Gmail hesabı</label>
      <select id="p-acct" class="sel" data-act="acct">${[0, 1, 2, 3].map((i) => `<option value="${i}" ${+s.gmailAccount === i ? 'selected' : ''}>Hesap ${i + 1}${i === 0 ? ' (varsayılan)' : ''}</option>`).join('')}</select>
      <p class="info" style="margin-top:8px">Hesap sırası, Google'da oturum açtığın sıradır. Sayı görünmüyorsa Gmail'de oturumun açık olduğundan emin ol.</p>
    </section>`;
}

function tabGenel() {
  const cmds = ui.cmds || [];
  const names = { _execute_action: 'Sayfayı kaydet', 'add-note': 'Not ekle', 'open-panel': 'Paneli aç' };
  return `<section><h3>Arama</h3>
      ${sw('aiButton', 'AI Modu butonu', 'Arama kutusunun sağında')}
      ${sw('newTabResults', 'Sonuçları yeni sekmede aç', 'Kapalıyken aynı sekmede açılır')}</section>
    <section><h3>Küçük pencere</h3>
      ${sw('showScene', 'Hareketli pencereyi göster', 'Takvimin altında')}
      ${sw('scenePaused', 'Duraklatılmış başlat', 'Açılışta ilk kare görünür')}
      <div class="row" style="margin-top:6px;flex-wrap:wrap"><button class="btn" data-act="scene-pick">Görsel seç</button><button class="btn" data-act="scene-reset">Varsayılana dön</button></div>
      <p class="muted" style="font-size:12px;margin:8px 0 0">GIF, PNG, JPG, WebP, MP4 veya WebM; en fazla 25 MB. Pencerenin üzerindeki kalem butonuyla da değiştirebilirsin.</p></section>
    <section><h3>Klavye kısayolları</h3>
      <ul class="list" style="gap:0">${cmds.map((c) => `<li class="switch-row" style="min-height:40px;border-bottom:1px solid #24252B"><span class="t">${esc(names[c.name] || c.description)}</span><kbd>${esc(c.shortcut || 'Atanmadı')}</kbd></li>`).join('')}</ul>
      <div class="row" style="margin-top:10px"><button class="btn" data-act="shortcuts">Kısayolları değiştir</button><span class="muted" style="font-size:12px">Chrome'un kısayol sayfasını açar</span></div></section>
    <section><h3>Yedekleme</h3>
      <div class="row" style="flex-wrap:wrap"><button class="btn" data-act="export">Ayarları dışa aktar</button>
        <label class="btn" style="display:inline-flex;align-items:center" for="p-import">İçe aktar</label>
        <input id="p-import" type="file" accept="application/json,.json" class="sr" data-act="import"></div>
      <p class="muted" style="font-size:12px;margin:8px 0 0">Gruplar, butonlar, notlar ve ayarlar tek bir JSON dosyasına kaydedilir. iCal adresi dahil edilmez.</p></section>
    <section class="box"><div style="font-weight:600">Yeni Sekme Widget v${esc(chrome.runtime.getManifest().version)}</div>
      <div class="muted" style="font-size:12px">Tema ve vurgu rengi seçimi sonraki sürümde.</div></section>`;
}

/* ---------- Çizim ---------- */
function draw() {
  if (!state) return;
  const focusKey = document.activeElement && panel.contains(document.activeElement) ? document.activeElement.dataset.fk : null;
  const scroll = panel.querySelector('.p-body')?.scrollTop || 0;
  const body = { Gruplar: tabGruplar, Butonlar: tabButonlar, Takvim: tabTakvim, Bildirimler: tabBildirimler, Genel: tabGenel }[ui.tab]();
  panel.innerHTML = `<div class="p-head"><h2>Düzenle</h2><button class="icon-btn" style="background:transparent" data-act="close" aria-label="Paneli kapat">${x}</button></div>
    <div class="p-tabs" role="tablist">${TABS.map((t) => `<button class="p-tab" role="tab" aria-selected="${t === ui.tab}" data-tab="${t}" data-fk="tab-${t}">${t}</button>`).join('')}</div>
    <div class="p-body" role="tabpanel" aria-label="${ui.tab}">${body}</div>`;
  panel.querySelector('.p-body').scrollTop = scroll;
  if (focusKey) panel.querySelector(`[data-fk="${CSS.escape(focusKey)}"]`)?.focus();
  if (ui.tab === 'Genel' && !ui.cmds) chrome.commands.getAll().then((c) => { ui.cmds = c; draw(); });
  if (ui.tab === 'Takvim' && !ui.cacheLoading) {
    // Eşitleme bilgisini bir kez okur; sadece gerçekten değiştiyse yeniden çizer.
    ui.cacheLoading = true;
    chrome.storage.local.get('icsCache').then(({ icsCache }) => {
      ui.cacheLoading = false;
      const key = (c) => (c ? c.at + '|' + c.ok : '');
      const changed = key(icsCache) !== key(ui.cache);
      ui.cache = icsCache || null;
      if (changed && ui.tab === 'Takvim' && !panel.hidden) draw();
    });
  }
}

/* ---------- Olaylar ---------- */
const val = (id) => (panel.querySelector('#' + id)?.value || '').trim();

panel.addEventListener('click', async (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { ui.tab = tab.dataset.tab; ui.confirm = null; draw(); return; }

  const set = e.target.closest('[data-set]');
  if (set) { const k = set.dataset.set; await update((s) => { s.settings[k] = !s.settings[k]; }); return; }

  const segBtn = e.target.closest('[data-seg]');
  if (segBtn) {
    const k = segBtn.dataset.seg, v = segBtn.dataset.val;
    await update((s) => { s.settings[k] = typeof s.settings[k] === 'number' ? Number(v) : v; });
    return;
  }

  const a = e.target.closest('[data-act]');
  if (!a || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && a.type !== 'checkbox')) return;
  const act = a.dataset.act;

  if (act === 'close') return closePanel();
  if (act === 'ask') { ui.confirm = a.dataset.key; return draw(); }

  if (act === 'confirm') {
    const key = a.dataset.key; ui.confirm = null;
    if (key.startsWith('group-')) { const id = key.slice(6); await update((s) => { s.groups = s.groups.filter((g) => g.id !== id); }); toast('Grup silindi'); }
    else if (key.startsWith('launcher-')) { const id = key.slice(9); await update((s) => { s.launchers = s.launchers.filter((b) => b.id !== id); }); toast('Buton silindi'); }
    else if (key === 'ical') { await update((s) => { s.settings.ical = ''; }); toast('Takvim bağlantısı kaldırıldı'); }
    return;
  }

  if (act === 'add-link') {
    const url = safeUrl(val('p-url'));
    if (!url) return toast('Geçerli bir bağlantı yapıştır');
    const typed = val('p-title');
    const title = typed || hostOf(url);
    const gid = val('p-group');
    await update((s) => { const id = uid(); s.links[id] = { id, title, url, note: '', auto: !typed }; s.groups.find((g) => g.id === gid)?.linkIds.push(id); });
    toast('Bağlantı eklendi');
    return;
  }
  if (act === 'new-group') { ui.newGroup = !ui.newGroup; draw(); panel.querySelector('#p-gname')?.focus(); return; }
  if (act === 'save-group') {
    const name = val('p-gname');
    if (!name) return;
    ui.newGroup = false;
    await update((s) => { s.groups.push({ id: uid(), name, linkIds: [], visible: false, note: '' }); });
    return;
  }
  if (act === 'vis') { const id = a.dataset.gid; await update((s) => { const g = s.groups.find((x) => x.id === id); g.visible = !g.visible; }); return; }
  if (act === 'expand') { ui.expanded = ui.expanded === a.dataset.gid ? null : a.dataset.gid; draw(); return; }
  if (act === 'del-link') {
    const { gid, lid } = a.dataset;
    await update((s) => {
      const g = s.groups.find((x) => x.id === gid); g.linkIds = g.linkIds.filter((i) => i !== lid);
      const used = s.groups.some((x) => x.linkIds.includes(lid)) || s.launchers.some((b) => b.linkIds.includes(lid));
      if (!used) delete s.links[lid];
    });
    return;
  }

  if (act === 'color') { ui.draft.color = a.dataset.color; draw(); return; }
  if (act === 'pick') {
    const id = a.dataset.lid, d = ui.draft;
    d.linkIds = a.checked ? [...d.linkIds, id] : d.linkIds.filter((i) => i !== id);
    draw(); return;
  }
  if (act === 'add-burl') {
    const url = safeUrl(val('b-url'));
    if (!url) return toast('Geçerli bir bağlantı yapıştır');
    const id = uid();
    ui.draft.linkIds.push(id);
    await update((s) => { s.links[id] = { id, title: hostOf(url), url, note: '' }; });
    return;
  }
  if (act === 'clear-draft') { ui.draft = { id: null, name: '', color: 'purple', linkIds: [] }; draw(); return; }
  if (act === 'edit-launcher') {
    const b = state.launchers.find((x) => x.id === a.dataset.bid);
    ui.draft = { id: b.id, name: b.name, color: b.color, linkIds: [...b.linkIds] };
    draw(); panel.querySelector('.p-body').scrollTop = 0; return;
  }
  if (act === 'save-launcher') {
    const d = ui.draft;
    if (!d.name.trim()) return toast('Butona bir ad ver');
    if (!d.linkIds.length) return toast('En az bir bağlantı seç');
    await update((s) => {
      const data = { id: d.id || uid(), name: d.name.trim(), color: d.color, linkIds: d.linkIds };
      const i = s.launchers.findIndex((b) => b.id === data.id);
      if (i >= 0) s.launchers[i] = data; else s.launchers.push(data);
    });
    ui.draft = { id: null, name: '', color: 'purple', linkIds: [] };
    toast('Buton kaydedildi');
    return;
  }

  if (act === 'show-ical') { ui.showIcal = !ui.showIcal; draw(); return; }
  if (act === 'save-ical') {
    const raw = val('p-ical');
    const url = raw ? safeUrl(raw) : '';
    if (raw && !url) return toast('Geçerli bir adres yapıştır');
    await update((s) => { s.settings.ical = url; });
    toast(url ? 'Takvim kaydedildi, yükleniyor…' : 'Takvim adresi silindi');
    return;
  }
  if (act === 'cal-refresh') { window.dispatchEvent(new Event('calendar-refresh')); toast('Takvim yenileniyor…'); return; }

  if (act === 'add-app') {
    const url = safeUrl(val('p-aurl')), name = val('p-aname') || (url && hostOf(url));
    if (!url) return toast('Geçerli bir adres yaz');
    await update((s) => { s.apps.push({ id: uid(), name, url, kind: null }); });
    return;
  }
  if (act === 'del-app') { const id = a.dataset.aid; await update((s) => { s.apps = s.apps.filter((x) => x.id !== id); }); return; }

  if (act === 'scene-pick') { document.getElementById('sceneFile')?.click(); return; }
  if (act === 'scene-reset') { await clearScene(); window.dispatchEvent(new Event('scene-changed')); toast('Varsayılan görsele dönüldü'); return; }
  if (act === 'shortcuts') { chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }); return; }
  if (act === 'export') {
    const data = JSON.parse(JSON.stringify(state));
    data.settings.ical = '';
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `yeni-sekme-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    return;
  }
});

panel.addEventListener('input', (e) => {
  const k = e.target.dataset.draft;
  if (k) ui.draft[k] = e.target.value;
});

panel.addEventListener('change', async (e) => {
  const t = e.target, act = t.dataset.act;
  if (act === 'group-note') { const id = t.dataset.gid, v = t.value; await update((s) => { s.groups.find((g) => g.id === id).note = v; }); }
  if (act === 'link-note') { const id = t.dataset.lid, v = t.value; await update((s) => { if (s.links[id]) s.links[id].note = v; }); }
  if (act === 'link-title') {
    const id = t.dataset.lid, v = t.value.trim();
    if (!v) { t.value = state.links[id]?.title || ''; return; }
    await update((s) => { if (s.links[id]) { s.links[id].title = v; s.links[id].auto = false; } });
    toast('Başlık kaydedildi');
  }
  if (act === 'acct') { const v = Number(t.value); await update((s) => { s.settings.gmailAccount = v; }); }
  if (act === 'import' && t.files && t.files[0]) {
    try {
      const imported = importState(JSON.parse(await t.files[0].text()));
      imported.settings.ical = state.settings.ical;
      await save(imported);
      toast('Ayarlar içe aktarıldı');
    } catch { toast('Dosya okunamadı'); }
  }
});

// Gruplar listesinde sürükle-bırak: hem sırayı değiştirir hem de grubu ana ekrana ekleyebilir.
let dragGid = null;
let dropTarget = null; // { gid, after }
const clearDropMarks = () => panel.querySelectorAll('.drop-before, .drop-after').forEach((el) => el.classList.remove('drop-before', 'drop-after'));

panel.addEventListener('dragstart', (e) => {
  const item = e.target.closest('[data-gid].item');
  if (!item) return;
  dragGid = item.dataset.gid;
  dropTarget = null;
  e.dataTransfer.setData('text/x-group-id', item.dataset.gid);
  e.dataTransfer.effectAllowed = 'move';
  item.classList.add('dragging');
  document.body.classList.add('dragging');
});
panel.addEventListener('dragover', (e) => {
  const over = e.target.closest('.item[data-gid]');
  if (!dragGid || !over || over.dataset.gid === dragGid) { clearDropMarks(); dropTarget = null; return; }
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const r = over.getBoundingClientRect();
  const after = e.clientY > r.top + r.height / 2;
  if (!dropTarget || dropTarget.gid !== over.dataset.gid || dropTarget.after !== after) {
    clearDropMarks();
    over.classList.add(after ? 'drop-after' : 'drop-before');
    dropTarget = { gid: over.dataset.gid, after };
  }
});
panel.addEventListener('drop', async (e) => {
  if (!dragGid || !dropTarget) return;
  e.preventDefault();
  const moving = dragGid, target = dropTarget;
  clearDropMarks();
  dropTarget = null;
  await update((s) => {
    const from = s.groups.findIndex((g) => g.id === moving);
    if (from < 0) return;
    const [g] = s.groups.splice(from, 1);
    let to = s.groups.findIndex((x) => x.id === target.gid);
    if (to < 0) { s.groups.splice(from, 0, g); return; }
    if (target.after) to++;
    s.groups.splice(to, 0, g);
  });
});
panel.addEventListener('dragend', (e) => {
  e.target.closest('.item')?.classList.remove('dragging');
  document.body.classList.remove('dragging');
  clearDropMarks();
  dragGid = null;
  dropTarget = null;
});
