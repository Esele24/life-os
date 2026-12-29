# life-os
# LIFE OS

LIFE OS is a personal development and life management workspace built with the Next.js App Router, JavaScript, CSS Modules, and Supabase.

## Local setup

1. Install dependencies with `npm install`.
2. Create a Supabase project.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL`.
4. In Supabase Auth, set the site URL and allow the local callback URL `http://localhost:3000/auth/callback`.
5. Apply `supabase/migrations/20261229152000_foundation_profiles.sql` in the Supabase SQL editor or with the Supabase CLI.
6. Start the development server with `npm run dev`.

The app displays setup guidance until the public Supabase environment variables are present. The profile migration must also be applied before the protected profile and overview pages can load.

## Checks

- `npm run lint`
- `npm test`
- `npm run build`

## Architecture

See [docs/architecture.md](./docs/architecture.md) for the application boundaries, profile schema, security model, local setup, and testing gates.
