// Kullanıcının seçtiği hareketli görseli (GIF, resim ya da video) tarayıcının
// IndexedDB deposunda saklar. Büyük dosyalar için chrome.storage yerine IndexedDB kullanılır.
const DB = 'yeni-sekme-widget';
const STORE = 'media';
const KEY = 'scene';

export const SCENE_TYPES = ['image/gif', 'image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm'];
export const SCENE_MAX_BYTES = 25 * 1024 * 1024;

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req && req.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

export const getScene = () => run('readonly', (s) => s.get(KEY)).catch(() => null);
export const setScene = (file) => run('readwrite', (s) => s.put({ blob: file, name: file.name, type: file.type, at: Date.now() }, KEY));
export const clearScene = () => run('readwrite', (s) => s.delete(KEY));

// Diğer açık yeni sekmelere değişikliği haber verir.
const channel = new BroadcastChannel('scene');
export const announceScene = () => channel.postMessage('changed');
export const onSceneChange = (cb) => channel.addEventListener('message', cb);
