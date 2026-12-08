create or replace function public.r2_reserve_upload(p_actor_id uuid, p_version_id uuid, p_kind text, p_content_type text, p_bytes integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare version public.frame_versions%rowtype; intent private.frame_upload_intents%rowtype;
begin
  perform private.r2_assert_admin(p_actor_id);
  if p_kind is null or p_kind not in ('thumbnail', 'overlay') or private.r2_extension(p_content_type) is null
    or (p_kind = 'overlay' and p_content_type <> 'image/png') or p_bytes is null or p_bytes < 1
    or p_bytes > (case when p_kind = 'overlay' then 5242880 else 512000 end) then
    raise exception using errcode = '22023', message = 'Invalid image reservation';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('kranktr2:quota', 0));
  select * into version from public.frame_versions where id = p_version_id for update;
  if not found or version.published_at is not null or version.thumbnail_path is not null or version.overlay_path is not null then
    raise exception using errcode = '22023', message = 'R2 draft version required';
  end if;
  if (select count(*) from private.frame_upload_intents where actor_id = p_actor_id and created_at > now() - interval '1 day') >= 20
    or (select count(*) from private.frame_upload_intents where actor_id = p_actor_id and status = 'reserved' and expires_at > now()) >= 5
    or (select count(*) from private.frame_upload_intents
        where actor_id = p_actor_id and created_at > now() - interval '1 minute') >= 5
    or (select coalesce(sum(expected_bytes::bigint * 2), 0) from private.frame_upload_intents
        where actor_id = p_actor_id and status <> 'cleaned') + p_bytes * 2 > 26214400
    or (select coalesce(sum(file_size::bigint), 0) from public.frame_version_assets)
      + (select coalesce(sum(expected_bytes::bigint * 3), 0) from private.frame_upload_intents where status <> 'cleaned')
      + p_bytes * 3 > 524288000
    -- Incoming bytes and their verified copy can coexist until cleanup.
    or (select coalesce(sum(expected_bytes::bigint * 2), 0) from private.frame_upload_intents where status <> 'cleaned') + p_bytes * 2 > 104857600 then
    raise exception using errcode = 'PT429', message = 'Upload budget exceeded';
  end if;
  insert into private.frame_upload_intents(actor_id, version_id, frame_id, kind, content_type, expected_bytes)
  values (p_actor_id, version.id, version.frame_id, p_kind, p_content_type, p_bytes) returning * into intent;
  return private.r2_upload_json(intent);
end;
$$;
