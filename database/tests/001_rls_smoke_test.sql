-- 001_rls_smoke_test.sql
-- Checks that auth.uid() + security rules work in plain PostgreSQL.
-- Read-only: every test runs in a transaction that is rolled back.
\set ON_ERROR_STOP 1

-- Pick one Admin, and the Team member (member role only) with the most assigned leads
SELECT user_id AS admin_id
FROM public.user_roles WHERE role = 'admin' LIMIT 1 \gset

SELECT r.user_id AS member_id
FROM public.user_roles r
WHERE r.role = 'member'
  AND NOT EXISTS (SELECT 1 FROM public.user_roles x WHERE x.user_id = r.user_id AND x.role <> 'member')
ORDER BY (SELECT count(*) FROM public.leads l WHERE l.assigned_to = r.user_id) DESC
LIMIT 1 \gset

-- What the answers should be (counted as the database owner, no rules applied)
SELECT count(*)                                         AS all_leads,
       count(*) FILTER (WHERE parser_archived_at IS NULL) AS expected_for_admin,
       count(*) FILTER (WHERE assigned_to = :'member_id') AS assigned_to_member
FROM public.leads;

-- Test 1: nobody logged in
BEGIN;
SET LOCAL ROLE anon;
SELECT 'anon (not logged in)' AS who, count(*) AS leads_visible FROM public.leads;
ROLLBACK;

-- Test 2: the Team member
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', json_build_object('sub', :'member_id', 'role', 'authenticated')::text, true) IS NOT NULL AS claims_set;
SELECT 'team member' AS who, auth.uid() = :'member_id'::uuid AS uid_ok, count(*) AS leads_visible FROM public.leads;
ROLLBACK;

-- Test 3: the Admin
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', json_build_object('sub', :'admin_id', 'role', 'authenticated')::text, true) IS NOT NULL AS claims_set;
SELECT 'admin' AS who, auth.uid() = :'admin_id'::uuid AS uid_ok, count(*) AS leads_visible FROM public.leads;
ROLLBACK;