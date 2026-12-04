# Job Tracker API contract

Base: `http://localhost:4000/api/v1`. JSON. Full schemas: Swagger at `/api/docs`, JSON at `/api/openapi.json`.

## Rules for the client
- Send `credentials: "include"` on every request. Auth is by cookies only.
- Send `X-CSRF-Protection: 1` on POST, PUT and DELETE.
- On 401, call `POST /auth/refresh` once (one in flight at a time), retry, else go to login.
- Errors: `{ error: { code, message, retryAfter? } }`. `retryAfter` is in seconds.

## Endpoints
| Method and path | Request | Response |
|---|---|---|
| POST /auth/request-otp | `{email}` | `{expiresIn, resendIn}` |
| POST /auth/verify-otp | `{email, code}` | `{user}` + cookies |
| POST /auth/refresh, /auth/logout | | 204 |
| GET /me | | `{user: {id, email, createdAt, profileConfirmed}}` |
| POST /profile/cv | multipart, field `file` | 201 `{profile, notice}` |
| GET, PUT /profile | PUT: `{headline?, topSkills? (max 5), skills, yearsExperience, titles, workHistory, education, projects, summary}` | `{profile}` |
| POST /profile/summary/ai | | `{options: string[]}` (from the saved profile; nothing is stored) |
| POST /profile/confirm, DELETE /profile/cv | | `{profile}` |
| DELETE /profile | | 204 |
| GET, PUT /preferences | `{titles, skills, minExperience, maxExperience, locations, workModes, excludeWords, noticePeriod?}` | `{preferences}` |
| GET /locations/cities?q= | | `{country: "IN", cities: [{name, state}]}` (max 20) |
| GET /suggestions/titles?q= | | `{titles: [{title, count}]}` (max 8; count = in your jobs) |
| POST /suggestions/titles/ai | | `{titles: string[], cached}` (one AI request per profile change) |
| GET /suggestions/skills | | `{basedOn, skills: [{skill, count}]}` from AI-scored jobs |
| GET /ai/limits | | `{resetsIn, appLimitReached, features: {cv, summary, titles: {used, limit, cooldown}}}` (seconds) |
| GET /jobs | `search, location, workMode, source, postedWithin (24h,3d,7d,30d), sort (best,newest), cursor, limit` | `{items, nextCursor, meta}` |
| GET /jobs/counts | | `{jobs, applied, dismissed}` (navigation badges) |
| GET /jobs/facets | same filters as GET /jobs | `{total, locations, workModes, sources}`, each `[{value, count}]` |
| GET /jobs/:id | | `{job}` |
| POST /jobs/refresh | | 202 `{status, retryAfter}` (cooldown seconds) |
| POST /jobs/:id/applied, /jobs/:id/dismissed | | 204 |
| DELETE /jobs/:id/status | | 204 |
| GET /jobs/applied, /jobs/dismissed | | `{items}` (each with `markedAt`) |

Matching uses the profile's skills; `topSkills` count double. `noticePeriod` is stored only.

`profile` = `{headline, topSkills, skills, yearsExperience, titles, workHistory[{company,title,location?,start?,end?,summary?}], education[{institution,degree,location?,start?,end?,grade?}], projects[{name,technologies?,description?}], summary, source, confirmedAt, profileVersion, cvUploadedAt}`

Preferences need at least one city in `locations` and allow up to 3 titles. `GET /preferences` also returns
`queriesPerRefresh`; refreshes rotate through every title and city pair. City data: GeoNames, CC BY 4.0.

Work `summary` and project `description` hold one bullet point per line.

`Job` = `{id, title, company, location, workMode, postedAt, firstSeenAt, description, score: {value, kind, reason} | null, matchedSkills, missingSkills, scoreFactors: [{label, points, max}], possibleDuplicateOf?, sources: [{platform, url}]}`

Dates: many listings have no posting date, so `postedAt` can be `null`. Show "Posted ..." from `postedAt`,
otherwise "Found ..." from `firstSeenAt`. `postedWithin` and `sort=newest` fall back to `firstSeenAt` too.

`scoreFactors` is empty for AI scores: show only the reason for those. `search` covers title, company and description.

`meta` = `{total, lastUpdatedAt, usage: {used, limit}, aiUsage: {used, limit}, aiLimitReached, lastFetchFailed, refreshing, refreshCost}` (`refreshCost` = searches the next refresh will spend)

A refresh runs in the background: after 202, poll `GET /jobs` while `meta.refreshing` is true.

## Error codes
`VALIDATION_ERROR, INVALID_JSON, CSRF_REJECTED, UNAUTHENTICATED, NOT_FOUND, RATE_LIMITED, RESEND_TOO_SOON,
OTP_INVALID, OTP_EXPIRED, TOO_MANY_ATTEMPTS, EMAIL_FAILED, PROFILE_NOT_FOUND, PROFILE_NOT_CONFIRMED,
INVALID_UPLOAD, FILE_TOO_LARGE, UNSUPPORTED_FILE, CV_UNREADABLE, AI_UNAVAILABLE, AI_LIMIT_REACHED, AI_BUSY, AI_FEATURE_LIMIT, AI_COOLDOWN, AI_IN_PROGRESS,
SEARCH_LIMIT_REACHED, REFRESH_COOLDOWN, INVALID_CURSOR, JOB_NOT_FOUND, PAYLOAD_TOO_LARGE, INTERNAL_ERROR`
