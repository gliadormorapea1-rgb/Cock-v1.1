import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_PAGES = 10;
type SourceType = "manufacturer" | "distributor" | "marketplace" | "other";

function normalizeName(value: string) {
  return value.toLocaleLowerCase("ar").normalize("NFKC").replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 160);
}
function safeHttps(raw: string): URL {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password ||
      /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url.hostname) ||
      /^\[?(::1|fc|fd|fe80)/i.test(url.hostname)) throw new Error("يجب إدخال رابط HTTPS عام وآمن.");
  return url;
}
function decode(value: string): string {
  return value.replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&#x([0-9a-f]+);/gi, (_, x) => String.fromCodePoint(parseInt(x, 16)))
    .replace(/&#(\d+);/g, (_, x) => String.fromCodePoint(Number(x)));
}
function plain(html: string) {
  return decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).slice(0, 250000);
}
async function fetchPage(raw: string, expectedHost: string) {
  const url = safeHttps(raw);
  if (url.hostname !== expectedHost) throw new Error("تجاوز نطاق المصدر غير مسموح.");
  const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(16000),
    headers: { "User-Agent": "CockFeedCatalogBot/1.0", "Accept": "text/html,application/xhtml+xml,application/ld+json" } });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const finalUrl = new URL(response.url);
  if (finalUrl.hostname !== expectedHost) throw new Error("تم تحويل المصدر إلى نطاق آخر.");
  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) throw new Error("الصفحة أكبر من حد الفحص.");
  const html = await response.text();
  if (new TextEncoder().encode(html).byteLength > MAX_BYTES) throw new Error("الصفحة أكبر من حد الفحص.");
  return { html, text: plain(html), url: finalUrl.toString() };
}
function walkProducts(value: any, out: any[] = []): any[] {
  if (!value || typeof value !== "object") return out;
  if (Array.isArray(value)) { for (const item of value) walkProducts(item, out); return out; }
  const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
  if (types.some((x: string) => String(x).toLowerCase() === "product")) out.push(value);
  for (const [key, child] of Object.entries(value)) if (key !== "@context") walkProducts(child, out);
  return out;
}
function structuredProducts(html: string): any[] {
  const found: any[] = [];
  for (const match of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { found.push(...walkProducts(JSON.parse(decode(match[1])))); } catch { /* invalid JSON-LD is ignored */ }
  }
  return found;
}
function inferPhase(text: string): "starter" | "grower" | "finisher" | "layer" | "unknown" {
  if (/باد[ئىي]|starter|pre.?starter/i.test(text)) return "starter";
  if (/نام[ىي]|grower/i.test(text)) return "grower";
  if (/ناه[ىي]|finisher/i.test(text)) return "finisher";
  if (/بياض|layers?/i.test(text)) return "layer";
  return "unknown";
}
function numberAfter(text: string, patterns: RegExp[]): number | null {
  for (const pattern of patterns) {
    const m = text.match(pattern);
    if (m) { const n = Number(m[1].replace(",", ".")); if (Number.isFinite(n) && n > 0) return n; }
  }
  return null;
}
function nutrientValues(text: string): Record<string, number> {
  const result: Record<string, number> = {};
  const specs: Array<[string, RegExp[]]> = [
    ["cp_pct", [/\bcrude protein\b\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i, /بروتين\s*(?:خام)?\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i]],
    ["amen_kcal_kg", [/\bAMEn\b\s*[:：]?\s*(\d{3,5})\s*(?:kcal|كيلو)/i]],
    ["me_kcal_kg", [/\bME\b\s*[:：]?\s*(\d{3,5})\s*(?:kcal|كيلو)/i, /طاقة\s*(?:ممثلة)?\s*[:：]?\s*(\d{3,5})\s*(?:كيلو|kcal)/i]],
    ["total_lysine_pct", [/\btotal lysine\b\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i, /لايسين\s*(?:كلي)?\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i]],
    ["total_methionine_pct", [/\btotal methionine\b\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i, /ميثيونين\s*(?:كلي)?\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i]],
    ["ca_pct", [/\bcalcium\b\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i, /كالسيوم\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i]],
    ["p_available_pct", [/\bavailable phosphorus\b\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i, /فوسفور\s*(?:متاح)?\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i]],
    ["na_pct", [/\bsodium\b\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i, /صوديوم\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i]],
    ["cf_pct", [/\bcrude fiber\b\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i, /ألياف\s*(?:خام)?\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i]],
    ["ee_pct", [/\bcrude fat\b\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i, /دهن\s*(?:خام)?\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*%/i]],
  ];
  for (const [key, patterns] of specs) { const n = numberAfter(text, patterns); if (n !== null) result[key] = n; }
  return result;
}
function priceFromProduct(product: any, _text: string): { priceTon: number; note: string; publishedAt: string | null } | null {
  const offers = Array.isArray(product.offers) ? product.offers[0] : product.offers;
  if (!offers || String(offers.priceCurrency ?? "").toUpperCase() !== "EGP") return null;
  const price = Number(offers.price ?? offers.lowPrice);
  if (!Number.isFinite(price) || price <= 0) return null;
  const weightObj = product.weight;
  let packKg: number | null = null;
  if (weightObj && typeof weightObj === "object") {
    const n = Number(weightObj.value);
    const unit = String(weightObj.unitCode ?? weightObj.unitText ?? "").toUpperCase();
    if (Number.isFinite(n) && n > 0 && ["KGM","KG","KGS"].includes(unit)) packKg = n;
  }
  const weightText = (String(product.name ?? "") + " " + String(product.description ?? "")).match(/(?:عبوة|شكارة|كيس|وزن)?\s*(\d+(?:\.\d+)?)\s*(?:كجم|كيلوجرام|kg)\b/i);
  if (!packKg && weightText) { const n = Number(weightText[1]); if (n > 0 && n <= 1000) packKg = n; }
  const published = offers.validFrom ?? product.datePublished ?? null;
  if (packKg) return { priceTon: price * 1000 / packKg, note: "تم تحويل سعر العبوة المنشور (" + price + " ج.م/" + packKg + " كجم) إلى سعر طن حسابيًا.", publishedAt: published };
  const priceSpec = Array.isArray(offers.priceSpecification) ? offers.priceSpecification[0] : offers.priceSpecification;
  const unitText = String(priceSpec?.unitText ?? priceSpec?.referenceQuantity?.unitCode ?? "").toLowerCase();
  if (/ton|tonne|طن/.test(unitText)) return { priceTon: price, note: "السعر المنشور محدد للطن في بيانات المنتج.", publishedAt: published };
  return null;
}
function linksFor(html: string, base: URL): string[] {
  const found = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const label = plain(m[2]).toLowerCase();
    const href = decode(m[1]);
    if (!/(منتج|أعلاف|علف|بادئ|بادى|نامي|ناهي|دواجن|product|feed|broiler|poultry|catalog)/i.test(label + " " + href)) continue;
    try {
      const url = new URL(href, base);
      if (url.protocol === "https:" && url.hostname === base.hostname && !/\.(pdf|jpg|jpeg|png|webp|zip)$/i.test(url.pathname)) found.add(url.toString());
    } catch { /* invalid link */ }
  }
  return [...found].slice(0, MAX_PAGES - 1);
}
function jsonLdIngredient(product: any): string | null {
  const value = product.ingredients ?? product.description ?? null;
  if (typeof value === "string") return value.slice(0, 4000);
  return null;
}
function fallbackProduct(html: string, pageUrl: string, text: string): any | null {
  const titleMatch = html.match(/<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i) ?? html.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);
  const name = titleMatch ? plain(titleMatch[1]).split(/[|–—]/)[0].trim() : "";
  if (!name || name.length < 4 || name.length > 180) return null;
  const pathAndTitle = name + " " + new URL(pageUrl).pathname;
  if (!/(باد[ئىي]|نام[ىي]|ناه[ىي]|علف|أعلاف|feed|broiler|starter|grower|finisher|poultry)/i.test(pathAndTitle)) return null;
  if (!/(بروتين|protein|طاقة|energy|كالسيوم|calcium|ج\\.?م|جنيه|EGP)/i.test(text)) return null;
  const priceMatch = text.match(/(?:السعر|price)\\s*[:：]?\\s*([0-9][0-9,]*(?:\\.[0-9]+)?)\\s*(?:ج\\.?م|جنيه|EGP)/i);
  const tonUnit = /(?:ل|لكل|per|\\/)\\s*(?:طن|ton|tonne)/i.test(text.slice(Math.max(0, priceMatch?.index ?? 0), (priceMatch?.index ?? 0) + 100));
  return {
    name,
    description: text.slice(0, 16000),
    ingredients: null,
    _cockFallback: true,
    offers: priceMatch ? { price: Number(priceMatch[1].replace(/,/g, "")), priceCurrency: "EGP",
      ...(tonUnit ? { priceSpecification: { unitText: "ton" } } : {}) } : undefined,
    weight: undefined,
  };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if (!supabaseUrl || !serviceKey || !anonKey) return Response.json({ error: "Server configuration is incomplete." }, { status: 500, headers: cors });
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const bearer = request.headers.get("Authorization") ?? "";
  const token = bearer.startsWith("Bearer ") ? bearer.slice(7) : "";
  const internalToken = request.headers.get("x-refresh-token") ?? "";
  const { data: guard } = await admin.from("feed_catalog_refresh_guard").select("refresh_token").eq("id", true).maybeSingle();
  const isInternal = Boolean(internalToken && guard?.refresh_token && internalToken === guard.refresh_token);
  let authUser: { id: string } | null = null;
  if (!isInternal) {
    if (!token || !anonKey) return Response.json({ error: "Sign-in is required." }, { status: 401, headers: cors });
    const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: "Bearer " + token } }, auth: { persistSession: false } });
    const { data: auth, error: authError } = await authClient.auth.getUser();
    if (authError || !auth.user) return Response.json({ error: "Sign-in is required." }, { status: 401, headers: cors });
    authUser = { id: auth.user.id };
  }
  const body = await request.json().catch(() => ({}));
  const mode = ["register_company","add_source","rescan_source","scan_existing_source"].includes(body.mode) ? body.mode : "register_company";
  if (mode === "scan_existing_source" && !isInternal) return Response.json({ error: "Internal authorization required." }, { status: 403, headers: cors });
  let companyId = String(body.companyId ?? "");
  let sourceId = String(body.sourceId ?? "");
  try {
    if (mode === "register_company") {
      const name = String(body.companyName ?? "").trim();
      const officialUrl = safeHttps(String(body.officialUrl ?? body.sourceUrl ?? "")).toString();
      if (!name) throw new Error("اسم الشركة مطلوب.");
      const normalized = normalizeName(name);
      const { data: company, error: companyError } = await admin.from("feed_companies").upsert({
        name, normalized_name: normalized, official_url: officialUrl, created_by: authUser?.id ?? null,
      }, { onConflict: "normalized_name" }).select("id").single();
      if (companyError) throw companyError;
      companyId = company.id;
      const sourceUrl = safeHttps(String(body.sourceUrl ?? officialUrl)).toString();
      const sourceType = (["manufacturer","distributor","marketplace","other"].includes(body.sourceType) ? body.sourceType : "manufacturer") as SourceType;
      const { data: source, error: sourceError } = await admin.from("feed_company_sources").upsert({
        company_id: companyId, source_type: sourceType, source_name: String(body.sourceName ?? name).slice(0, 160),
        source_url: sourceUrl, governorate: String(body.governorate ?? "").slice(0, 100) || null, created_by: authUser?.id ?? null,
      }, { onConflict: "company_id,source_url" }).select("id").single();
      if (sourceError) throw sourceError;
      sourceId = source.id;
    } else if (mode === "add_source") {
      if (!authUser) throw new Error("Sign-in is required.");
      const sourceUrl = safeHttps(String(body.sourceUrl ?? "")).toString();
      const { data: source, error: sourceError } = await admin.from("feed_company_sources").upsert({
        company_id: companyId, source_type: (["manufacturer","distributor","marketplace","other"].includes(body.sourceType) ? body.sourceType : "distributor"),
        source_name: String(body.sourceName ?? "مصدر أسعار").slice(0, 160), source_url: sourceUrl,
        governorate: String(body.governorate ?? "").slice(0, 100) || null, created_by: authUser.id,
      }, { onConflict: "company_id,source_url" }).select("id").single();
      if (sourceError) throw sourceError;
      sourceId = source.id;
    } else {
      if (mode === "rescan_source" && !authUser) throw new Error("Sign-in is required.");
      const { data: existingSource, error: existingSourceError } = await admin.from("feed_company_sources")
        .select("id,company_id").eq("id", sourceId).eq("company_id", companyId).eq("enabled", true).single();
      if (existingSourceError || !existingSource) throw existingSourceError ?? new Error("المصدر غير موجود.");
    }
    if (!companyId || !sourceId) throw new Error("لم يتم تحديد الشركة أو المصدر.");
    const { data: companyRow, error: companyReadError } = await admin.from("feed_companies").select("id,name").eq("id", companyId).single();
    if (companyReadError) throw companyReadError;
    const { data: sources, error: sourcesError } = await admin.from("feed_company_sources").select("*")
      .eq("company_id", companyId).eq("enabled", true).eq("id", sourceId).limit(1);
    if (sourcesError || !sources?.length) throw sourcesError ?? new Error("المصدر غير متاح.");
    const source = sources[0];
    const started = new Date().toISOString();
    const { data: run, error: runError } = await admin.from("feed_company_scan_runs").insert({
      company_id: companyId, source_id: sourceId, status: "running", started_at: started,
    }).select("id").single();
    if (runError) throw runError;
    const rootUrl = safeHttps(source.source_url);
    const pages = [rootUrl.toString()];
    let pagesScanned = 0, productsFound = 0, pricesFound = 0;
    const errors: string[] = [];
    const seenPages = new Set<string>();
    for (let i = 0; i < pages.length && i < MAX_PAGES; i++) {
      const pageUrl = pages[i];
      if (seenPages.has(pageUrl)) continue;
      seenPages.add(pageUrl);
      try {
        const page = await fetchPage(pageUrl, rootUrl.hostname);
        if (i === 0) {
          for (const link of linksFor(page.html, rootUrl)) if (!seenPages.has(link)) pages.push(link);
        }
        pagesScanned++;
        const products = structuredProducts(page.html);
        if (!products.length) {
          const fallback = fallbackProduct(page.html, page.url, page.text);
          if (fallback) products.push(fallback);
        }
        for (const product of products) {
          const productName = String(product.name ?? "").trim().slice(0, 240);
          if (!productName) continue;
          const combinedText = [product.name, product.description, product.ingredients].filter(Boolean).join(" ");
          const phase = inferPhase(combinedText);
          const values = nutrientValues(combinedText);
          const productKey = normalizeName(productName);
          if (!productKey) continue;
          const { data: savedProduct, error: productError } = await admin.from("feed_company_products").upsert({
            company_id: companyId, product_name: productName, product_key: productKey, phase,
            species: /بياض|layers?/i.test(combinedText) ? "layer" : "broiler",
            guaranteed_values: values, declared_ingredients: jsonLdIngredient(product),
            data_basis: product._cockFallback ? "Product detail page fallback; values extracted only when explicitly labeled on that page." : "Structured Product metadata; values extracted only when explicitly labeled on source page.",
            source_id: sourceId, source_url: page.url, confidence: product._cockFallback ? 0.6 : 0.9, last_seen_at: new Date().toISOString(),
          }, { onConflict: "company_id,product_key,phase" }).select("id").single();
          if (productError) { errors.push(productError.message); continue; }
          productsFound++;
          const price = priceFromProduct(product, page.text);
          if (price) {
            const { data: latest } = await admin.from("feed_company_price_observations").select("id,price_egp_ton,observed_at")
              .eq("product_id", savedProduct.id).eq("source_url", page.url).order("observed_at", { ascending: false }).limit(1).maybeSingle();
            const sameToday = latest && Number(latest.price_egp_ton) === Number(price.priceTon) &&
              new Date(latest.observed_at).toISOString().slice(0,10) === new Date().toISOString().slice(0,10);
            if (!sameToday) {
              const { error: priceError } = await admin.from("feed_company_price_observations").insert({
                product_id: savedProduct.id, price_egp_ton: price.priceTon,
                seller_name: source.source_name, governorate: source.governorate,
                source_type: source.source_type, source_url: page.url,
                published_at: price.publishedAt && !Number.isNaN(Date.parse(price.publishedAt)) ? new Date(price.publishedAt).toISOString() : null,
                confidence: 0.85, price_note: price.note,
              });
              if (priceError) errors.push(priceError.message); else pricesFound++;
            }
          }
        }
      } catch (error) {
        errors.push(pageUrl + ": " + (error instanceof Error ? error.message : "fetch failed"));
      }
    }
    const status = productsFound ? (errors.length ? "partial" : "completed") : (errors.length ? "failed" : "no_data");
    const message = productsFound
      ? "تم فحص " + pagesScanned + " صفحة واكتشاف " + productsFound + " منتج و" + pricesFound + " سعر منشور قابل للتحويل إلى سعر طن. " + (pricesFound ? "" : "لم يُعثر على أسعار منشورة بوحدة واضحة؛ لم يتم اختراع أسعار.") + errors.slice(0,3).join(" | ")
      : "لم يعثر الفحص على بيانات منتجات منظمة قابلة للتحقق. " + errors.slice(0,3).join(" | ");
    await admin.from("feed_company_sources").update({ last_scanned_at: new Date().toISOString(), last_scan_status: status, last_scan_message: message }).eq("id", sourceId);
    await admin.from("feed_company_scan_runs").update({
      status, pages_scanned: pagesScanned, products_found: productsFound, prices_found: pricesFound,
      message, finished_at: new Date().toISOString(),
    }).eq("id", run.id);
    return Response.json({ status, companyId, companyName: companyRow.name, pagesScanned, productsFound, pricesFound, message }, { headers: cors });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown scan error";
    return Response.json({ error: message }, { status: 400, headers: cors });
  }
});
