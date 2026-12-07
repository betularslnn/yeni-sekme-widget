// Tüm veriler chrome.storage.local içinde tek bir "state" nesnesinde tutulur.
export const SCHEMA = 1;

export const uid = () => Math.random().toString(36).slice(2, 10);

const L = (id, title, url) => [id, { id, title, url, note: '' }];

export const DEFAULT = {
  v: SCHEMA,
  links: Object.fromEntries([
    L('d-wiki', 'Wikipedia', 'https://tr.wikipedia.org/'),
    L('d-yt', 'YouTube', 'https://www.youtube.com/'),
    L('d-gh', 'GitHub', 'https://github.com/'),
    L('d-tr', 'Google Çeviri', 'https://translate.google.com/')
  ]),
  groups: [
    { id: 'inbox', name: 'Kaydedilenler', linkIds: [], visible: false, note: '' },
    { id: 'g1', name: 'Başlangıç', linkIds: ['d-wiki', 'd-yt', 'd-gh', 'd-tr'], visible: true, note: 'Örnek grup: Düzenle panelinden bağlantı ekleyip çıkarabilir ya da grubu silebilirsin.' }
  ],
  launchers: [
    { id: 'b1', name: 'Örnek buton', color: 'blue', linkIds: ['d-wiki', 'd-yt'] }
  ],
  apps: [
    { id: 'a1', name: 'Gmail', url: 'https://mail.google.com/', kind: 'gmail' },
    { id: 'a2', name: 'Takvim', url: 'https://calendar.google.com/', kind: 'calendar' },
    { id: 'a3', name: 'Drive', url: 'https://drive.google.com/', kind: null },
    { id: 'a4', name: 'YouTube', url: 'https://www.youtube.com/', kind: null },
    { id: 'a5', name: 'Haritalar', url: 'https://maps.google.com/', kind: null },
    { id: 'a6', name: 'Meet', url: 'https://meet.google.com/', kind: null }
  ],
  settings: {
    ical: '', calOpen: true, showCalendar: true, showMonth: true, dimPast: true, calRange: 'Bugün', remind: true,
    notifyGmail: true, notifyCalendar: true, gmailAccount: 0, badgeType: 'Sayı göster', titleBadge: false, refreshMin: 5,
    aiButton: true, newTabResults: false, showScene: true, scenePaused: false, groupTabs: true, closeOld: false
  }
};

const clone = (o) => JSON.parse(JSON.stringify(o));

// Eski sürümden kalan ayarları yeni şemaya taşır; eksik alanları varsayılanla doldurur.
function migrate(s) {
  const out = Object.assign(clone(DEFAULT), s);
  out.settings = Object.assign(clone(DEFAULT.settings), s.settings || {});
  if (!out.groups.some((g) => g.id === 'inbox')) out.groups.unshift(clone(DEFAULT.groups[0]));
  out.v = SCHEMA;
  return out;
}

export async function load() {
  const { state } = await chrome.storage.local.get('state');
  if (!state) { await save(clone(DEFAULT)); return clone(DEFAULT); }
  return migrate(state);
}

export async function save(state) {
  await chrome.storage.local.set({ state });
}

// Bir değişiklik fonksiyonu alır, güncel durumu okuyup kaydeder.
export async function update(fn) {
  const s = await load();
  fn(s);
  await save(s);
  return s;
}

export function onChange(cb) {
  chrome.storage.onChanged.addListener((c, area) => {
    if (area === 'local' && c.state && c.state.newValue) cb(migrate(c.state.newValue));
  });
}

export function importState(obj) {
  if (!obj || typeof obj !== 'object' || !obj.links || !obj.groups) throw new Error('Geçersiz dosya');
  return migrate(obj);
}

export function favicon(url, size = 32) {
  const u = new URL(chrome.runtime.getURL('/_favicon/'));
  u.searchParams.set('pageUrl', url);
  u.searchParams.set('size', String(size));
  return u.toString();
}

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Sadece http/https bağlantılarına izin verir.
export function safeUrl(raw) {
  let s = String(raw || '').trim();
  if (!s) return null;
  if (!/^[a-z]+:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch { return null; }
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

export const TAB_COLORS = [
  ['grey', 'Gri', '#BDC1C6'], ['blue', 'Mavi', '#8AB4F8'], ['red', 'Kırmızı', '#F28B82'],
  ['yellow', 'Sarı', '#FDD663'], ['green', 'Yeşil', '#81C995'], ['pink', 'Pembe', '#FF8BCB'],
  ['purple', 'Mor', '#C58AF9'], ['cyan', 'Camgöbeği', '#78D9EC'], ['orange', 'Turuncu', '#FCAD70']
];
