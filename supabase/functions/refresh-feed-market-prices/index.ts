import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SOURCE_NAME = "علف برو – نشرة أسعار خامات الأعلاف المصرية";
const SOURCE_URL = "https://alafpro.com/prices/";
const MIN_REFRESH_HOURS = 2;

const commodities = [
  { code: "yellow_maize", name: "ذرة صفراء", aliases: ["سعر طن الذرة الصفراء اليوم", "ذرة صفراء أرجنتيني"] },
  { code: "soybean_meal_44", name: "كسب فول الصويا 44%", aliases: ["سعر طن كسب صويا 44% اليوم", "كسب فول صويا (44% بروتين)"] },
  { code: "wheat_bran", name: "ردة القمح الخشنة", aliases: ["سعر طن ردة القمح الخشنة", "ردة قمح خشنة"] },
  { code: "sunflower_meal_36", name: "كسب عباد الشمس 36%", aliases: ["كسب عباد الشمس (36% بروتين)", "كسب عباد 36%"] },
  { code: "alfalfa_hay", name: "دريس برسيم حجازي", aliases: ["دريس برسيم حجازي جاف"] },
  { code: "corn_silage", name: "سيلاج ذرة بالكوز", aliases: ["سيلاج ذرة بالكوز"] },
] as const;

function decodeHtml(value: string): string {
  return value.replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'");
}
function cleanHtml(html: string): string {
  return decodeHtml(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
}
function parseMarketDate(text: string): string | null {
  const match = text.match(/آخر\s*تحديث\s*للبورصة\s*[:：]?\s*(\d{4}-\d{2}-\d{2})/i)
    ?? text.match(/تحديث\s*[:：]?\s*(\d{4}-\d{2}-\d{2})/i);
  return match?.[1] ?? null;
}
function parsePrice(text: string, aliases: readonly string[]): number | null {
  for (const alias of aliases) {
    const escaped = alias.replace(/[.*+?^\$\{\}()|[\]\\]/g, "\\$&");
    const match = text.match(new RegExp(escaped + "[\\s\\S]{0,240}?([0-9][0-9,]*(?:\\.[0-9]+)?)\\s*(?:ج\\.?م|جنيه|EGP)", "i"));
    if (match) {
      const value = Number(match[1].replace(/,/g, ""));
      if (Number.isFinite(value) && value > 0 && value < 10000000) return value;
    }
  }
  return null;
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  if (!request.headers.get("apikey")) return Response.json({ error: "Supabase API key required." }, { status: 401 });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return Response.json({ error: "Server configuration is incomplete." }, { status: 500 });

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  const { data: guard, error: guardError } = await admin.from("feed_market_refresh_guard")
    .select("refresh_token,last_attempt_at").eq("id", true).maybeSingle();
  if (guardError || !guard) return Response.json({ error: "Refresh guard is not configured." }, { status: 503 });
  const bearer = request.headers.get("Authorization") ?? "";
  const accessToken = bearer.startsWith("Bearer ") ? bearer.slice(7) : "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if (!accessToken || !anonKey) return Response.json({ error: "Sign-in is required for manual refresh." }, { status: 401 });
  const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: "Bearer " + accessToken } }, auth: { persistSession: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) return Response.json({ error: "Sign-in is required for manual refresh." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const forceManual = body?.manual === true && body?.force === true;
  if (!forceManual && guard.last_attempt_at && Date.now() - new Date(guard.last_attempt_at).getTime() < MIN_REFRESH_HOURS * 3600000) {
    return Response.json({ status: "skipped_recent_refresh", lastAttemptAt: guard.last_attempt_at });
  }
  const attemptAt = new Date().toISOString();
  const { error: attemptError } = await admin.from("feed_market_refresh_guard")
    .update({ last_attempt_at: attemptAt }).eq("id", true);
  if (attemptError) return Response.json({ error: attemptError.message }, { status: 500 });

  try {
    const response = await fetch(SOURCE_URL, {
      headers: { "User-Agent": "CockFeedPriceBot/1.0 (+https://gliadormorapea1-rgb.github.io/Cock-v1.1/)", "Accept": "text/html" },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error("Price source returned HTTP " + response.status);
    const text = cleanHtml(await response.text());
    const marketDate = parseMarketDate(text);
    if (!marketDate) throw new Error("Could not read the source publication date; existing prices were kept.");

    const fetchedAt = new Date().toISOString();
    const parsed = commodities.map((item) => ({ ...item, price: parsePrice(text, item.aliases) }))
      .filter((item) => item.price !== null);
    if (parsed.length !== commodities.length) throw new Error("Only " + parsed.length + " of " + commodities.length + " expected commodity prices were parsed; existing prices were kept.");

    const currentRows = parsed.map((item) => ({
      commodity_code: item.code, market_name: item.name, price_egp_ton: item.price,
      source_name: SOURCE_NAME, source_url: SOURCE_URL, market_date: marketDate, fetched_at: fetchedAt,
      source_note: "سعر سوق استرشادي منشور؛ قد يختلف حسب المحافظة والنقل. لا يمثل تحليلًا غذائيًا للخامة.",
    }));
    const historyRows = currentRows.map(({ commodity_code, market_name, price_egp_ton, source_name, source_url, market_date, fetched_at }) =>
      ({ commodity_code, market_name, price_egp_ton, source_name, source_url, market_date, fetched_at }));

    const { error: upsertError } = await admin.from("feed_market_prices").upsert(currentRows, { onConflict: "commodity_code" });
    if (upsertError) throw upsertError;
    const { error: historyError } = await admin.from("feed_market_price_history")
      .upsert(historyRows, { onConflict: "commodity_code,source_name,market_date", ignoreDuplicates: true });
    if (historyError) throw historyError;
    const { error: successError } = await admin.from("feed_market_refresh_guard")
      .update({ last_success_at: fetchedAt }).eq("id", true);
    if (successError) throw successError;

    return Response.json({
      status: "updated", source: SOURCE_NAME, sourceUrl: SOURCE_URL, marketDate, fetchedAt,
      updatedCount: currentRows.length,
      missing: commodities.filter((item) => !parsed.some((row) => row.code === item.code)).map((item) => item.name),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown refresh error";
    console.error("feed price refresh failed", message);
    return Response.json({ error: message, pricesPreserved: true }, { status: 502 });
  }
});
