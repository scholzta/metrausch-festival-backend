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

| Method  | Path                    | Description                                         |
| ------- | ----------------------- | --------------------------------------------------- |
| `GET`   | `/`                     | API banner                                          |
| `GET`   | `/api/health`           | Liveness + database check (`200` / `503`)           |
| `GET`   | `/api/bands`            | Lineup. Query: `genre`, `search`, `limit`, `offset` |
| `GET`   | `/api/bands/genres`     | Genre list with band counts                         |
| `GET`   | `/api/bands/:id`        | Single band with its timetable slots                |
| `GET`   | `/api/timetable`        | Schedule. Query: `location`, `from`, `to`, paging   |
| `GET`   | `/api/activities`       | Activities. Query: `category`, `search`             |
| `GET`   | `/api/locations`        | The stages, with descriptions and slot counts       |
| `GET`   | `/api/merch`            | The wares on sale                                   |
| `GET`   | `/api/tickets/kinds`    | The kinds of ticket on sale                         |
| `POST`  | `/api/tickets/checkout` | signed in                                           | Buy the tickets   |
| `GET`   | `/api/tickets/mine`     | signed in                                           | Your own tickets  |
| `PATCH` | `/api/tickets/:id`      | signed in                                           | Say who it is for |
| `POST`  | `/api/orders`           | signed in                                           | Place an order    |
| `GET`   | `/api/orders`           | signed in                                           | Your own orders   |

Example:

```bash
curl 'http://localhost:3000/api/timetable?location=MAIN_STAGE&from=2026-07-23'
```

### Authentication

| Method | Path                        | Who       | Description                        |
| ------ | --------------------------- | --------- | ---------------------------------- |
| `POST` | `/api/auth/register`        | anyone    | Create an account, returns a token |
| `POST` | `/api/auth/login`           | anyone    | Sign in, returns a token           |
| `POST` | `/api/auth/logout`          | signed in | End the session                    |
| `GET`  | `/api/auth/me`              | signed in | The current user                   |
| `GET`  | `/api/auth/providers`       | anyone    | Which sign-in methods are on       |
| `GET`  | `/api/auth/google`          | anyone    | Start a Google sign-in             |
| `GET`  | `/api/auth/google/callback` | anyone    | Google's return                    |

| Method  | Path                         | Who                 | Description                      |
| ------- | ---------------------------- | ------------------- | -------------------------------- |
| `GET`   | `/api/admin/users`           | admin               | Every account                    |
| `PATCH` | `/api/admin/users/:id/role`  | admin               | Change someone's role            |
| `GET`   | `/api/admin/stats`           | admin               | A few numbers                    |
| `GET`   | `/api/staff/check-in`        | moderator and admin | Gate and merch counters          |
| `GET`   | `/api/staff/arrivals`        | moderator and admin | The last people through the gate |
| `GET`   | `/api/staff/options`         | moderator and admin | Acts and activities to pick from |
| `GET`   | `/api/staff/bands`           | moderator and admin | Every act, with slot counts      |
| `POST`  | `/api/staff/bands`           | moderator and admin | Put a new act on the bill        |
| `PATCH` | `/api/staff/bands/:id`       | moderator and admin | Change an act                    |
| `GET`   | `/api/staff/activities`      | moderator and admin | Everything on the programme      |
| `POST`  | `/api/staff/activities`      | moderator and admin | Put a new activity on the bill   |
| `PATCH` | `/api/staff/activities/:id`  | moderator and admin | Change an activity               |
| `POST`  | `/api/staff/slots`           | moderator and admin | Schedule something               |
| `PATCH` | `/api/staff/slots/:id`       | moderator and admin | Move a slot                      |
| `GET`   | `/api/staff/merch`           | moderator and admin | Everything on the stall          |
| `POST`  | `/api/staff/merch`           | moderator and admin | Put a new ware on the stall      |
| `PATCH` | `/api/staff/merch/:id`       | moderator and admin | Change a ware, or take it down   |
| `GET`   | `/api/staff/ticket-orders`   | moderator and admin | Every order of tickets           |
| `GET`   | `/api/staff/merch-orders`    | moderator and admin | Every order of wares             |
| `PATCH` | `/api/staff/merch-items/:id` | moderator and admin | Tick a line of a merch order     |
| `GET`   | `/api/staff/tickets`         | moderator and admin | Every ticket                     |
| `PATCH` | `/api/staff/tickets/:id`     | moderator and admin | Tick a ticket off                |
| `GET`   | `/api/staff/orders`          | moderator and admin | Every order                      |
| `PATCH` | `/api/staff/order-items/:id` | moderator and admin | Mark a line collected            |
| `POST`  | `/api/staff/uploads`         | moderator and admin | Upload a picture                 |

