begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(5);

insert into auth.users(id)
values ('a5100000-0000-4000-8000-000000000001'), ('a5100000-0000-4000-8000-000000000002');
insert into private.admin_memberships(user_id) select id from auth.users where id::text like 'a5100000-%';
insert into public.frames(id, category_id, layout_id, name, slug)
select 'a5200000-0000-4000-8000-000000000001', id, 'two', 'Upload quota fixture', 'quota-fixture'
from public.categories where slug = 'minimalist';
insert into public.frame_versions(id, frame_id, version_no, width, height, background_color, license_source)
values ('a5300000-0000-4000-8000-000000000001', 'a5200000-0000-4000-8000-000000000001', 1, 1600, 2400, '#FFFFFF', 'synthetic');

select lives_ok($$select public.r2_reserve_upload('a5100000-0000-4000-8000-000000000001',
  'a5300000-0000-4000-8000-000000000001', 'overlay', 'image/png', 5242880)
  from generate_series(1, 2)$$, 'account can reserve two maximum-size uploads');
select throws_ok($$select public.r2_reserve_upload('a5100000-0000-4000-8000-000000000001',
  'a5300000-0000-4000-8000-000000000001', 'overlay', 'image/png', 5242880)$$,
  'PT429', null, 'third maximum-size upload exceeds the account byte budget');

insert into private.frame_upload_intents(actor_id, frame_id, version_id, kind, content_type, expected_bytes, status)
select 'a5100000-0000-4000-8000-000000000001', 'a5200000-0000-4000-8000-000000000001',
  'a5300000-0000-4000-8000-000000000001', 'thumbnail', 'image/png', 1, 'cleaned' from generate_series(1, 3);
select throws_ok($$select public.r2_reserve_upload('a5100000-0000-4000-8000-000000000001',
  'a5300000-0000-4000-8000-000000000001', 'thumbnail', 'image/png', 1)$$,
  'PT429', null, 'recent cleaned reservations still count towards URL issue rate');

insert into private.frame_upload_intents(actor_id, frame_id, version_id, kind, content_type, expected_bytes, created_at)
select 'a5100000-0000-4000-8000-000000000001', 'a5200000-0000-4000-8000-000000000001',
  'a5300000-0000-4000-8000-000000000001', 'overlay', 'image/png', 5242880, now() - interval '2 days'
  from generate_series(1, 8);
select throws_ok($$select public.r2_reserve_upload('a5100000-0000-4000-8000-000000000002',
  'a5300000-0000-4000-8000-000000000001', 'thumbnail', 'image/png', 1)$$,
  'PT429', null, 'staging budget applies across accounts');

delete from private.frame_upload_intents where frame_id = 'a5200000-0000-4000-8000-000000000001';
with versions as (
  insert into public.frame_versions(frame_id, version_no, width, height, background_color, license_source)
  select 'a5200000-0000-4000-8000-000000000001', n, 1600, 2400, '#FFFFFF', 'synthetic'
  from generate_series(2, 101) n returning id
)
insert into public.frame_version_assets(frame_version_id, kind, object_key, content_type, file_size, width, height, sha256)
select id, 'overlay', 'quota-fixture/' || id, 'image/png', 5242880, 1600, 2400, repeat('a', 64) from versions;
select throws_ok($$select public.r2_reserve_upload('a5100000-0000-4000-8000-000000000002',
  'a5300000-0000-4000-8000-000000000001', 'thumbnail', 'image/png', 1)$$,
  'PT429', null, 'managed-frame budget accounts for stored assets');

select * from finish();
rollback;
