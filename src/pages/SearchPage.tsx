import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SearchEntry } from '../types/encyclopedia';
import { loadSearchIndex } from '../utils/dataLoader';
import {
  formatNumber,
  highlightTextParts,
  MATCH_KIND_LABELS,
  normalizeArabic,
} from '../utils/arabic';

const KIND_SCORE: Record<string, number> = {
  title: 100,
  heading: 55,
  table: 35,
  list: 25,
  text: 20,
};

export const SearchPage: React.FC = () => {
  const { manifest } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(initialQ);
  const [kindFilter, setKindFilter] = useState('all');
  const [partFilter, setPartFilter] = useState('all');
  const [indexData, setIndexData] = useState<SearchEntry[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  useEffect(() => {
    loadSearchIndex()
      .then((d) => {
        setIndexData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const chapterMap = useMemo(() => {
    const map = new Map<string, { title: string; partTitle: string; order: number }>();
    if (!manifest) return map;
    const partMap = new Map(manifest.parts.map((p) => [p.id, p.title]));
    for (const ch of manifest.chapters) {
      map.set(ch.slug, {
        title: ch.title,
        partTitle: partMap.get(ch.partId) ?? '',
        order: ch.order,
      });
    }
    return map;
  }, [manifest]);

  const results = useMemo(() => {
    if (!indexData) return [];
    const tokens = normalizeArabic(query)
      .split(' ')
      .filter((t) => t.length >= 2);
    if (!tokens.length) return [];

    const scored: Array<{ entry: SearchEntry; score: number }> = [];
    for (const entry of indexData) {
      if (kindFilter !== 'all' && entry.k !== kindFilter) continue;
      if (partFilter !== 'all' && entry.p !== partFilter) continue;
      let ok = true;
      for (const tok of tokens) {
        if (!entry.n.includes(tok)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      let score = KIND_SCORE[entry.k] ?? 10;
      if (entry.n.startsWith(tokens[0])) score += 12;
      scored.push({ entry, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 200).map((s) => s.entry);
  }, [indexData, query, kindFilter, partFilter]);

  const onInput = (val: string) => {
    setQuery(val);
    if (val.trim()) setSearchParams({ q: val }, { replace: true });
    else setSearchParams({}, { replace: true });
  };

  return (
    <div className="page-container">
      <div className="chapter-hero" style={{ marginBottom: 22 }}>
        <h1 className="chapter-main-title" style={{ marginBottom: 14 }}>
          محرك البحث الشامل داخل الموسوعة
        </h1>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            border: '1.5px solid var(--border-strong)',
            borderRadius: 14,
            padding: '8px 14px',
            background: 'var(--bg)',
            marginBottom: 14,
          }}
        >
          <Search size={20} color="var(--primary)" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => onInput(e.target.value)}
            placeholder="ابحث بالعربي أو الإنجليزي (مثال: النيوكاسل، السالمونيلا، IB، فترة السحب، اللقاح الحي)..."
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              color: 'var(--text)',
              fontFamily: 'inherit',
              fontSize: '1.02rem',
              outline: 'none',
            }}
          />
          {query && (
            <button type="button" className="icon-btn" onClick={() => onInput('')}>
              <X size={18} />
            </button>
          )}
        </div>

        <div className="filter-bar" style={{ marginBottom: 0 }}>
          {([
            ['all', 'الكل'],
            ['title', 'عناوين الفصول'],
            ['heading', 'الأقسام الفرعية'],
            ['text', 'الفقرات العلمية'],
            ['list', 'القوائم'],
            ['table', 'الجداول العلمية'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-chip ${kindFilter === key ? 'active' : ''}`}
              onClick={() => setKindFilter(key)}
            >
              {label}
            </button>
          ))}

          {manifest && (
            <select
              value={partFilter}
              onChange={(e) => setPartFilter(e.target.value)}
              style={{
                marginRight: 'auto',
                height: 36,
                borderRadius: 999,
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-elevated)',
                color: 'var(--text)',
                fontFamily: 'inherit',
                fontSize: '0.82rem',
                padding: '0 12px',
                fontWeight: 700,
              }}
            >
              <option value="all">جميع الأبواب</option>
              {manifest.parts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {loading && (
        <div className="center-state">
          <div className="spinner" />
          <span>جارٍ تحميل فهرس البحث...</span>
        </div>
      )}

      {!loading && query.trim().length < 2 && (
        <div className="center-state">
          <Search size={34} opacity={0.35} />
          <strong>ابدأ البحث عبر جميع الفصول والجداول</strong>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {['النيوكاسل', 'الكوكسيديا', 'الجامبورو', 'الميكوبلازما', 'السالمونيلا', 'فترة السحب', 'الماريك', 'EDS-76'].map((q) => (
              <button key={q} type="button" className="filter-chip" onClick={() => onInput(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {!loading && query.trim().length >= 2 && (
        <>
          <p style={{ color: 'var(--text-muted)', fontWeight: 700, marginBottom: 14 }}>
            تم العثور على {formatNumber(results.length)} نتيجة مطابقة لـ «{query}»
          </p>

          {results.length === 0 ? (
            <div className="center-state">
              <span>لم يتم العثور على نتائج مطابقة.</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {results.map((entry, idx) => {
                const info = chapterMap.get(entry.s);
                const parts = highlightTextParts(entry.t, query);
                const url = `/chapter/${entry.s}${
                  entry.a ? `?anchor=${encodeURIComponent(entry.a)}&q=${encodeURIComponent(query)}` : ''
                }`;
                return (
                  <Link key={`${entry.s}-${entry.a}-${idx}`} to={url} className="search-result-item">
                    <div className="sr-meta">
                      <span className="sr-chapter">
                        {info ? `فصل ${formatNumber(info.order)}: ${info.title}` : entry.s}
                        {info?.partTitle ? ` • ${info.partTitle}` : ''}
                      </span>
                      <span className="sr-kind">{MATCH_KIND_LABELS[entry.k] ?? entry.k}</span>
                    </div>
                    <div className="sr-snippet">
                      {parts.map((pt, i) =>
                        pt.hit ? (
                          <mark key={i} className="hl">
                            {pt.text}
                          </mark>
                        ) : (
                          <React.Fragment key={i}>{pt.text}</React.Fragment>
                        )
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
