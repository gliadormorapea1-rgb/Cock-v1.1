import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { ANATOMY_REFERENCE_AR } from './anatomy_reference.ts';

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

const readProviderError = (raw: string) => {
  try {
    const parsed = JSON.parse(raw);
    const err = parsed?.error ?? parsed;
    return {
      message: typeof err?.message === 'string' ? err.message.slice(0, 500) : 'No provider message supplied.',
      status: typeof err?.status === 'string' ? err.status.slice(0, 100) : undefined,
      code: typeof err?.code === 'number' || typeof err?.code === 'string' ? err.code : undefined,
    };
  } catch {
    return { message: 'Gemini returned a non-JSON error response.' };
  }
};

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
  if (origin && !allowedOrigins.has(origin)) return json({ error: 'Origin not allowed.' }, request, 403);
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, request, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const geminiKey = Deno.env.get('GEMINI_API_KEY');
  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite';

  if (!supabaseUrl || !anonKey || !geminiKey) {
    return json({ error: 'Gemini service is not configured. Check GEMINI_API_KEY in Supabase Secrets.' }, request, 503);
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
  try {
    incoming = await request.formData();
  } catch {
    return json({ error: 'Expected multipart form data.' }, request, 400);
  }

  const files = incoming.getAll('images').filter((item): item is File => item instanceof File);
  if (files.length < 1 || files.length > 4) return json({ error: 'Upload between 1 and 4 images.' }, request, 400);

  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  for (const file of files) {
    if (!allowedTypes.has(file.type)) return json({ error: 'Only JPEG, PNG, and WebP images are accepted.' }, request, 415);
    if (file.size < 1 || file.size > 8 * 1024 * 1024) return json({ error: 'Each image must be no larger than 8 MB.' }, request, 413);
  }

  try {
    const parts: Array<Record<string, unknown>> = [{
      text: 'أنت مساعد بيطري متخصص في تحليل صور التشريح العياني للدواجن. حلّل كل صورة بشكل مستقل باستخدام imageIndex المحدد قبلها. مهمتك لها قسمان منفصلان: (1) جرد كل عضو أو تركيب تشريحي يمكن رؤيته فعلًا في الصورة، حتى لو لم تظهر عليه آفة؛ (2) تسجيل الآفات العيانية الواضحة فقط في findings.\n\nفي organs أدرج كل عضو مميز بصريًا، عنصرًا منفصلًا لكل عضو ولكل صورة. افحص بقدر ما تسمح الصورة: الكبد، القلب، الرئتان، الأكياس الهوائية إذا كانت ظاهرة، القصبة الهوائية، المريء، الحوصلة، المعدة الغدية، القانصة، الطحال، البنكرياس، الاثنا عشر، الصائم، اللفائفي، الأعوران، القولون/المستقيم، الكليتان، المبايض/قناة البيض في الأنثى، الخصيتان في الذكر، جراب فابريشيوس، الجلد، عضلات الصدر، المفاصل، والأوتار. هذه قائمة استرشادية وليست طلبًا لاختراع أعضاء غير موجودة. لا تذكر عضوًا لمجرد أنه متوقع تشريحيًا.\n\nلكل عضو أخرج imageIndex وorgan بالعربية وorganEn بالإنجليزية وvisibility بإحدى القيم clear أو partial أو unclear وcondition بإحدى القيم no_visible_lesion أو lesion أو cannot_assess وdescription بالعربية. استخدم clear إذا كان العضو ظاهرًا ويمكن تمييزه، partial إذا ظهر جزء منه فقط، unclear إذا كان هناك تركيب محتمل لكن لا يمكن تحديده. استخدم no_visible_lesion فقط إذا كان العضو واضحًا بما يكفي ولا تظهر عليه آفة عيانية في الصورة؛ هذا لا يعني إثبات سلامته. استخدم lesion إذا ظهرت آفة واضحة، واكتب وصفها في description وكذلك lesionDescription. استخدم cannot_assess إذا كانت الصورة لا تسمح بتقييم حالة العضو. لا تصف عضوًا غير ظاهر بأنه غائب أو سليم. لا تكرر العضو نفسه في الصورة الواحدة إلا إذا كانت هناك أجزاء منفصلة واضحة (مثل الأعورين) واذكر ذلك.\n\nفي findings أخرج الآفات العيانية الواضحة فقط، مع imageIndex وlabel وorgan وkind="gross" وnote. يجب أن تتطابق الآفة مع العضو نفسه. لا تشخّص مرضًا ولا تستنتج سببًا أو تغيرات مجهرية. فرّق بين نزيف/جلطات الأعورين وآفات الأمعاء الدقيقة، ولا تحدد جزءًا من الأمعاء إلا إذا أمكن تمييزه. لا تخترع إفرازات أو ترسبات ليفية أو زرقة أو احتقانًا. كل النصوص المعروضة بالعربية، مع إبقاء الأسماء العلمية اللاتينية عند الحاجة. لا تستخدم درجات ثقة رقمية.\n\nأخرج JSON صالحًا فقط بهذا الشكل: {"organs":[{"imageIndex":0,"organ":"الكبد","organEn":"Liver","visibility":"clear","condition":"no_visible_lesion","description":"ظاهر ويمكن تمييزه؛ لا تظهر آفة عيانية واضحة في الجزء المصوّر.","lesionDescription":""}],"findings":[{"imageIndex":0,"label":"وصف الآفة","organ":"اسم العضو","kind":"gross","note":"الدليل المرئي وحدود التقييم"}]}. إذا لم تتعرف على أي عضو، أخرج organs فارغة. إذا لم تظهر آفات واضحة، أخرج findings فارغة. لا تخلط بين قائمة الأعضاء وقائمة الآفات.'
    }];
    parts.push({ text: ANATOMY_REFERENCE_AR });

    for (let imageIndex = 0; imageIndex < files.length; imageIndex++) {
      const file = files[imageIndex];
      parts.push({ text: `IMAGE_MARKER imageIndex=${imageIndex}; filename=${file.name || "unnamed"}` });
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      parts.push({
        inlineData: {
          mimeType: file.type,
          data: btoa(binary),
        },
      });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    let upstream: Response;
    try {
      upstream = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'x-goog-api-key': geminiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
        signal: AbortSignal.timeout(60000),
      });
    } catch (error) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      console.error('[poultry-image-triage] Gemini fetch failed', { errorName, model });
      return json({ error: 'Could not reach Gemini. Please try again.' }, request, 502);
    }

    if (!upstream.ok) {
      const providerError = readProviderError(await upstream.text());
      console.error('[poultry-image-triage] Gemini rejected request', {
        status: upstream.status,
        model,
        providerStatus: providerError.status,
        providerCode: providerError.code,
        providerMessage: providerError.message,
      });

      if (upstream.status === 429) {
        return json({
          error: 'The free Gemini quota or rate limit has been reached. Please wait for the quota to reset.',
          diagnostic: { kind: 'free_quota_exhausted', providerStatus: 429 },
        }, request, 429);
      }
      if (upstream.status === 403) {
        return json({
          error: 'Gemini free-tier access is unavailable for this Google AI Studio project. Billing was not enabled.',
          diagnostic: { kind: 'free_tier_unavailable', providerStatus: 403 },
        }, request, 403);
      }
      if (upstream.status === 400 || upstream.status === 404) {
        return json({
          error: 'Gemini rejected the model or request configuration. Check the configured Gemini model.',
          diagnostic: { kind: 'gemini_request_rejected', providerStatus: upstream.status },
        }, request, 502);
      }
      return json({
        error: 'Gemini could not process the image request.',
        diagnostic: { kind: 'provider_error', providerStatus: upstream.status },
      }, request, 502);
    }

    const response = await upstream.json();
    const textParts = response?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: unknown }) => typeof part.text === 'string' ? part.text : '')
      .filter(Boolean) ?? [];
    const contentText = textParts.join('\n').trim();
    if (!contentText) {
      console.error('[poultry-image-triage] Gemini returned no text', {
        model,
        finishReason: response?.candidates?.[0]?.finishReason,
      });
      return json({ error: 'Gemini returned no usable analysis. Please try another image.' }, request, 502);
    }

    let result: Record<string, unknown>;
    try {
      result = JSON.parse(contentText);
    } catch {
      console.error('[poultry-image-triage] Gemini returned invalid JSON', { model });
      return json({ error: 'Gemini returned an invalid analysis format.' }, request, 502);
    }
    if (!Array.isArray(result.findings) || !Array.isArray(result.organs)) return json({ error: 'Gemini returned an invalid analysis format.' }, request, 502);

    const findings = result.findings
      .filter((item: unknown): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        typeof (item as { label?: unknown }).label === 'string' &&
        typeof (item as { kind?: unknown }).kind === 'string' &&
        (item as { kind: string }).kind.trim().toLowerCase() === 'gross' &&
        Number.isInteger((item as { imageIndex?: unknown }).imageIndex) &&
        (item as { imageIndex: number }).imageIndex >= 0 &&
        (item as { imageIndex: number }).imageIndex < files.length
      )
      .slice(0, files.length * 4)
      .map((item: Record<string, unknown>) => ({
        imageIndex: Number(item.imageIndex),
        label: String(item.label).slice(0, 240),
        organ: typeof item.organ === 'string' ? item.organ.slice(0, 120) : undefined,
        kind: 'gross',
        note: typeof item.note === 'string' ? item.note.slice(0, 1000) : undefined,
      }));

    const organs = result.organs
      .filter((item: unknown): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && !Array.isArray(item) &&
        typeof (item as { organ?: unknown }).organ === 'string' &&
        Number.isInteger((item as { imageIndex?: unknown }).imageIndex) &&
        (item as { imageIndex: number }).imageIndex >= 0 &&
        (item as { imageIndex: number }).imageIndex < files.length &&
        ['clear', 'partial', 'unclear'].includes(String((item as { visibility?: unknown }).visibility)) &&
        ['no_visible_lesion', 'lesion', 'cannot_assess'].includes(String((item as { condition?: unknown }).condition))
      )
      .slice(0, files.length * 30)
      .map((item: Record<string, unknown>) => ({
        imageIndex: Number(item.imageIndex),
        organ: String(item.organ).slice(0, 120),
        organEn: typeof item.organEn === 'string' ? item.organEn.slice(0, 120) : '',
        visibility: String(item.visibility),
        condition: String(item.condition),
        description: typeof item.description === 'string' ? item.description.slice(0, 700) : '',
        lesionDescription: typeof item.lesionDescription === 'string' ? item.lesionDescription.slice(0, 500) : '',
      }));
    return json({ model, organs, findings }, request);
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.error('[poultry-image-triage] Request processing failed', { errorName, model });
    return json({ error: 'Image analysis request failed.' }, request, 502);
  }
});