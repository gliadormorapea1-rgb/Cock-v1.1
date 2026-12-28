import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = (path) => fs.readFileSync(path, 'utf8');
const assistantEdge = read('supabase/functions/poultry-assistant-chat/index.ts');
const studioEdge = read('supabase/functions/poultry-learning-studio/index.ts');
const assistantUi = read('src/pages/AssistantChatPage.tsx');
const studioUi = read('src/components/ChapterLearningStudio.tsx');
const suites = [
  ['assistant backend', assistantEdge, [
    "Deno.env.get('GEMINI_API_KEY')", 'supabase.auth.getUser()', 'input.messages',
    'generativelanguage.googleapis.com/v1beta/models/', ':generateContent', 'AbortSignal.timeout(60000)'
  ]],
  ['learning studio backend', studioEdge, [
    "Deno.env.get('GEMINI_API_KEY')", 'supabase.auth.getUser()', "clean(input.operation, 40) === 'ingest_pdf'",
    'poultry-learning-sources', 'input.artifactType', "responseMimeType: 'application/json'",
    'AbortSignal.timeout(120000)', 'AbortSignal.timeout(90000)'
  ]],
  ['assistant UI', assistantUi, [
    "'/functions/v1/poultry-assistant-chat'", "Authorization: 'Bearer ' + token",
    'supabase.auth.getSession()', 'response.json()'
  ]],
  ['learning studio UI', studioUi, [
    "'/functions/v1/poultry-learning-studio'", "Authorization: 'Bearer ' + session.access_token",
    "operation: 'ingest_pdf'", 'artifactType: type', 'poultry_learning_artifacts', 'poultry_notebook_sources'
  ]]
];
for (const [name, source, tokens] of suites) {
  for (const token of tokens) assert.ok(source.includes(token), 'Missing ' + name + ' contract: ' + token);
}
assert.ok(!assistantEdge.includes('service_role'), 'Assistant must not use a service-role key.');
assert.ok(!studioEdge.includes('service_role'), 'Studio must not use a service-role key.');
console.log('Assistant and learning studio integration contract checks passed.');
