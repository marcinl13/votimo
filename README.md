# Votimo

A lightweight real-time polling app. Room owners register with email and password; participants can join using an anonymous guest session.

## Local development

### Requirements

- Node.js 26.15 or newer
- pnpm 12.23 or newer
- Docker Compose

### Start Convex

Install dependencies and copy the local environment template:

```sh
pnpm install
cp .env.example .env.local
docker compose up -d
```

Generate a local Convex admin key:

```sh
docker compose exec convex ./generate_admin_key.sh
```

Copy the printed key into `CONVEX_SELF_HOSTED_ADMIN_KEY` in `.env.local`, then start the Convex CLI in its own terminal:

```sh
pnpm exec convex dev
```

Set the Better Auth server variables on the local Convex backend:

```sh
pnpm exec convex env set SITE_URL http://localhost:5173
pnpm exec convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
```

Start the SvelteKit app separately:

```sh
pnpm dev
```

The local backend listens on `http://127.0.0.1:3210`; Convex HTTP actions use `http://127.0.0.1:3211`. The Compose setup intentionally runs only the Convex backend. Its SQLite data is persisted in the `convex-data` volume.

### Checks

```sh
pnpm run check
pnpm run lint
pnpm run test:unit
pnpm exec playwright install chromium
pnpm run test:e2e
pnpm run build
```

The end-to-end test uses the running local Convex backend and functions synced by `pnpm exec convex dev`. Install Chromium once with the command above. `pnpm run build` requires the `PUBLIC_*` values from `.env.local`; the checked-in `.env.test` contains non-secret local URLs for unit tests.

## Authentication and authorization

- Better Auth email/password accounts own rooms.
- Better Auth's supported anonymous plugin creates accountless participant sessions.
- Convex functions require authenticated identities and room membership; only owners and moderators manage polls.
- Votes are stored individually for duplicate prevention, but client-facing queries return only aggregate counts and whether the current identity has voted.
- Email verification is disabled for this initial local-development flow. Configure a verified email provider before using password accounts in production.

## Deployment

Docker Compose is for local development. Production can use Convex Cloud and a SvelteKit-compatible host. Configure `PUBLIC_CONVEX_URL`, `PUBLIC_CONVEX_SITE_URL`, and `PUBLIC_SITE_URL` for the target deployment, and configure `SITE_URL` and `BETTER_AUTH_SECRET` in the Convex deployment environment. Do not reuse the local admin key or local auth secret.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for commit and merge-request conventions.
