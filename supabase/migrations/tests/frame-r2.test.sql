begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users(id) values ('a1000000-0000-4000-8000-000000000001'), ('a1000000-0000-4000-8000-000000000002'),
  ('a1000000-0000-4000-8000-000000000003');
insert into private.admin_memberships(user_id) values ('a1000000-0000-4000-8000-000000000001'), ('a1000000-0000-4000-8000-000000000002');
insert into public.frames(id, category_id, layout_id, name, slug)
  select 'a2000000-0000-4000-8000-000000000001', id, 'two', 'R2 test', 'r2-test' from public.categories where slug = 'minimalist';
insert into public.frame_versions(id, frame_id, version_no, width, height, background_color, license_source)
  values ('a3000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 1, 1600, 2400, '#FFFFFF', 'synthetic');
insert into public.frame_slots(frame_version_id, slot_index, x, y, w, h) values
  ('a3000000-0000-4000-8000-000000000001', 0, 0, 0, 1, 0.5), ('a3000000-0000-4000-8000-000000000001', 1, 0, 0.5, 1, 0.5);

set local role anon;
select throws_ok('select * from public.frame_version_assets', '42501', null, 'anon cannot query manifest');
reset role;
set local role authenticated;
set local "request.jwt.claim.sub" = 'a1000000-0000-4000-8000-000000000001';
select throws_ok('select public.r2_claim_cleanup(null)', '42501', null, 'even admin JWT cannot call privileged RPC directly');
select throws_ok('insert into public.frame_version_assets default values', '42501', null, 'client cannot write asset manifest');
reset role;

set local role service_role;
select throws_ok($$select public.r2_reserve_upload('a1000000-0000-4000-8000-000000000003', 'a3000000-0000-4000-8000-000000000001',
  'thumbnail', 'image/png', 100)$$, '42501', null, 'role checked in the database');
select throws_ok($$select public.r2_reserve_upload('a1000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001',
  'overlay', 'image/webp', 100)$$, '22023', null, 'overlay is PNG only');
select throws_ok($$select public.r2_reserve_upload('a1000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001',
  'thumbnail', 'image/png', 512001)$$, '22023', null, 'reject over-budget size');
do $$ begin
  perform set_config('test.r2_thumbnail', public.r2_reserve_upload('a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001', 'thumbnail', 'image/png', 100)->>'id', true);
  perform set_config('test.r2_overlay', public.r2_reserve_upload('a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001', 'overlay', 'image/png', 200)->>'id', true);
end $$;
select throws_ok($$select public.r2_get_upload('a1000000-0000-4000-8000-000000000002', current_setting('test.r2_thumbnail')::uuid)$$,
  'PT404', null, 'another admin cannot claim the first admin upload');
do $$ begin
  for slot in 1..3 loop
    perform public.r2_reserve_upload('a1000000-0000-4000-8000-000000000001',
      'a3000000-0000-4000-8000-000000000001', 'thumbnail', 'image/png', 100);
  end loop;
end $$;
select throws_ok($$select public.r2_reserve_upload('a1000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001',
  'thumbnail', 'image/png', 100)$$, 'PT429', null, 'admin cannot exceed five open reservations');
select throws_ok($$select public.r2_finalize_upload('a1000000-0000-4000-8000-000000000001',
  current_setting('test.r2_overlay')::uuid, 200, 800, 2400, repeat('b',64))$$, '23514', null, 'overlay dimensions must match the frame');
select throws_ok($$select public.r2_finalize_upload('a1000000-0000-4000-8000-000000000001',
  current_setting('test.r2_thumbnail')::uuid, 99, 100, 150, repeat('a',64))$$, '23514', null, 'finalize enforces reserved bytes');
select is(public.r2_finalize_upload('a1000000-0000-4000-8000-000000000001', current_setting('test.r2_thumbnail')::uuid,
  100, 100, 150, repeat('a',64))->>'status', 'verified', 'thumbnail verified');
select is(public.r2_finalize_upload('a1000000-0000-4000-8000-000000000001', current_setting('test.r2_overlay')::uuid,
  200, 1600, 2400, repeat('b',64))->>'status', 'verified', 'overlay verified');
select throws_ok($$select public.r2_finalize_upload('a1000000-0000-4000-8000-000000000001',
  current_setting('test.r2_thumbnail')::uuid, 100, 100, 150, repeat('c',64))$$, '23505', null, 'verified content cannot change');

do $$ begin
  perform set_config('test.r2_lease', public.r2_prepare_publish('a1000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
    current_setting('test.r2_thumbnail')::uuid, current_setting('test.r2_overlay')::uuid)->>'lease', true);
end $$;
select throws_ok($$select public.publish_frame('a1000000-0000-4000-8000-000000000001',
  'a2000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001')$$,
  '23514', null, 'legacy RPC never treats an R2 attempt as committed');
select throws_ok($$select public.r2_commit_publish('a1000000-0000-4000-8000-000000000001',
  'a4000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000099')$$, '23505', null, 'stale lease cannot commit');
reset role;
select is((select count(*) from public.frame_version_assets), 0::bigint, 'no manifest before commit');
select is((select published_version_id from public.frames where slug = 'r2-test'), null::uuid, 'no pointer before commit');

set local role service_role;
select is(public.r2_commit_publish('a1000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
  current_setting('test.r2_lease')::uuid), 'a3000000-0000-4000-8000-000000000001'::uuid, 'commit writes pointer and seals version');
select is(public.r2_commit_publish('a1000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
  current_setting('test.r2_lease')::uuid), 'a3000000-0000-4000-8000-000000000001'::uuid, 'committed operation is idempotent');
select is(public.r2_prepare_publish('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001',
  'a3000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
  current_setting('test.r2_thumbnail')::uuid, current_setting('test.r2_overlay')::uuid)->>'status', 'committed', 'retry after lost response returns ledger');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = 'a1000000-0000-4000-8000-000000000003';
select is((select count(*) from public.frame_version_assets), 2::bigint, 'authenticated user sees current version assets');
reset role;
update public.frames set status = 'archived' where slug = 'r2-test';
set local role authenticated;
select is((select count(*) from public.frame_version_assets), 0::bigint, 'archive hides manifest through catalog RLS');
reset role;

update private.frame_upload_intents set expires_at = now() - interval '1 hour';
set local role service_role;
do $$ begin
  perform set_config('test.r2_cleanup', public.r2_claim_cleanup('a1000000-0000-4000-8000-000000000001')::text, true);
end $$;
select is(current_setting('test.r2_cleanup')::jsonb->>'kind', 'upload', 'expired staging is eligible for cleanup');
select ok(public.r2_finish_cleanup('a1000000-0000-4000-8000-000000000001', 'upload',
  (current_setting('test.r2_cleanup')::jsonb->>'id')::uuid, (current_setting('test.r2_cleanup')::jsonb->>'token')::uuid), 'cleanup completes only with claim token');
reset role;
select is((select count(*) from public.frame_version_assets), 2::bigint, 'staging cleanup leaves public manifest intact');

update private.frame_upload_intents set expires_at = now() + interval '1 hour';
insert into private.frame_r2_publish_attempts(request_id, actor_id, frame_id, version_id, thumbnail_id, assets, lease_until)
  select 'a4000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001',
    v.id, current_setting('test.r2_thumbnail')::uuid,
    jsonb_build_array(jsonb_build_object('object_key', a.object_key), jsonb_build_object('object_key', 'unreferenced-test-key')),
    now() - interval '1 hour'
  from public.frame_versions v join public.frame_version_assets a on a.frame_version_id = v.id
  where v.id = 'a3000000-0000-4000-8000-000000000001' and a.kind = 'thumbnail';
set local role service_role;
do $$ begin
  perform set_config('test.r2_orphans', public.r2_claim_cleanup('a1000000-0000-4000-8000-000000000001')::text, true);
end $$;
select is(current_setting('test.r2_orphans')::jsonb->'keys', '["unreferenced-test-key"]'::jsonb, 'orphan claim excludes committed object keys');
select is(public.r2_finish_cleanup('a1000000-0000-4000-8000-000000000001', 'publish', 'a4000000-0000-4000-8000-000000000002',
  'a4000000-0000-4000-8000-000000000099'), false, 'cleanup generation protects against stale workers');
select ok(public.r2_finish_cleanup('a1000000-0000-4000-8000-000000000001', 'publish', 'a4000000-0000-4000-8000-000000000002',
  (current_setting('test.r2_orphans')::jsonb->>'token')::uuid), 'orphan claim can complete and release its lease');
reset role;

select * from finish();
rollback;
