import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const allowedOrigins = new Set([
  Deno.env.get('APP_ORIGIN'),
  'https://gliadormorapea1-rgb.github.io',
  'http://localhost:5173',
].filter((origin): origin is string => Boolean(origin)));
const cors = (origin: string | null) => ({
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
  ...(origin && allowedOrigins.has(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
});
const reply = (body: unknown, request: Request, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(request.headers.get('Origin')), 'Content-Type': 'application/json' } });
const clean = (value: unknown, max = 5000) => typeof value === 'string' ? value.trim().slice(0, max) : '';

const formats: Record<string, string> = {
  study_guide: 'Return {"title":"...","markdown":"..."} with a complete, structured Arabic study guide using headings, key points, comparisons, and exam notes.',
  mind_map: 'Return {"title":"...","root":"...","branches":[{"title":"...","children":["..."]}]} as a hierarchical mind map. 4-8 branches.',
  flashcards: 'Return {"title":"...","cards":[{"front":"...","back":"..."}]} with 12-20 useful question/answer cards.',
  quiz: 'Return {"title":"...","questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"..."}]} with 10-15 MCQs. answerIndex is zero-based.',
  slides: 'Return {"title":"...","slides":[{"title":"...","bullets":["..."],"speakerNotes":"..."}]} with 8-12 presentation slides.',
  infographic: 'Return {"title":"...","subtitle":"...","sections":[{"heading":"...","items":["..."]}],"takeaway":"..."} with concise visual-ready sections.',
  audio_script: 'Return {"title":"...","script":"..."} as a natural two-presenter educational podcast script in Arabic, with host labels and clear transitions. This is a script, not generated audio.',
  video_storyboard: 'Return {"title":"...","scenes":[{"title":"...","visual":"...","narration":"..."}]} as a scene-by-scene video storyboard. This is a storyboard, not generated video.',
  data_table: 'Return {"title":"...","columns":["..."],"rows":[["..."]]} as a useful comparison or summary table.',
};

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') {
    if (origin && !allowedOrigins.has(origin)) return new Response('Origin not allowed.', { status: 403, headers: { Vary: 'Origin' } });
    return new Response('ok', { headers: cors(origin) });
  }
  if (origin && !allowedOrigins.has(origin)) return reply({ error: 'Origin not allowed.' }, request, 403);
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, request, 405);
  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (contentLength > 80000) return reply({ error: 'محتوى الفصل كبير جدًا؛ اختر فصلًا أقصر.' }, request, 413);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const geminiKey = Deno.env.get('GEMINI_API_KEY');
  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
  if (!supabaseUrl || !anonKey || !geminiKey) return reply({ error: 'خدمة الاستوديو غير مهيأة في Supabase.' }, request, 503);

  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) return reply({ error: 'سجّل الدخول أولًا لاستخدام الاستوديو.' }, request, 401);
  const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) return reply({ error: 'جلسة الدخول غير صالحة؛ سجّل الدخول مرة أخرى.' }, request, 401);

  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return reply({ error: 'صيغة الطلب غير صحيحة.' }, request, 400); }
  const artifactType = clean(input.artifactType, 40);
  if (!formats[artifactType]) return reply({ error: 'نوع المحتوى المطلوب غير مدعوم.' }, request, 400);
  const chapter = input.chapter && typeof input.chapter === 'object' ? input.chapter as Record<string, unknown> : {};
  const chapterTitle = clean(chapter.title, 180);
  const chapterSlug = clean(chapter.slug, 120);
  const description = clean(chapter.description, 1200);
  const blocks = Array.isArray(chapter.blocks) ? chapter.blocks.slice(0, 500) : [];
  const sourceLines: string[] = [];
  for (const raw of blocks) {
    if (!raw || typeof raw !== 'object') continue;
    const block = raw as Record<string, unknown>;
    const type = clean(block.type, 20);
    if (type === 'heading' || type === 'paragraph' || type === 'callout') {
      const value = clean(block.text, 5000);
      if (value) sourceLines.push((type === 'heading' ? '\n## ' : type === 'callout' ? '\nملاحظة: ' : '') + value);
    } else if (type === 'list' && Array.isArray(block.items)) {
      for (const item of block.items.slice(0, 60)) {
        if (item && typeof item === 'object') {
          const value = clean((item as Record<string, unknown>).text, 1200);
          if (value) sourceLines.push('- ' + value);
        }
      }
    } else if (type === 'table' && Array.isArray(block.headers) && Array.isArray(block.rows)) {
      sourceLines.push('\nجدول: ' + block.headers.map((x) => clean(x, 200)).join(' | '));
      for (const row of block.rows.slice(0, 40)) if (Array.isArray(row)) sourceLines.push(row.map((x) => clean(x, 400)).join(' | '));
    } else if (type === 'image') {
      const caption = clean(block.caption, 500);
      if (caption) sourceLines.push('وصف صورة في المصدر: ' + caption);
    }
  }
  const sourceText = sourceLines.join('\n').slice(0, 36000);
  if (!chapterTitle || sourceText.length < 100) return reply({ error: 'لم أجد محتوى كافيًا في الفصل لإنشاء المادة التعليمية.' }, request, 400);

  const system = `أنت محرر علمي ومصمم مواد تعليمية متخصص في صحة وأمراض الدواجن. أنشئ المحتوى اعتمادًا على المصدر المقدم فقط. أجب بالعربية العلمية الواضحة مع شرح مصري بسيط عند الحاجة.
قواعد إلزامية:
- لا تخترع أعراضًا أو آفات أو نتائج معملية أو جرعات أو فترات سحب أو مراجع.
- لا تضف معلومات غير موجودة بالمصدر على أنها حقائق مؤكدة. إذا احتجت توضيحًا غير موجود، اكتب "غير موضح في المصدر".
- حافظ على الفروق بين العلامات السريرية والآفات والتشخيص المعملي والوقاية والعلاج.
- إذا كان المصدر غير كافٍ لنقطة ما، اذكر ذلك بوضوح.
- أخرج JSON صالحًا فقط، دون Markdown fences أو أي نص خارج JSON.`;
  const prompt = `نوع المخرج: ${artifactType}\nالمواصفات المطلوبة: ${formats[artifactType]}\n\nعنوان الفصل: ${chapterTitle}\nالرابط المرجعي الداخلي: /chapter/${chapterSlug}\nوصف الفصل: ${description}\n\nمحتوى المصدر:\n${sourceText}`;
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'x-goog-api-key': geminiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 7000, responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(90000),
    });
    if (!upstream.ok) {
      const raw = await upstream.text();
      let providerMessage = '';
      try { providerMessage = JSON.parse(raw)?.error?.message || ''; } catch { /* ignore */ }
      console.error('[poultry-learning-studio] Gemini failed', { status: upstream.status, model, providerMessage: providerMessage.slice(0, 240) });
      if (upstream.status === 429) return reply({ error: 'وصلنا لحد الاستخدام المجاني في Gemini. انتظر إعادة ضبط الحصة ثم حاول؛ لم يتم تفعيل الدفع.' }, request, 429);
      if (upstream.status === 403) return reply({ error: 'الوصول المجاني إلى Gemini غير متاح حاليًا لهذا المشروع. لم يتم تفعيل Billing.' }, request, 403);
      return reply({ error: 'تعذر إنشاء المادة حاليًا (رمز ' + upstream.status + ').' }, request, 502);
    }
    const result = await upstream.json();
    const rawText = result?.candidates?.[0]?.content?.parts?.map((part: { text?: unknown }) => typeof part.text === 'string' ? part.text : '').filter(Boolean).join('\n').trim();
    if (!rawText) return reply({ error: 'لم يصل محتوى صالح من النموذج. حاول مرة أخرى.' }, request, 502);
    let artifact: Record<string, unknown>;
    try { artifact = JSON.parse(rawText); } catch {
      const start = rawText.indexOf('{');
      const end = rawText.lastIndexOf('}');
      if (start < 0 || end <= start) return reply({ error: 'النموذج لم يرجع بنية JSON صالحة؛ حاول مرة أخرى.' }, request, 502);
      try { artifact = JSON.parse(rawText.slice(start, end + 1)); } catch { return reply({ error: 'تعذر قراءة تنسيق المادة الناتجة؛ حاول مرة أخرى.' }, request, 502); }
    }
    return reply({
      model,
      artifactType,
      chapterSlug,
      chapterTitle,
      artifact: { ...artifact, title: clean(artifact.title, 240) || chapterTitle },
      sourceManifest: [{ type: 'encyclopedia_chapter', title: chapterTitle, ref: '/chapter/' + chapterSlug }],
    }, request);
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.error('[poultry-learning-studio] Request failed', { errorName, model });
    return reply({ error: 'تعذر الاتصال بخدمة إنشاء المحتوى. حاول مرة أخرى.' }, request, 502);
  }
});
