/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Google Tag Manager's queue, created in consent.ts.
interface Window {
  dataLayer?: unknown[];
}
