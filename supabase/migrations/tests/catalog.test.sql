begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

select is((select count(*) from public.layouts), 4::bigint, 'four canonical layouts');
select is((select count(distinct category_id) from public.frames where status = 'published'), 6::bigint, 'six published categories');
select is((select count(distinct layout_id) from public.frames where status = 'published'), 4::bigint, 'all layouts have a published fixture');
select is((
  select count(*) from public.frames f join public.layouts l on l.id = f.layout_id
  where (select count(*) from public.frame_slots s where s.frame_version_id = f.published_version_id) = l.photo_count
), 6::bigint, 'fixtures have the correct number of slots');
select is((select public from storage.buckets where id = 'frame-drafts'), false, 'draft bucket is private');
select is((select public from storage.buckets where id = 'frame-public'), true, 'public bucket permits object downloads');

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-000000000001', 'user@example.invalid'),
  ('30000000-0000-4000-8000-000000000002', 'admin@example.invalid');
insert into private.admin_memberships (user_id) values ('30000000-0000-4000-8000-000000000002');

insert into public.frames(id, category_id, layout_id, name, slug)
select '40000000-0000-4000-8000-000000000001', id, 'two', 'Draft test', 'draft-test'
from public.categories where slug = 'minimalist';
insert into public.frame_versions (id, frame_id, version_no, width, height, background_color, thumbnail_path, license_source)
values ('50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001',
  1, 1600, 2400, '#FFFFFF',
  '40000000-0000-4000-8000-000000000001/50000000-0000-4000-8000-000000000001/thumbnail.png', 'test fixture');

select throws_ok($$update public.frames set published_version_id = '20000000-0000-4000-8000-000000000002'
  where slug = 'korean-fixture'$$, '23503', null, 'published pointer cannot cross frames');
select throws_ok($$update public.frame_versions set width = 2 where id = '20000000-0000-4000-8000-000000000001'$$,
  '23514', null, 'published version trigger protects even privileged updates');
select throws_ok($$delete from public.frame_slots where frame_version_id = '20000000-0000-4000-8000-000000000001'$$,
  '23514', null, 'published slot trigger protects even privileged deletes');

