import React, { useMemo, useState } from 'react';
import { Activity, ArrowLeft, BrainCircuit, ChevronDown, Info, Network, Search, Stethoscope } from 'lucide-react';
import { CLINICAL_SIGNS, DISEASE_PROFILES, SIGN_CATEGORIES, SIGN_MAP } from '../data/differentialDiagnosis';

type KnowledgeTab = 'diseases' | 'findings';

const CLINICAL_CATEGORIES = new Set(['respiratory', 'digestive_droppings', 'nervous_locomotor', 'production_egg_general']);
const GROSS_CATEGORIES = new Set(['necropsy_respiratory_heart', 'necropsy_digestive_liver', 'necropsy_renal_immune_blood']);

const isAllowedFinding = (category: string) => CLINICAL_CATEGORIES.has(category) || GROSS_CATEGORIES.has(category);
const isGrossFinding = (category: string) => GROSS_CATEGORIES.has(category);

export const SmartSectionPage: React.FC = () => {
  const [tab, setTab] = useState<KnowledgeTab>('diseases');
  const [query, setQuery] = useState('');
  const [expandedDisease, setExpandedDisease] = useState<string | null>(null);
  const [selectedFinding, setSelectedFinding] = useState<string | null>(null);

  const allowedSigns = useMemo(() => CLINICAL_SIGNS.filter((sign) => isAllowedFinding(sign.category)), []);

  const filteredDiseases = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return DISEASE_PROFILES.filter((disease) => {
      const relatedSigns = Object.keys(disease.signs).map((id) => SIGN_MAP[id]).filter((sign) => sign && isAllowedFinding(sign.category));
      const matchesFinding = !selectedFinding || disease.signs[selectedFinding] > 0;
      const haystack = [disease.name, disease.nameEn, disease.agent, disease.summary, ...relatedSigns.map((sign) => sign.label)].join(' ').toLocaleLowerCase();
      return matchesFinding && (!term || haystack.includes(term));
    });
  }, [query, selectedFinding]);

  const filteredSigns = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return allowedSigns.filter((sign) => {
      const relatedDisease = DISEASE_PROFILES.some((disease) => disease.signs[sign.id] > 0 && (!selectedFinding || selectedFinding === sign.id));
      return relatedDisease && (!term || sign.label.toLocaleLowerCase().includes(term) || (sign.searchTerms || []).some((item) => item.toLocaleLowerCase().includes(term)));
    });
  }, [allowedSigns, query, selectedFinding]);

  const getRelatedSigns = (diseaseId: string) => {
    const disease = DISEASE_PROFILES.find((item) => item.id === diseaseId);
    if (!disease) return [];
    return Object.entries(disease.signs)
      .filter(([signId, weight]) => weight > 0 && Boolean(SIGN_MAP[signId]) && isAllowedFinding(SIGN_MAP[signId].category))
      .sort((a, b) => b[1] - a[1])
      .map(([signId, weight]) => ({ sign: SIGN_MAP[signId], weight }));
  };

  const getRelatedDiseases = (signId: string) => DISEASE_PROFILES
    .filter((disease) => disease.signs[signId] > 0)
    .sort((a, b) => (b.signs[signId] || 0) - (a.signs[signId] || 0));

  const clearFilters = () => {
    setQuery('');
    setSelectedFinding(null);
  };

  return (
    <div className="page-container">
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, display: 'grid', placeItems: 'center', background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <BrainCircuit size={28} />
          </div>
          <div>
            <div style={{ color: 'var(--primary)', fontSize: 13, fontWeight: 800 }}>POULTRY KNOWLEDGE SYSTEM</div>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 900 }}>القسم الذكي</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>استكشف العلاقات بين الأمراض والأعراض السريرية والآفات التشريحية.</p>
          </div>
        </div>

        <section style={{ padding: 20, border: '1px solid var(--border)', borderRadius: 18, background: 'var(--bg-elevated)', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
            <Network size={20} color="var(--primary)" />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>شبكة المعرفة المرضية</h2>
              <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>قاعدة مترابطة أولية مبنية على العلامات المسجلة صراحةً داخل ملفات الأمراض الحالية.</p>
            </div>
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', right: 14, top: 14, color: 'var(--text-muted)' }} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث باسم المرض أو العرض أو الآفة التشريحية..."
              aria-label="البحث في شبكة المعرفة المرضية"
              style={{ width: '100%', height: 48, border: '1px solid var(--border-strong)', borderRadius: 12, background: 'var(--bg)', color: 'var(--text)', padding: '0 44px 0 14px', font: 'inherit' }}
            />
          </div>
          {selectedFinding && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12, padding: '9px 12px', background: 'var(--primary-soft)', color: 'var(--primary)', borderRadius: 10, fontSize: 13 }}>
              <span>تصفية حسب العلامة: {SIGN_MAP[selectedFinding]?.label}</span>
              <button type="button" onClick={clearFilters} style={{ border: 0, background: 'transparent', color: 'inherit', fontWeight: 800 }}>إلغاء التصفية</button>
            </div>
          )}
        </section>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => { setTab('diseases'); setSelectedFinding(null); }} className={`filter-chip ${tab === 'diseases' ? 'active' : ''}`}>
            <Stethoscope size={15} /> استكشاف الأمراض ({filteredDiseases.length})
          </button>
          <button type="button" onClick={() => { setTab('findings'); setSelectedFinding(null); }} className={`filter-chip ${tab === 'findings' ? 'active' : ''}`}>
            <Activity size={15} /> استكشاف الأعراض والآفات ({filteredSigns.length})
          </button>
        </div>

        {tab === 'diseases' ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {filteredDiseases.map((disease) => {
              const isOpen = expandedDisease === disease.id;
              const related = getRelatedSigns(disease.id);
              return (
                <article key={disease.id} style={{ border: '1px solid var(--border)', borderRadius: 16, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                  <button type="button" onClick={() => setExpandedDisease(isOpen ? null : disease.id)} aria-expanded={isOpen} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, textAlign: 'right', padding: 17, border: 0, background: 'transparent', color: 'var(--text)' }}>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 16 }}>{disease.name}</strong>
                        <span className={`cat-badge ${disease.type === 'viral' ? 'badge-viral' : disease.type === 'bacterial' ? 'badge-bacterial' : disease.type === 'parasitic' ? 'badge-parasitic' : 'badge-core'}`}>{disease.typeLabel}</span>
                      </span>
                      <span dir="ltr" style={{ display: 'block', textAlign: 'right', color: 'var(--text-muted)', fontSize: 12, marginTop: 3 }}>{disease.nameEn}</span>
                      <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: 13, marginTop: 7 }}>{related.length} علامة مرتبطة في قاعدة البيانات</span>
                    </span>
                    <ChevronDown size={20} style={{ flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
                  </button>
                  {isOpen && (
                    <div style={{ borderTop: '1px solid var(--border)', padding: 17 }}>
                      <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.8 }}>{disease.summary}</p>
                      <div style={{ display: 'grid', gap: 10 }}>
                        {related.map(({ sign, weight }) => (
                          <button key={sign.id} type="button" onClick={() => { setSelectedFinding(sign.id); setTab('findings'); }} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: 12, border: '1px solid var(--border)', borderRadius: 11, background: 'var(--bg)', color: 'var(--text)', textAlign: 'right' }}>
                            <span>
                              <span style={{ display: 'flex', gap: 7, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                                <strong style={{ fontSize: 13 }}>{sign.label}</strong>
                                <span className="cat-badge badge-core">{isGrossFinding(sign.category) ? 'آفة تشريحية عيانية' : 'علامة سريرية'}</span>
                              </span>
                              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{SIGN_CATEGORIES.find((category) => category.key === sign.category)?.shortLabel}</span>
                            </span>
                            <span style={{ color: 'var(--primary)', fontWeight: 800, fontSize: 12, whiteSpace: 'nowrap' }}>قوة الربط: {weight}/4 <ArrowLeft size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /></span>
                          </button>
                        ))}
                      </div>
                      {disease.links.length > 0 && (
                        <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {disease.links.map((link, index) => link.chapterSlug ? (
                            <a key={index} className="dx-ref-link" href={`#/chapter/${link.chapterSlug}`}>{link.label}</a>
                          ) : null)}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
            {filteredDiseases.length === 0 && <div className="center-state">لا توجد نتائج مطابقة. جرّب كلمة بحث أخرى.</div>}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {filteredSigns.map((sign) => {
              const related = getRelatedDiseases(sign.id);
              const category = SIGN_CATEGORIES.find((item) => item.key === sign.category);
              return (
                <article key={sign.id} style={{ padding: 16, border: '1px solid var(--border)', borderRadius: 14, background: 'var(--bg-elevated)' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <span className="cat-badge badge-core">{isGrossFinding(sign.category) ? 'آفة تشريحية عيانية' : 'علامة سريرية'}</span>
                      <h3 style={{ fontSize: 15, margin: '8px 0 3px' }}>{sign.label}</h3>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 12 }}>{category?.label}</p>
                    </div>
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{related.length} مرض مرتبط</span>
                  </div>
                  <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 12 }}>
                    {related.map((disease) => (
                      <button key={disease.id} type="button" className="filter-chip" onClick={() => { setTab('diseases'); setExpandedDisease(disease.id); setSelectedFinding(null); }}>
                        {disease.name} · {disease.signs[sign.id]}/4
                      </button>
                    ))}
                  </div>
                  {sign.hint && <p style={{ margin: '12px 0 0', color: 'var(--text-muted)', fontSize: 12, lineHeight: 1.7 }}><Info size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> {sign.hint}</p>}
                </article>
              );
            })}
            {filteredSigns.length === 0 && <div className="center-state">لا توجد علامات مطابقة للبحث الحالي.</div>}
          </div>
        )}

        <div style={{ marginTop: 20, padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-subtle)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Info size={18} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 12, lineHeight: 1.8 }}>
            <strong>تنبيه:</strong> هذه نسخة استكشافية أولية تعرض الروابط الموجودة بالفعل في بيانات الأمراض، ولا تنشئ علاقات طبية جديدة تلقائياً. قوة الربط المعروضة هي وزن موجود في قاعدة التشخيص الحالية وليست احتمال إصابة. بعض العلامات قد تظهر في أكثر من مرض، ولا تكفي منفردة للتشخيص. سيتم توثيق كل علاقة ومصدرها قبل اعتمادها في تطويرات لاحقة.
          </p>
        </div>
      </div>
    </div>
  );
};
