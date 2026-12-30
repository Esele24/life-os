# life-os
# LIFE OS

LIFE OS is a personal development and life management workspace built with the Next.js App Router, JavaScript, CSS Modules, and Supabase.

## Local setup

1. Install dependencies with `npm install`.
2. Create a Supabase project.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL`.
4. In Supabase Auth, set the site URL and allow the local callback URL `http://localhost:3000/auth/callback`.
5. Apply the SQL files in `supabase/migrations/` in filename order using the Supabase SQL Editor or Supabase CLI.
6. Start the development server with `npm run dev`.

The app displays setup guidance until the public Supabase environment variables are present. Apply the migrations before using protected workspace screens. Current workspaces include the customizable Overview, Daily Plan, Habits, Routines, Wheel of Life, Goals, Quarter Planning, Challenges, and Profile.

## Checks

- `npm run lint`
- `npm test`
- `npm run build`

## Architecture

See [docs/architecture.md](./docs/architecture.md) for the application boundaries, profile schema, security model, local setup, and testing gates.
