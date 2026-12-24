import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = fs.readFileSync('supabase/functions/poultry-image-triage/index.ts', 'utf8');
for (const token of [
  'OPENAI_API_KEY', 'https://api.openai.com/v1/chat/completions', 'gpt-6.3-astra',
  "type: 'image_url'", "detail: 'high'", "reasoning_effort: 'high'",
  "response_format: { type: 'json_object' }", 'store: false',
  'kind exactly "gross"', "kind: 'gross'", 'histopathology', 'microscopy',
  'completion?.choices?.[0]?.message?.content', 'AbortSignal.timeout(60000)',
]) assert.ok(source.includes(token), 'Missing OpenAI vision contract: ' + token);
assert.ok(!source.includes('new FormData()'), 'Vision endpoint must send OpenAI-compatible JSON, not custom multipart.');
console.log('OpenAI vision integration contract checks passed.');
