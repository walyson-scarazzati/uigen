# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Code style

- Use comments sparingly. Only comment complex code.

## Database

- The database schema is defined in `prisma/schema.prisma`. Reference it anytime you need to understand the structure of data stored in the database.

## Commands

```bash
npm run setup       # install deps + prisma generate + migrate dev (first-time setup)
npm run dev          # start dev server (Next.js + Turbopack) on :3000
npm run dev:daemon    # start dev server in background, logs to logs.txt (prefer this for Claude Code so the process doesn't block)
npm run build         # production build
npm run lint          # next lint
npm test              # run vitest test suite once
npm run db:reset       # reset the SQLite dev database (prisma migrate reset --force)
```

Run a single test file: `npx vitest run src/lib/__tests__/file-system.test.ts`
Run tests matching a name: `npx vitest run -t "renames a file"`

There is no separate typecheck script; TypeScript errors surface during `npm run build`.

## Architecture

UIGen is a Next.js (App Router) app that lets a user chat with an LLM to generate React components, rendered live in an in-browser preview — with no files ever written to disk.

### Virtual file system (core abstraction)

`src/lib/file-system.ts` (`VirtualFileSystem`) is an in-memory filesystem (paths → `FileNode`, directories as `Map`s) that the AI "edits" instead of touching the real disk. It also implements Anthropic's text-editor-tool semantics directly (`viewFile`, `createFileWithParents`, `replaceInFile`, `insertInFile`), plus `serialize`/`deserializeFromNodes` for persistence.

- On the client, `src/lib/contexts/file-system-context.tsx` wraps a `VirtualFileSystem` instance in React context so the editor, file tree, and preview all read/write the same in-memory tree and re-render via a `refreshTrigger` counter.
- On the server, each chat request in `src/app/api/chat/route.ts` reconstructs a *fresh* `VirtualFileSystem` from the `files` payload sent by the client (`deserializeFromNodes`), lets the AI tools mutate it, then re-serializes it back into the response/DB. The server is stateless between requests — the client is the source of truth for file contents between turns.

### AI chat + tools

- `src/app/api/chat/route.ts` is the only LLM endpoint. It prepends a system prompt (component-generation rules: everything must produce `/App.jsx` as default export, Tailwind for styling, `@/` import alias, no HTML files), then calls `streamText` with two tools:
  - `str_replace_editor` (`src/lib/tools/str-replace.ts`) — Anthropic's provider-defined text-editor tool (`anthropic.text_editor_20250124`), delegating straight to `VirtualFileSystem` view/create/str_replace/insert operations.
  - `file_manager` (`src/lib/tools/file-manager.ts`) — custom tool for rename/delete.
- `src/lib/provider.ts` picks the real Anthropic model (`claude-3-7-sonnet-latest`) when `ANTHROPIC_API_KEY` is set, otherwise falls back to `MockLanguageModel`, a hand-built `LanguageModelV1` that fakes a multi-step tool-calling conversation (create component → enhance it → create `App.jsx` → summary) so the app is fully usable without an API key. When editing provider/mock logic, keep the step-counting logic (`toolMessageCount`) in sync with `maxSteps` in the chat route.
- `onFinish` in the chat route persists `messages` + serialized file-system `data` to the `Project` row via Prisma, but only if `projectId` is provided and the user has a valid session — anonymous users' work lives only in the browser (see `anon-work-tracker.ts`, which snapshots in-progress anonymous work to `sessionStorage` so it can be recovered/claimed after sign-up).

### Live preview (no disk, no bundler)

`src/lib/transform/jsx-transformer.ts` compiles each virtual file with `@babel/standalone` (React automatic JSX runtime, optional TS preset) into a `Blob` URL, then builds a browser-native `importmap` (`createImportMap`) mapping every local path — with and without extension, with `@/` alias variants — plus third-party packages resolved against `esm.sh`, to those blob URLs. Unresolved local imports get an auto-generated placeholder module so the preview never hard-crashes on a missing file. `createPreviewHTML` wraps all this into a standalone HTML document (Tailwind via CDN script, a React `ErrorBoundary`, inline syntax-error panel) that is rendered inside an iframe by `src/components/preview/PreviewFrame.tsx`.

### Auth & persistence

- JWT-based sessions via `jose`, stored in an httpOnly `auth-token` cookie (`src/lib/auth.ts`: `createSession`/`getSession`/`verifySession`/`deleteSession`).
- `src/middleware.ts` only gates `/api/projects` and `/api/filesystem` paths — the chat route and pages are not gated here; auth-dependent behavior (e.g. saving a project) is checked ad hoc inside route handlers/server actions via `getSession()`.
- Prisma + SQLite (`prisma/schema.prisma`): `User` and `Project` (project stores `messages` and `data` as JSON strings — the serialized chat history and file-system snapshot). Generated client outputs to `src/generated/prisma` (non-default output path — import from there, not `@prisma/client`, when adding server code that needs the client directly).
- Server actions for project CRUD live in `src/actions/`.

### Client structure

`src/app/page.tsx` / `src/app/[projectId]/page.tsx` host the main three-pane UI (chat, code editor, preview) assembled in `src/app/main-content.tsx`. `src/lib/contexts/chat-context.tsx` wraps the Vercel AI SDK `useChat` hook and bridges its tool-call stream into `FileSystemContext.handleToolCall`, so file-system state updates as the AI streams tool calls, independent of the final HTTP response.

## Testing

Vitest with `jsdom` environment and `vite-tsconfig-paths` (`vitest.config.mts`), so `@/` imports work the same in tests as in app code. Tests live alongside their subject in `__tests__` folders (e.g. `src/lib/__tests__/file-system.test.ts`, `src/components/chat/__tests__/*.test.tsx`). React component tests use `@testing-library/react` + `@testing-library/user-event`.
