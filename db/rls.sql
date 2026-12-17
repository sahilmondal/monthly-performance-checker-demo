-- Crystal People (Lite) — RLS posture for Supabase.
-- App access is server-only via DATABASE_URL (postgres role) through Drizzle.
-- Enable RLS and revoke Data API (anon/authenticated) privileges so tables
-- are never exposed via Supabase auto-generated REST APIs.
-- Apply after schema push: psql "$DATABASE_URL" -f db/rls.sql

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.users, public.reviews, public.ai_insights FROM anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
