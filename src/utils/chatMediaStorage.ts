// Penyimpanan Media Chat Permanen Berkapasitas Besar (IndexedDB)
const DB_NAME = "ITHelpdesk_ChatMediaDB";
const STORE_NAME = "media_attachments";
const DB_VERSION = 1;

export interface StoredMedia {
  key: string;
  ticketId: string;
  fileName: string;
  fileType: string;
  blob: Blob;
  createdAt: string;
}

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Simpan file asli (Blob) ke IndexedDB dan kembalikan URL lokal siap pakai
export async function saveMediaToPermanentDB(
  ticketId: string | number,
  file: File
): Promise<{ mediaKey: string; objectUrl: string }> {
  const mediaKey = `media_${ticketId}_${Date.now()}_${file.name}`;
  const objectUrl = URL.createObjectURL(file);
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put({
        key: mediaKey,
        ticketId: String(ticketId),
        fileName: file.name,
        fileType: file.type || "application/octet-stream",
        blob: file,
        createdAt: new Date().toISOString(),
      } as StoredMedia);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error("Gagal menyimpan media ke IndexedDB:", err);
  }
  return { mediaKey, objectUrl };
}

// Ambil kembali file dari IndexedDB berdasarkan mediaKey atau kombinasi ticketId + fileName
export async function getMediaFromPermanentDB(
  mediaKey?: string,
  ticketId?: string | number,
  fileName?: string
): Promise<{ objectUrl: string; fileType: string; fileName: string } | null> {
  try {
    const db = await openMediaDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);

      const searchByTicketAndName = () => {
        if (!fileName) {
          resolve(null);
          return;
        }
        const req = store.getAll();
        req.onsuccess = () => {
          const all = (req.result as StoredMedia[]) || [];
          const targetName = fileName.trim().toLowerCase();

          // 1. Cari yang cocok ticketId DAN nama file
          let found = [...all].reverse().find(
            (item) =>
              (!ticketId || String(item.ticketId) === String(ticketId)) &&
              item.fileName.trim().toLowerCase() === targetName
          );

          // 2. Fallback: cari berdasarkan nama file saja jika ticketId berbeda format
          if (!found) {
            found = [...all]
              .reverse()
              .find((item) => item.fileName.trim().toLowerCase() === targetName);
          }

          if (found && found.blob) {
            resolve({
              objectUrl: URL.createObjectURL(found.blob),
              fileType: found.fileType,
              fileName: found.fileName,
            });
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      };

      if (mediaKey) {
        const req = store.get(mediaKey);
        req.onsuccess = () => {
          const item = req.result as StoredMedia | undefined;
          if (item && item.blob) {
            resolve({
              objectUrl: URL.createObjectURL(item.blob),
              fileType: item.fileType,
              fileName: item.fileName,
            });
          } else {
            searchByTicketAndName();
          }
        };
        req.onerror = () => searchByTicketAndName();
      } else {
        searchByTicketAndName();
      }
    });
  } catch {
    return null;
  }
}