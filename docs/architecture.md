# LIFE OS architecture

## Current foundation

LIFE OS uses the Next.js App Router, React, JavaScript, CSS Modules, and Supabase. React pages and components use `.jsx`; Next.js entry points that require a specific convention (such as `proxy.js` and route handlers) use the required `.js` extension.

The app is server-first:

- App Router pages and layouts render on the server unless browser interaction is required.
- Client components are limited to navigation state and accessible form submission feedback.
- Server Actions validate mutations and use the signed-in Supabase user.
- Supabase Row Level Security remains the database authorization boundary.
- Supabase Auth sessions are stored in server-readable cookies through `@supabase/ssr`; browser local storage is not the source of truth.

## Route and code organization

```text
src/
  app/
    (auth)/                 sign-in, registration, recovery, password reset
    (app)/                  protected application routes and shell
      dashboard/
      profile/
    actions/                server-only form actions
    auth/callback/          Supabase PKCE callback handler
  components/
    auth/
    shell/
  lib/
    auth/
    supabase/
  proxy.js                  refreshes Supabase cookies before matched routes
supabase/
  migrations/
docs/
```

Each later workspace should live under a domain folder in `src/app/(app)/` and a matching feature folder under `src/features/` when its UI and data logic become substantial. Shared controls belong in `src/components/ui/`; domain-specific behavior should not be moved into generic components prematurely.

## Foundation data model

`profiles.id` references `auth.users.id` with cascade deletion. A database trigger creates one profile for each new auth user. Profile RLS permits an authenticated user to select or update only the row whose `id` matches `auth.uid()`.

The profile stores only user-editable settings and identity: display name, 2027 theme, word for the year, personal declaration, currency code, and timestamps. Its provided theme/word/declaration defaults come from the product specification; name stays blank. No activity records, Wheel of Life ratings, or analytics are seeded.

Future user-owned domain tables should include an ownership key, timestamps, constraints, indexes, and RLS policies. Cross-domain references should use foreign keys and join tables where appropriate, rather than a single JSON record. Preferences such as widget order may use JSON because they are configuration, not core business records.

## Authentication and security

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are the only Supabase credentials used by the app. A service-role key is not needed in browser or server code for this foundation.
- `proxy.js` refreshes auth cookies. Protected layouts and server actions independently verify the user with `auth.getUser()`.
- Server Actions validate input before calling Supabase. Profile writes are scoped to the verified user ID and remain subject to RLS.
- Profile edits save automatically after a short debounce, with a manual save option and visible status. Other domains will use the same save feedback pattern when implemented.
- The auth callback only accepts local-path redirects. OAuth/email confirmation URLs must be configured in Supabase to match local and deployed origins.
- Storage buckets and policies will be introduced with the upload-owning feature, not as public buckets in the foundation.

## Local setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and enter the project URL, publishable/anon key, and site URL.
3. Configure Supabase Auth site URL and redirect allowlist for `http://localhost:3000/auth/callback` and the deployed callback URL.
4. Apply the SQL migration in `supabase/migrations/` using the Supabase SQL editor or Supabase CLI.
5. Start with `npm run dev`.

The database migration is not automatically applied by Next.js. The authenticated profile screens require the migration to exist.

## Testing gates

For each phase, run lint and a production build, then verify that phase’s main user flows. Database changes must additionally be exercised against Supabase with RLS enabled, including a cross-user access denial check. Authentication and multi-device behavior must be tested against a configured Supabase project; a successful local build alone does not establish that behavior.

## Known implementation constraints

- The current app has no Supabase project credentials; authentication cannot complete until local/deployment environment variables and provider redirect settings are configured.
- The installed Next.js version uses the `proxy.js` convention. Confirm the relevant installed docs before changing framework entry points.
- This phase provides account/profile foundation only. Subsequent application workspaces are intentionally not represented as working navigation until implemented.
