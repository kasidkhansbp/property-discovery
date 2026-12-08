/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Defined by the inline script in index.html (Google tag / Tag Manager).
interface Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}
