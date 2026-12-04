# Dashboard idea

Discussed and built on 2026-12-04 (`/dashboard`, `GET /api/v1/dashboard`). Still open: first page after sign-in
(Jobs for now) and interview/offer tracking. The text below is the original proposal.

Goal: answer two questions: **"What should I do today?"** and **"How is my search going?"**

## KPI cards

| KPI | Why it matters |
|---|---|
| New jobs this week | Is the search finding anything? |
| Strong matches not yet acted on (score 75+) | The to-do list; click to open them |
| Applied: this week and total | Real progress |
| Average match score | Are the titles and cities well chosen? |
| Searches used this month (e.g. 8/200) | Protects the free quota |

## Graphs

| Graph | Type | What it tells you |
|---|---|---|
| Applications per week | Bars | Keeping pace? |
| New jobs found per week | Bars or line | Is the market or the search drying up? |
| Match score spread (<50, 50-74, 75+) | Bars | How many jobs are worth the time |
| Most-asked skills not listed | Horizontal bars | What to learn next |
| Jobs by city | Horizontal bars | Which cities to keep |
| Jobs by source (LinkedIn, Naukri...) | Horizontal bars | Where openings appear |

## List
Top 5 matches not yet applied to or dismissed (probably the most useful part).

## Suggested first version
KPI cards, top 5 list, applications per week, missing-skills chart.
With few applications, trend graphs will look nearly empty for some weeks.

## Not possible with today's data
- **Interviews, offers, rejections:** only "applied" and "dismissed" are recorded. New statuses
  (updated by hand) would allow an applied → interview → offer funnel. Needs a database change.
- **Salary:** JSearch has salary fields, but they are not saved, and were empty in the sample checked.
- **"New" jobs** means first seen by the app, not posted (many have no posting date).
- AI-based figures (missing skills, AI scores) cover only AI-scored jobs. Say so on screen.

## Cost
Uses existing data only: no extra search or AI requests.

## Open decisions
1. Should the Dashboard be the first page after sign-in, instead of Jobs? (Suggested: yes, once it has data.)
2. Add interview and offer tracking? Decide before building, because it changes the database.
