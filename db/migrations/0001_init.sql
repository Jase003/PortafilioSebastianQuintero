-- 0001_init.sql — initial schema (PostgreSQL 16+, Neon).
-- Normative source: docs/architecture/02-modelo-datos.md §4.2.
-- Additive-only in the MVP; each migration runs inside a transaction.

create table if not exists schema_migrations (
  version     varchar(40) primary key,
  applied_at  timestamptz not null default now()
);

create table if not exists contact_messages (
  id                        uuid primary key,
  created_at                timestamptz not null default now(),
  name                      varchar(80)  not null,
  email                     varchar(254) not null,
  reason                    varchar(16)  not null,
  service_id                varchar(64),
  message                   text         not null,
  consent_at                timestamptz  not null,
  consent_version           varchar(16)  not null,
  status                    varchar(12)  not null default 'new',
  idempotency_key           varchar(64),
  notified_at               timestamptz,
  notification_attempts     smallint     not null default 0,
  notification_error_code   varchar(40),
  deleted_at                timestamptz,

  constraint contact_messages_reason_chk
    check (reason in ('job', 'freelance', 'other')),
  constraint contact_messages_status_chk
    check (status in ('new', 'read', 'replied', 'archived')),
  constraint contact_messages_name_len_chk
    check (char_length(name) between 2 and 80),
  constraint contact_messages_name_chars_chk
    check (position('<' in name) = 0 and position('>' in name) = 0),
  constraint contact_messages_email_len_chk
    check (char_length(email) between 6 and 254),
  constraint contact_messages_message_len_chk
    check (char_length(message) between 20 and 2000),
  constraint contact_messages_service_chk
    check (service_id is null or service_id ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  constraint contact_messages_consent_version_chk
    check (consent_version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  constraint contact_messages_idempotency_chk
    check (idempotency_key is null or idempotency_key ~ '^[A-Za-z0-9_-]{8,64}$'),
  constraint contact_messages_attempts_chk
    check (notification_attempts between 0 and 5)
);

-- Idempotency of double clicks/retries: partial unique index, used by
-- `insert ... on conflict (idempotency_key) where idempotency_key is not null`.
create unique index if not exists contact_messages_idempotency_key_uq
  on contact_messages (idempotency_key)
  where idempotency_key is not null;

-- Justified by the author's "recent messages" listing and the retention purge.
create index if not exists contact_messages_created_at_idx
  on contact_messages (created_at desc);

-- Justified by the cron retry query (`notified_at is null and deleted_at is null`).
create index if not exists contact_messages_notification_pending_idx
  on contact_messages (created_at)
  where notified_at is null and deleted_at is null;

-- Rate limit state. No relation to contact_messages on purpose: buckets are
-- hashed and short-lived, so they cannot rebuild identities (minimization).
create table if not exists contact_throttle (
  bucket_key    varchar(72) primary key,
  window_start  timestamptz not null,
  hits          smallint    not null,
  expires_at    timestamptz not null,

  constraint contact_throttle_hits_chk check (hits between 0 and 1000)
);

-- Justified by the daily purge `delete from contact_throttle where expires_at < now()`.
create index if not exists contact_throttle_expires_at_idx
  on contact_throttle (expires_at);
