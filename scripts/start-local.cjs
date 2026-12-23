const { execFileSync, spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { networkInterfaces } = require('node:os');
const { createConnection } = require('node:net');
const { parseEnv } = require('node:util');

const cli = 'node_modules/supabase/dist/supabase.js';
const workdir = '.expo/b304-sandbox';
const fixtures = 'supabase/fixtures/frame-public';
const stackId = 'krankt-photobooth-b304-sandbox';
const privateIp = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
const cliOutput = (args) => execFileSync(process.execPath, [cli, ...args, '--workdir', workdir],
  { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
const localEnv = existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {};
const r2Origin = process.env.EXPO_PUBLIC_R2_PUBLIC_BASE_URL ?? localEnv.EXPO_PUBLIC_R2_PUBLIC_BASE_URL ?? localEnv.R2_PUBLIC_BASE_URL ??
  'https://pub-9101e25d37ac4f71a6745ad6e0f2d984.r2.dev';

function prepareStack() {
  const dir = join(workdir, 'supabase');
  mkdirSync(dir, { recursive: true });
  const config = join(dir, 'config.toml');
  if (!existsSync(config)) {
    writeFileSync(config, readFileSync('supabase/config.toml', 'utf8')
      .replace('krankt-photobooth-b303', stackId).replace(/\b5632([0-4])\b/g, '5652$1'));
  }
  for (const path of ['migrations', 'fixtures', 'seed.sql']) {
    cpSync(join('supabase', path), join(dir, path), { recursive: true });
  }
  const contents = readFileSync(config, 'utf8');
  const apiConfig = contents.split(/\r?\n(?=\[)/).find((section) => section.startsWith('[api]'));
  const port = Number(apiConfig?.match(/^port\s*=\s*(\d+)\s*(?:#.*)?$/m)?.[1]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Set a valid [api] port in the Local sandbox config.');
  }
  const updated = contents.replace(/(^\[auth\.email\][^[]*?^enable_confirmations[ \t]*=[ \t]*)true\b/m, '$1false');
  if (updated !== contents) writeFileSync(config, updated);
  return port;
}

function verifyLocalStack(local, apiPort) {
  if (local.API_URL !== `http://127.0.0.1:${apiPort}` || !local.PUBLISHABLE_KEY?.startsWith('sb_publishable_') || !local.SERVICE_ROLE_KEY) {
    throw new Error('Expected an isolated Supabase Local stack.');
  }
}

async function isSignupAutoConfirmed(local) {
  const response = await fetch(local.API_URL + '/auth/v1/settings', {
    headers: { apikey: local.PUBLISHABLE_KEY }, signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('Supabase Local Auth settings are unavailable.');
  return (await response.json()).mailer_autoconfirm === true;
}

function portInUse(port, host) {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host });
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => resolve(false));
  });
}

async function registerAssets(local) {
  const headers = {
    apikey: local.SERVICE_ROLE_KEY, Authorization: 'Bearer ' + local.SERVICE_ROLE_KEY,
    'Content-Type': 'application/json',
  };
  for (const frame of readdirSync(fixtures)) {
    for (const version of readdirSync(join(fixtures, frame))) {
      const assets = await Promise.all(['thumbnail', 'overlay'].map(async (kind) => {
        const name = kind + '.png';
        const bytes = readFileSync(join(fixtures, frame, version, name));
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        const prefix = kind === 'overlay' ? 'frames' : 'thumbnails';
        const response = await fetch(`${r2Origin}/${prefix}/${frame}/${version}/${sha256}.png`,
          { signal: AbortSignal.timeout(12_000), redirect: 'error' });
        if (!response.ok || response.headers.get('content-type') !== 'image/png' ||
            createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex') !== sha256) {
          throw new Error('R2 fixture failed its public MIME or checksum check.');
        }
        return { kind, content_type: 'image/png', sha256, file_size: bytes.length,
          width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), legacy_path: `${frame}/${version}/${name}` };
      }));
      const mirrored = await fetch(local.API_URL + '/rest/v1/rpc/r2_mirror_legacy', {
        method: 'POST', headers, body: JSON.stringify({ p_version_id: version, p_assets: assets }),
      });
      if (!mirrored.ok) throw new Error('The Local database could not register a verified R2 fixture.');
    }
  }
}

async function main() {
  const [mode, address] = process.argv.slice(2);
  if (!['web', 'iphone', 'verify'].includes(mode)) throw new Error('Choose a supported Local launch mode.');
  if (mode === 'iphone' && (!address || !privateIp.test(address) ||
      !Object.values(networkInterfaces()).flat().some((item) => item?.family === 'IPv4' && item.address === address))) {
    throw new Error('Pass the private IPv4 address of this computer on the iPhone Wi-Fi network.');
  }
  if (mode !== 'verify') {
    const port = mode === 'web' ? 8081 : 8083;
    const occupied = await Promise.all(['127.0.0.1', '::1'].map((host) => portInUse(port, host)));
    if (occupied.some(Boolean)) throw new Error(`Port ${port} is already in use. Stop the previous Metro instance and retry.`);
  }
  const assetOrigin = new URL(r2Origin);
  if (assetOrigin.protocol !== 'https:' || assetOrigin.origin !== r2Origin) throw new Error('Set an HTTPS R2 public origin without a trailing slash.');
  let dockerOs;
  try {
    dockerOs = execFileSync('docker', ['info', '--format', '{{.OSType}}'],
      { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 10_000 }).trim();
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('Docker was not found. Install Docker Desktop and reopen PowerShell.');
    throw new Error('Docker Engine is unavailable. Open Docker Desktop, wait for Engine running, then rerun this command.');
  }
  if (dockerOs !== 'linux') throw new Error('Supabase Local requires Linux containers. Switch Docker Desktop to Linux containers and retry.');
  const apiPort = prepareStack();
  let local;
  try {
    local = JSON.parse(cliOutput(['status', '-o', 'json']));
  } catch {
    // The sandbox may be stopped.
  }
  if (local) {
    verifyLocalStack(local, apiPort);
    if (!await isSignupAutoConfirmed(local)) {
      console.log('Restarting the Local sandbox to disable signup confirmation without resetting data…');
      cliOutput(['stop', '--project-id', stackId]);
      local = undefined;
    }
  }
  if (!local) {
    console.log('Starting the Local Supabase stack…');
    try {
      cliOutput(['start', '--exclude', 'studio,edge-runtime,imgproxy,supavisor']);
      local = JSON.parse(cliOutput(['status', '-o', 'json']));
    } catch {
      throw new Error('Supabase Local could not start. Check the Supabase containers and logs in Docker Desktop, then rerun this command.');
    }
    verifyLocalStack(local, apiPort);
    if (!await isSignupAutoConfirmed(local)) throw new Error('Supabase Local is still requiring signup confirmation.');
  }
  execFileSync('docker', ['exec', '-i', `supabase_db_${stackId}`, 'psql', '-U', 'postgres', '-1', '-v', 'ON_ERROR_STOP=1'],
    { input: readFileSync('supabase/seed.sql'), stdio: ['pipe', 'pipe', 'pipe'] });
  await registerAssets(local);
  console.log('Supabase Local ready. Catalog seeded and R2 thumbnail/overlay checksums verified.');
  if (mode === 'verify') return;

  const env = { ...process.env, EXPO_NO_DOTENV: '1', EXPO_PUBLIC_R2_PUBLIC_BASE_URL: r2Origin,
    EXPO_PUBLIC_SUPABASE_URL: mode === 'iphone' ? `http://${address}:${apiPort}` : local.API_URL,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
    EXPO_PUBLIC_LOCAL_API_PORT: String(apiPort),
    EXPO_PUBLIC_LOCAL_SIGNUP_WITHOUT_CONFIRMATION: '1',
    EXPO_PUBLIC_LOCAL_LAN: mode === 'iphone' ? '1' : '0' };
  if (mode === 'iphone') env.REACT_NATIVE_PACKAGER_HOSTNAME = address;
  const args = mode === 'iphone' ? ['--go', '--lan', '--port', '8083'] : ['--web', '--localhost', '--port', '8081'];
  if (process.argv.includes('--clear')) args.push('--clear');
  const metro = spawn(process.execPath, ['node_modules/expo/bin/cli', 'start', ...args], { env, stdio: 'inherit' });
  metro.on('exit', (code) => { process.exitCode = code ?? 1; });
}

main().catch((error) => {
  console.error(error.code || error.status ? 'Local setup failed. Check Docker, Supabase and the R2 fixture origin.' : error.message);
  process.exitCode = 1;
});
