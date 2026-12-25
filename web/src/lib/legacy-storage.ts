import { LEGACY_STORAGE_NAME } from "@/constant/storage";

// Reads one value that 0.6.1 or earlier saved in the browser, such as images from an imported infinite-canvas package.
// Uses IndexedDB directly: localforage would create the database or a missing store, and this one must stay untouched.
export async function readLegacyItem<T>(storeName: string, key: string): Promise<T | null> {
    try {
        const databases = await indexedDB.databases();
        if (!databases.some((item) => item.name === LEGACY_STORAGE_NAME)) return null;
        const db = await request(indexedDB.open(LEGACY_STORAGE_NAME));
        try {
            if (!db.objectStoreNames.contains(storeName)) return null;
            return (await request<T | undefined>(db.transaction(storeName, "readonly").objectStore(storeName).get(key))) ?? null;
        } finally {
            db.close();
        }
    } catch {
        return null;
    }
}

function request<T>(source: IDBRequest<T>) {
    return new Promise<T>((resolve, reject) => {
        source.onsuccess = () => resolve(source.result);
        source.onerror = () => reject(source.error);
    });
}
