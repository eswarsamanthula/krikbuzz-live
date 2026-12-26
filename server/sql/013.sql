-- The app uses its own backend role. Browser roles do not need direct SQL grants.
DO $$
DECLARE
  browser_role text;
BEGIN
  FOR browser_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated')
  LOOP
    EXECUTE format(
      'REVOKE ALL PRIVILEGES ON TABLE public.migrations, public.matches, public.balls,
       public.fans, public.picks, public.attempts, public.chat, public.usage,
       public.results, public.wicket_alerts, public.commentary_choices FROM %I',
      browser_role
    );
  END LOOP;
END $$;
