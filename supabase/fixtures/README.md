# Local frame fixtures

The PNG overlays and thumbnails in `frame-public/` are original geometric test fixtures released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Paths and transparent slots match `supabase/seed.sql`. The thumbnails use solid synthetic colors in each slot. These fixtures are for local/test and contain no portraits or assets copied from Stitch.

The six pairs cover one sample per category and all four layouts in the legacy storage, RLS and R2 import tests. The fixture importer targets only a disposable local database and the explicitly approved R2 development buckets. Production frames use the runtime R2 catalog. Check release exports with `npm run check:production-images`.
