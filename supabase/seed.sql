-- Local-only synthetic catalog. Storage uploads the paired PNG files from config.toml.
insert into public.categories (slug, name, sort_order) values
  ('korean', 'Hàn Quốc', 0), ('vintage', 'Vintage', 1), ('minimalist', 'Minimalist', 2),
  ('polaroid', 'Polaroid', 3), ('seasonal', 'Theo mùa và lễ hội', 4), ('couple', 'Cặp đôi', 5)
on conflict (slug) do nothing;

do $$
declare
  fixture record;
  frame_id uuid;
  version_id uuid;
  columns integer;
  rows integer;
begin
  for fixture in
    select * from (values
      (1, 'korean', 'four', 'Seoul Paper', '#FAF6EE'),
      (2, 'vintage', 'three', 'Amber Film', '#EAE3D5'),
      (3, 'minimalist', 'two', 'Quiet White', '#FFFDF9'),
      (4, 'polaroid', 'six', 'Instant Grid', '#F4ECE0'),
      (5, 'seasonal', 'four', 'Winter Pine', '#234B35'),
      (6, 'couple', 'two', 'Rose Pair', '#F5E2DF')
    ) as samples(n, category, layout, title, color)
    join public.layouts l on l.id = samples.layout
  loop
    frame_id := ('10000000-0000-4000-8000-' || lpad(fixture.n::text, 12, '0'))::uuid;
    version_id := ('20000000-0000-4000-8000-' || lpad(fixture.n::text, 12, '0'))::uuid;
    insert into public.frames (id, category_id, layout_id, name, slug)
      select frame_id, id, fixture.layout, fixture.title, fixture.category || '-fixture'
      from public.categories where slug = fixture.category
      on conflict (id) do nothing;
    if not found then continue; end if;
    insert into public.frame_versions (id, frame_id, version_no, width, height,
      background_color, overlay_path, thumbnail_path, license_source)
    values (version_id, frame_id, 1, 800 * fixture.aspect_w, 2400, fixture.color,
      concat(frame_id, '/', version_id, '/overlay.png'),
      concat(frame_id, '/', version_id, '/thumbnail.png'), 'CC0-1.0 · supabase/fixtures/README.md');

    columns := case when fixture.photo_count = 6 then 2 else 1 end;
    rows := fixture.photo_count / columns;
    insert into public.frame_slots (frame_version_id, slot_index, x, y, w, h)
      select version_id, i, 0.06 + (i % columns) * 0.46, 0.04 + (i / columns) * (0.90 / rows),
        case when columns = 2 then 0.42 else 0.88 end, 0.90 / rows - 0.03
      from generate_series(0, fixture.photo_count - 1) as i;

    -- The local seed is trusted. Fixture bytes are loaded separately by Storage.
    update public.frame_versions set published_at = now() where id = version_id;
    update public.frames set status = 'published', published_version_id = version_id where id = frame_id;
  end loop;
end;
$$;
