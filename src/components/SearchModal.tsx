import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, X } from 'lucide-react';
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

export const SearchModal: React.FC = () => {
  const { manifest, searchOpen, setSearchOpen } = useApp();
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [partFilter, setPartFilter] = useState<string>('all');
  const [indexData, setIndexData] = useState<SearchEntry[] | null>(null);
  const [loadingIdx, setLoadingIdx] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchOpen) return;
    window.setTimeout(() => inputRef.current?.focus(), 40);
    if (!indexData && !loadingIdx) {
      setLoadingIdx(true);
      loadSearchIndex()
        .then((data) => {
          setIndexData(data);
          setLoadingIdx(false);
        })
        .catch(() => setLoadingIdx(false));
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, indexData, loadingIdx, setSearchOpen]);

  const chapterMap = useMemo(() => {
    const map = new Map<string, { title: string; partTitle: string }>();
    if (!manifest) return map;
    const partMap = new Map(manifest.parts.map((p) => [p.id, p.title]));
    for (const ch of manifest.chapters) {
      map.set(ch.slug, { title: ch.title, partTitle: partMap.get(ch.partId) ?? '' });
    }
    return map;
  }, [manifest]);

  const results = useMemo(() => {
    if (!indexData) return [];
    const tokens = normalizeArabic(query)
      .split(' ')
      .filter((tok) => tok.length >= 2);
    if (!tokens.length) return [];

    const scored: Array<{ entry: SearchEntry; score: number }> = [];
    for (const entry of indexData) {
      if (kindFilter !== 'all' && entry.k !== kindFilter) continue;
      if (partFilter !== 'all' && entry.p !== partFilter) continue;
      let matchedAll = true;
      let hits = 0;
      for (const tok of tokens) {
        if (!entry.n.includes(tok)) {
          matchedAll = false;
          break;
        }
        hits += 1;
      }
      if (!matchedAll) continue;
      let score = KIND_SCORE[entry.k] ?? 10;
      score += hits * 8;
      if (entry.n.startsWith(tokens[0])) score += 12;
      scored.push({ entry, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 60).map((x) => x.entry);
  }, [indexData, query, kindFilter, partFilter]);

  if (!searchOpen) return null;

  const goToResult = (entry: SearchEntry) => {
    setSearchOpen(false);
    const hash = entry.a ? `?q=${encodeURIComponent(query)}&anchor=${encodeURIComponent(entry.a)}` : '';
    navigate(`/chapter/${entry.s}${hash}`);
  };

  const viewAllPage = () => {
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="محرك البحث الشامل"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
    >
      <div className="search-modal">
        <div className="search-modal-head">
          <Search size={20} color="var(--primary)" />
          <input
            ref={inputRef}
            type="search"
            className="search-modal-input"
            placeholder="ابحث داخل جميع الفصول والجداول (مثال: النيوكاسل، كوكسيديا، فترة السحب، IB)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim().length >= 2) {
                viewAllPage();
              }
            }}
          />
          {query && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
            >
              <X size={18} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSearchOpen(false)}
            aria-label="إغلاق البحث"
          >
            <X size={20} />
          </button>
        </div>

        <div className="search-filters-row">
          {([
            ['all', 'الكل'],
            ['title', 'العناوين'],
            ['heading', 'الأقسام'],
            ['text', 'الفقرات'],
            ['list', 'القوائم'],
            ['table', 'الجداول'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-chip ${kindFilter === key ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              onClick={() => setKindFilter(key)}
            >
              {label}
            </button>
          ))}

          {manifest && (
            <select
              aria-label="تصفية حسب الباب"
              value={partFilter}
              onChange={(e) => setPartFilter(e.target.value)}
              style={{
                marginRight: 'auto',
                height: 30,
                borderRadius: 8,
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-elevated)',
                color: 'var(--text)',
                fontFamily: 'inherit',
                fontSize: '0.76rem',
                padding: '0 8px',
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

        <div className="search-results-list">
          {loadingIdx && (
            <div className="center-state" style={{ padding: 36 }}>
              <div className="spinner" />
              <span>جارٍ تجهيز فهرس البحث الشامل...</span>
            </div>
          )}

          {!loadingIdx && query.trim().length < 2 && (
            <div className="center-state" style={{ padding: 34 }}>
              <Search size={30} opacity={0.35} />
              <div style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
                اكتب كلمتين أو حرفين على الأقل للبحث الفوري
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                {['النيوكاسل', 'الكوكسيديا', 'الميكوبلازما', 'فترة السحب', 'EDS-76', 'الماريك'].map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="filter-chip"
                    style={{ fontSize: '0.78rem', padding: '5px 11px' }}
                    onClick={() => setQuery(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!loadingIdx && query.trim().length >= 2 && results.length === 0 && (
            <div className="center-state" style={{ padding: 36 }}>
              <span>لا توجد نتائج مطابقة لـ «{query}». جرّب مصطلحاً آخر.</span>
            </div>
          )}

          {!loadingIdx && results.length > 0 && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '2px 6px 6px',
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                }}
              >
                <span>أفضل {formatNumber(results.length)} نتيجة مطابقة</span>
                <button
                  type="button"
                  onClick={viewAllPage}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--primary)',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <span>عرض في صفحة كاملة</span>
                  <ArrowLeft size={14} />
                </button>
              </div>

              {results.map((entry, idx) => {
                const info = chapterMap.get(entry.s);
                const parts = highlightTextParts(entry.t, query);
                return (
                  <button
                    key={`${entry.s}-${entry.a}-${idx}`}
                    type="button"
                    className="search-result-item"
                    onClick={() => goToResult(entry)}
                  >
                    <div className="sr-meta">
                      <span className="sr-chapter">
                        {info?.title ?? entry.s}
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
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
