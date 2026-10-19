# Metrausch Festival — Backend

API server for the Metrausch Festival website. Express 5 on Node.js with
TypeScript, Prisma 7 against PostgreSQL, Zod validation and structured logging.

## Stack

| Tool               | Version | Notes                                          |
| ------------------ | ------- | ---------------------------------------------- |
| Express            | 5       | `req.query` is a read-only getter in v5        |
| TypeScript         | 5.9     | `strict` + `noUncheckedIndexedAccess`          |
| Prisma             | 7.10    | `prisma-client` generator, `pg` driver adapter |
| PostgreSQL         | 16      | Runs via Docker Compose                        |
| Zod                | 4       | Request validation                             |
| pino               | 10      | Structured JSON logs                           |
| helmet             | 8       | Security headers                               |
| express-rate-limit | 8       | Per-IP rate limiting                           |
| ESLint / Prettier  | 10 / 3  | Same setup as the frontend repo                |

> TypeScript is pinned to `~5.9.3`: `typescript-eslint` does not yet support
> TypeScript 7, so type-aware linting would break.

## Getting started

The database runs in Docker; the API runs on your host for fast reloads.

```bash
# 1. Start Postgres (from the repo root)
docker compose up -d postgres

# 2. Install dependencies
npm install

# 3. Configure the environment
cp .env.example .env

# 4. Apply migrations and seed demo data
npm run db:deploy
npm run db:seed

# 5. Start the dev server
npm run dev
```

The API listens on <http://localhost:3000>.

## Scripts

| Script               | Description                                       |
| -------------------- | ------------------------------------------------- |
| `npm run dev`        | Dev server with hot reload (`tsx watch`)          |
| `npm run build`      | Generate the Prisma client and compile to `dist/` |
| `npm run start`      | Run the compiled server                           |
| `npm run typecheck`  | Typecheck without emitting                        |
| `npm run lint`       | Run ESLint                                        |
| `npm run lint:fix`   | Run ESLint with `--fix`                           |
| `npm run format`     | Format with Prettier                              |
| `npm run db:migrate` | Create and apply a migration (dev)                |
| `npm run db:deploy`  | Apply pending migrations                          |
| `npm run db:seed`    | Seed demo data                                    |
| `npm run db:studio`  | Open Prisma Studio                                |

## API

All responses are JSON. Successful responses use `{ "data": ... }` with an
optional `{ "meta": ... }` for pagination; errors use
`{ "error": { "code", "message", "details?" } }`.

| Method | Path                | Description                                         |
| ------ | ------------------- | --------------------------------------------------- |
| `GET`  | `/`                 | API banner                                          |
| `GET`  | `/api/health`       | Liveness + database check (`200` / `503`)           |
| `GET`  | `/api/bands`        | Lineup. Query: `genre`, `search`, `limit`, `offset` |
| `GET`  | `/api/bands/genres` | Genre list with band counts                         |
| `GET`  | `/api/bands/:id`    | Single band with its timetable slots                |
| `GET`  | `/api/timetable`    | Schedule. Query: `location`, `from`, `to`, paging   |
| `GET`  | `/api/activities`   | Activities. Query: `category`, `search`             |
| `GET`  | `/api/locations`    | The stages, with descriptions and slot counts       |
| `GET`  | `/api/merch`        | Active merch items                                  |

Example:

```bash
curl 'http://localhost:3000/api/timetable?location=MAIN_STAGE&from=2026-07-23'
```

## Data model

The schema in `prisma/schema.prisma` is the source of truth.

| Model            | Purpose                                             |
| ---------------- | --------------------------------------------------- |
| `Band`           | Artists on the lineup, with social/music links      |
| `Activity`       | Non-music programme: yoga, food market, workshops   |
| `TimetableSlot`  | A band or activity scheduled at a location and time |
| `User`           | Account with `USER` / `MODERATOR` / `ADMIN` roles   |
| `Order`          | A purchase, holding a total and its tickets/merch   |
| `Ticket`         | Ticket with a QR hash and check-in state            |
| `MerchItem`      | Merch catalogue with sizes and price in cents       |
| `OrderMerchItem` | Merch line item with pickup status                  |
| `UserFavorite`   | Favourite timetable slots (composite primary key)   |

Enums: `LocationType`, `TicketType`, `Role`, `MerchPickupStatus`.

## Project structure

```
prisma/
├── migrations/     # SQL migrations (checked in)
├── schema.prisma   # data model
└── seed.ts         # demo data
src/
├── config/
│   ├── env.ts      # Zod-validated environment variables
│   └── logger.ts   # pino instance
├── db/
│   └── prisma.ts   # Prisma client + pg driver adapter
├── lib/
│   └── app-error.ts
├── middleware/
│   ├── error-handler.ts
│   └── validate.ts  # Zod request validation
├── modules/        # one folder per resource
│   ├── activities/
│   ├── bands/
│   ├── health/
│   ├── locations/
│   ├── merch/
│   └── timetable/
├── app.ts          # Express app factory
└── index.ts        # process entry point
```

## Adding a resource

Each module under `src/modules/` holds a `*.schema.ts` (Zod), `*.service.ts`
(database access) and `*.routes.ts` (HTTP). Register the router in
`src/app.ts`:

```ts
import { bandsRouter } from './modules/bands/bands.routes.ts'

app.use('/api/bands', bandsRouter)
```

### Validation

Express 5 makes `req.query` a read-only getter, so validated values are
exposed on `req.validated` instead of being written back onto the request:

```ts
router.get('/', validate({ query: listBandsQuerySchema }), (req, res) => {
  const { query } = getValidated<{ query: ListBandsQuery }>(req)
  // query is fully typed and parsed
})
```

## Environment variables

See `.env.example`. `DATABASE_URL` is required; everything else has a default.
`CORS_ORIGINS` is a comma-separated allowlist — add the frontend dev server
(`http://localhost:5173`) and any deployed frontend origin.

## Docker

From the repo root:

```bash
docker compose up -d          # postgres + api + pgadmin
docker compose up -d postgres # database only
```

- API: <http://localhost:3000>
- pgAdmin: <http://localhost:5050> (`admin@metrausch.de` / `adminpassword`)

The API image is built from `backend/Dockerfile` (multi-stage, non-root user,
health check). Migrations are **not** run automatically in the container — run
`npm run db:deploy` locally or add it as a release step.

## Notes

- Order, ticket, check-in and favourites routes are not implemented yet — they
  need authentication and payment decisions first. The models are already in
  place.
- `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma`
  is a handy way to check the live database against the schema.