set local role anon;
select throws_ok('select * from public.frames', '42501', null, 'anon cannot select catalog');
select throws_ok('select * from public.profiles', '42501', null, 'anon cannot select profiles');
select is((select count(*) from storage.objects where bucket_id = 'frame-drafts'), 0::bigint, 'anon cannot list drafts');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = '30000000-0000-4000-8000-000000000001';
select is((select count(*) from public.profiles), 1::bigint, 'user sees one profile');
select is((select id from public.profiles), '30000000-0000-4000-8000-000000000001'::uuid, 'user sees own profile');
select is((select count(*) from public.frames), 6::bigint, 'user sees published frames only');
select is((select count(*) from public.frame_versions), 6::bigint, 'user sees current versions only');
select is((select count(*) from public.frame_slots), 21::bigint, 'user sees current slots only');
select throws_ok($$insert into public.categories(slug, name) values ('denied', 'Denied')$$, '42501', null, 'user cannot insert catalog data');
select throws_ok('select * from private.admin_memberships', '42501', null, 'user cannot read memberships');
select throws_ok($$insert into private.admin_memberships(user_id) values ('30000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'user cannot promote self');
select throws_ok($$insert into storage.objects(bucket_id, name) values ('frame-drafts', 'denied.png')$$,
  '42501', null, 'user cannot upload drafts');
select throws_ok($$insert into storage.objects(bucket_id, name) values ('frame-public', 'denied.png')$$,
  '42501', null, 'user cannot write public objects');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = '30000000-0000-4000-8000-000000000002';
select is((select count(*) from public.frames), 7::bigint, 'admin sees draft metadata');
select lives_ok($$update public.frames set name = 'Edited draft' where slug = 'draft-test'$$, 'admin can edit draft');
select throws_ok($$update public.frames set status = 'archived' where slug = 'draft-test'$$,
  '42501', null, 'admin cannot directly write status');
select throws_ok($$update public.frame_versions set published_at = now() where version_no = 1$$,
  '42501', null, 'admin cannot seal versions directly');
select throws_ok($$select public.publish_frame(null, null, null, null)$$, '42501', null, 'admin cannot call service RPC directly');
select lives_ok($$insert into storage.objects (bucket_id, name)
  values ('frame-drafts', '40000000-0000-4000-8000-000000000001/50000000-0000-4000-8000-000000000001/thumbnail.png')$$,
  'admin can write a configured draft path');
select is((select count(*) from storage.objects where bucket_id = 'frame-drafts'), 1::bigint, 'admin sees draft object');
select throws_ok($$insert into storage.objects(bucket_id, name) values ('frame-drafts', 'outside-draft.png')$$,
  '42501', null, 'admin cannot write a path outside a draft version');
select throws_ok($$insert into storage.objects(bucket_id, name) values ('frame-public', 'direct-admin.png')$$,
  '42501', null, 'admin client cannot write public objects');
select lives_ok($$insert into public.frame_slots (frame_version_id, slot_index, x, y, w, h) values
  ('50000000-0000-4000-8000-000000000001', 0, .05, .05, .9, .45),
  ('50000000-0000-4000-8000-000000000001', 1, .05, .40, .9, .45)$$, 'admin can edit draft slots');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = '30000000-0000-4000-8000-000000000001';
select is((select count(*) from storage.objects where bucket_id = 'frame-drafts'), 0::bigint, 'user cannot see an existing admin draft object');
reset role;

set local role service_role;
select throws_ok($$select public.publish_frame('30000000-0000-4000-8000-000000000001',
  '40000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000001')$$, '42501', null, 'service RPC checks actor membership');
select throws_ok($$select public.publish_frame('30000000-0000-4000-8000-000000000002',
  '40000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000001')$$, '23514', 'Slot count, order or overlap is invalid', 'publish rejects overlapping slots');
update public.frame_slots set y = .52 where slot_index = 1 and frame_version_id = '50000000-0000-4000-8000-000000000001';
select throws_ok($$select public.publish_frame('30000000-0000-4000-8000-000000000002',
  '40000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000001')$$, '23514', 'Approved public asset missing or invalid', 'publish rejects missing public asset');
-- Synthetic object metadata for the SQL test, rolled back below.
insert into storage.objects (bucket_id, name, metadata) values ('frame-public',
  '40000000-0000-4000-8000-000000000001/50000000-0000-4000-8000-000000000001/thumbnail.png',
  '{"mimetype":"image/png","size":200}');
select is(public.publish_frame('30000000-0000-4000-8000-000000000002',
  '40000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000001'), '50000000-0000-4000-8000-000000000001'::uuid, 'publish sets the current version');
select is(public.publish_frame('30000000-0000-4000-8000-000000000002',
  '40000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000001'), '50000000-0000-4000-8000-000000000001'::uuid, 'identical replay succeeds');
select throws_ok($$select public.publish_frame('30000000-0000-4000-8000-000000000002',
  '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000001')$$, '23505', null, 'request ID cannot be reused for a different version');
reset role;

update public.categories set is_active = false where slug = 'minimalist';
update public.layouts set enabled = false where id = 'four';
delete from private.admin_memberships where user_id = '30000000-0000-4000-8000-000000000002';
set local role authenticated;
set local "request.jwt.claim.sub" = '30000000-0000-4000-8000-000000000002';
select is((select count(*) from public.frames), 3::bigint, 'inactive category and disabled layout hide published frames');
select is((select count(*) from public.frame_versions), 3::bigint, 'versions follow active catalog');
select is((select count(*) from public.frame_slots), 11::bigint, 'slots follow active catalog');
select is((select count(*) from storage.objects where bucket_id = 'frame-drafts'), 0::bigint, 'revocation removes draft access');
reset role;

select * from finish();
rollback;
