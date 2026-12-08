// Penyimpanan Media Chat Permanen Berkapasitas Besar (Mendukung File & Voice Note 2+ Jam di IndexedDB)
const DB_NAME = "ITHelpdesk_ChatMediaDB";
const STORE_NAME = "media_attachments";
const DB_VERSION = 2;

export interface StoredMedia {
  key: string;
  ticketId: string;
  fileName: string;
  fileType: string;
  blob?: Blob;
  dataUrl?: string;
  createdAt: string;
}

// Minta izin penyimpanan persisten ke browser agar file media lama tidak dihapus otomatis
async function ensurePersistentStorage(): Promise<void> {
  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.storage &&
      typeof navigator.storage.persist === "function"
    ) {
      const isPersisted = await navigator.storage.persisted();
      if (!isPersisted) {
        await navigator.storage.persist();
      }
    }
  } catch {
    // Abaikan jika browser membatasi API storage.persist
  }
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

function blobToDataUrlSafe(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    // Simpan DataURL untuk file <= 15 MB agar langsung siap pakai; file lebih besar disimpan sebagai Blob biner
    if (blob.size > 15 * 1024 * 1024) {
      resolve("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => resolve("");
    reader.readAsDataURL(blob);
  });
}

// Simpan file asli ke IndexedDB secara permanen
export async function saveMediaToPermanentDB(
  ticketId: string | number,
  file: File | Blob,
  overrideFileName?: string
): Promise<{ mediaKey: string; objectUrl: string; dataUrl: string }> {
  await ensurePersistentStorage();

  const safeName =
    overrideFileName ||
    (file instanceof File && file.name ? file.name : `attachment-${Date.now()}`);
  const safeType = file.type || "application/octet-stream";
  const mediaKey = `media_${ticketId}_${Date.now()}_${safeName}`;

  let cleanBlob: Blob;
  try {
    if (file.size > 12 * 1024 * 1024) {
      cleanBlob = file.slice(0, file.size, safeType);
    } else {
      const arrayBuffer = await file.arrayBuffer();
      cleanBlob = new Blob([arrayBuffer], { type: safeType });
    }
  } catch {
    cleanBlob = file;
  }

  const objectUrl = URL.createObjectURL(cleanBlob);
  const dataUrl = await blobToDataUrlSafe(cleanBlob);

  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put({
        key: mediaKey,
        ticketId: String(ticketId),
        fileName: safeName,
        fileType: safeType,
        blob: cleanBlob,
        dataUrl: dataUrl || undefined,
        createdAt: new Date().toISOString(),
      } as StoredMedia);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch (err) {
    console.warn("Gagal menyimpan media ke IndexedDB:", err);
  }

  return { mediaKey, objectUrl: dataUrl || objectUrl, dataUrl };
}

// Ambil kembali file dari IndexedDB berdasarkan mediaKey atau nama file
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

      const resolveRecord = (item?: StoredMedia) => {
        if (!item) return null;
        if (item.dataUrl && item.dataUrl.startsWith("data:")) {
          return {
            objectUrl: item.dataUrl,
            fileType: item.fileType,
            fileName: item.fileName,
          };
        }
        if (item.blob && item.blob.size > 0) {
          return {
            objectUrl: URL.createObjectURL(item.blob),
            fileType: item.fileType,
            fileName: item.fileName,
          };
        }
        return null;
      };

      const searchByTicketAndName = () => {
        if (!fileName) {
          db.close();
          resolve(null);
          return;
        }
        const req = store.getAll();
        req.onsuccess = () => {
          const all = (req.result as StoredMedia[]) || [];
          const targetName = fileName.trim().toLowerCase();

          // 1. Cocokkan ticketId + fileName persis
          let found = [...all].reverse().find(
            (item) =>
              (!ticketId || String(item.ticketId) === String(ticketId)) &&
              item.fileName.trim().toLowerCase() === targetName
          );

          // 2. Cocokkan fileName persis di seluruh tiket
          if (!found) {
            found = [...all]
              .reverse()
              .find((item) => item.fileName.trim().toLowerCase() === targetName);
          }

          // 3. Cocokkan akhiran nama file (jika tersimpan dengan prefix timestamp)
          if (!found) {
            found = [...all]
              .reverse()
              .find((item) =>
                item.fileName.trim().toLowerCase().endsWith(targetName)
              );
          }

          db.close();
          resolve(resolveRecord(found));
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      };

      if (mediaKey) {
        const req = store.get(mediaKey);
        req.onsuccess = () => {
          const resolved = resolveRecord(req.result as StoredMedia | undefined);
          if (resolved) {
            db.close();
            resolve(resolved);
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