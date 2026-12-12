-- =====================================================================
-- APF – KCFA 2026 seed data
-- Run AFTER the migration. Safe to re-run (idempotent upserts).
--
-- Payment arrangement (as instructed by the organisers):
--   * OPay (default)  – used by ALL contestants unless explicitly assigned
--   * Moniepoint      – used ONLY by StrongXMedia
--
-- Categories and nominee descriptions below are starter content inferred
-- from the nominee posters. Edit them in Admin → Contestants / Categories.
-- Vote totals always start at 0; votes are added only by approving payments.
-- =====================================================================

-- Payment accounts ------------------------------------------------------
insert into public.payment_accounts (id, label, bank_name, account_number, account_name, is_default, is_active, notes)
values
  ('a1f0c2d4-0000-4000-8000-000000000001', 'OPay – Default account', 'OPay', '8111234190',
   'Omale Armstrong O.', true, true, 'Default account for every contestant without a specific assignment.'),
  ('a1f0c2d4-0000-4000-8000-000000000002', 'Moniepoint – StrongXMedia', 'Moniepoint', '9114644158',
   'Solomon Ojonugwa David', false, true, 'Exclusive account for StrongXMedia. Never shown for other contestants.')
on conflict (id) do update
  set label = excluded.label,
      bank_name = excluded.bank_name,
      account_number = excluded.account_number,
      account_name = excluded.account_name,
      notes = excluded.notes;

-- Categories --------------------------------------------------------------
insert into public.categories (id, name, slug, description, sort_order)
values
  ('c4a7e0b1-0000-4000-8000-000000000001', 'Frame Brand of the Year', 'frame-brand-of-the-year',
   'Outstanding picture-framing and frame-design brands in Kogi State.', 1),
  ('c4a7e0b1-0000-4000-8000-000000000002', 'Photography & Media Brand of the Year', 'photography-media-brand-of-the-year',
   'Outstanding photography, imagery and creative media brands in Kogi State.', 2)
on conflict (id) do nothing;

-- Contestants ---------------------------------------------------------------
insert into public.contestants
  (id, slug, name, category_id, short_description, bio, photo_url, payment_account_id, is_active, is_featured, sort_order)
values
  ('d7b3f9e2-0000-4000-8000-000000000001', 'marys-framework', 'Mary''s Framework',
   'c4a7e0b1-0000-4000-8000-000000000001',
   'Official KCFA 2026 nominee — Frame Brand of the Year.',
   'Mary''s Framework is an official nominee for KCFA – Kogi Creative Frame Award 2026. Show your support by voting for this brand.',
   '/nominees/marys-framework.jpg', null, true, true, 1),

  ('d7b3f9e2-0000-4000-8000-000000000002', 'favesimagery', 'FavesImagery',
   'c4a7e0b1-0000-4000-8000-000000000002',
   'Official KCFA 2026 nominee — Photography & Media Brand of the Year.',
   'FavesImagery is an official nominee for KCFA – Kogi Creative Frame Award 2026. Show your support by voting for this brand.',
   '/nominees/favesimagery.jpg', null, true, true, 2),

  ('d7b3f9e2-0000-4000-8000-000000000003', 'davids-frame-hub', 'David''s Frame Hub',
   'c4a7e0b1-0000-4000-8000-000000000001',
   'Official KCFA 2026 nominee — Frame Brand of the Year.',
   'David''s Frame Hub is an official nominee for KCFA – Kogi Creative Frame Award 2026. Show your support by voting for this brand.',
   '/nominees/davids-frame-hub.jpg', null, true, true, 3),

  ('d7b3f9e2-0000-4000-8000-000000000004', 'strongxmedia', 'StrongXMedia',
   'c4a7e0b1-0000-4000-8000-000000000002',
   'Official KCFA 2026 nominee — Photography & Media Brand of the Year.',
   'StrongXMedia is an official nominee for KCFA – Kogi Creative Frame Award 2026. Show your support by voting for this brand.',
   '/nominees/strongxmedia.jpg', 'a1f0c2d4-0000-4000-8000-000000000002', true, true, 4),

  ('d7b3f9e2-0000-4000-8000-000000000005', 'faves-frame-world', 'Fave''s Frame World',
   'c4a7e0b1-0000-4000-8000-000000000001',
   'Official KCFA 2026 nominee — Frame Brand of the Year.',
   'Fave''s Frame World is an official nominee for KCFA – Kogi Creative Frame Award 2026. Show your support by voting for this brand.',
   '/nominees/faves-frame-world.jpg', null, true, true, 5),

  ('d7b3f9e2-0000-4000-8000-000000000006', 'sanky-photo', 'Sanky Photo',
   'c4a7e0b1-0000-4000-8000-000000000002',
   'Official KCFA 2026 nominee — Photography & Media Brand of the Year.',
   'Sanky Photo is an official nominee for KCFA – Kogi Creative Frame Award 2026. Show your support by voting for this brand.',
   '/nominees/sanky-photo.jpg', null, true, true, 6)
on conflict (id) do nothing;

-- Make sure the StrongXMedia → Moniepoint rule holds even if the
-- contestant row already existed before this seed ran.
update public.contestants
   set payment_account_id = 'a1f0c2d4-0000-4000-8000-000000000002'
 where slug = 'strongxmedia'
   and payment_account_id is distinct from 'a1f0c2d4-0000-4000-8000-000000000002';
