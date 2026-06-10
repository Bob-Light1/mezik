# Backend Testing

Two layers, mirroring §10.1 of the design document.

## Unit tests (`*.spec.ts`, co-located in `src/`)

Pure, fast, no infrastructure. Services are tested in isolation with **deep mocks**
of `PrismaService` / `RedisService` (via `jest-mock-extended`). Helpers live in
[`src/test/`](../src/test).

```bash
npm test            # run once
npm run test:watch  # watch mode
npm run test:cov    # with coverage (gate: 80% lines)
```

Mocking pattern:

```ts
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

let prisma: MockPrisma;
beforeEach(() => {
  prisma = createPrismaMock();
  service = new MyService(prisma);
});
prisma.user.findUnique.mockResolvedValue(user as never);
```

External libraries with side effects (`bcrypt`, `speakeasy`, `qrcode`) are mocked
with `jest.mock(...)` — see [`auth.service.spec.ts`](../src/modules/auth/auth.service.spec.ts).

## E2E / integration tests (`test/*.e2e-spec.ts`)

Boot the real Nest app and hit it over HTTP with Supertest. These need a live
PostgreSQL **and** Redis. Use the disposable containers:

```bash
docker compose -f docker-compose.test.yml up -d   # Postgres :5433, Redis :6380
npx prisma migrate deploy                          # apply schema to the test DB
npm run test:e2e
docker compose -f docker-compose.test.yml down
```

[`test/setup-e2e.ts`](./setup-e2e.ts) injects throwaway env vars (incl. a freshly
generated RS256 keypair) so config validation passes — no real `.env` or secrets
required. Outbound services (Stripe/Resend/DeepL/OpenAI/R2/Google) are never
contacted in these flows; only their keys need to be present.

## Coverage

The unit-coverage gate (`test:cov`) is scoped to the **business logic** layer —
`*.service.ts` plus `common/{guards,interceptors,pipes}` — and excludes the
infrastructure `PrismaService`/`RedisService`. HTTP glue (controllers,
gateways, processors, passport strategies) is intentionally left to the e2e
layer, not the unit gate.

Current status: **all services covered, ~90% lines, the 80% gate is green.**
The main remaining gap inside the scope is `audit.interceptor.ts` (DB-writing
audit logger) — an easy follow-up.
