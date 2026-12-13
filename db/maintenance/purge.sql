-- purge.sql — manual maintenance script (backup for the Vercel cron).
-- Normative source: docs/architecture/02-modelo-datos.md §9.
--
-- Executed by `GET /api/cron/maintenance` as parameterized statements; this file
-- documents the same operations for manual runs (psql) and for the author.
-- Run inside a transaction so a partial failure does not leave half state.

begin;

-- 1. Retention: messages older than 12 months, and suppressed messages older
--    than 30 days (right of erasure, ADR-012).
delete from contact_messages
where created_at < now() - interval '12 months'
   or (deleted_at is not null and deleted_at < now() - interval '30 days');

-- 2. Rate limit buckets: never live longer than one hour of use.
delete from contact_throttle
where expires_at < now();

commit;

-- ---------------------------------------------------------------------------
-- Rights of the data subject (manual, documented in docs/devops/04-release.md)
-- ---------------------------------------------------------------------------

-- Suppress one message now (physical deletion in <= 30 days, or immediately):
-- update contact_messages set deleted_at = now(), status = 'archived' where id = :id;
-- delete from contact_messages where id = :id;

-- Operational indicators (no personal data):
-- select date_trunc('day', created_at) as day, count(*) from contact_messages group by 1 order by 1 desc limit 30;
-- select id, created_at, notification_attempts, notification_error_code
--   from contact_messages where notified_at is null and deleted_at is null order by created_at;
-- select count(*) from contact_messages where created_at < now() - interval '12 months';
