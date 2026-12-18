/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the MetroForge User Management API (Umama backend). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
