-- Shared intelligence cache; run once against the existing FETAN database.
CREATE TABLE IF NOT EXISTS public.fetan_intelligence_cache (
 scope text NOT NULL, match_day date NOT NULL, payload jsonb NOT NULL,
 fetched_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(scope,match_day)
);
CREATE TABLE IF NOT EXISTS public.fetan_intelligence_budget (
 scope text PRIMARY KEY, requests timestamptz[] NOT NULL DEFAULT '{}',
 blocked_until timestamptz NOT NULL DEFAULT '-infinity'
);
ALTER TABLE public.fetan_intelligence_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fetan_intelligence_budget ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fetan_intelligence_cache,public.fetan_intelligence_budget FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
  REVOKE ALL ON public.fetan_intelligence_cache,public.fetan_intelligence_budget FROM anon;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
  REVOKE ALL ON public.fetan_intelligence_cache,public.fetan_intelligence_budget FROM authenticated;
 END IF;
END $$;
