-- Least-privilege Data API grants. RLS remains the row-level boundary.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM authenticated;

-- Authenticated user workspace tables: only operations used by the current PWA.
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT ON TABLE public.workspaces TO authenticated;
GRANT SELECT ON TABLE public.workspace_members TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.user_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tasks TO authenticated;
GRANT SELECT, INSERT ON TABLE public.audit_events TO authenticated;

-- Browser bridge: token issuance and snapshot writes remain server-side.
GRANT SELECT, UPDATE ON TABLE public.browser_bridge_tokens TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.browser_pairing_codes TO authenticated;
GRANT SELECT, DELETE ON TABLE public.browser_page_snapshots TO authenticated;

-- Internal research and abuse-control data has no direct Data API access.
REVOKE ALL PRIVILEGES ON TABLE
  public.browser_pairing_attempts,
  public.vectra_research_runs,
  public.vectra_research_sources,
  public.vectra_opportunities,
  public.vectra_opportunity_evidence,
  public.vectra_research_exclusions
FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM authenticated;
