let database;

function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('StudyNote', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('attempts', { autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(error => {
    database = undefined;
    throw error;
  });
  return database;
}

export async function saveAttempt(attempt) {
  const db = await openDatabase();
  const transaction = db.transaction('attempts', 'readwrite');
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.objectStore('attempts').add(attempt);
  });
}

export async function readAttempts() {
  const db = await openDatabase();
  const request = db.transaction('attempts').objectStore('attempts').getAll();
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result.reverse());
    request.onerror = () => reject(request.error);
  });
}
