import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Source = {
  id: string; name: string; category: string; url: string; cadence_hours: number;
  etag: string | null; last_modified: string | null; content_fingerprint: string | null;
  last_checked_at: string | null; last_error: string | null;
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const REQUEST_TIMEOUT_MS = 20000;
const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const CONCURRENCY = 4;

async function fingerprint(response: Response): Promise<string> {
  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_SOURCE_BYTES) throw new Error("Source document exceeds the 20 MB scan limit.");
  const body = await response.arrayBuffer();
  if (body.byteLength > MAX_SOURCE_BYTES) throw new Error("Source document exceeds the 20 MB scan limit.");
  const digest = await crypto.subtle.digest("SHA-256", body);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });

  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return Response.json({ error: "Server configuration is incomplete." }, { status: 500, headers: cors });
  const admin = createClient(url, key, { auth: { persistSession: false } });

  const bearer = request.headers.get("Authorization") ?? "";
  const accessToken = bearer.startsWith("Bearer ") ? bearer.slice(7) : "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if (!accessToken || !anonKey) return Response.json({ error: "Sign-in is required for manual refresh." }, { status: 401, headers: cors });
  const authClient = createClient(url, anonKey, { global: { headers: { Authorization: "Bearer " + accessToken } }, auth: { persistSession: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) return Response.json({ error: "Sign-in is required for manual refresh." }, { status: 401, headers: cors });

  const attemptAt = new Date().toISOString();
  const { error: attemptError } = await admin.from("scientific_source_scan_guard")
    .update({ last_attempt_at: attemptAt }).eq("id", true);
  if (attemptError) return Response.json({ error: attemptError.message }, { status: 500, headers: cors });

  const { data: sources, error } = await admin.from("scientific_data_sources")
    .select("id,name,category,url,cadence_hours,etag,last_modified,content_fingerprint,last_checked_at,last_error")
    .eq("enabled", true).limit(100);
  if (error) return Response.json({ error: error.message }, { status: 500, headers: cors });

  const scanOne = async (source: Source): Promise<{ source: string; status: string; message?: string }> => {
    const startedAt = new Date().toISOString();
    let runId: string | null = null;
    try {
      const { data: run, error: runError } = await admin.from("scientific_update_runs")
        .insert({ source_id: source.id, status: "running", started_at: startedAt }).select("id").single();
      if (runError) throw runError;
      runId = run.id;

      const headers = new Headers({
        "User-Agent": "CockScientificSourceMonitor/1.0",
        "Accept": "text/html,application/pdf,application/rss+xml,application/xml;q=0.9,*/*;q=0.8",
      });
      if (source.etag) headers.set("If-None-Match", source.etag);
      if (source.last_modified) headers.set("If-Modified-Since", source.last_modified);
      const response = await fetch(source.url, {
        headers, redirect: "follow", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const checkedAt = new Date().toISOString();

      if (response.status === 304) {
        const { error: sourceError } = await admin.from("scientific_data_sources")
          .update({ last_checked_at: checkedAt, last_http_status: 304, last_error: null }).eq("id", source.id);
        if (sourceError) throw sourceError;
        const { error: runUpdateError } = await admin.from("scientific_update_runs")
          .update({ status: "unchanged", finished_at: checkedAt, http_status: 304, message: "HTTP validators report no change." }).eq("id", runId);
        if (runUpdateError) throw runUpdateError;
        return { source: source.id, status: "unchanged" };
      }
      if (!response.ok) throw new Error("HTTP " + response.status);

      const nextFingerprint = await fingerprint(response.clone());
      const changed = Boolean(source.content_fingerprint && source.content_fingerprint !== nextFingerprint);
      const etag = response.headers.get("etag");
      const lastModified = response.headers.get("last-modified");
      const { error: sourceError } = await admin.from("scientific_data_sources").update({
        last_checked_at: checkedAt, last_http_status: response.status, etag: etag ?? source.etag,
        last_modified: lastModified ?? source.last_modified, content_fingerprint: nextFingerprint,
        last_changed_at: changed ? checkedAt : undefined, last_error: null,
      }).eq("id", source.id);
      if (sourceError) throw sourceError;

      if (changed) {
        const { error: stagedError } = await admin.from("scientific_staged_updates").insert({
          source_id: source.id, run_id: runId,
          entity_type: source.category === "ingredients" ? "ingredient" :
            source.category === "requirements" ? "requirement_profile" : source.category === "prices" ? "market_price" :
            source.category === "premix_medicines" ? "premix" : source.category === "diseases" ? "disease" : "growth_guide",
          entity_key: null, field_key: null, old_value: null, proposed_value: null,
          source_url: source.url, source_fingerprint: nextFingerprint, confidence: null,
          review_status: "pending",
          review_note: "تم رصد تغير في محتوى المصدر. يلزم استخراج التغييرات العلمية والتحقق منها قبل تعديل بيانات Cock.",
        });
        if (stagedError) throw stagedError;
      }

      const { error: runUpdateError } = await admin.from("scientific_update_runs").update({
        status: changed ? "change_detected" : "unchanged", finished_at: checkedAt,
        http_status: response.status, fingerprint: nextFingerprint,
        message: changed ? "Content changed; staged for human review. No production data was modified." : "No content change detected.",
      }).eq("id", runId);
      if (runUpdateError) throw runUpdateError;
      return { source: source.id, status: changed ? "change_detected" : "unchanged" };
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unknown source monitor error";
      const checkedAt = new Date().toISOString();
      await admin.from("scientific_data_sources").update({ last_checked_at: checkedAt, last_error: message }).eq("id", source.id);
      if (runId) await admin.from("scientific_update_runs")
        .update({ status: "failed", finished_at: checkedAt, message }).eq("id", runId);
      return { source: source.id, status: "failed", message };
    }
  };

  const sourceList = (sources ?? []) as Source[];
  const results: Array<{ source: string; status: string; message?: string }> = [];
  for (let index = 0; index < sourceList.length; index += CONCURRENCY) {
    const batch = sourceList.slice(index, index + CONCURRENCY);
    results.push(...await Promise.all(batch.map(scanOne)));
  }

  if (results.every((item) => item.status !== "failed")) {
    await admin.from("scientific_source_scan_guard")
      .update({ last_success_at: new Date().toISOString() }).eq("id", true);
  }
  return Response.json({ checked: results.length, changed: results.filter((x) => x.status === "change_detected").length, unchanged: results.filter((x) => x.status === "unchanged").length, failed: results.filter((x) => x.status === "failed").length, results }, { headers: cors });
});
