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
const clean = (value: unknown, max = 4000) => typeof value === 'string' ? value.trim().slice(0, max) : '';

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') {
    if (origin && !allowedOrigins.has(origin)) return new Response('Origin not allowed.', { status: 403, headers: { Vary: 'Origin' } });
    return new Response('ok', { headers: cors(origin) });
  }
  if (origin && !allowedOrigins.has(origin)) return reply({ error: 'Origin not allowed.' }, request, 403);
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, request, 405);
  if (Number(request.headers.get('Content-Length') || 0) > 96000) return reply({ error: 'المحادثة كبيرة جدًا؛ اختصر الرسائل السابقة.' }, request, 413);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const geminiKey = Deno.env.get('GEMINI_API_KEY');
  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
  if (!supabaseUrl || !anonKey || !geminiKey) return reply({ error: 'خدمة المحادثة غير مهيأة في Supabase.' }, request, 503);

  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) return reply({ error: 'سجّل الدخول أولًا لاستخدام المساعد.' }, request, 401);
  const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) return reply({ error: 'جلسة الدخول غير صالحة؛ سجّل الدخول مرة أخرى.' }, request, 401);

  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return reply({ error: 'صيغة الطلب غير صحيحة.' }, request, 400); }
  const messages = Array.isArray(input.messages) ? input.messages.slice(-16) : [];
  const contents = messages
    .filter((item: unknown) => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
    .map((item: Record<string, unknown>) => ({ role: item.role === 'assistant' ? 'model' : 'user', parts: [{ text: clean(item.content) }] }))
    .filter((item: { parts: { text: string }[] }) => item.parts[0].text.length > 0);
  if (!contents.length || contents[contents.length - 1].role !== 'user') return reply({ error: 'اكتب رسالة قبل الإرسال.' }, request, 400);
  if (contents.some((item: { parts: { text: string }[] }) => item.parts[0].text.length > 4000)) return reply({ error: 'الرسالة الواحدة أطول من الحد المسموح.' }, request, 413);

  const lastUserMessage = contents.filter((item: { role: string }) => item.role === 'user').slice(-1)[0]?.parts[0].text || '';
  const asksFeedMarket = /سعر|أسعار|بكام|بكم|بورصة|خامات|عليقة|علف|تغذية|تكلفة|الطن|الكيلو|ذرة|صويا|ردة|برسيم|عباد الشمس/i.test(lastUserMessage);
  let marketPriceContext = '';
  if (asksFeedMarket) {
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (serviceRoleKey) {
      const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
      const { data: marketRows, error: marketError } = await admin
        .from('feed_market_prices')
        .select('market_name,price_egp_ton,price_egp_kg,source_name,source_url,market_date,fetched_at,source_note')
        .order('market_name');
      const { data: userWorkspace, error: workspaceError } = await admin
        .from('poultry_feed_workspaces').select('payload').eq('user_id', userData.user.id).maybeSingle();
      if (workspaceError) console.error('[poultry-assistant-chat] user feed workspace lookup failed', workspaceError.message);
      const savedIngredients = Array.isArray(userWorkspace?.payload?.ingredients) ? userWorkspace.payload.ingredients : [];
      const manualOverrides = savedIngredients.filter((item: Record<string, unknown>) =>
        typeof item.priceSource === 'string' && item.priceSource.includes('يدوي') &&
        Number.isFinite(Number(item.priceEgpKg)) && Number(item.priceEgpKg) > 0
      );
      const manualLines = manualOverrides.map((item: Record<string, unknown>) =>
        '- ' + clean(item.name, 100) + ': ' + Number(item.priceEgpKg).toFixed(2) +
        ' جنيه/كجم (سعر يدوي أدخله المستخدم، تاريخ: ' + clean(item.priceUpdatedAt, 20) + ')'
      );
      if (marketError) {
        console.error('[poultry-assistant-chat] market price lookup failed', marketError.message);
        marketPriceContext = ['لا توجد بيانات أسعار سوق متاحة حاليًا؛ لا تخمّن أي سعر.', ...manualLines].join('\\n');
      } else if (marketRows?.length) {
        const latestFetchedAt = marketRows.reduce((latest, row) => row.fetched_at > latest ? row.fetched_at : latest, '');
        const isStale = !latestFetchedAt || Date.now() - new Date(latestFetchedAt).getTime() > 36 * 60 * 60 * 1000;
        const lines = marketRows.map((row) =>
          '- ' + clean(row.market_name, 100) + ': ' +
          Number(row.price_egp_ton).toLocaleString('en') + ' جنيه/طن (' +
          Number(row.price_egp_kg).toFixed(2) + ' جنيه/كجم)، تاريخ النشرة: ' + clean(row.market_date, 20)
        );
        marketPriceContext = [
          'بيانات أسعار خامات الأعلاف المتاحة من قاعدة الأسعار الحالية:',
          ...lines,
          ...(manualLines.length ? ['أسعار يدوية خاصة بهذا المستخدم، وهي التي تُقدّم على سعر السوق للخامة نفسها:', ...manualLines] : []),
          'المصدر: ' + clean(marketRows[0].source_name, 120) + ' — ' + clean(marketRows[0].source_url, 300),
          'هذه نشرة سوق خاصة استرشادية وليست تسعيرة رسمية من البورصة السلعية المصرية؛ قد تختلف الأسعار حسب المنشأ والكمية والنقل والمحافظة.',
          isStale ? 'تنبيه: آخر جلب أقدم من 36 ساعة؛ اذكر أن الأسعار قديمة ولا تقدمها كسعر اليوم.' : 'آخر جلب للبيانات: ' + latestFetchedAt,
          'لا تحوّل سعر كسب الصويا 44% إلى سعر كسب 48%، ولا تستنتج سعر خامة غير موجودة في القائمة.',
        ].join('\\n');
      } else {
        marketPriceContext = ['لا توجد بيانات أسعار سوق مخزنة حاليًا؛ لا تخمّن أي سعر، واذكر أن التحديث لم يصل بعد.', ...manualLines].join('\\n');
      }
    } else {
      marketPriceContext = 'تعذر الوصول إلى قاعدة أسعار السوق حاليًا؛ لا تخمّن أي سعر أو تصفه بأنه سعر اليوم.';
    }
  }

  const system = `أنت المساعد الحواري العلمي داخل تطبيق Cock-v1.1 المتخصص في الدواجن والطب البيطري وإدارة القطيع والتشريح والأمراض والتغذية والتحصين والتشخيص المعملي. أجب بالعربية الواضحة، ويمكنك استخدام اللهجة المصرية إذا استخدمها السائل. اشرح خطوة بخطوة وبأسلوب تعليمي.
قواعد الدقة:
- ميّز بين المعلومة العامة، وملاحظة المستخدم، والاحتمال التشخيصي، ونتيجة الفحص المؤكدة.
- لا تخترع أعراضًا أو آفات أو نتائج PCR/ELISA/زرع أو مراجع أو بيانات غير مذكورة.
- عند مناقشة حالة مرضية، اذكر الاحتمالات التفريقية بدل الجزم، واطلب البيانات الناقصة الضرورية عند الحاجة. لا تقدم تشخيصًا نهائيًا من وصف نصي أو صورة واحدة.
- عند السؤال عن دواء أو جرعة أو فترة سحب، لا تخترع جرعات أو فترات سحب؛ وضح أن الاختيار يعتمد على التشخيص والمنتج والترخيص المحلي.
- نبه للطبيب البيطري/المعمل عند النفوق المرتفع أو الاشتباه بمرض واجب الإبلاغ أو خطر على الصحة العامة.
- لا تعتبر العضو سليمًا لمجرد عدم ذكره، ولا تخلط بين الآفات المتشابهة.
- كن صريحًا إذا لم تكن متأكدًا، وصحح الفرضية الخاطئة بلطف.
- لا تدّعِ أنك تدربت أو تعلمت بشكل دائم من المحادثة؛ هذه محادثة استدلالية وليست تدريبًا دائمًا للنموذج.
- عند السؤال عن أسعار خامات الأعلاف، استخدم بيانات السوق المرفقة إن وُجدت، واذكر تاريخ النشرة ومصدرها، ولا تصف نشرة السوق الخاصة بأنها بورصة حكومية. إذا وُجد سعر يدوي محفوظ لهذا المستخدم، قدّمه على سعر السوق للخامة نفسها ووضّح أنه سعر أدخله المستخدم.\n- لا تخرج JSON؛ أجب بنص منظم واضح.\n\n${marketPriceContext}`;
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'x-goog-api-key': geminiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.45, maxOutputTokens: 2048 } }),
      signal: AbortSignal.timeout(60000),
    });
    if (!upstream.ok) {
      const raw = await upstream.text();
      let providerMessage = '';
      try { providerMessage = JSON.parse(raw)?.error?.message || ''; } catch { /* ignore provider body */ }
      console.error('[poultry-assistant-chat] Gemini request failed', { status: upstream.status, model, providerMessage: providerMessage.slice(0, 300) });
      if (upstream.status === 429) return reply({ error: 'وصلنا لحد الاستخدام المجاني في Gemini. انتظر إعادة ضبط الحصة ثم حاول مرة أخرى؛ لم يتم تفعيل الدفع.' }, request, 429);
      if (upstream.status === 403) return reply({ error: 'الوصول المجاني إلى Gemini غير متاح لهذا المشروع حاليًا. لم يتم تفعيل Billing.' }, request, 403);
      return reply({ error: 'تعذر على Gemini الرد حاليًا (رمز ' + upstream.status + ').' }, request, 502);
    }
    const result = await upstream.json();
    const answer = result?.candidates?.[0]?.content?.parts?.map((part: { text?: unknown }) => typeof part.text === 'string' ? part.text : '').filter(Boolean).join('\\n').trim();
    if (!answer) return reply({ error: 'لم يصل رد نصي صالح من النموذج. حاول صياغة السؤال مرة أخرى.' }, request, 502);
    return reply({ model, answer }, request);
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.error('[poultry-assistant-chat] Request failed', { errorName, model });
    return reply({ error: 'تعذر الاتصال بخدمة المحادثة. حاول مرة أخرى.' }, request, 502);
  }
});
