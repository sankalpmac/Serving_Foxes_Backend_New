-- 002_after_load.sql
-- Run once, AFTER the backup data has been loaded.
-- Re-creates the trigger that makes a profile when a new user is added to auth.users.

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();