// Web: lưu ảnh/tệp trong IndexedDB (dung lượng lớn, bền qua lần tải lại trang) thay vì localStorage.
// Giá trị lưu trong dữ liệu app là "idb:<id>"; khi cần hiển thị thì đổi thành blob URL tạm.
const DB = 'student-planner-blobs';
const STORE = 'blobs';
const PREFIX = 'idb:';

const open = () => new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const run = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req.result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  });
};

export const isStored = (uri?: string) => !!uri && uri.startsWith(PREFIX);

export async function saveBlob(blob: Blob): Promise<string> {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  await run('readwrite', (s) => s.put(blob, id));
  return PREFIX + id;
}

export const deleteBlob = (uri: string) => run('readwrite', (s) => s.delete(uri.slice(PREFIX.length))).catch(() => {});

const urls = new Map<string, string>();
export async function resolveUri(uri: string): Promise<string> {
  if (!isStored(uri)) return uri;
  const hit = urls.get(uri);
  if (hit) return hit;
  const blob = await run<Blob | undefined>('readonly', (s) => s.get(uri.slice(PREFIX.length)));
  if (!blob) throw new Error('missing');
  const url = URL.createObjectURL(blob);
  urls.set(uri, url);
  return url;
}
