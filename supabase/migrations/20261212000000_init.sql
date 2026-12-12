-- =====================================================================
-- APF – KCFA 2026 Online Voting Platform
-- Initial schema: tables, constraints, row level security, secure RPCs,
-- audit logging, storage buckets and realtime publication.
--
-- Security model (summary)
--   * Visitors (anon) can READ active contestants, active categories and
--     public competition settings. They cannot write anything directly.
--   * Vote submissions go through the Next.js server, which calls
--     submit_vote_transaction() with the service-role key. The amount is
--     computed here, never taken from the browser.
--   * Only admins (rows in admin_users) can review payments, and only via
--     admin_approve_transaction() / admin_reject_transaction().
--   * contestants.total_votes can only change inside the approval
--     function (column privileges + a guard trigger).
--   * Payment accounts, settings and admin users are super-admin only.
--   * Every admin write is recorded in admin_audit_log (append-only).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Admin users and role helpers
-- ---------------------------------------------------------------------
create table public.admin_users (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  role        text not null default 'admin' check (role in ('super_admin', 'admin')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  created_by  uuid references auth.users (id) on delete set null
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid() and is_active
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid() and is_active and role = 'super_admin'
  );
$$;

-- ---------------------------------------------------------------------
-- 1. Categories
-- ---------------------------------------------------------------------
create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique check (char_length(name) between 2 and 80),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description  text check (char_length(description) <= 500),
  sort_order   integer not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. Payment accounts
--    contestants.payment_account_id = NULL  -> use the default account
--    contestants.payment_account_id = X     -> use exactly account X
--                                             (never falls back to default)
-- ---------------------------------------------------------------------
create table public.payment_accounts (
  id              uuid primary key default gen_random_uuid(),
  label           text not null check (char_length(label) between 2 and 60),
  bank_name       text not null check (char_length(bank_name) between 2 and 60),
  account_number  text not null check (account_number ~ '^[0-9]{10}$'),
  account_name    text not null check (char_length(account_name) between 2 and 100),
  is_default      boolean not null default false,
  is_active       boolean not null default true,
  notes           text check (char_length(notes) <= 500),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint default_account_must_be_active check (not is_default or is_active)
);

create unique index payment_accounts_single_default
  on public.payment_accounts ((true)) where is_default;
create unique index payment_accounts_bank_number_unique
  on public.payment_accounts (lower(bank_name), account_number);

-- ---------------------------------------------------------------------
-- 3. Contestants
-- ---------------------------------------------------------------------
create table public.contestants (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name                text not null check (char_length(name) between 2 and 120),
  real_name           text check (char_length(real_name) <= 120),
  category_id         uuid references public.categories (id) on delete set null,
  short_description   text check (char_length(short_description) <= 220),
  bio                 text check (char_length(bio) <= 5000),
  photo_url           text check (char_length(photo_url) <= 1000),
  photo_path          text check (char_length(photo_path) <= 500),
  social_url          text check (char_length(social_url) <= 300),
  payment_account_id  uuid references public.payment_accounts (id) on delete restrict,
  is_active           boolean not null default true,
  is_featured         boolean not null default false,
  sort_order          integer not null default 0,
  total_votes         bigint not null default 0 check (total_votes >= 0),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index contestants_active_votes_idx on public.contestants (is_active, total_votes desc);
create index contestants_category_idx on public.contestants (category_id);

-- ---------------------------------------------------------------------
-- 4. Competition settings (single row, id = 1)
-- ---------------------------------------------------------------------
create table public.competition_settings (
  id                         smallint primary key default 1 check (id = 1),
  competition_name           text not null default 'KCFA – Kogi Creative Frame Award 2026',
  short_name                 text not null default 'KCFA 2026',
  tagline                    text default 'Celebrating the frames, faces and creative brands of Kogi State.',
  vote_price                 integer not null default 100 check (vote_price between 1 and 1000000),
  min_votes                  integer not null default 1 check (min_votes >= 1),
  max_votes_per_transaction  integer not null default 10000 check (max_votes_per_transaction between 1 and 1000000),
  voting_open                boolean not null default true,
  voting_starts_at           timestamptz,
  voting_closes_at           timestamptz,
  results_published          boolean not null default false,
  results_published_at       timestamptz,
  announcement               text check (char_length(announcement) <= 300),
  whatsapp_number            text check (whatsapp_number is null or whatsapp_number ~ '^[0-9]{10,15}$'),
  contact_email              text,
  contact_phone              text,
  instagram_url              text,
  facebook_url               text,
  x_url                      text,
  tiktok_url                 text,
  youtube_url                text,
  updated_at                 timestamptz not null default now(),
  constraint votes_range check (max_votes_per_transaction >= min_votes)
);

insert into public.competition_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 5. Vote transactions (one per bank-transfer submission)
-- ---------------------------------------------------------------------
create table public.vote_transactions (
  id                         uuid primary key default gen_random_uuid(),
  reference_code             text not null unique check (reference_code ~ '^KCFA-[A-Z0-9]{8}$'),
  bank_reference             text not null check (char_length(bank_reference) between 4 and 64),
  bank_reference_normalized  text generated always as
                               (upper(regexp_replace(bank_reference, '[^A-Za-z0-9]', '', 'g'))) stored,
  contestant_id              uuid not null references public.contestants (id) on delete restrict,
  voter_name                 text not null check (char_length(voter_name) between 2 and 100),
  voter_email                text not null check (voter_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  voter_phone                text check (char_length(voter_phone) <= 20),
  sender_account_name        text check (char_length(sender_account_name) <= 100),
  vote_quantity              integer not null check (vote_quantity > 0),
  unit_price                 integer not null check (unit_price > 0),
  amount                     bigint not null,
  payment_account_id         uuid not null references public.payment_accounts (id) on delete restrict,
  payment_bank_name          text not null,
  payment_account_number     text not null,
  payment_account_name       text not null,
  receipt_path               text not null,
  receipt_mime_type          text not null check (receipt_mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  receipt_size_bytes         integer not null check (receipt_size_bytes between 1 and 5242880),
  status                     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  submitted_at               timestamptz not null default now(),
  reviewed_at                timestamptz,
  reviewed_by                uuid references auth.users (id) on delete set null,
  review_note                text check (char_length(review_note) <= 500),
  approved_at                timestamptz,
  ip_hash                    text,
  user_agent                 text check (char_length(user_agent) <= 400),
  constraint amount_matches_quantity check (amount = vote_quantity::bigint * unit_price),
  constraint review_state_consistent check (
       (status = 'pending'  and reviewed_at is null     and approved_at is null)
    or (status = 'approved' and reviewed_at is not null and approved_at is not null)
    or (status = 'rejected' and reviewed_at is not null and approved_at is null)
  )
);

-- A bank transaction reference can back at most one live (pending/approved)
-- submission. A rejected submission frees the reference for a corrected retry.
create unique index vote_transactions_bank_ref_live_unique
  on public.vote_transactions (bank_reference_normalized)
  where status in ('pending', 'approved');

create index vote_transactions_status_idx on public.vote_transactions (status, submitted_at desc);
create index vote_transactions_contestant_idx on public.vote_transactions (contestant_id);
create index vote_transactions_email_idx on public.vote_transactions (lower(voter_email), submitted_at desc);
create index vote_transactions_ip_idx on public.vote_transactions (ip_hash, submitted_at desc);

-- ---------------------------------------------------------------------
-- 6. Approved votes ledger (one row per approved transaction)
-- ---------------------------------------------------------------------
create table public.approved_votes (
  id              uuid primary key default gen_random_uuid(),
  transaction_id  uuid not null unique references public.vote_transactions (id) on delete restrict,
  contestant_id   uuid not null references public.contestants (id) on delete restrict,
  votes           integer not null check (votes > 0),
  amount          bigint not null check (amount > 0),
  approved_by     uuid references auth.users (id) on delete set null,
  approved_at     timestamptz not null default now()
);

create index approved_votes_contestant_idx on public.approved_votes (contestant_id);
create index approved_votes_time_idx on public.approved_votes (approved_at desc);

-- ---------------------------------------------------------------------
-- 7. Admin audit log (append-only)
-- ---------------------------------------------------------------------
create table public.admin_audit_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid,
  actor_email  text,
  action       text not null,
  entity_type  text not null,
  entity_id    text,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index admin_audit_log_time_idx on public.admin_audit_log (created_at desc);

-- =====================================================================
-- Triggers
-- =====================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
create trigger payment_accounts_updated_at before update on public.payment_accounts
  for each row execute function public.set_updated_at();
create trigger contestants_updated_at before update on public.contestants
  for each row execute function public.set_updated_at();
create trigger competition_settings_updated_at before update on public.competition_settings
  for each row execute function public.set_updated_at();

-- Generic audit trigger: records who changed what on admin-managed tables.
create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old      jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new      jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_changes  jsonb := '{}'::jsonb;
  v_key      text;
begin
  if tg_op = 'UPDATE' then
    for v_key in select jsonb_object_keys(v_new) loop
      if v_key not in ('updated_at', 'total_votes')
         and (v_new -> v_key) is distinct from (v_old -> v_key) then
        v_changes := v_changes || jsonb_build_object(
          v_key, jsonb_build_object('from', v_old -> v_key, 'to', v_new -> v_key));
      end if;
    end loop;
    if v_changes = '{}'::jsonb then
      return new;
    end if;
  end if;

  insert into public.admin_audit_log (actor_id, actor_email, action, entity_type, entity_id, details)
  values (
    auth.uid(),
    auth.jwt() ->> 'email',
    lower(tg_op),
    tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'user_id', v_old ->> 'user_id'),
    case tg_op
      when 'INSERT' then jsonb_build_object('record', v_new)
      when 'DELETE' then jsonb_build_object('record', v_old)
      else jsonb_build_object('changes', v_changes)
    end
  );
  return coalesce(new, old);
end;
$$;

create trigger categories_audit after insert or update or delete on public.categories
  for each row execute function public.audit_row_change();
create trigger payment_accounts_audit after insert or update or delete on public.payment_accounts
  for each row execute function public.audit_row_change();
create trigger contestants_audit after insert or update or delete on public.contestants
  for each row execute function public.audit_row_change();
create trigger competition_settings_audit after update on public.competition_settings
  for each row execute function public.audit_row_change();
create trigger admin_users_audit after insert or update or delete on public.admin_users
  for each row execute function public.audit_row_change();

-- Contestant guard:
--  * total_votes can only change inside admin_approve_transaction()
--  * only super admins may set or change a contestant's payment account
create or replace function public.guard_contestant_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_vote_credit boolean := coalesce(current_setting('apf.vote_credit', true), 'off') = 'on';
begin
  if tg_op = 'INSERT' then
    if new.total_votes <> 0 and not v_vote_credit then
      raise exception 'VOTE_COUNT_LOCKED' using hint = 'New contestants always start with 0 votes.';
    end if;
    if new.payment_account_id is not null and auth.uid() is not null and not public.is_super_admin() then
      raise exception 'ONLY_SUPER_ADMIN_CAN_ASSIGN_ACCOUNTS';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.total_votes is distinct from old.total_votes and not v_vote_credit then
      raise exception 'VOTE_COUNT_LOCKED' using hint = 'Votes change only through payment approval.';
    end if;
    if new.payment_account_id is distinct from old.payment_account_id
       and auth.uid() is not null and not public.is_super_admin() then
      raise exception 'ONLY_SUPER_ADMIN_CAN_ASSIGN_ACCOUNTS';
    end if;
  end if;
  return new;
end;
$$;

create trigger contestants_guard before insert or update on public.contestants
  for each row execute function public.guard_contestant_changes();

-- Payment account guard: the default account cannot be deleted.
create or replace function public.guard_payment_account_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.is_default then
    raise exception 'CANNOT_DELETE_DEFAULT_ACCOUNT';
  end if;
  return old;
end;
$$;

create trigger payment_accounts_guard_delete before delete on public.payment_accounts
  for each row execute function public.guard_payment_account_delete();

-- Admin users guard: never remove or demote the last active super admin.
create or replace function public.guard_admin_users()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'super_admin' and old.is_active
     and (tg_op = 'DELETE' or new.role <> 'super_admin' or not new.is_active) then
    if not exists (
      select 1 from public.admin_users
      where role = 'super_admin' and is_active and user_id <> old.user_id
    ) then
      raise exception 'LAST_SUPER_ADMIN';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger admin_users_guard before update or delete on public.admin_users
  for each row execute function public.guard_admin_users();

-- =====================================================================
-- Functions (RPC)
-- =====================================================================

-- Internal: write an audit entry (not callable by clients).
create or replace function public.write_audit(
  p_action text, p_entity_type text, p_entity_id text, p_details jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.admin_audit_log (actor_id, actor_email, action, entity_type, entity_id, details)
  values (auth.uid(), auth.jwt() ->> 'email', p_action, p_entity_type, p_entity_id, coalesce(p_details, '{}'::jsonb));
$$;

-- Is voting open right now?
create or replace function public.voting_is_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select s.voting_open
     and not s.results_published
     and (s.voting_starts_at is null or now() >= s.voting_starts_at)
     and (s.voting_closes_at is null or now() < s.voting_closes_at)
  from public.competition_settings s
  where s.id = 1;
$$;

-- Public: the bank account a visitor must pay into for one contestant.
-- An explicitly assigned account is used exactly (never the default);
-- if that account is inactive, nothing is returned and voting for the
-- contestant is paused until an admin fixes the assignment.
create or replace function public.get_contestant_payment_account(p_contestant_id uuid)
returns table (bank_name text, account_number text, account_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select pa.bank_name, pa.account_number, pa.account_name
  from public.contestants c
  join public.payment_accounts pa
    on pa.id = coalesce(
         c.payment_account_id,
         (select d.id from public.payment_accounts d where d.is_default limit 1)
       )
  where c.id = p_contestant_id
    and c.is_active
    and pa.is_active;
$$;

-- Server-only: record a bank-transfer vote submission as PENDING.
-- Called by the Next.js server with the service-role key after it has
-- validated and stored the receipt. Price and account come from the DB.
create or replace function public.submit_vote_transaction(
  p_reference_code       text,
  p_contestant_id        uuid,
  p_vote_quantity        integer,
  p_expected_amount      bigint,
  p_voter_name           text,
  p_voter_email          text,
  p_voter_phone          text,
  p_sender_account_name  text,
  p_bank_reference       text,
  p_receipt_path         text,
  p_receipt_mime_type    text,
  p_receipt_size_bytes   integer,
  p_ip_hash              text,
  p_user_agent           text
)
returns table (id uuid, reference_code text, amount bigint, status text, submitted_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings  public.competition_settings%rowtype;
  v_account   public.payment_accounts%rowtype;
  v_contestant public.contestants%rowtype;
  v_amount    bigint;
  v_bank_ref  text := trim(p_bank_reference);
  v_norm_ref  text := upper(regexp_replace(trim(p_bank_reference), '[^A-Za-z0-9]', '', 'g'));
  v_id        uuid;
  v_time      timestamptz;
begin
  select * into v_settings from public.competition_settings s where s.id = 1;

  if not public.voting_is_open() then
    raise exception 'VOTING_CLOSED';
  end if;

  if p_vote_quantity is null
     or p_vote_quantity < v_settings.min_votes
     or p_vote_quantity > v_settings.max_votes_per_transaction then
    raise exception 'INVALID_QUANTITY';
  end if;

  select * into v_contestant from public.contestants c where c.id = p_contestant_id and c.is_active;
  if not found then
    raise exception 'CONTESTANT_NOT_FOUND';
  end if;

  select pa.* into v_account
  from public.payment_accounts pa
  where pa.id = coalesce(
          v_contestant.payment_account_id,
          (select d.id from public.payment_accounts d where d.is_default limit 1)
        )
    and pa.is_active;
  if not found then
    raise exception 'NO_PAYMENT_ACCOUNT';
  end if;

  v_amount := p_vote_quantity::bigint * v_settings.vote_price;
  if p_expected_amount is not null and p_expected_amount <> v_amount then
    raise exception 'AMOUNT_MISMATCH';
  end if;

  if char_length(v_norm_ref) < 4 then
    raise exception 'INVALID_BANK_REFERENCE';
  end if;

  if exists (
    select 1 from public.vote_transactions t
    where t.bank_reference_normalized = v_norm_ref and t.status in ('pending', 'approved')
  ) then
    raise exception 'DUPLICATE_BANK_REFERENCE';
  end if;

  if exists (select 1 from public.vote_transactions t where t.reference_code = p_reference_code) then
    raise exception 'DUPLICATE_REFERENCE';
  end if;

  -- Light abuse throttling (per e-mail and per hashed IP, 10-minute window).
  if (select count(*) from public.vote_transactions t
      where lower(t.voter_email) = lower(trim(p_voter_email))
        and t.submitted_at > now() - interval '10 minutes') >= 5 then
    raise exception 'RATE_LIMITED';
  end if;
  if p_ip_hash is not null and (select count(*) from public.vote_transactions t
      where t.ip_hash = p_ip_hash
        and t.submitted_at > now() - interval '10 minutes') >= 15 then
    raise exception 'RATE_LIMITED';
  end if;

  begin
    insert into public.vote_transactions (
      reference_code, bank_reference, contestant_id, voter_name, voter_email, voter_phone,
      sender_account_name, vote_quantity, unit_price, amount, payment_account_id,
      payment_bank_name, payment_account_number, payment_account_name,
      receipt_path, receipt_mime_type, receipt_size_bytes, ip_hash, user_agent
    ) values (
      p_reference_code, v_bank_ref, v_contestant.id, trim(p_voter_name), lower(trim(p_voter_email)),
      nullif(trim(p_voter_phone), ''), nullif(trim(p_sender_account_name), ''),
      p_vote_quantity, v_settings.vote_price, v_amount, v_account.id,
      v_account.bank_name, v_account.account_number, v_account.account_name,
      p_receipt_path, p_receipt_mime_type, p_receipt_size_bytes, p_ip_hash, left(p_user_agent, 400)
    )
    returning vote_transactions.id, vote_transactions.submitted_at into v_id, v_time;
  exception when unique_violation then
    raise exception 'DUPLICATE_BANK_REFERENCE';
  end;

  return query select v_id, p_reference_code, v_amount, 'pending'::text, v_time;
end;
$$;

-- Admin: approve a pending payment and credit the votes (exactly once).
create or replace function public.admin_approve_transaction(p_transaction_id uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx           public.vote_transactions%rowtype;
  v_admin_email  text;
  v_new_total    bigint;
begin
  if not public.is_admin() then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  if (select s.results_published from public.competition_settings s where s.id = 1) then
    raise exception 'RESULTS_PUBLISHED';
  end if;

  select * into v_tx from public.vote_transactions t where t.id = p_transaction_id for update;
  if not found then
    raise exception 'TRANSACTION_NOT_FOUND';
  end if;
  if v_tx.status <> 'pending' then
    raise exception 'ALREADY_REVIEWED';
  end if;

  -- An administrator may not verify a payment they submitted themselves.
  v_admin_email := lower(coalesce(
    (select a.email from public.admin_users a where a.user_id = auth.uid()),
    auth.jwt() ->> 'email', ''));
  if v_admin_email <> '' and lower(v_tx.voter_email) = v_admin_email then
    raise exception 'SELF_APPROVAL_NOT_ALLOWED';
  end if;

  if exists (
    select 1 from public.vote_transactions t
    where t.bank_reference_normalized = v_tx.bank_reference_normalized
      and t.status = 'approved' and t.id <> v_tx.id
  ) then
    raise exception 'DUPLICATE_BANK_REFERENCE';
  end if;

  if v_tx.amount <> v_tx.vote_quantity::bigint * v_tx.unit_price then
    raise exception 'AMOUNT_INVALID';
  end if;

  update public.vote_transactions t
     set status = 'approved',
         reviewed_at = now(),
         approved_at = now(),
         reviewed_by = auth.uid(),
         review_note = nullif(trim(p_note), '')
   where t.id = v_tx.id;

  -- Unique(transaction_id) makes a second credit impossible.
  insert into public.approved_votes (transaction_id, contestant_id, votes, amount, approved_by)
  values (v_tx.id, v_tx.contestant_id, v_tx.vote_quantity, v_tx.amount, auth.uid());

  perform set_config('apf.vote_credit', 'on', true);
  update public.contestants c
     set total_votes = c.total_votes + v_tx.vote_quantity
   where c.id = v_tx.contestant_id
  returning c.total_votes into v_new_total;
  perform set_config('apf.vote_credit', 'off', true);

  perform public.write_audit(
    'approve_payment', 'vote_transactions', v_tx.id::text,
    jsonb_build_object(
      'reference_code', v_tx.reference_code,
      'bank_reference', v_tx.bank_reference,
      'contestant_id', v_tx.contestant_id,
      'votes', v_tx.vote_quantity,
      'amount', v_tx.amount,
      'note', nullif(trim(p_note), '')
    )
  );

  return jsonb_build_object(
    'id', v_tx.id,
    'status', 'approved',
    'votes', v_tx.vote_quantity,
    'contestant_total_votes', v_new_total
  );
end;
$$;

-- Admin: reject a pending payment (no votes are added).
create or replace function public.admin_reject_transaction(p_transaction_id uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx public.vote_transactions%rowtype;
begin
  if not public.is_admin() then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'REASON_REQUIRED';
  end if;

  select * into v_tx from public.vote_transactions t where t.id = p_transaction_id for update;
  if not found then
    raise exception 'TRANSACTION_NOT_FOUND';
  end if;
  if v_tx.status <> 'pending' then
    raise exception 'ALREADY_REVIEWED';
  end if;

  update public.vote_transactions t
     set status = 'rejected',
         reviewed_at = now(),
         reviewed_by = auth.uid(),
         review_note = left(trim(p_reason), 500)
   where t.id = v_tx.id;

  perform public.write_audit(
    'reject_payment', 'vote_transactions', v_tx.id::text,
    jsonb_build_object(
      'reference_code', v_tx.reference_code,
      'bank_reference', v_tx.bank_reference,
      'contestant_id', v_tx.contestant_id,
      'votes', v_tx.vote_quantity,
      'amount', v_tx.amount,
      'reason', left(trim(p_reason), 500)
    )
  );

  return jsonb_build_object('id', v_tx.id, 'status', 'rejected');
end;
$$;

-- Super admin: make one account the default (atomic swap).
create or replace function public.admin_set_default_payment_account(p_account_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_super_admin() then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;
  if not exists (select 1 from public.payment_accounts where id = p_account_id and is_active) then
    raise exception 'ACCOUNT_NOT_FOUND_OR_INACTIVE';
  end if;
  update public.payment_accounts set is_default = false where is_default and id <> p_account_id;
  update public.payment_accounts set is_default = true where id = p_account_id and not is_default;
end;
$$;

-- Admin: dashboard numbers in one round trip.
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_day_start timestamptz := (date_trunc('day', now() at time zone 'Africa/Lagos')) at time zone 'Africa/Lagos';
begin
  if not public.is_admin() then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'contestants_total',    (select count(*) from public.contestants),
    'contestants_active',   (select count(*) from public.contestants where is_active),
    'total_approved_votes', (select coalesce(sum(votes), 0) from public.approved_votes),
    'verified_amount',      (select coalesce(sum(amount), 0) from public.approved_votes),
    'pending_count',        (select count(*) from public.vote_transactions where status = 'pending'),
    'pending_votes',        (select coalesce(sum(vote_quantity), 0) from public.vote_transactions where status = 'pending'),
    'pending_amount',       (select coalesce(sum(amount), 0) from public.vote_transactions where status = 'pending'),
    'approved_count',       (select count(*) from public.vote_transactions where status = 'approved'),
    'rejected_count',       (select count(*) from public.vote_transactions where status = 'rejected'),
    'submissions_total',    (select count(*) from public.vote_transactions),
    'today_approved_votes', (select coalesce(sum(votes), 0) from public.approved_votes where approved_at >= v_day_start),
    'today_submissions',    (select count(*) from public.vote_transactions where submitted_at >= v_day_start),
    'ledger_consistent',    (select coalesce(sum(votes), 0) from public.approved_votes)
                              = (select coalesce(sum(total_votes), 0) from public.contestants),
    'daily', (
      select coalesce(jsonb_agg(d order by d.day), '[]'::jsonb)
      from (
        select (approved_at at time zone 'Africa/Lagos')::date as day,
               sum(votes)::bigint as votes,
               sum(amount)::bigint as amount
        from public.approved_votes
        where approved_at > now() - interval '14 days'
        group by 1
      ) d
    )
  ) into v_result;

  return v_result;
end;
$$;

-- Public: a voter checks the status of their own submission.
create or replace function public.check_vote_status(p_reference_code text, p_email text)
returns table (
  reference_code text,
  status text,
  contestant_name text,
  vote_quantity integer,
  amount bigint,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  rejection_reason text
)
language sql
stable
security definer
set search_path = ''
as $$
  select t.reference_code, t.status, c.name, t.vote_quantity, t.amount,
         t.submitted_at, t.reviewed_at,
         case when t.status = 'rejected' then t.review_note end
  from public.vote_transactions t
  join public.contestants c on c.id = t.contestant_id
  where t.reference_code = upper(trim(p_reference_code))
    and lower(t.voter_email) = lower(trim(p_email));
$$;

-- =====================================================================
-- Privileges
-- Supabase grants broad default privileges to anon/authenticated; tighten.
-- =====================================================================

revoke all on public.admin_users, public.categories, public.payment_accounts, public.contestants,
              public.competition_settings, public.vote_transactions, public.approved_votes,
              public.admin_audit_log
  from anon, authenticated;

-- Read access (rows are still filtered by RLS)
grant select on public.categories, public.contestants, public.competition_settings to anon, authenticated;
grant select on public.admin_users, public.payment_accounts, public.vote_transactions,
                public.approved_votes, public.admin_audit_log to authenticated;

-- Admin writes (rows still filtered by RLS). total_votes is deliberately absent.
grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.payment_accounts to authenticated;
grant insert, update, delete on public.admin_users to authenticated;
grant update on public.competition_settings to authenticated;
grant delete on public.contestants to authenticated;
grant insert (slug, name, real_name, category_id, short_description, bio, photo_url, photo_path,
              social_url, payment_account_id, is_active, is_featured, sort_order)
  on public.contestants to authenticated;
grant update (slug, name, real_name, category_id, short_description, bio, photo_url, photo_path,
              social_url, payment_account_id, is_active, is_featured, sort_order)
  on public.contestants to authenticated;

-- Functions: revoke the default PUBLIC execute, then grant narrowly.
revoke execute on function
  public.is_admin(), public.is_super_admin(), public.write_audit(text, text, text, jsonb),
  public.voting_is_open(), public.get_contestant_payment_account(uuid),
  public.submit_vote_transaction(text, uuid, integer, bigint, text, text, text, text, text, text, text, integer, text, text),
  public.admin_approve_transaction(uuid, text), public.admin_reject_transaction(uuid, text),
  public.admin_set_default_payment_account(uuid), public.admin_dashboard_stats(),
  public.check_vote_status(text, text),
  public.audit_row_change(), public.guard_contestant_changes(), public.guard_admin_users(),
  public.guard_payment_account_delete(), public.set_updated_at()
  from public, anon, authenticated;

-- Row policies on public tables call is_admin(), so visitors must be able to
-- evaluate it (it simply returns false for them).
grant execute on function public.is_admin(), public.is_super_admin() to anon, authenticated;
grant execute on function public.voting_is_open() to anon, authenticated;
grant execute on function public.get_contestant_payment_account(uuid) to anon, authenticated;
grant execute on function public.check_vote_status(text, text) to anon, authenticated;
grant execute on function public.admin_approve_transaction(uuid, text),
                          public.admin_reject_transaction(uuid, text),
                          public.admin_set_default_payment_account(uuid),
                          public.admin_dashboard_stats()
  to authenticated;
grant execute on function
  public.submit_vote_transaction(text, uuid, integer, bigint, text, text, text, text, text, text, text, integer, text, text),
  public.get_contestant_payment_account(uuid), public.voting_is_open()
  to service_role;

-- =====================================================================
-- Row Level Security
-- =====================================================================

alter table public.admin_users          enable row level security;
alter table public.categories           enable row level security;
alter table public.payment_accounts     enable row level security;
alter table public.contestants          enable row level security;
alter table public.competition_settings enable row level security;
alter table public.vote_transactions    enable row level security;
alter table public.approved_votes       enable row level security;
alter table public.admin_audit_log      enable row level security;

-- admin_users
create policy "Admins can read admin list" on public.admin_users
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "Super admins add admins" on public.admin_users
  for insert to authenticated with check (public.is_super_admin());
create policy "Super admins update admins" on public.admin_users
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy "Super admins remove admins" on public.admin_users
  for delete to authenticated using (public.is_super_admin() and user_id <> auth.uid());

-- categories
create policy "Anyone can read active categories" on public.categories
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "Admins insert categories" on public.categories
  for insert to authenticated with check (public.is_admin());
create policy "Admins update categories" on public.categories
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete categories" on public.categories
  for delete to authenticated using (public.is_admin());

-- payment_accounts (never readable by visitors; they use get_contestant_payment_account)
create policy "Admins read payment accounts" on public.payment_accounts
  for select to authenticated using (public.is_admin());
create policy "Super admins insert payment accounts" on public.payment_accounts
  for insert to authenticated with check (public.is_super_admin());
create policy "Super admins update payment accounts" on public.payment_accounts
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy "Super admins delete payment accounts" on public.payment_accounts
  for delete to authenticated using (public.is_super_admin());

-- contestants
create policy "Anyone can read active contestants" on public.contestants
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "Admins insert contestants" on public.contestants
  for insert to authenticated with check (public.is_admin());
create policy "Admins update contestants" on public.contestants
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete contestants" on public.contestants
  for delete to authenticated using (public.is_admin());

-- competition_settings
create policy "Anyone can read settings" on public.competition_settings
  for select to anon, authenticated using (true);
create policy "Super admins update settings" on public.competition_settings
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- vote_transactions / approved_votes / audit log: admin read-only.
-- (All writes happen inside SECURITY DEFINER functions.)
create policy "Admins read transactions" on public.vote_transactions
  for select to authenticated using (public.is_admin());
create policy "Admins read approved votes" on public.approved_votes
  for select to authenticated using (public.is_admin());
create policy "Admins read audit log" on public.admin_audit_log
  for select to authenticated using (public.is_admin());

-- =====================================================================
-- Storage
--   contestant-photos : public bucket, admins upload/replace/delete
--   receipts          : PRIVATE bucket, uploads only by the server
--                       (service role); admins read via signed URLs
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('contestant-photos', 'contestant-photos', true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 5242880,
     array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins upload contestant photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'contestant-photos' and public.is_admin());
create policy "Admins update contestant photos" on storage.objects
  for update to authenticated using (bucket_id = 'contestant-photos' and public.is_admin())
  with check (bucket_id = 'contestant-photos' and public.is_admin());
create policy "Admins delete contestant photos" on storage.objects
  for delete to authenticated using (bucket_id = 'contestant-photos' and public.is_admin());
create policy "Admins read receipts" on storage.objects
  for select to authenticated using (bucket_id = 'receipts' and public.is_admin());

-- =====================================================================
-- Realtime: broadcast contestant changes so leaderboards update live.
-- =====================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'contestants'
    ) then
      execute 'alter publication supabase_realtime add table public.contestants';
    end if;
  end if;
end;
$$;
