import type { CategoryKey } from '../types/encyclopedia';

const AR_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function normalizeArabic(text: string): string {
  return text
    .replace(AR_DIACRITICS, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function formatNumber(n: number): string {
  return n.toLocaleString('ar-EG');
}

export function formatMinutes(m: number): string {
  if (m <= 1) return 'دقيقة واحدة';
  if (m === 2) return 'دقيقتان';
  if (m >= 3 && m <= 10) return `${formatNumber(m)} دقائق`;
  return `${formatNumber(m)} دقيقة`;
}

export const CATEGORY_META: Record<
  CategoryKey,
  { label: string; shortLabel: string; className: string }
> = {
  viral: { label: 'أمراض فيروسية', shortLabel: 'فيروسي', className: 'badge-viral' },
  bacterial: { label: 'أمراض بكتيرية', shortLabel: 'بكتيري', className: 'badge-bacterial' },
  fungal: { label: 'أمراض فطرية', shortLabel: 'فطري', className: 'badge-fungal' },
  parasitic: { label: 'أمراض طفيلية', shortLabel: 'طفيلي', className: 'badge-parasitic' },
  noninfectious: {
    label: 'غير معدية وسموم',
    shortLabel: 'غير معدي / سموم',
    className: 'badge-noninfectious',
  },
  vaccine: { label: 'لقاحات ومناعة', shortLabel: 'لقاحات ومناعة', className: 'badge-vaccine' },
  comparison: { label: 'مقارنات ومراجعات', shortLabel: 'مقارنات', className: 'badge-comparison' },
  core: { label: 'مدخل وتشريح', shortLabel: 'أساسيات وتشريح', className: 'badge-core' },
};

export const MATCH_KIND_LABELS: Record<string, string> = {
  title: 'عنوان فصل',
  heading: 'عنوان فرعي',
  text: 'فقرة علمية',
  list: 'قائمة نقاط',
  table: 'جدول علمي',
};

/**
 * Split text into highlighted segments matching the user's Arabic/English query.
 */
export function highlightTextParts(
  text: string,
  query: string
): Array<{ text: string; hit: boolean }> {
  const tokens = normalizeArabic(query)
    .split(' ')
    .filter((tok) => tok.length >= 2);
  if (!tokens.length || !text) return [{ text, hit: false }];

  // Build normalized index mapping back to original character indices
  const normChars: string[] = [];
  const origIndices: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (AR_DIACRITICS.test(ch)) {
      AR_DIACRITICS.lastIndex = 0;
      continue;
    }
    const nch = normalizeArabic(ch);
    if (!nch) continue;
    for (let j = 0; j < nch.length; j++) {
      normChars.push(nch[j]);
      origIndices.push(i);
    }
  }
  const normStr = normChars.join('');
  const ranges: Array<[number, number]> = [];

  for (const tok of tokens) {
    let idx = 0;
    while (idx < normStr.length) {
      const found = normStr.indexOf(tok, idx);
      if (found === -1) break;
      const startOrig = origIndices[found];
      const endNormIdx = found + tok.length - 1;
      const endOrig = (origIndices[endNormIdx] ?? startOrig) + 1;
      ranges.push([startOrig, endOrig]);
      idx = found + tok.length;
    }
  }

  if (!ranges.length) return [{ text, hit: false }];
  ranges.sort((a, b) => a[0] - b[0]);

  const merged: Array<[number, number]> = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const last = merged[merged.length - 1];
    if (ranges[i][0] <= last[1]) {
      last[1] = Math.max(last[1], ranges[i][1]);
    } else {
      merged.push(ranges[i]);
    }
  }

  const parts: Array<{ text: string; hit: boolean }> = [];
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor) parts.push({ text: text.slice(cursor, s), hit: false });
    parts.push({ text: text.slice(s, e), hit: true });
    cursor = e;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), hit: false });
  return parts;
}
