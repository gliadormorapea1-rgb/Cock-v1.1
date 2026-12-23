import React, { useMemo, useState } from 'react';
import { BookOpen, Camera, Network, Search, ShieldAlert } from 'lucide-react';
import {
  DISEASE_FINDING_EDGES,
  KNOWLEDGE_DISEASES,
  KNOWLEDGE_FINDINGS,
  KNOWLEDGE_IMAGES,
  KNOWLEDGE_SOURCES,
  getDiseaseFindings,
  clinicalOnlySummary,
  type FindingKind,
} from '../data/knowledgeGraph';

type PanelTab = 'graph' | 'images';
const panel: React.CSSProperties = {
  border: '1px solid var(--border)',
  borderRadius: 16,
  background: 'var(--bg-elevated)',
  padding: 16,
};
const actionButton = (active: boolean): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 7,
  padding: '9px 12px',
  borderRadius: 10,
  border: '1px solid var(--border)',
  background: active ? 'var(--primary-soft)' : 'var(--bg)',
  color: active ? 'var(--primary)' : 'var(--text)',
  fontWeight: 700,
  cursor: 'pointer',
  font: 'inherit',
  fontSize: 12,
});

const categoryName: Record<string, string> = {
  respiratory: 'تنفسي ووجه',
  digestive_droppings: 'زرق وهضم',
  nervous_locomotor: 'عصبي وحركي',
  necropsy_respiratory_heart: 'تشريح تنفسي وقلب',
  necropsy_digestive_liver: 'تشريح هضمي وكبد',
  necropsy_renal_immune_blood: 'تشريح كلى ومناعة ودم',
};

