export type CaseImageRef = { id: string; name: string; type: string; size: number };

type StoredCaseImage = CaseImageRef & { caseId: string; blob: Blob; createdAt: string };
const DB_NAME = 'cock-smart-case-images';
const STORE_NAME = 'images';
const DB_VERSION = 1;

function openImageDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('هذا المتصفح لا يدعم التخزين المحلي للصور.'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('caseId', 'caseId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('تعذر فتح قاعدة صور الحالات.'));
    request.onblocked = () => reject(new Error('قاعدة صور الحالات مشغولة في نافذة أخرى.'));
  });
}

export async function saveCaseImages(caseId: string, files: File[]): Promise<CaseImageRef[]> {
  if (!files.length) return [];
  const db = await openImageDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const refs = files.map((file) => {
        const ref = { id: crypto.randomUUID(), name: file.name, type: file.type, size: file.size };
        const record: StoredCaseImage = { ...ref, caseId, blob: file, createdAt: new Date().toISOString() };
        tx.objectStore(STORE_NAME).put(record);
        return ref;
      });
      tx.oncomplete = () => resolve(refs);
      tx.onerror = () => reject(tx.error || new Error('تعذر حفظ ملفات الصور.'));
      tx.onabort = () => reject(tx.error || new Error('أُلغيت عملية حفظ الصور.'));
    });
  } finally { db.close(); }
}

export async function getCaseImage(id: string): Promise<Blob | null> {
  const db = await openImageDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve((request.result as StoredCaseImage | undefined)?.blob || null);
      request.onerror = () => reject(request.error || new Error('تعذر قراءة صورة الحالة.'));
    });
  } finally { db.close(); }
}

export async function deleteCaseImages(caseId: string): Promise<void> {
  const db = await openImageDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.index('caseId').getAllKeys(IDBKeyRange.only(caseId));
      request.onsuccess = () => request.result.forEach((key) => store.delete(key));
      request.onerror = () => tx.abort();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('تعذر حذف صور الحالة.'));
      tx.onabort = () => reject(tx.error || new Error('أُلغيت عملية حذف الصور.'));
    });
  } finally { db.close(); }
}
