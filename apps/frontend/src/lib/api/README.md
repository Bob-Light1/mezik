# API client

Single point of contact with the `@mezik/backend` REST API. Components never call
`fetch` directly — they go through the typed functions exported from this folder.

## Two layers

1. **Hand-written typed client** (`client.ts` + `*.api.ts`) — the layer the app
   imports. Request bodies and query params are typed by the shared Zod inputs
   from `@mezik/validation`; responses are typed by the shared entities in
   `@mezik/types`. This guarantees the frontend and backend agree on every
   contract at compile time, with zero codegen required to build the app.

2. **Generated OpenAPI types** (`schema.gen.ts`, git-ignored) — produced from the
   backend's live Swagger document. Useful as a cross-check that the hand-written
   types still match the running API, and as a source for any endpoint not yet
   covered by a `*.api.ts` module.

## Regenerating from Swagger

The backend exposes its OpenAPI JSON at `/api/docs-json` in non-production mode.
Start the backend, then from `apps/frontend`:

```bash
npm run gen:api
```

This runs `openapi-typescript http://localhost:3000/api/docs-json` and writes
`src/lib/api/schema.gen.ts`. The file is derivable and therefore git-ignored;
regenerate it whenever the backend contract changes.