export const SmartKnowledgeWorkbench: React.FC = () => {
  const [tab, setTab] = useState<PanelTab>('graph');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | FindingKind>('all');
  const [selectedDiseaseId, setSelectedDiseaseId] = useState<string>(KNOWLEDGE_DISEASES[0]?.id || '');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [imageFilter, setImageFilter] = useState<'all' | 'gross_pathology' | 'histopathology'>('all');

  const term = query.trim().toLocaleLowerCase();
  const diseases = useMemo(() => KNOWLEDGE_DISEASES.filter((disease) =>
    !term || [disease.name, disease.nameEn, disease.agent, disease.summary].join(' ').toLocaleLowerCase().includes(term)
  ), [term]);
  const findings = useMemo(() => KNOWLEDGE_FINDINGS.filter((finding) =>
    (kind === 'all' || finding.kind === kind) &&
    (!term || [finding.label, finding.organ, finding.hint, ...finding.searchTerms].join(' ').toLocaleLowerCase().includes(term))
  ), [term, kind]);
  const selectedDisease = KNOWLEDGE_DISEASES.find((disease) => disease.id === selectedDiseaseId) || null;
  const diseaseFindings = selectedDisease ? getDiseaseFindings(selectedDisease.id) : [];
  const graphNodes = diseaseFindings.slice(0, 10).map((item, index, list) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(1, list.length);
    return {
      ...item,
      x: 360 + 245 * Math.cos(angle),
      y: 180 + 125 * Math.sin(angle),
    };
  });
  const selectedFinding = KNOWLEDGE_FINDINGS.find((finding) => finding.id === selectedFindingId) || null;
  const findingDiseases: Array<{ edge: (typeof DISEASE_FINDING_EDGES)[number]; disease: (typeof KNOWLEDGE_DISEASES)[number] }> = selectedFinding
    ? DISEASE_FINDING_EDGES.filter((edge) => edge.findingId === selectedFinding.id)
      .flatMap((edge) => {
        const disease = KNOWLEDGE_DISEASES.find((item) => item.id === edge.diseaseId);
        return disease ? [{ edge, disease }] : [];
      })
      .sort((a, b) => b.edge.weight - a.edge.weight)
    : [];
  const images = KNOWLEDGE_IMAGES.filter((image) => imageFilter === 'all' || image.modality === imageFilter);
  const sourceMap = new Map<string, (typeof KNOWLEDGE_SOURCES)[number]>(KNOWLEDGE_SOURCES.map((source) => [source.id, source] as const));

  return (
    <section style={{ ...panel, display: 'grid', gap: 13 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'var(--primary-soft)', color: 'var(--primary)' }}>
          <Network size={22} />
        </div>
        <div>
          <strong style={{ fontSize: 16 }}>قاعدة المعرفة المرضية</strong>
          <p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: 11 }}>
            ربط منظم بين الأمراض والعلامات السريرية والآفات التشريحية والصور والمراجع.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 8 }}>
        {[
          ['الأمراض', KNOWLEDGE_DISEASES.length],
          ['العلامات والآفات', KNOWLEDGE_FINDINGS.length],
          ['العلاقات', DISEASE_FINDING_EDGES.length],
          ['الصور ذات المصدر', KNOWLEDGE_IMAGES.length],
        ].map(([label, value]) => (
          <div key={String(label)} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg)' }}>
            <strong style={{ fontSize: 20 }}>{value}</strong>
            <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        <button type="button" style={actionButton(tab === 'graph')} onClick={() => setTab('graph')}><Network size={14} /> مستكشف العلاقات</button>
        <button type="button" style={actionButton(tab === 'images')} onClick={() => setTab('images')}><Camera size={14} /> مكتبة الصور والمراجع</button>
      </div>

      {tab === 'graph' && (
        <>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', right: 13, top: 14, color: 'var(--text-muted)' }} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن مرض أو عرض أو آفة أو عضو..." aria-label="بحث في قاعدة المعرفة"
              style={{ width: '100%', height: 44, boxSizing: 'border-box', border: '1px solid var(--border-strong)', borderRadius: 10, background: 'var(--bg)', color: 'var(--text)', padding: '0 39px 0 12px', font: 'inherit' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))', gap: 10 }}>
            <div style={{ border: '1px solid var(--border)', borderRadius: 11, padding: 11, minWidth: 0 }}>
              <strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>الأمراض</strong>
              <div style={{ display: 'grid', gap: 6, maxHeight: 310, overflowY: 'auto' }}>
                {diseases.map((disease) => (
                  <button key={disease.id} type="button" onClick={() => { setSelectedDiseaseId(disease.id); setSelectedFindingId(null); }}
                    style={{ textAlign: 'right', border: '1px solid ' + (selectedDiseaseId === disease.id ? 'var(--primary)' : 'var(--border)'), borderRadius: 8, padding: 9, background: selectedDiseaseId === disease.id ? 'var(--primary-soft)' : 'var(--bg)', color: 'var(--text)', cursor: 'pointer', font: 'inherit' }}>
                    <strong style={{ display: 'block', fontSize: 11 }}>{disease.name}</strong>
                    <small style={{ color: 'var(--text-muted)' }}>{disease.typeLabel} · {getDiseaseFindings(disease.id).length} علاقة</small>
                  </button>
                ))}
                {diseases.length === 0 && <small style={{ color: 'var(--text-muted)' }}>لا توجد نتائج.</small>}
              </div>
            </div>
            <div style={{ border: '1px solid var(--border)', borderRadius: 11, padding: 11, minWidth: 0 }}>
              <strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>الأعراض والآفات</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 9 }}>
                <button type="button" style={actionButton(kind === 'all')} onClick={() => setKind('all')}>الكل</button>
                <button type="button" style={actionButton(kind === 'clinical')} onClick={() => setKind('clinical')}>أعراض سريرية</button>
                <button type="button" style={actionButton(kind === 'gross_lesion')} onClick={() => setKind('gross_lesion')}>آفات عيانية</button>
              </div>
              <div style={{ display: 'grid', gap: 5, maxHeight: 270, overflowY: 'auto' }}>
                {findings.map((finding) => (
                  <button key={finding.id} type="button" onClick={() => { setSelectedFindingId(finding.id); setSelectedDiseaseId(''); }}
                    style={{ textAlign: 'right', border: '1px solid ' + (selectedFindingId === finding.id ? 'var(--primary)' : 'var(--border)'), borderRadius: 8, padding: 8, background: selectedFindingId === finding.id ? 'var(--primary-soft)' : 'var(--bg)', color: 'var(--text)', cursor: 'pointer', font: 'inherit' }}>
                    <strong style={{ display: 'block', fontSize: 11 }}>{finding.label}</strong>
                    <small style={{ color: 'var(--text-muted)' }}>{finding.kind === 'gross_lesion' ? 'آفة تشريحية عيانية' : 'علامة سريرية'} · {finding.organ}</small>
                  </button>
                ))}
                {findings.length === 0 && <small style={{ color: 'var(--text-muted)' }}>لا توجد نتائج.</small>}
              </div>
            </div>
          </div>

          {selectedDisease && (
            <div style={{ border: '1px solid var(--border)', borderRadius: 11, padding: 13, display: 'grid', gap: 9 }}>
              <div>
                <strong>{selectedDisease.name}</strong>
                <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 3 }}>{selectedDisease.nameEn} · {selectedDisease.agent}</div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 12, lineHeight: 1.75, margin: '7px 0 0' }}>{clinicalOnlySummary(selectedDisease.summary)}</p>
              </div>
              <strong style={{ fontSize: 12 }}>خريطة العلاقات: المرض والعلامات المرتبطة</strong>
              {graphNodes.length > 0 && <div style={{ width: '100%', overflowX: 'auto', borderRadius: 9, background: 'var(--bg-subtle)' }}>
                <svg viewBox="0 0 720 360" role="img" aria-label={'خريطة علاقات ' + selectedDisease.name} style={{ display: 'block', width: '100%', minWidth: 540, height: 'auto' }}>
                  {graphNodes.map(({ finding, edge, x, y }) => <line key={'line-' + edge.id} x1="360" y1="180" x2={x} y2={y} stroke="var(--primary)" strokeOpacity="0.42" strokeWidth={Math.max(1, edge.weight)} />)}
                  <circle cx="360" cy="180" r="57" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2" />
                  <text x="360" y="175" textAnchor="middle" fill="var(--text)" fontSize="12" fontWeight="700">{selectedDisease.name.slice(0, 18)}</text>
                  <text x="360" y="194" textAnchor="middle" fill="var(--text-muted)" fontSize="10">مرض</text>
                  {graphNodes.map(({ finding, edge, x, y }) => <g key={'node-' + edge.id} role="button" tabIndex={0}
                    onClick={() => { setSelectedFindingId(finding.id); setSelectedDiseaseId(''); }}
                    onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedFindingId(finding.id); setSelectedDiseaseId(''); } }}
                    style={{ cursor: 'pointer' }}>
                    <title>{finding.label} — وزن العلاقة {edge.weight}/4</title>
                    <circle cx={x} cy={y} r="37" fill="var(--bg-elevated)" stroke="var(--border-strong)" strokeWidth="1.4" />
                    <text x={x} y={y - 3} textAnchor="middle" fill="var(--text)" fontSize="9.5">{finding.label.slice(0, 19)}</text>
                    <text x={x} y={y + 11} textAnchor="middle" fill="var(--primary)" fontSize="9">وزن {edge.weight}</text>
                  </g>)}
                </svg>
              </div>}
              <strong style={{ fontSize: 12 }}>تفاصيل العلاقات والعلامات</strong>
              {diseaseFindings.map(({ finding, edge }) => (
                <div key={edge.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', padding: 9, borderRadius: 8, background: 'var(--bg)' }}>
                  <div>
                    <strong style={{ fontSize: 11 }}>{finding.label}</strong>
                    <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>{finding.kind === 'gross_lesion' ? 'آفة عيانية' : 'علامة سريرية'} · {finding.organ}</div>
                    {finding.hint && <p style={{ margin: '4px 0 0', fontSize: 10, color: 'var(--text-secondary)' }}>{finding.hint}</p>}
                  </div>
                  <div style={{ textAlign: 'left', flexShrink: 0 }}>
                    <strong style={{ color: 'var(--primary)', fontSize: 11 }}>وزن {edge.weight}/4</strong>
                    <div style={{ color: 'var(--text-muted)', fontSize: 9 }}>يحتاج مرجعاً</div>
                  </div>
                </div>
              ))}
              {diseaseFindings.length === 0 && <small>لا توجد علاقات مسجلة من نطاق الأعراض والآفات الأساسية.</small>}
              <div style={{ padding: 9, background: 'var(--bg-subtle)', borderRadius: 8, color: 'var(--text-secondary)', fontSize: 10, lineHeight: 1.7 }}>
                <ShieldAlert size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> الأوزان هنا من قاعدة التفريق القديمة وليست تقديراً لاحتمال المرض أو توثيقاً بحثياً لكل علاقة.
              </div>
            </div>
          )}

          {selectedFinding && (
            <div style={{ border: '1px solid var(--border)', borderRadius: 11, padding: 13, display: 'grid', gap: 8 }}>
              <strong>{selectedFinding.label}</strong>
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{selectedFinding.kind === 'gross_lesion' ? 'آفة تشريحية عيانية' : 'علامة سريرية'} · {categoryName[selectedFinding.category]} · {selectedFinding.organ}</div>
              {selectedFinding.hint && <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 11, lineHeight: 1.7 }}>{selectedFinding.hint}</p>}
              <strong style={{ fontSize: 12 }}>الأمراض المرتبطة بها في قاعدة التفريق</strong>
              {findingDiseases.map(({ disease, edge }) => (
                <button key={edge.id} type="button" onClick={() => { setSelectedDiseaseId(disease.id); setSelectedFindingId(null); }}
                  style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: 8, border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg)', color: 'var(--text)', textAlign: 'right', cursor: 'pointer', font: 'inherit' }}>
                  <span style={{ fontSize: 11 }}>{disease.name}</span><strong style={{ color: 'var(--primary)', fontSize: 11 }}>وزن {edge.weight}/4</strong>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'images' && (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            <button type="button" style={actionButton(imageFilter === 'all')} onClick={() => setImageFilter('all')}>كل الصور</button>
            <button type="button" style={actionButton(imageFilter === 'gross_pathology')} onClick={() => setImageFilter('gross_pathology')}>تشريح عياني</button>
            <button type="button" style={actionButton(imageFilter === 'histopathology')} onClick={() => setImageFilter('histopathology')}>نسيج مجهري</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(250px,1fr))', gap: 10 }}>
            {images.map((image) => {
              const disease = KNOWLEDGE_DISEASES.find((item) => item.id === image.diseaseId);
              const source = sourceMap.get(image.sourceId);
              return (
                <article key={image.id} style={{ border: '1px solid var(--border)', borderRadius: 11, overflow: 'hidden', background: 'var(--bg)' }}>
                  <a href={image.src} target="_blank" rel="noreferrer" aria-label={'فتح الصورة: ' + image.title}>
                    <img src={image.src} alt={image.title} loading="lazy" style={{ display: 'block', width: '100%', height: 190, objectFit: 'contain', background: '#101820' }} />
                  </a>
                  <div style={{ padding: 11, display: 'grid', gap: 6 }}>
                    <strong style={{ fontSize: 12 }}>{image.title}</strong>
                    <small style={{ color: 'var(--text-muted)' }}>{disease?.name} · {image.modality === 'gross_pathology' ? 'تشريح عياني' : 'نسيج مجهري'} · {image.figure}</small>
                    <p style={{ margin: 0, fontSize: 11, lineHeight: 1.65, color: 'var(--text-secondary)' }}>{image.caption}</p>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>الأعضاء: {image.organs.join('، ')}</div>
                    <div style={{ fontSize: 10, lineHeight: 1.6 }}>{image.lesionDescription}</div>
                    {source && (
                      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 7, fontSize: 10, lineHeight: 1.65 }}>
                        <div>{source.authors} ({source.year}). {source.publication}.</div>
                        <div>DOI: {source.doi} · الترخيص: {image.license}</div>
                        <a href={source.url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>فتح المرجع الأصلي</a>
                      </div>
                    )}
                    <small style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>{image.limitations}</small>
                  </div>
                </article>
              );
            })}
          </div>
          <div style={{ padding: 10, borderRadius: 9, background: 'var(--bg-subtle)', color: 'var(--text-secondary)', fontSize: 10, lineHeight: 1.7 }}>
            <BookOpen size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> الصور المعروضة حالياً هي الصور التي لها مصدر وترخيص محددان داخل قاعدة المعرفة. لا تُصنّف أي صورة تلقائياً كتشريح عياني أو نسيج مجهري دون مراجعة نوعها.
          </div>
        </>
      )}
    </section>
  );
};
