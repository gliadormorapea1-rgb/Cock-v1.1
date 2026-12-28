import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-refresh-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if (!url || !serviceKey || !anonKey) return Response.json({ error: "Server configuration is incomplete." }, { status: 500, headers: cors });
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const supplied = request.headers.get("x-refresh-token") ?? "";
  const { data: guard, error: guardError } = await admin.from("feed_catalog_refresh_guard").select("refresh_token,last_attempt_at").eq("id", true).maybeSingle();
  if (guardError || !guard || !supplied || supplied !== guard.refresh_token) return Response.json({ error: "Internal refresh authorization failed." }, { status: 401, headers: cors });
  const lastAttempt = guard.last_attempt_at ? new Date(guard.last_attempt_at).getTime() : 0;
  if (lastAttempt && Date.now() - lastAttempt < 60 * 60 * 1000) return Response.json({ status: "skipped_recent_refresh", lastAttemptAt: guard.last_attempt_at }, { headers: cors });
  const attemptAt = new Date().toISOString();
  const { error: attemptError } = await admin.from("feed_catalog_refresh_guard").update({ last_attempt_at: attemptAt }).eq("id", true);
  if (attemptError) return Response.json({ error: attemptError.message }, { status: 500, headers: cors });
  const { data: sources, error: sourcesError } = await admin.from("feed_company_sources")
    .select("id,company_id,source_name").eq("enabled", true).order("created_at").limit(24);
  if (sourcesError) return Response.json({ error: sourcesError.message }, { status: 500, headers: cors });
  const results: Array<{ sourceId: string; status: string; productsFound?: number; pricesFound?: number; message?: string }> = [];
  const scanOne = async (source: { id: string; company_id: string; source_name: string }) => {
    try {
      const response = await fetch(url + "/functions/v1/scan-company-feed-catalog", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + serviceKey,
          "apikey": anonKey,
          "Content-Type": "application/json",
          "x-refresh-token": supplied,
        },
        body: JSON.stringify({ mode: "scan_existing_source", companyId: source.company_id, sourceId: source.id }),
        signal: AbortSignal.timeout(100000),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Scan returned HTTP " + response.status);
      return { sourceId: source.id, status: data.status ?? "completed", productsFound: Number(data.productsFound ?? 0), pricesFound: Number(data.pricesFound ?? 0), message: data.message };
    } catch (error) {
      return { sourceId: source.id, status: "failed", message: error instanceof Error ? error.message : "Unknown scan failure" };
    }
  };
  for (let i = 0; i < (sources ?? []).length; i += 4) {
    const batch = (sources ?? []).slice(i, i + 4);
    results.push(...await Promise.all(batch.map(scanOne)));
  }
  const failed = results.filter(x => x.status === "failed").length;
  if (!failed) await admin.from("feed_catalog_refresh_guard").update({ last_success_at: new Date().toISOString() }).eq("id", true);
  return Response.json({
    status: failed ? "partial" : "completed",
    sourcesScanned: results.length,
    productsUpdated: results.reduce((sum, item) => sum + (item.productsFound ?? 0), 0),
    pricesUpdated: results.reduce((sum, item) => sum + (item.pricesFound ?? 0), 0),
    failed,
    results,
  }, { headers: cors });
});
