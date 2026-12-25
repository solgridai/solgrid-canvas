// The original infinite-canvas also defaults to port 17371, so on the same address both apps share one browser storage.
// Everything this app writes uses its own name.
export const STORAGE_NAME = "solgrid-canvas";

// The name used up to 0.6.1, which is also the original app's name. Read only: never write to it or delete from it,
// because the data may belong to the original app. See readLegacyItem().
export const LEGACY_STORAGE_NAME = "infinite-canvas";
