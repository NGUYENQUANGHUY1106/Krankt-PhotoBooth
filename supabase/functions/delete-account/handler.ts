type DeleteBackend = {
  identify(token: string): Promise<{ id: string; email: string } | null>;
  claim(id: string): Promise<boolean>;
  reauthenticate(email: string, password: string, id: string): Promise<boolean>;
  remove(id: string): Promise<boolean>;
};

export function accountDeletion(backend: DeleteBackend, allowedOrigins: Set<string>) {
  return async (request: Request) => {
    const origin = request.headers.get('origin');
    if (origin && !allowedOrigins.has(origin)) return new Response(null, { status: 403 });
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });
    if (origin) headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Headers', 'authorization, apikey, content-type, x-client-info');
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers });
    const reply = (status: number) => Response.json({ ok: status === 200 }, { status, headers });
    const token = request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (!token) return reply(401);
    try {
      const user = await backend.identify(token);
      if (!user) return reply(401);
      const reader = request.body?.getReader();
      if (!reader) return reply(400);
      let raw = '';
      let bytes = 0;
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 1024) { await reader.cancel(); return reply(413); }
        raw += decoder.decode(value, { stream: true });
      }
      let input;
      try { input = JSON.parse(raw + decoder.decode()); } catch { return reply(400); }
      if (!input || input.confirm !== true || typeof input.password !== 'string' ||
          !input.password || Object.keys(input).some((key) => !['confirm', 'password'].includes(key))) return reply(400);
      if (!await backend.claim(user.id)) return reply(429);
      if (!await backend.reauthenticate(user.email, input.password, user.id)) return reply(403);
      return reply(await backend.remove(user.id) ? 200 : 503);
    } catch {
      return reply(503);
    }
  };
}
