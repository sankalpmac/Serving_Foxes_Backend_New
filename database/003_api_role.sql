-- 003_api_role.sql
-- Permissions for the NestJS database login "sf_api" (create the login first with createuser).
-- sf_api has no table rights itself; per request it switches to anon, authenticated or service_role.

GRANT CONNECT ON DATABASE serving_foxes_dev TO sf_api;

GRANT anon          TO sf_api WITH INHERIT FALSE, SET TRUE;
GRANT authenticated TO sf_api WITH INHERIT FALSE, SET TRUE;
GRANT service_role  TO sf_api WITH INHERIT FALSE, SET TRUE;