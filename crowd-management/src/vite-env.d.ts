/// <reference types="vite/client" />

// Tells TypeScript which VITE_ variables exist, so `import.meta.env.VITE_API_URL`
// is typed (and a typo like VITE_API_ULR becomes a compile error).
interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_SOCKET_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
