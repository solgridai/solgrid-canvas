/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __APP_RELEASES__: Record<import("@/i18n").AppLocale, import("@/lib/release").ReleaseInfo[]>;

// Vite's ImportMetaEnv is augmented here; keep the interface open for future VITE_ variables.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface ImportMetaEnv {}
