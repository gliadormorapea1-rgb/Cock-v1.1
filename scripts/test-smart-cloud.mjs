import fs from 'node:fs';
import assert from 'node:assert/strict';

const component = fs.readFileSync('src/components/SmartSuiteWorkbench.tsx', 'utf8');
const client = fs.readFileSync('src/lib/supabase.ts', 'utf8');
const migration = fs.readFileSync('supabase/migrations/0001_smart_workspaces.sql', 'utf8');
const edge = fs.readFileSync('supabase/functions/poultry-image-triage/index.ts', 'utf8');
const docs = fs.readFileSync('supabase/README.md', 'utf8');
const syncMigration = fs.readFileSync('supabase/migrations/20261224004104_add_atomic_smart_workspace_save.sql', 'utf8');

for (const token of ['signInWithPassword', 'signUp', 'cloudPush', 'cloudPull', 'save_smart_workspace', 'auth.uid()']) {
  assert.ok(component.includes(token) || migration.includes(token), 'Missing cloud sync feature: ' + token);
}
assert.ok(migration.includes('enable row level security'));
assert.ok(migration.includes('using (auth.uid() = user_id)'));
assert.ok(migration.includes('with check (auth.uid() = user_id)'));
assert.ok(syncMigration.includes('security invoker'));
assert.ok(syncMigration.includes('revision = p_expected_revision'));
assert.ok(syncMigration.includes('REVISION_CONFLICT'));
assert.ok(syncMigration.includes('grant execute') && syncMigration.includes('authenticated'));
assert.ok(component.includes('cloudNeedsPull'));
assert.ok(component.includes('p_expected_revision: cloudRevision'));
assert.ok(client.includes('VITE_SUPABASE_URL'));
assert.ok(client.includes('VITE_SUPABASE_ANON_KEY'));
assert.ok(!client.includes('service_role'));
assert.ok(edge.includes('auth.getUser()'));
assert.ok(edge.includes('GEMINI_API_KEY'));
assert.ok(edge.includes('file.size > 8 * 1024 * 1024'));
assert.ok(edge.includes('files.length > 4'));
assert.ok(edge.includes('image/jpeg'));
assert.ok(edge.includes('findings'));
assert.ok(edge.includes('allowedOrigins'));
assert.ok(edge.includes("Deno.env.get('APP_ORIGIN')"));
assert.ok(edge.includes('if (origin && !allowedOrigins.has(origin))'));
assert.ok(!edge.includes("Deno.env.get('APP_ORIGIN') || '*'"));
assert.ok(edge.includes("kind.trim().toLowerCase() === 'gross'"));
assert.ok(edge.includes('لا تشخّص مرضًا ولا تستنتج سببًا أو تغيرات مجهرية'));
assert.ok(docs.includes('supabase functions deploy poultry-image-triage'));
assert.ok(docs.includes('gross clinical or anatomical observation'));
assert.ok(!docs.includes('kind (gross or histopathology)'));
assert.ok(component.includes('رفع النسخة الحالية للسحابة'));
assert.ok(component.includes('تحميل النسخة السحابية'));
console.log('Smart cloud and gross-only image triage security contract checks passed.');
