// "server-only" has no real exports; Next.js aliases it internally during
// its own build/bundling. Vitest runs on plain Vite and doesn't know about
// that alias, so tests that import code depending on it (e.g. src/lib/auth.ts)
// need this stub instead. See vitest.config.mts's resolve.alias.
export {};
