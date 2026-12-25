export function transfer(body: string | FormData, progress: (percent: number) => void, url = "/api/publish-fb-page", token?: string) {
  return new Promise<Response>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    if (url==='/api/publish-fb-page' && token) xhr.setRequestHeader('Authorization','Bearer '+token);
    if(typeof body==='string') xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.upload.onprogress = e => {
      if (e.lengthComputable) progress(Math.floor(100 * e.loaded / e.total));
    };
    xhr.upload.onload = () => progress(100);
    xhr.onload = () => resolve(new Response(xhr.responseText, { status: xhr.status }));
    xhr.onerror = xhr.onabort = () => reject(new Error('Upload interrupted'));
    xhr.send(body);
  });
}

let storage: Promise<IDBDatabase> | undefined;
export async function draft<T>(id: string, value?: T | null) {
  storage ??= new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('tubeflow-drafts', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('posts');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  const db = await storage;
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction('posts', value === undefined ? 'readonly' : 'readwrite');
    const store = tx.objectStore('posts');
    const request = value === undefined ? store.get(id) : value === null ? store.delete(id) : store.put(value, id);
    tx.oncomplete = () => resolve(value === undefined ? request.result : undefined);
    tx.onabort = () => reject(tx.error);
  });
}
