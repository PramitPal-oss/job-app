# Job Tracker backend

Express + TypeScript API. Email OTP login, CV reading with Gemini, jobs from JSearch ranked by match.
It never applies to jobs and never signs in to job platforms.

## Setup
Needs Node 24+ and Docker.

    cp .env.example .env      # then fill in the two secrets (command is in the file)
    docker compose up -d --wait
    npm install
    npm run migration:run
    npm run seed              # optional sample data for demo@example.com
    npm run dev

| URL | What |
|---|---|
| http://localhost:4000/api/docs | Swagger UI (off in production) |
| http://localhost:4000/api/openapi.json | OpenAPI document |
| http://localhost:4000/api/v1/health | Health check |
| http://localhost:8025 | Mailpit inbox (sign-in codes) |

### Try it in Swagger
1. `POST /auth/request-otp`, then read the code in Mailpit.
2. `POST /auth/verify-otp`. The browser stores the cookies.
3. `PUT /profile`, `POST /profile/confirm`, `PUT /preferences`.
4. `POST /jobs/refresh`, then `GET /jobs`.

### API keys
Without them the app runs, but search and AI report "unavailable".
- `GEMINI_API_KEY`: https://aistudio.google.com
- `JSEARCH_API_KEY`: https://app.openwebninja.com. Set `JSEARCH_MONTHLY_LIMIT` to your plan's real limit.

Never commit `.env`.

## Checks
    npm run typecheck
    npm test              # needs Postgres and Redis running; uses throwaway databases, Redis db 15
    npm run test:unit     # no services needed
    npm run build

## Design notes
- **Cookies**: access JWT (15 min) and rotating refresh token (30 days), HttpOnly, Secure, SameSite=Strict.
  The frontend and API must be on the same site (for example `app.example.com` and `api.example.com`).
  Browsers treat `localhost` as secure; Safari may still refuse Secure cookies over http.
- **CSRF**: SameSite=Strict, plus a required `X-CSRF-Protection: 1` header on writes, plus an Origin check.
- **Refresh reuse**: replaying a rotated token revokes the whole session family. The frontend must run only
  one refresh at a time, or it will sign itself out.
- **Logout**: the access token is stateless, so a copied one stays valid for up to 15 minutes.
- **CV privacy**: the file is read in memory and discarded. Emails, links and phone numbers are stripped
  before text goes to Gemini, but names and addresses are not detected. The free tier may train on input.
- **Search cost**: one refresh runs up to `JSEARCH_MAX_QUERIES` searches (title x city pairs), each billed.
  The daily refresh spends the same.
- **Limits**: JSearch and Gemini quotas are counted in `api_usage` and summed across users.
  Deleting a user removes their counts.
- **Scoring**: rules first (0-100), then AI for the best `AI_SCORE_TOP_N` per day, cached per profile version.
  AI requests are spaced to `AI_REQUESTS_PER_MINUTE`; a short "too many requests" is retried, and only a
  per-day quota error pauses AI until tomorrow.
  Preferences and profile edits re-run the rules immediately.
- **Embeddings**: `EMBEDDINGS_ENABLED=true` only reorders which jobs get AI scored.

## City data
`src/modules/locations/cities-in.json` is built from [GeoNames](https://www.geonames.org) `cities5000`
(CC BY 4.0), filtered to India. The search country is set by `JSEARCH_COUNTRY`.

## Background jobs
BullMQ runs inside the API process (`RUN_WORKER=true`). With several instances, set it to `false` on all but one.
The daily refresh runs at `DAILY_REFRESH_CRON` (UTC).

## Database
- Schema changes only through migrations in `src/common/db/migrations` (never `synchronize`).
- Add a migration file, list it in `src/common/db/data-source.ts`, then run `npm test`.
  The drift test fails if entities and migrations disagree.
- `npm run migration:revert` undoes the last migration (this deletes data).

## Production checklist
- `NODE_ENV=production`, new secrets, real SMTP with TLS, both API keys.
- `TRUST_PROXY` = number of reverse proxies, otherwise rate limits see the proxy's IP.
- HTTPS only. Change the database and Redis passwords; `docker-compose.yml` is for development.
- `npm run build`, `npm run migration:run:prod`, `npm start`.
