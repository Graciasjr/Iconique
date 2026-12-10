/// <reference types="vite/client" />

declare const __ICONIQUE_VERSION__: string

interface ImportMetaEnv {
  /** The shared PocketBase (Octogone's instance). */
  readonly VITE_POCKETBASE_URL?: string
}