Send the session token as `Authorization: Bearer <token>` on every request
after signing in.

#### Roles

`Role` is `USER`, `MODERATOR` or `ADMIN`.

- **USER** — tickets, favourites and orders
- **MODERATOR** — also works the gate: check-in and merch pickup
- **ADMIN** — also sees every account and may change anyone's role

Roles are enforced on the server. The frontend only decides what to show; a
request that is not allowed is refused with a `403`.

#### Adding to the programme

Moderators and admins can build the line-up and the timetable from the
"Add to the bill" page. Three things can be done:

- `POST /api/staff/bands` — a new act. Only a name and a genre are required.
- `POST /api/staff/activities` — something to do that is not a set of music.
- `POST /api/staff/slots` — a time and a place for either of the above.

A slot must name a band or an activity, never both, and must end after it
starts. If something else is already in that place at that time, the request
is refused with a `409` rather than quietly double-booking the stage.

#### Changing things

Acts, activities and wares can all be changed after they are put out.
`PATCH /api/staff/bands/:id`, `PATCH /api/staff/activities/:id` and
`PATCH /api/staff/merch/:id` each take only the fields that are being
changed; anything left out stays as it was, and a field sent as an empty
string is cleared.

#### Tickets

A ticket is for a person and not for a wallet, so it is bought in three
steps, and nothing exists on the server until the last of them.

1. **Choose.** The kinds on offer, each with a price and the days it covers.
2. **Say who for.** The name and the birthdate of the guest who will use each
   ticket.
3. **Check out.** `POST /api/tickets/checkout` with the whole list. The
   tickets are written down, priced from the stall, and given a code each.

The guest details may also be added afterwards with `PATCH /api/tickets/:id`,
which the person who bought the ticket may do, and so may the staff, who
often fill it in at the desk. Nobody else may.

A ticket without a name on it cannot be used: the gate refuses it with
`GUEST_MISSING`. The birthdate is not only a formality — a guest who is under
`MINIMUM_AGE` is flagged, so the staff know to ask for identification.

The kinds of ticket are a table rather than a fixed list, so the staff may add
their own with `POST /api/staff/ticket-kinds`. Each kind has a name, a price
and the days of the festival it covers, counted from Thursday. The seed
provides six, from a Supporter ticket that buys no day of its own to the Full
Festival.

At the gate, the staff see every ticket in `GET /api/staff/tickets` and tick
off two things with `PATCH /api/staff/tickets/:id`: whether the money has
been taken, and whether the guest has been through. A guest can also be found
by the code they show, with `GET /api/staff/tickets/lookup?code=…`.

#### The stall

A ware may be offered in several sizes and several colours. Both are lists of
free text, so a shop can sell a `Forest Hoodie` in `Moss`, `Oxblood` and
`Charcoal` without a size or colour table to maintain. An item with neither
is simply one thing in one colour.

`POST /api/staff/merch` puts a new ware on the stall, and
`PATCH /api/staff/merch/:id` changes one or takes it down.

#### Orders

Nothing is taken when a basket is filled. `POST /api/orders` places an order,
and the price always comes from the stall rather than from the basket, so a
client cannot talk the shop into a different price. A size or colour that is
not offered is refused, and two lines of the same thing in the same size and
colour are counted as one.

