# MVP Clarity

**Decide what's worth building first.** A guided, AI-assisted flow that takes a founder's raw idea, turns it into three competing MVP "lanes", scores them on five criteria, and ends with a one-page commitment: who it's for, the one action the MVP supports, what you are *not* building, your biggest risk and the next step.

![React](https://img.shields.io/badge/React_18-20232a?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite_5-646cff?style=flat-square&logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ecf8e?style=flat-square&logo=supabase&logoColor=white)
![Claude](https://img.shields.io/badge/Claude-d97757?style=flat-square)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000?style=flat-square)

> **Live demo: not published yet.** The app needs a sign-in and a deployed backend; there is no public URL to link. Run it locally with the steps below.

## Screenshots

| Sign in | Your sessions |
| --- | --- |
| ![Sign in with the product pitch](docs/screenshots/01-sign-in.png) | ![Saved sessions with progress](docs/screenshots/02-sessions.png) |

| Compare: weighted score per lane | Decide: the recommendation |
| --- | --- |
| ![Segmented score bars and the criteria table](docs/screenshots/03-compare-scoreboard.png) | ![Recommended lane with score ring, strengths and watch-outs](docs/screenshots/04-recommendation.png) |

| Commit: your one-page decision | On a phone, dark theme |
| --- | --- |
| ![The commitment, led by the one-action MVP](docs/screenshots/05-commitment.png) | ![Compare screen on a 390px phone in dark mode](docs/screenshots/06-mobile-dark-compare.png) |

The screenshots are taken from the real app with a mocked backend (sample data), at 1280px and 390px.

## Design and accessibility

- **Design system**: colour, radius, shadow and type-scale tokens in `src/index.css` (light and dark), one gradient accent, and a labelled step indicator across the guided flow. Violet text uses a darker `accent-text` token so it passes contrast in both themes.
- **Dark and light theme**: toggle in the header, remembers your choice, follows the system setting by default, no flash on load.
- **Scores you can read**: every lane gets a segmented bar where each colour is one criterion's contribution (rating x how much it matters to you), so you can see why a lane leads. Ratings always show the word as well as colour, and their reasoning opens by click, tap or keyboard (it used to be hover-only).
- **Phones**: the trade-off comparison becomes one card per lane (all three visible, with the reasoning inline) instead of a table that scrolled sideways.
- **Accessibility**: keyboard-operable cards and controls, visible focus rings, skip link, landmarks, live regions for loading, and `prefers-reduced-motion` support. An ad hoc axe-core run (WCAG 2.0/2.1/2.2 A and AA plus best-practice rules) over every screen, in light and dark, at 1280px and 390px, reported 0 violations.

## The problem

Non-technical founders rarely fail for lack of ideas; they fail by trying to build everything at once. MVP Clarity forces the choice: it makes you compare *different* ways of solving the problem, shows the trade-offs honestly, and makes you commit to one narrow bet (and to what you will leave out) before any code is written.

## How it works for the user

1. **Idea**: describe what you want to build (up to 2,000 characters).
2. **Lanes**: Claude proposes exactly three distinct MVP lanes. Each has a target user, a core problem and one primary action.
3. **Trade-offs**: every lane is rated low / medium / high, with a written reason, on five criteria: *user urgency*, *ease of validation*, *scope discipline*, *differentiation* and *founder leverage*.
4. **Recommendation**: lanes are scored (high = 3, medium = 2, low = 1 per criterion) and the top one is recommended. On the trade-off screen you can set how much each criterion matters to you (1 to 5, default 3 for all, which is a plain sum); the weighted score per lane updates live, is remembered in your browser, and drives the recommendation. Ties go to the earlier lane. You can pick a different lane, but you must write a reason for overriding the recommendation.
5. **Commitment**: a one-page decision: target user, core problem, one-action MVP, **four things you are not building**, biggest risk, next step.
6. **Slides**: six pitch slides generated from the commitment, with a slide viewer.
7. **Spec**: a one-page shareable specification, copy to clipboard or download as `mvp-specification.md`.

Every session is saved to your account, so you can leave and resume from the sessions list, or delete a session.

## Architecture

```
React SPA (Vite) ──────────────► Supabase
  shadcn/ui · Tailwind            ├─ Auth (email + password)
  react-router · React Query      ├─ Postgres: profiles, mvp_sessions   (Row Level Security: own rows only)
                                  └─ Edge Functions (Deno)
                                       ├─ generate-mvp ───► Anthropic Messages API  (fallback: Lovable AI gateway)
                                       └─ send-password-reset ──► Resend (email)
```

- **`generate-mvp`** is one edge function with five request types (`lanes`, `tradeoffs`, `commitment`, `slides`, `spec`). Each asks the model to answer through a single tool call with a JSON schema, so the UI always gets structured data.
- **Auth and abuse controls**: every request must carry a valid Supabase user token (verified with `auth.getUser` inside the function); inputs are validated and length-limited (idea ≤ 2,000 chars, fields ≤ 500, at most 5 lanes); a best-effort per-user limit of 40 requests per hour blunts runaway loops.
- **Model**: uses Anthropic when the `ANTHROPIC_API_KEY` secret is set on the Supabase project (default model `claude-sonnet-5-5`, overridable with `ANTHROPIC_MODEL`). If the secret is absent it falls back to the Lovable AI gateway.
- **Database**: `mvp_sessions` stores the idea, current step, lanes, trade-offs, selected lane, commitment, slides and spec as JSONB/text per user. `profiles` is created automatically for each new user by a trigger. RLS policies restrict select / insert / update / delete to the row owner.
- **`send-password-reset`** is a custom reset-email flow with its own limits (3 requests per email and 10 per IP per hour) and an allow-list of redirect origins to prevent open redirects.

## Tech stack

React 18 · TypeScript · Vite 5 · Tailwind CSS 3 · shadcn/ui (Radix) · React Router 6 · TanStack Query · Supabase (Auth, Postgres, Edge Functions) · Anthropic Claude · Resend · Vitest.

Originally scaffolded with [Lovable](https://lovable.dev) and extended by hand (Anthropic integration, rate limiting, visual refresh).

## Getting started

Requires Node.js 18+ and a Supabase project (or access to the existing one).

```bash
git clone https://github.com/Tatopapi3/mvp-clarity.git
cd mvp-clarity
npm ci               # npm is the only package manager (package-lock.json)
npm run dev          # http://localhost:8080 (see vite.config.ts)
```

The frontend reads its Supabase connection from `.env`, which is committed with the project's public URL and publishable (anon) key. These are designed to be exposed in a browser bundle; security comes from Row Level Security, not from hiding them. To point the app at your own Supabase project, replace the three values.

To run the backend yourself:

```bash
# with the Supabase CLI, linked to your project
supabase db push                                   # applies supabase/migrations
supabase secrets set ANTHROPIC_API_KEY=...         # optional but recommended
supabase secrets set RESEND_API_KEY=...            # needed for password-reset emails
supabase functions deploy generate-mvp send-password-reset
```

Scripts: `npm run build`, `npm run preview`, `npm test` (vitest), `npm run lint`. CI (`.github/workflows/ci.yml`) runs `npm ci`, lint, test and build on every push and pull request.

**Tests** cover the weighted scoring (equal weights reproduce the old sum, clamping, ties), the password-reset redirect validator (look-alike hosts, open-redirect tricks, wildcards, credentials) and the weights UI.

## Configuration

**Frontend (`.env`)**

| Name | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public anon key (safe in the browser; RLS protects data) |
| `VITE_SUPABASE_PROJECT_ID` | Supabase project id |

**Edge function secrets (Supabase dashboard or `supabase secrets set`)**

| Name | Used by | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | generate-mvp | Use Claude directly. If unset, falls back to the Lovable AI gateway. |
| `ANTHROPIC_MODEL` | generate-mvp | Optional; default `claude-sonnet-5-5`. |
| `LOVABLE_API_KEY` | generate-mvp | Fallback AI gateway (provided on Lovable-hosted projects). |
| `RESEND_API_KEY` | send-password-reset | Sends the reset email. |
| `ALLOWED_REDIRECT_ORIGINS` | send-password-reset | Comma-separated exact origins the reset link may point at, for example `https://your-site.vercel.app`. Entries must be plain `https` origins (no path, wildcard or credentials; `http` only for localhost). The first entry is the fallback; the original Lovable preview origins and any `localhost` origin are always allowed. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | both | Provided automatically by Supabase. |

## Project structure

```
src/
  pages/Index.tsx            the step machine: landing → idea → lanes → trade-offs → recommendation → commitment → slides → spec
  components/screens/        one component per step, plus AuthScreen and SessionsListScreen
  components/layout/         app shell, labelled stepper, screen frame, auth layout
  components/visual/         score board (segmented bars), score ring, rating meter, illustrations
  lib/theme.tsx              light / dark / system theme (helpers in theme-core.ts)
  contexts/AuthContext.tsx   sign up / sign in / sign out
  hooks/use-mvp-sessions.ts  create, load, update, delete saved sessions
  lib/api.ts                 client for the generate-mvp function
  lib/scoring.ts             pure weighted scoring (1-5 weight per criterion) and ranking
  types/mvp.ts               lane, trade-off, commitment and slide types
  integrations/supabase/     generated client and DB types
supabase/
  functions/generate-mvp/    the AI function
  functions/_shared/redirect.ts   pure, tested allow-list for the reset redirect
  functions/send-password-reset/
  migrations/                profiles and mvp_sessions with RLS
```

## Deploying

The Vite build (`npm run build`) outputs a static site in `dist/`. `vercel.json` is included (Vite build plus an SPA rewrite so client routes such as `/reset-password` load). To publish on Vercel:

1. Import the repository in Vercel and set the frontend environment variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_SUPABASE_PROJECT_ID` (see `.env.example`).
2. Set the edge function secrets in Supabase (`supabase secrets set ...`): `ANTHROPIC_API_KEY` and `RESEND_API_KEY`, and **`ALLOWED_REDIRECT_ORIGINS=https://your-site.vercel.app`** so password-reset emails link back to your site instead of the old Lovable preview origin.
3. In Supabase Auth settings, add your site URL and `https://your-site.vercel.app/reset-password` to the allowed redirect URLs.
4. Deploy the functions (`supabase functions deploy generate-mvp send-password-reset`).

The repository's GitHub Pages site serves the unbuilt `index.html` and renders blank; it is not a working deployment.

## Known limitations

- Not deployed publicly yet (see above); the steps in Deploying are ready but not yet run.
- The rate limiters are in memory per edge instance, so they are a speed bump, not a hard quota; a shared store would fix that.
- Criterion weights are remembered per browser, not saved with each session.
- Tests cover the scoring and weights, the redirect validator, the theme, the stepper, the score board and the recommendation flow (40 tests). The other screens and the edge functions' AI calls are not covered by automated tests, and there are no end-to-end tests: the screenshots and the axe run above were done ad hoc with Playwright and a mocked backend.
- `npm run lint` reports 8 `react-refresh` warnings from generated shadcn/ui files (no errors).
- Email + password only (no social login).

## Built by

**Juan Fernandez**, AI Product Engineer.
Code: [github.com/Tatopapi3/mvp-clarity](https://github.com/Tatopapi3/mvp-clarity) · Portfolio: [juanfernandez-portfolio.vercel.app](https://juanfernandez-portfolio.vercel.app)
