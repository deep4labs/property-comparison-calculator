/*
# Create locality analysis cache table

1. Purpose
- Caches AI-generated locality/project analysis results so repeated queries for the
  same property do not re-run expensive AI research, and results stay available
  even if the AI backend is temporarily unavailable.

2. New Tables
- `locality_analysis_cache`
  - `id` (uuid, primary key, auto-generated)
  - `query_key` (text, unique, not null) - normalized lookup key built from
    city, locality, project name, builder name and RERA number
  - `analysis` (jsonb, not null) - structured AI analysis result matching the
    app's PropertyAnalysis JSON schema
  - `created_at` (timestamptz, default now) - when this cached analysis was generated

3. Security
- Enable RLS on `locality_analysis_cache`.
- The app has no sign-in (single-tenant, per project requirements), so policies
  target `anon, authenticated`.
- SELECT is allowed for everyone (cached analyses are non-sensitive public
  research summaries, no personal data).
- INSERT/UPDATE/DELETE are intentionally NOT granted to anon/authenticated:
  writes happen only from the `analyze-property` edge function using the
  service role, which bypasses RLS but still needs explicit GRANTs.

4. Grants
- GRANT SELECT on the table to `anon, authenticated` so the Data API can read.
- GRANT SELECT, INSERT, UPDATE, DELETE to `service_role` for the edge function.

5. Important Notes
- No user data, no auth, no PII stored - only locality research summaries.
- Old cache rows are simply left in place; staleness is handled in application
  logic by checking `created_at`.
*/

CREATE TABLE IF NOT EXISTS locality_analysis_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_key text UNIQUE NOT NULL,
  analysis jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE locality_analysis_cache ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON locality_analysis_cache TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON locality_analysis_cache TO service_role;

DROP POLICY IF EXISTS "Public read access to locality analysis cache" ON locality_analysis_cache;
CREATE POLICY "Public read access to locality analysis cache"
ON locality_analysis_cache FOR SELECT
TO anon, authenticated
USING (true);
