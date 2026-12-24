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
assert.match(migration, /enable row level security/i);
assert.match(migration, /using \\(auth\\.uid\\(\\) = user_id\\)/i);
assert.match(migration, /with check \\(auth\\.uid\\(\\) = user_id\\)/i);
assert.match(syncMigration, /security invoker/i);
assert.match(syncMigration, /revision = p_expected_revision/i);
assert.match(syncMigration, /REVISION_CONFLICT/i);
assert.match(syncMigration, /grant execute .*authenticated/i);
assert.match(component, /cloudNeedsPull/);
assert.match(component, /p_expected_revision: cloudRevision/);
assert.match(client, /VITE_SUPABASE_URL/);
assert.match(client, /VITE_SUPABASE_ANON_KEY/);
assert.doesNotMatch(client, /service_role/i);
assert.match(edge, /auth\\.getUser\\(\\)/);
assert.match(edge, /VISION_API_KEY/);
assert.match(edge, /file\\.size > 8 \\* 1024 \\* 1024/);
assert.match(edge, /files\\.length > 4/);
assert.match(edge, /image\\/jpeg/);
assert.match(edge, /findings/);
assert.match(edge, /allowedOrigins/);
assert.match(edge, /corsHeaders\\(request\\.headers\\.get\\('Origin'\\)\\)/);
assert.doesNotMatch(edge, /Access-Control-Allow-Origin['"]?\\s*:\\s*['"]\\*['"]/);
assert.match(edge, /kind\\.trim\\(\\)\\.toLowerCase\\(\\) === 'gross'/);
assert.match(edge, /Exclude histopathology/);
assert.match(docs, /supabase functions deploy poultry-image-triage/);
assert.match(component, /رفع النسخة الحالية للسحابة/);
assert.match(component, /تحميل النسخة السحابية/);
console.log('Smart cloud and gross-only image triage security contract checks passed.');
