ALTER TABLE public.site_content_backup_20261220 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_content_backup_20261220 FROM anon, authenticated, PUBLIC;
COMMENT ON TABLE public.site_content_backup_20261220 IS 'Backup copy of site_content. No policies on purpose: not readable through the app, only by privileged server/database access.';