# Job Tracker frontend

Next.js (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Query, React Hook Form + Zod.

## Setup
    cp .env.example .env.local
    npm install
    npm run dev                 # http://localhost:3000

Start the API first (see ../backend/README.md). Sign-in codes arrive in Mailpit: http://localhost:8025

### Without the backend
Set `NEXT_PUBLIC_API_MOCKING=enabled` and restart. Code `123456` signs in, `000000` is "expired".
To see error states, set `localStorage["jt-mock-scenario"]` to `ai-limit`, `search-limit`,
`fetch-failed`, `jobs-error` or `cv-unreadable`.

## Checks
    npm run lint
    npm run typecheck
    npm test                    # unit and component tests (Vitest, MSW)
    npm run test:e2e            # main flow, phone, error states, axe scan (needs Google Chrome)
    npm run build

## Layout
- `src/app`: routes only
- `src/features/<feature>`: auth, onboarding, profile, jobs, tracking, settings, theme
- `src/components/shared`: ScoreBadge, SkillChips, ChipInput, DropZone, EmptyState, SourcePicker, UsageMeter
- `src/components/ui`: shadcn components
- `src/lib/api`: typed client and types (mirrors ../API_CONTRACT.md)
- `src/mocks`: MSW handlers

## Security notes
- Auth is by HttpOnly cookies. No token is stored or readable in the browser.
- localStorage holds only: theme, the job just opened, and two timestamps.
- Route guards are for navigation; the API is what protects data.
- Job text is rendered as plain text, and only http(s) links are shown.

## Differences from the design
See ../design/MISMATCHES.md. In addition: job links use a dropdown menu on phones too (not a bottom sheet),
and the score breakdown shows "points/maximum" per rule.
