import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = fs.readFileSync('supabase/functions/poultry-image-triage/index.ts', 'utf8');
for (const token of [
  "Deno.env.get('GEMINI_API_KEY')", 'generativelanguage.googleapis.com/v1beta/models/', ':generateContent',
  'supabase.auth.getUser()', 'request.formData()', "incoming.getAll('images')", 'Upload between 1 and 4 images.',
  "'image/jpeg'", "'image/png'", "'image/webp'", '8 * 1024 * 1024', 'inlineData:', 'mimeType: file.type',
  "kind: 'gross'", 'organs', 'findings', 'no_visible_lesion', 'cannot_assess',
  "responseMimeType: 'application/json'", 'AbortSignal.timeout(60000)'
]) assert.ok(source.includes(token), 'Missing Gemini image-analysis contract: ' + token);
assert.ok(!source.includes('OPENAI_API_KEY'), 'Image analysis should match the configured Gemini integration.');
assert.ok(!source.includes("type: 'image_url'"), 'Image analysis uses Gemini inlineData, not OpenAI image_url payloads.');
console.log('Gemini image-analysis integration contract checks passed.');
