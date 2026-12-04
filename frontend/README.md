# Job Tracker frontend

Next.js (App Router), Tailwind CSS v4, shadcn/ui (Radix), next-themes.

## Setup
    cp .env.example .env.local
    npm install
    npm run dev        # http://localhost:3000

## Checks
    npm run lint
    npx tsc --noEmit
    npm run build

## Layout
- `src/components/ui`: shadcn components (added with `npx shadcn@latest add <name>`)
- `src/components/layout`: sidebar, mobile tab bar, headers
- `src/features/<feature>`: app code by feature
- `src/app/globals.css`: design tokens for light and dark
