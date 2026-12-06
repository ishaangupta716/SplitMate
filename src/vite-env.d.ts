/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_DEV_PROXY_TARGET?: string;
  /** Use "legacy" when the backend enum is EQUAL/CUSTOM rather than EQUAL/EXACT/PERCENTAGE. */
  readonly VITE_SPLIT_TYPE_MODE?: 'modern' | 'legacy';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
