/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 后端接口基地址，见 .env.local（默认 http://localhost:8081） */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