An order line is `PENDING` until it is handed over at the stall, which a
moderator does with `PATCH /api/staff/order-items/:id`. That is the whole
payment flow: pay on collection.

#### Pictures

`POST /api/staff/uploads` takes a picture as `multipart/form-data`, under the
field name `image`, and answers with the path it can be reached at:

```json
{
  "data": {
    "url": "/uploads/8f2c….png",
    "filename": "8f2c….png",
    "size": 91234
  }
}
```

JPEG, PNG, WebP, GIF and AVIF are accepted, up to 5 MB. The file is stored
under `UPLOADS_DIR` (by default `uploads/`, relative to the working
directory) and served from `/uploads` by the API. Mount a volume over that
directory in production so the pictures survive a rebuild — the Compose file
already does this for the `api` service.

A band or an activity may also be given the address of a picture that is
already somewhere else, such as one from a press kit. Both are stored in the
same `image_url` column, and the server accepts either a web address or a path
of its own.

#### How a session works

`POST /api/auth/login` creates a `Session` row holding the **SHA-256 hash**
of a random token, and returns the token itself. The token goes to the
client; only the hash is kept, so a copy of the database is not a set of
valid sessions. `POST /api/auth/logout` deletes the row, which signs that
token out everywhere it was used.

Passwords are hashed with bcrypt (cost 12). The hash is optional, because an
account that only signs in with Google has none.

#### Google sign-in

The standard OAuth 2.0 authorisation code flow, done with plain `fetch` — no
extra dependency:

1. `GET /api/auth/google` sets a `state` cookie and redirects to Google.
2. Google returns to `GET /api/auth/google/callback`, where the `state` is
   checked against the cookie.
3. The code is traded for an access token, and the profile is read.
4. The Google account is linked to a user with the same email, or a new
   account is created with no password.
5. The browser is redirected to `FRONTEND_URL/auth/callback?token=…`, where
   the frontend stores the token and signs the visitor in.

To switch it on:

1. Open <https://console.cloud.google.com/apis/credentials>
2. Create an OAuth client of type **Web application**
3. Add `http://localhost:3000/api/auth/google/callback` as a redirect URI
4. Put the client id and secret in `.env`:

```bash
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxxxx
```

The Google button is hidden until they are set.

## Data model

The schema in `prisma/schema.prisma` is the source of truth.

| Model            | Purpose                                             |
| ---------------- | --------------------------------------------------- |
| `Band`           | Artists on the lineup, with social/music links      |
| `Activity`       | Non-music programme: yoga, food market, workshops   |
| `TimetableSlot`  | A band or activity scheduled at a location and time |
| `User`           | Account with `USER` / `MODERATOR` / `ADMIN` roles   |
| `Session`        | A signed-in session; only the token hash is stored  |
| `Account`        | A sign-in method linked to a user, such as Google   |
| `Order`          | A purchase, holding a total and its tickets/merch   |
| `Ticket`         | Ticket with a QR hash and check-in state            |
| `MerchItem`      | Merch catalogue with sizes and price in cents       |
| `OrderMerchItem` | Merch line item with pickup status                  |
| `UserFavorite`   | Favourite timetable slots (composite primary key)   |

### Demo accounts

The seed creates one account of each role, all with the password
`metrausch2027`:

| Email                    | Role        | Can do                       |
| ------------------------ | ----------- | ---------------------------- |
| `admin@metrausch.de`     | `ADMIN`     | Everything, including roles  |
| `moderator@metrausch.de` | `MODERATOR` | The gate and merch pickup    |
| `guest@metrausch.de`     | `USER`      | Their own tickets and orders |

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
│   ├── auth.ts     # attachUser, requireAuth, requireRole
│   ├── error-handler.ts
│   └── validate.ts  # Zod request validation
├── modules/        # one folder per resource
│   ├── activities/
│   ├── admin/      # admin only
│   ├── auth/       # sign in, sessions, Google
│   ├── bands/
│   ├── health/
│   ├── locations/
│   ├── merch/
│   ├── staff/      # moderators and admins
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
