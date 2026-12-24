import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const allowedOrigins = new Set([
  Deno.env.get('APP_ORIGIN'),
  'https://gliadormorapea1-rgb.github.io',
  'http://localhost:5173',
].filter((origin): origin is string => Boolean(origin)));

const corsHeaders = (origin: string | null): Record<string, string> => {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
  if (origin && allowedOrigins.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
};

const json = (body: unknown, request: Request, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders(request.headers.get('Origin')), 'Content-Type': 'application/json' },
});

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(origin) });
  }
  if (origin && !allowedOrigins.has(origin)) return json({ error: 'Origin not allowed.' }, request, 403);
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, request, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const providerUrl = Deno.env.get('VISION_API_URL');
  const providerKey = Deno.env.get('VISION_API_KEY');
  if (!supabaseUrl || !anonKey || !providerUrl || !providerKey) {
    return json({ error: 'Vision service is not configured on the server.' }, request, 503);
  }

  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) return json({ error: 'Authentication required.' }, request, 401);
  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) return json({ error: 'Invalid session.' }, request, 401);

  let incoming: FormData;
  try { incoming = await request.formData(); }
  catch { return json({ error: 'Expected multipart form data.' }, request, 400); }
  const files = incoming.getAll('images').filter((item): item is File => item instanceof File);
  if (files.length < 1 || files.length > 4) return json({ error: 'Upload between 1 and 4 images.' }, request, 400);
  const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
  for (const file of files) {
    if (!allowed.has(file.type)) return json({ error: 'Only JPEG, PNG, and WebP images are accepted.' }, request, 415);
    if (file.size < 1 || file.size > 8 * 1024 * 1024) return json({ error: 'Each image must be no larger than 8 MB.' }, request, 413);
  }

  const outbound = new FormData();
  for (const file of files) outbound.append('images', file, file.name);
  outbound.append('task', 'poultry_gross_lesion_triage');
  outbound.append('constraints', 'Describe only visible gross clinical findings and anatomical lesions. Return findings only when kind is exactly "gross". Exclude histopathology, histology, microscopy, and microscopic findings entirely. Do not diagnose disease from images alone. Return JSON {model, findings:[{label, organ, kind, confidence, note}]} with kind="gross" for every finding.');
  try {
    const upstream = await fetch(providerUrl, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + providerKey, Accept: 'application/json' },
      body: outbound,
      signal: AbortSignal.timeout(60000),
    });
    if (!upstream.ok) return json({ error: 'Image provider returned status ' + upstream.status }, request, 502);
    const result = await upstream.json();
    if (!result || !Array.isArray(result.findings)) return json({ error: 'Image provider returned an invalid response.' }, request, 502);

    // Require an explicit gross classification; never silently relabel an unknown or microscopic finding.
    const findings = result.findings
      .filter((item: unknown): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        typeof (item as { label?: unknown }).label === 'string' &&
        typeof (item as { kind?: unknown }).kind === 'string' &&
        (item as { kind: string }).kind.trim().toLowerCase() === 'gross'
      )
      .slice(0, 30)
      .map((item: Record<string, unknown>) => ({
        label: String(item.label).slice(0, 240),
        organ: typeof item.organ === 'string' ? item.organ.slice(0, 120) : undefined,
        kind: 'gross',
        confidence: typeof item.confidence === 'number' && Number.isFinite(item.confidence)
          ? Math.max(0, Math.min(1, item.confidence)) : undefined,
        note: typeof item.note === 'string' ? item.note.slice(0, 1000) : undefined,
      }));
    return json({ model: typeof result.model === 'string' ? result.model.slice(0, 120) : 'Vision provider', findings }, request);
  } catch {
    return json({ error: 'Could not reach the configured image provider.' }, request, 502);
  }
});
