import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Beef, Bird, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SearchEntry } from '../types/encyclopedia';
import type { LivestockArchiveSearchEntry } from '../types/livestockArchive';
import { loadSearchIndex } from '../utils/dataLoader';
import { loadLivestockArchiveSearchIndex } from '../utils/livestockArchiveLoader';
import { LIVESTOCK_PDF_CATEGORY_MAP, LIVESTOCK_PDF_LIBRARY } from '../data/livestockPdfLibrary';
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

const LIVESTOCK_QUICK_CHIPS = ['البروسيلا', 'الحمى القلاعية', 'التهاب الضرع', 'الكرش', 'VFA', 'اللكمة'];
const POULTRY_QUICK_CHIPS = ['النيوكاسل', 'الكوكسيديا', 'الميكوبلازما', 'فترة السحب', 'EDS-76', 'الماريك'];

export const SearchModal: React.FC = () => {
  const { manifest, searchOpen, setSearchOpen } = useApp();
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [partFilter, setPartFilter] = useState<string>('all');
  const [indexData, setIndexData] = useState<SearchEntry[] | null>(null);
  const [loadingIdx, setLoadingIdx] = useState(false);
  const [livestockIdx, setLivestockIdx] = useState<LivestockArchiveSearchEntry[] | null>(null);
  const [loadingLivestockIdx, setLoadingLivestockIdx] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isHome = location.pathname === '/';
  const isLivestock = location.pathname.startsWith('/livestock');

  useEffect(() => {
    if (!searchOpen) return;
    if (!isHome) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
    if (isLivestock) {
      if (!livestockIdx && !loadingLivestockIdx) {
        setLoadingLivestockIdx(true);
        loadLivestockArchiveSearchIndex()
          .then((data) => {
            setLivestockIdx(data);
            setLoadingLivestockIdx(false);
          })
          .catch(() => setLoadingLivestockIdx(false));
      }
    } else if (!isHome) {
      if (!indexData && !loadingIdx) {
        setLoadingIdx(true);
        loadSearchIndex()
          .then((data) => {
            setIndexData(data);
            setLoadingIdx(false);
          })
          .catch(() => setLoadingIdx(false));
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, isHome, isLivestock, indexData, loadingIdx, livestockIdx, loadingLivestockIdx, setSearchOpen]);

  const chapterMap = useMemo(() => {
    const map = new Map<string, { title: string; partTitle: string }>();
    if (!manifest) return map;
    const partMap = new Map(manifest.parts.map((p) => [p.id, p.title]));
    for (const ch of manifest.chapters) {
      map.set(ch.slug, { title: ch.title, partTitle: partMap.get(ch.partId) ?? '' });
    }
    return map;
  }, [manifest]);

  const poultryResults = useMemo(() => {
    if (isHome || isLivestock || !indexData) return [];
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
  }, [isHome, isLivestock, indexData, query, kindFilter, partFilter]);

  const livestockDocMatches = useMemo(() => {
    if (!isLivestock) return [];
    const tokens = normalizeArabic(query)
      .split(' ')
      .filter((tok) => tok.length >= 2);
    if (!tokens.length) return [];
    return LIVESTOCK_PDF_LIBRARY.filter((doc) => {
      const hay = normalizeArabic(`${doc.title} ${doc.titleEn} ${doc.description}`);
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [isLivestock, query]);

  const livestockResults = useMemo(() => {
    if (!isLivestock || !livestockIdx) return [];
    const tokens = normalizeArabic(query)
      .split(' ')
      .filter((tok) => tok.length >= 2);
    if (!tokens.length) return [];

    const scored: Array<{ entry: LivestockArchiveSearchEntry; score: number }> = [];
    for (const entry of livestockIdx) {
      const titleNorm = normalizeArabic(`${entry.docTitle} ${entry.title}`);
      let matchedAll = true;
      let score = 0;
      for (const tok of tokens) {
        if (!entry.normText.includes(tok) && !titleNorm.includes(tok)) {
          matchedAll = false;
          break;
        }
        score += 10;
        if (titleNorm.includes(tok)) score += 30;
      }
      if (!matchedAll) continue;
      scored.push({ entry, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 50).map((x) => x.entry);
  }, [isLivestock, livestockIdx, query]);

  if (!searchOpen) return null;

  const goToPoultryResult = (entry: SearchEntry) => {
    setSearchOpen(false);
    const hash = entry.a ? `?q=${encodeURIComponent(query)}&anchor=${encodeURIComponent(entry.a)}` : '';
    navigate(`/chapter/${entry.s}${hash}`);
  };

  const goToLivestockResult = (entry: LivestockArchiveSearchEntry) => {
    setSearchOpen(false);
    navigate(`/livestock/archive/${entry.docId}?page=${entry.page}&q=${encodeURIComponent(query)}`);
  };

  const viewAllPage = () => {
    setSearchOpen(false);
    if (isLivestock) {
      navigate(`/livestock/archive?tab=search&q=${encodeURIComponent(query.trim())}`);
    } else {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isHome ? 'اختيار مجال البحث' : isLivestock ? 'البحث في الإنتاج الحيواني' : 'محرك البحث الشامل للدواجن'}
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
    >
      <div className="search-modal">
        {isHome ? (
          <>
            <div className="search-modal-head">
              <Search size={20} color="var(--primary)" />
              <div style={{ flex: 1, fontWeight: 800, fontSize: '1rem', color: 'var(--text)' }}>
                اختر القسم الذي تريد البحث داخله
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSearchOpen(false)}
                aria-label="إغلاق البحث"
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '22px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <button
                type="button"
                className="search-result-item"
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16 }}
                onClick={() => {
                  setSearchOpen(false);
                  navigate('/search');
                }}
              >
                <span style={{ width: 42, height: 42, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-soft)', color: 'var(--primary)', flexShrink: 0 }}>
                  <Bird size={22} />
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2, textAlign: 'right' }}>
                  <strong style={{ fontSize: '0.96rem', color: 'var(--text)' }}>البحث في الدواجن</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>فصول الموسوعة والأرشيف العلمي للدواجن</span>
                </span>
              </button>

              <button
                type="button"
                className="search-result-item"
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16 }}
                onClick={() => {
                  setSearchOpen(false);
                  navigate('/livestock/archive?tab=search');
                }}
              >
                <span style={{ width: 42, height: 42, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--amber-soft)', color: 'var(--amber)', flexShrink: 0 }}>
                  <Beef size={22} />
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2, textAlign: 'right' }}>
                  <strong style={{ fontSize: '0.96rem', color: 'var(--text)' }}>البحث في الإنتاج الحيواني</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>تفريغ ومراجع الإنتاج الحيواني فقط</span>
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="search-modal-head">
              <Search size={20} color="var(--primary)" />
              <input
                ref={inputRef}
                type="search"
                className="search-modal-input"
                placeholder={
                  isLivestock
                    ? 'ابحث داخل مراجع وتفريغ الإنتاج الحيواني (مثال: البروسيلا، الحمى القلاعية، الكرش، VFA)...'
                    : 'ابحث داخل جميع الفصول والجداول (مثال: النيوكاسل، كوكسيديا، فترة السحب، IB)...'
                }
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

            {!isLivestock && (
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
            )}

            <div className="search-results-list">
              {(isLivestock ? loadingLivestockIdx : loadingIdx) && (
                <div className="center-state" style={{ padding: 36 }}>
                  <div className="spinner" />
                  <span>{isLivestock ? 'جارٍ تجهيز فهرس الإنتاج الحيواني...' : 'جارٍ تجهيز فهرس البحث الشامل...'}</span>
                </div>
              )}

              {!(isLivestock ? loadingLivestockIdx : loadingIdx) && query.trim().length < 2 && (
                <div className="center-state" style={{ padding: 34 }}>
                  <Search size={30} opacity={0.35} />
                  <div style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
                    {isLivestock
                      ? 'اكتب كلمتين أو حرفين على الأقل للبحث في الإنتاج الحيواني'
                      : 'اكتب كلمتين أو حرفين على الأقل للبحث الفوري'}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {(isLivestock ? LIVESTOCK_QUICK_CHIPS : POULTRY_QUICK_CHIPS).map((q) => (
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

              {isLivestock && !loadingLivestockIdx && query.trim().length >= 2 && livestockDocMatches.length === 0 && livestockResults.length === 0 && (
                <div className="center-state" style={{ padding: 36 }}>
                  <span>لا توجد نتائج مطابقة لـ «{query}» في الإنتاج الحيواني. جرّب مصطلحاً آخر.</span>
                </div>
              )}

              {!isLivestock && !loadingIdx && query.trim().length >= 2 && poultryResults.length === 0 && (
                <div className="center-state" style={{ padding: 36 }}>
                  <span>لا توجد نتائج مطابقة لـ «{query}». جرّب مصطلحاً آخر.</span>
                </div>
              )}

              {isLivestock && !loadingLivestockIdx && (livestockDocMatches.length > 0 || livestockResults.length > 0) && (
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
                    <span>
                      {formatNumber(livestockDocMatches.length + livestockResults.length)} نتيجة في الإنتاج الحيواني
                    </span>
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
                        cursor: 'pointer',
                      }}
                    >
                      <span>عرض في صفحة كاملة</span>
                      <ArrowLeft size={14} />
                    </button>
                  </div>

                  {livestockDocMatches.map((doc) => (
                    <button
                      key={`doc-${doc.id}`}
                      type="button"
                      className="search-result-item"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/livestock/archive/${doc.id}`);
                      }}
                    >
                      <div className="sr-meta">
                        <span className="sr-chapter">
                          {LIVESTOCK_PDF_CATEGORY_MAP[doc.primaryCategory]?.label ?? 'الإنتاج الحيواني'}
                        </span>
                        <span className="sr-kind">مرجع PDF</span>
                      </div>
                      <div className="sr-snippet" style={{ fontWeight: 700 }}>
                        {doc.title}
                      </div>
                    </button>
                  ))}

                  {livestockResults.map((entry, idx) => {
                    const parts = highlightTextParts(entry.snippet || entry.title, query);
                    return (
                      <button
                        key={`${entry.docId}-${entry.page}-${idx}`}
                        type="button"
                        className="search-result-item"
                        onClick={() => goToLivestockResult(entry)}
                      >
                        <div className="sr-meta">
                          <span className="sr-chapter">
                            {entry.docTitle} · صفحة {formatNumber(entry.page)}
                          </span>
                          <span className="sr-kind">
                            {LIVESTOCK_PDF_CATEGORY_MAP[entry.category]?.label ?? 'تفريغ'}
                          </span>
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

              {!isLivestock && !loadingIdx && poultryResults.length > 0 && (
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
                    <span>أفضل {formatNumber(poultryResults.length)} نتيجة مطابقة</span>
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
                        cursor: 'pointer',
                      }}
                    >
                      <span>عرض في صفحة كاملة</span>
                      <ArrowLeft size={14} />
                    </button>
                  </div>

                  {poultryResults.map((entry, idx) => {
                    const info = chapterMap.get(entry.s);
                    const parts = highlightTextParts(entry.t, query);
                    return (
                      <button
                        key={`${entry.s}-${entry.a}-${idx}`}
                        type="button"
                        className="search-result-item"
                        onClick={() => goToPoultryResult(entry)}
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
          </>
        )}
      </div>
    </div>
  );
};
