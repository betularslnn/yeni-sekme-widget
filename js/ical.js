// Basit iCal (.ics) okuyucu: tek seferlik etkinlikler ve günlük/haftalık tekrarlar.
// TZID'li saatler bilgisayarın yerel saati kabul edilir.

function parseDate(value, params) {
  const v = value.trim();
  const allDay = /VALUE=DATE(;|$)/.test(params) || /^\d{8}$/.test(v);
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
  if (!m) return null;
  const [, y, mo, d, h = '0', mi = '0', s = '0', z] = m;
  const date = z
    ? new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s))
    : new Date(+y, +mo - 1, +d, +h, +mi, +s);
  return { date, allDay };
}

function unescapeText(t) {
  return t.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}

export function parseICS(text) {
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const events = [];
  let cur = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT') {
      if (cur && cur.start && cur.status !== 'CANCELLED') {
        if (!cur.end) cur.end = new Date(cur.start.getTime() + (cur.allDay ? 864e5 : 36e5));
        events.push(cur);
      }
      cur = null; continue;
    }
    if (!cur) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const left = line.slice(0, i), value = line.slice(i + 1);
    const [name, ...p] = left.split(';');
    const params = p.join(';');
    if (name === 'DTSTART') { const r = parseDate(value, params); if (r) { cur.start = r.date; cur.allDay = r.allDay; } }
    else if (name === 'DTEND') { const r = parseDate(value, params); if (r) cur.end = r.date; }
    else if (name === 'SUMMARY') cur.title = unescapeText(value);
    else if (name === 'UID') cur.uid = value;
    else if (name === 'STATUS') cur.status = value.trim();
    else if (name === 'RECURRENCE-ID') { const r = parseDate(value, params); if (r) cur.recurId = r.date.getTime(); }
    else if (name === 'EXDATE') {
      cur.exdates = cur.exdates || new Set();
      value.split(',').forEach((x) => { const r = parseDate(x, params); if (r) cur.exdates.add(r.date.getTime()); });
    }
    else if (name === 'RRULE') {
      cur.rrule = Object.fromEntries(value.split(';').map((kv) => kv.split('=')));
    }
  }
  return events;
}

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function occurrences(ev, from, to) {
  const len = ev.end - ev.start;
  if (!ev.rrule) return ev.end > from && ev.start < to ? [ev.start] : [];
  const r = ev.rrule;
  const freq = r.FREQ;
  if (freq !== 'DAILY' && freq !== 'WEEKLY') return ev.end > from && ev.start < to ? [ev.start] : [];
  const interval = Math.max(1, parseInt(r.INTERVAL || '1', 10));
  const until = r.UNTIL ? parseDate(r.UNTIL, '').date : null;
  const count = r.COUNT ? parseInt(r.COUNT, 10) : Infinity;
  const byDay = freq === 'WEEKLY' && r.BYDAY ? r.BYDAY.split(',').map((d) => DAYS.indexOf(d.slice(-2))) : [ev.start.getDay()];
  const out = [];
  let n = 0;
  const day = new Date(ev.start);
  for (let guard = 0; guard < 3000; guard++) {
    if (day >= to || (until && day > until) || n >= count) break;
    const weeks = Math.floor((startOfWeek(day) - startOfWeek(ev.start)) / (7 * 864e5) + 0.5);
    const match = freq === 'DAILY'
      ? Math.round((stripTime(day) - stripTime(ev.start)) / 864e5) % interval === 0
      : byDay.includes(day.getDay()) && weeks % interval === 0;
    if (match && day >= ev.start) {
      n++;
      const t = new Date(day);
      if (!(ev.exdates && ev.exdates.has(t.getTime())) && t.getTime() + len > from) out.push(t);
    }
    day.setDate(day.getDate() + 1);
  }
  return out;
}

const stripTime = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const startOfWeek = (d) => { const x = new Date(stripTime(d)); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };

// from–to aralığındaki tüm etkinlikleri (tekrarlar açılmış halde) başlangıç saatine göre sıralı döndürür.
export function eventsBetween(events, from, to) {
  const moved = new Set(events.filter((e) => e.recurId).map((e) => e.uid + '|' + e.recurId));
  const list = [];
  for (const ev of events) {
    for (const start of occurrences(ev, from, to)) {
      if (!ev.recurId && moved.has(ev.uid + '|' + start.getTime())) continue;
      list.push({ title: ev.title || '(Başlıksız)', start, end: new Date(start.getTime() + (ev.end - ev.start)), allDay: !!ev.allDay });
    }
  }
  return list.sort((a, b) => a.start - b.start);
}
