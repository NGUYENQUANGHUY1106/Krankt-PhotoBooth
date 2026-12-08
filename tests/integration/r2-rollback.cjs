const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync, execSync } = require('node:child_process');

const base = 'http://127.0.0.1:56521';
const origin = 'https://pub-9101e25d37ac4f71a6745ad6e0f2d984.r2.dev';
const local = JSON.parse(execSync('npx.cmd --no-install supabase status --workdir .expo/b304-sandbox -o json', {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
}));
assert.equal(local.API_URL, base);
function manifest() {
  const sql = `select coalesce(json_agg(row_to_json(a) order by a.frame_version_id, a.kind), '[]'::json)
    from public.frame_version_assets a
    where a.frame_version_id::text ~ '^20000000-0000-4000-8000-00000000000[1-6]$';`;
  const rows = JSON.parse(execFileSync('docker.exe', ['exec', '-i', 'supabase_db_krankt-photobooth-b304-sandbox',
    'psql', '-X', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1'], {
    input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'],
  }));
  assert.equal(rows.length, 12);
  assert.equal(new Set(rows.map((row) => row.frame_version_id)).size, 6);
  return rows;
}

async function read(url, asset) {
  const result = await fetch(url, { signal: AbortSignal.timeout(15000) });
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('content-type')?.split(';')[0], asset.content_type);
  const body = new Uint8Array(await result.arrayBuffer());
  assert.equal(body.byteLength, asset.file_size);
  assert.equal(createHash('sha256').update(body).digest('hex'), asset.sha256);
}

async function check(rows, preferLegacy) {
  for (const row of rows) {
    const safeKey = /^(?:frames|thumbnails)\/([a-f0-9-]{36})\/([a-f0-9-]{36})\/([a-f0-9]{64})\.png$/.exec(row.object_key);
    assert.ok(safeKey && safeKey[2] === row.frame_version_id && safeKey[3] === row.sha256);
    const url = preferLegacy
      ? `${base}/storage/v1/object/public/frame-public/${safeKey[1]}/${safeKey[2]}/${row.kind}.png`
      : `${origin}/${row.object_key}`;
    await read(url, row);
  }
}

async function main() {
  const rows = manifest();
  await check(rows, false);
  await check(rows, true);
  await check(rows, false);
  assert.deepEqual(manifest(), rows);
  console.log('Rollback rehearsal: R2 → legacy → R2. 12/12 objects matched SHA-256, byte length and MIME at every step; manifest unchanged.');
}
main().catch((error) => {
  console.error('Rollback rehearsal failed:', error.name,
    error.stack?.split('\n').find((line) => line.includes('r2-rollback.cjs'))?.trim() ?? '');
  process.exitCode = 1;
});
