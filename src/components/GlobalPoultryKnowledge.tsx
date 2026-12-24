import React, { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, BookOpen, Camera, ClipboardCheck, ExternalLink, FileText, Search, ShieldCheck } from 'lucide-react';
import {
  GLOBAL_CO_INFECTION_NOTES,
  GLOBAL_DISEASES,
  GLOBAL_SOURCES,
  getGlobalSources,
  scoreGlobalCase,
  type GlobalDisease,
  type GlobalFinding,
} from '../data/globalPoultryKnowledge';

type View = 'library' | 'necropsy' | 'compare';
type FindingState = 'present' | 'absent';

const panel: React.CSSProperties = { border: '1px solid var(--border)', borderRadius: 15, background: 'var(--bg-elevated)', padding: 15 };
const button = (active = false): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 12px',
  border: '1px solid ' + (active ? 'var(--primary)' : 'var(--border)'),
  borderRadius: 9, background: active ? 'var(--primary-soft)' : 'var(--bg)',
  color: active ? 'var(--primary)' : 'var(--text)', font: 'inherit', fontSize: 12,
  fontWeight: 700, cursor: 'pointer',
});
const sourceStyle: React.CSSProperties = { color: 'var(--primary)', fontSize: 11, textDecoration: 'none', lineHeight: 1.7 };
const sectionTitle: React.CSSProperties = { margin: 0, fontSize: 14, fontWeight: 850 };
function SourceLinks({ ids }: { ids: string[] }) {
  const sources = getGlobalSources(ids);
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
    {sources.map((source) => <a key={source.id} href={source.url} target="_blank" rel="noreferrer" style={sourceStyle}>
      {source.organization}: {source.title} <ExternalLink size={11} style={{ verticalAlign: 'middle' }} />
    </a>)}
  </div>;
}

function FindingList({ title, items }: { title: string; items: GlobalFinding[] }) {
  if (!items.length) return null;
  return <div style={{ display: 'grid', gap: 7 }}>
    <h4 style={sectionTitle}>{title}</h4>
    {items.map((finding) => <div key={finding.id} style={{ padding: 9, border: '1px solid var(--border)', borderRadius: 9, background: 'var(--bg)' }}>
      <strong style={{ fontSize: 12 }}>{finding.label}</strong>
      <div style={{ color: 'var(--text-muted)', fontSize: 10, marginTop: 3 }}>الموضع: {finding.organ}</div>
      <SourceLinks ids={finding.sourceIds} />
    </div>)}
  </div>;
}

function DiseaseCard({ disease, expanded, onToggle, compareSelected, onCompare }: { disease: GlobalDisease; expanded: boolean; onToggle: () => void; compareSelected: boolean; onCompare: () => void }) {
  const sourceIds = [...new Set([...disease.sourceIds, ...disease.clinical.flatMap((x) => x.sourceIds), ...disease.gross.flatMap((x) => x.sourceIds)])];
  return <article style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', background: 'var(--bg)' }}>
    <button type="button" onClick={onToggle} aria-expanded={expanded} style={{ width: '100%', textAlign: 'right', padding: 13, border: 0, background: expanded ? 'var(--primary-soft)' : 'transparent', color: 'var(--text)', cursor: 'pointer', font: 'inherit' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 9 }}>
        <div><strong style={{ fontSize: 13 }}>{disease.name}</strong><div dir="ltr" style={{ textAlign: 'right', color: 'var(--text-muted)', fontSize: 10, marginTop: 3 }}>{disease.nameEn}</div></div>
        <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{disease.group} · {disease.clinical.length + disease.gross.length} علامة</span>
      </div>
      <p style={{ margin: '8px 0 0', fontSize: 11, lineHeight: 1.7, color: 'var(--text-secondary)' }}>{disease.summary}</p>
    </button>
    {expanded && <div style={{ padding: 13, display: 'grid', gap: 12, borderTop: '1px solid var(--border)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 8 }}>
        <div style={{ padding: 9, background: 'var(--bg-subtle)', borderRadius: 8 }}><small style={{ color: 'var(--text-muted)' }}>المسبب</small><div style={{ fontSize: 12 }}>{disease.agent}</div></div>
        <div style={{ padding: 9, background: 'var(--bg-subtle)', borderRadius: 8 }}><small style={{ color: 'var(--text-muted)' }}>العائل</small><div style={{ fontSize: 12 }}>{disease.hosts}</div></div>
        <div style={{ padding: 9, background: 'var(--bg-subtle)', borderRadius: 8 }}><small style={{ color: 'var(--text-muted)' }}>العمر/المرحلة</small><div style={{ fontSize: 12 }}>{disease.age}</div></div>
      </div>
      <FindingList title="العلامات السريرية" items={disease.clinical} />
      <FindingList title="الآفات التشريحية العيانية" items={disease.gross} />
      <div><h4 style={sectionTitle}>أهم التشخيصات التفريقية</h4><p style={{ margin: '5px 0', fontSize: 12, lineHeight: 1.8 }}>{disease.differentials.join('، ')}</p></div>
      {disease.cautions.length > 0 && <div style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 9 }}><strong style={{ fontSize: 11 }}>ملاحظات وحدود التفسير</strong>{disease.cautions.map((note) => <p key={note} style={{ margin: '5px 0 0', fontSize: 11, lineHeight: 1.8 }}>{note}</p>)}</div>}
      <div><h4 style={sectionTitle}>المراجع المستخدمة</h4><SourceLinks ids={sourceIds} /></div>
      <div style={{ padding: 10, borderTop: '1px solid var(--border)' }}>
        <button type="button" style={button(compareSelected)} onClick={onCompare}>
          {compareSelected ? 'إزالة من المقارنة' : 'أضف للمقارنة العلمية'}
        </button>
      </div>
    </div>}
  </article>;
}

export const GlobalPoultryKnowledge: React.FC = () => {
  const [view, setView] = useState<View>('library');
  const [query, setQuery] = useState('');
  const [expandedDisease, setExpandedDisease] = useState<string | null>('global-newcastle');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [findingStates, setFindingStates] = useState<Record<string, FindingState>>({});
  const [flock, setFlock] = useState('دجاج تسمين');
  const [age, setAge] = useState('');
  const [caseNote, setCaseNote] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [copyState, setCopyState] = useState('');

  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);

  const term = query.trim().toLocaleLowerCase();
  const diseases = useMemo(() => GLOBAL_DISEASES.filter((disease) =>
    !term || [disease.name, disease.nameEn, disease.agent, disease.summary, disease.group,
      ...disease.clinical.map((x) => x.label), ...disease.gross.map((x) => x.label),
      ...disease.differentials].join(' ').toLocaleLowerCase().includes(term)
  ), [term]);

  const observed = Object.entries(findingStates).filter(([, state]) => state === 'present').map(([id]) => id);
  const absent = Object.entries(findingStates).filter(([, state]) => state === 'absent').map(([id]) => id);
  const ranked = scoreGlobalCase(observed);
  const allFindings = GLOBAL_DISEASES.flatMap((disease) => [...disease.clinical, ...disease.gross]);
  const uniqueFindings = Array.from(new Map(allFindings.map((finding) => [finding.id, finding])).values());
  const grossOrgans = Array.from(new Set(uniqueFindings.filter((finding) => finding.kind === 'gross').map((finding) => finding.organ)));
  const findingGroups = [
    { title: 'العلامات السريرية', filter: (f: GlobalFinding) => f.kind === 'clinical' },
    ...grossOrgans.map((organ) => ({ title: organ, filter: (f: GlobalFinding) => f.kind === 'gross' && f.organ === organ })),
  ];
  const urgentAlert = observed.some((id) => ['ai-cyanosis', 'ai-comb-necrosis', 'ai-visceral-petechiae'].includes(id));
  const coInfectionNotes = GLOBAL_CO_INFECTION_NOTES.filter((item) => item.id === 'cocci-ne'
    ? item.diseases.every((id) => ranked.some((result) => result.disease.id === id))
    : item.id === 'mg-ecoli' ? observed.includes('mg-polyserositis') : false);

  const setFinding = (id: string, state: FindingState | null) => setFindingStates((current) => {
    const next = { ...current };
    if (state) next[id] = state; else delete next[id];
    return next;
  });

  const report = [
    'تقرير فحص سريري وتشريح استرشادي — القسم الذكي',
    'نوع القطيع: ' + flock,
    'العمر/المرحلة: ' + (age || 'غير محدد'),
    'العلامات المرصودة: ' + (observed.length ? observed.map((id) => uniqueFindings.find((f) => f.id === id)?.label || id).join('؛ ') : 'لا توجد'),
    'علامات تم فحصها ولم تُلاحظ: ' + (absent.length ? absent.map((id) => uniqueFindings.find((f) => f.id === id)?.label || id).join('؛ ') : 'لا توجد'),
    'ملاحظات الحالة: ' + (caseNote || 'لا توجد'),
    'الاحتمالات المدعومة بعلامات مرصودة: ' + (ranked.length ? ranked.slice(0, 5).map((x) => x.disease.name + ' (' + x.supportCount + ' علامات مطابقة)').join('؛ ') : 'لا توجد أدلة كافية'),
    'الصورة المرفقة محليًا: ' + (photoName || 'لا توجد'),
    'تنبيه: عدد العلامات المطابقة ليس احتمالًا إحصائيًا ولا تشخيصًا مؤكدًا. يلزم تقييم طبيب بيطري وفحوص مناسبة عند الحاجة.',
  ].join('\n');

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopyState('تم نسخ التقرير');
    } catch {
      setCopyState('تعذر النسخ من المتصفح؛ يمكنك تحديد نص التقرير ونسخه يدويًا.');
    }
  };

  const reset = () => { setFindingStates({}); setCaseNote(''); setPhotoName(''); setPhotoUrl(''); setAge(''); setCopyState(''); };

  return <section style={{ ...panel, display: 'grid', gap: 13 }}>
    <header style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 40, height: 40, borderRadius: 11, display: 'grid', placeItems: 'center', color: 'var(--primary)', background: 'var(--primary-soft)' }}><BookOpen size={21} /></div>
      <div><strong style={{ fontSize: 15 }}>المعرفة العلمية العالمية ومساعد التشريح</strong><p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: 11 }}>قاعدة مستقلة عن ملفات الموقع، مبنية على مراجع بيطرية خارجية وروابطها الأصلية.</p></div>
    </header>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 7 }}>
      {[['ملفات أمراض موثقة', GLOBAL_DISEASES.length], ['علامات وآفات', uniqueFindings.length], ['مراجع خارجية', GLOBAL_SOURCES.length], ['علاقات عدوى مصاحبة موثقة', GLOBAL_CO_INFECTION_NOTES.length]].map(([label, value]) => <div key={String(label)} style={{ padding: 10, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg)' }}><strong style={{ fontSize: 20 }}>{value}</strong><div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{label}</div></div>)}
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
      <button type="button" style={button(view === 'library')} onClick={() => setView('library')}><BookOpen size={14} /> الدليل العلمي</button>
      <button type="button" style={button(view === 'compare')} onClick={() => setView('compare')}><Activity size={14} /> مقارنة علمية ({compareIds.length}/3)</button>
      <button type="button" style={button(view === 'necropsy')} onClick={() => setView('necropsy')}><ClipboardCheck size={14} /> مساعد التشريح وبناء الحالة</button>
    </div>

    {view === 'library' && <>
      <div style={{ position: 'relative' }}><Search size={15} style={{ position: 'absolute', right: 12, top: 13, color: 'var(--text-muted)' }} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث عن مرض أو مسبب أو عرض أو آفة أو عضو..." aria-label="البحث في الدليل العالمي" style={{ width: '100%', height: 42, boxSizing: 'border-box', border: '1px solid var(--border-strong)', borderRadius: 9, background: 'var(--bg)', color: 'var(--text)', padding: '0 36px 0 10px', font: 'inherit' }} /></div>
      <div style={{ display: 'grid', gap: 8 }}>
        {diseases.map((disease) => <DiseaseCard key={disease.id} disease={disease} expanded={expandedDisease === disease.id} onToggle={() => setExpandedDisease(expandedDisease === disease.id ? null : disease.id)} compareSelected={compareIds.includes(disease.id)} onCompare={() => setCompareIds((current) => current.includes(disease.id) ? current.filter((id) => id !== disease.id) : current.length < 3 ? [...current, disease.id] : current)} />)}
        {!diseases.length && <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>لا توجد نتائج مطابقة.</p>}
      </div>
      <div style={{ ...panel, padding: 12 }}>
        <h3 style={sectionTitle}>العدوى المصاحبة والعلاقات الموثقة</h3>
        {GLOBAL_CO_INFECTION_NOTES.map((item) => <div key={item.id} style={{ marginTop: 9, padding: 10, borderRadius: 9, background: 'var(--bg)' }}><strong style={{ fontSize: 12 }}>{item.title}</strong><p style={{ margin: '5px 0', fontSize: 11, lineHeight: 1.8 }}>{item.note}</p><SourceLinks ids={item.sourceIds} /></div>)}
      </div>
      <div style={{ ...panel, padding: 12 }}>
        <h3 style={sectionTitle}>المصادر الخارجية المستخدمة</h3>
        <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>{GLOBAL_SOURCES.map((source) => <div key={source.id} style={{ padding: 8, borderBottom: '1px solid var(--border)' }}><a href={source.url} target="_blank" rel="noreferrer" style={sourceStyle}><strong>{source.organization}</strong> — {source.title} ({source.year}) <ExternalLink size={11} style={{ verticalAlign: 'middle' }} /></a><p style={{ margin: '3px 0', fontSize: 10, color: 'var(--text-muted)' }}>{source.evidenceScope}</p><small style={{ color: 'var(--text-muted)' }}>{source.reuse}</small></div>)}</div>
      </div>
    </>}

    {view === 'compare' && <>
      <div style={{ display: 'grid', gap: 7 }}>
        <strong style={sectionTitle}>اختيار الأمراض للمقارنة</strong>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 10 }}>اختر حتى ثلاثة أمراض من الدليل الخارجي. افتح ملف المرض في الدليل واضغط «أضف للمقارنة العلمية».</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {GLOBAL_DISEASES.map((disease) => <button key={disease.id} type="button" style={button(compareIds.includes(disease.id))} onClick={() => setCompareIds((current) => current.includes(disease.id) ? current.filter((id) => id !== disease.id) : current.length < 3 ? [...current, disease.id] : current)}>{disease.name}</button>)}
        </div>
        <button type="button" style={{ ...button(), justifySelf: 'start' }} onClick={() => setCompareIds([])}>مسح المقارنة</button>
      </div>
      {compareIds.length >= 2 ? <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 10 }}>
        <table style={{ width: '100%', minWidth: 650, borderCollapse: 'collapse', fontSize: 11 }}>
          <thead><tr><th style={{ textAlign: 'right', padding: 9, borderBottom: '1px solid var(--border)' }}>وجه المقارنة</th>{GLOBAL_DISEASES.filter((d) => compareIds.includes(d.id)).map((d) => <th key={d.id} style={{ textAlign: 'right', padding: 9, borderBottom: '1px solid var(--border)' }}>{d.name}</th>)}</tr></thead>
          <tbody>{[
            { label: 'المجموعة', value: (d: typeof GLOBAL_DISEASES[number]) => d.group },
            { label: 'المسبب', value: (d: typeof GLOBAL_DISEASES[number]) => d.agent },
            { label: 'العائل', value: (d: typeof GLOBAL_DISEASES[number]) => d.hosts },
            { label: 'العمر', value: (d: typeof GLOBAL_DISEASES[number]) => d.age },
            { label: 'العلامات السريرية', value: (d: typeof GLOBAL_DISEASES[number]) => d.clinical.map((x) => x.label).join('؛ ') },
            { label: 'الآفات العيانية', value: (d: typeof GLOBAL_DISEASES[number]) => d.gross.map((x) => x.label).join('؛ ') },
            { label: 'التشخيصات التفريقية', value: (d: typeof GLOBAL_DISEASES[number]) => d.differentials.join('، ') },
          ].map((row) => <tr key={row.label}><th style={{ textAlign: 'right', verticalAlign: 'top', padding: 9, borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>{row.label}</th>{GLOBAL_DISEASES.filter((d) => compareIds.includes(d.id)).map((d) => <td key={d.id} style={{ verticalAlign: 'top', padding: 9, borderBottom: '1px solid var(--border)', lineHeight: 1.8 }}>{row.value(d)}</td>)}</tr>)}</tbody>
        </table>
        <div style={{ padding: 10, display: 'flex', flexWrap: 'wrap', gap: 12 }}>{GLOBAL_DISEASES.filter((d) => compareIds.includes(d.id)).map((d) => <div key={d.id}><strong style={{ fontSize: 10 }}>{d.name}</strong><SourceLinks ids={d.sourceIds} /></div>)}</div>
      </div> : <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>اختر مرضين على الأقل لعرض المقارنة.</p>}
    </>}

    {view === 'necropsy' && <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 8 }}>
        <label style={{ display: 'grid', gap: 5, fontSize: 11 }}>نوع القطيع<select value={flock} onChange={(e) => setFlock(e.target.value)} style={{ height: 38, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', padding: 7 }}><option>دجاج تسمين</option><option>دجاج بياض</option><option>أمهات</option><option>رومي</option><option>بط</option><option>سمان</option><option>مختلط/غير محدد</option></select></label>
        <label style={{ display: 'grid', gap: 5, fontSize: 11 }}>العمر أو المرحلة<input value={age} onChange={(e) => setAge(e.target.value)} placeholder="مثال: 28 يومًا" style={{ height: 38, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', padding: 7, font: 'inherit' }} /></label>
      </div>
      <div style={{ padding: 11, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
        <strong style={{ fontSize: 12 }}>طريقة تسجيل الفحص</strong>
        <p style={{ margin: '5px 0 0', fontSize: 11, lineHeight: 1.8, color: 'var(--text-secondary)' }}>اضغط على العلامة لتسجيل أنها موجودة، ثم اضغط مرة أخرى لتسجيل أنها لم تُلاحظ بعد فحصها، واضغط ثالثة لإعادتها إلى غير مفحوصة. غياب العلامة لا يُستخدم كدليل سلبي موزون لأن معدلات ظهورها ليست متاحة لكل الحالات.</p>
      </div>
      <div style={{ display: 'grid', gap: 9 }}>
        {findingGroups.map((group) => {
          const items = uniqueFindings.filter(group.filter);
          if (!items.length) return null;
          return <div key={group.title} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 10 }}>
            <h3 style={sectionTitle}>{group.title}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))', gap: 6, marginTop: 8 }}>
              {items.map((finding) => {
                const state = findingStates[finding.id];
                return <button key={finding.id} type="button" onClick={() => setFinding(finding.id, state === 'present' ? 'absent' : state === 'absent' ? null : 'present')} aria-pressed={Boolean(state)} style={{ textAlign: 'right', padding: 9, border: '1px solid ' + (state ? 'var(--primary)' : 'var(--border)'), borderRadius: 8, background: state === 'present' ? 'var(--primary-soft)' : 'var(--bg)', color: 'var(--text)', font: 'inherit', cursor: 'pointer' }}>
                  <strong style={{ display: 'block', fontSize: 11 }}>{finding.label}</strong>
                  <small style={{ color: 'var(--text-muted)', fontSize: 9 }}>{finding.organ} · {state === 'present' ? 'موجودة' : state === 'absent' ? 'غائبة بعد الفحص' : 'غير مفحوصة'}</small>
                </button>;
              })}
            </div>
          </div>;
        })}
      </div>
      <label style={{ display: 'grid', gap: 5, fontSize: 11 }}>ملاحظات إضافية عن الحالة<textarea value={caseNote} onChange={(e) => setCaseNote(e.target.value)} rows={3} placeholder="تاريخ ظهور المشكلة، نمط النفوق، توزيع الحالات، التحصين، ملاحظات التشريح..." style={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', padding: 9, font: 'inherit', resize: 'vertical' }} /></label>
      <div style={{ display: 'grid', gap: 6 }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 11, cursor: 'pointer' }}><Camera size={15} /> إرفاق صورة للتوثيق في هذه الجلسة (لا يتم تحليلها آليًا ولا رفعها لخادم)</label>
        <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) { if (photoUrl) URL.revokeObjectURL(photoUrl); setPhotoName(file.name); setPhotoUrl(URL.createObjectURL(file)); } }} />
        {photoUrl && <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}><img src={photoUrl} alt="صورة الحالة المرفقة" style={{ width: 150, maxHeight: 130, objectFit: 'contain', borderRadius: 8, border: '1px solid var(--border)' }} /><span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{photoName}</span></div>}
      </div>
      {urgentAlert && <div role="alert" style={{ padding: 11, border: '1px solid var(--danger, #c44)', borderRadius: 9, background: 'var(--bg-subtle)' }}><strong style={{ display: 'flex', gap: 7, alignItems: 'center', color: 'var(--danger, #c44)', fontSize: 12 }}><AlertTriangle size={15} /> تنبيه أمان حيوي مهم</strong><p style={{ margin: '5px 0 0', fontSize: 11, lineHeight: 1.8 }}>تم تسجيل علامات قد تتوافق مع أمراض واجبة الإبلاغ مثل إنفلونزا الطيور أو النيوكاسل. هذه ليست نتيجة تشخيصية. لا تفتح الجثث ولا تنقل الطيور أو العينات؛ قلل الحركة داخل المزرعة واتصل فورًا بالطبيب والجهة البيطرية المختصة.</p><SourceLinks ids={['woah-nd','merck-ai']} /></div>}
      <div style={{ ...panel, padding: 12, display: 'grid', gap: 8 }}>
        <h3 style={sectionTitle}>الاحتمالات التي لها علامات مطابقة</h3>
        <p style={{ margin: 0, fontSize: 10, color: 'var(--text-muted)' }}>الترتيب حسب عدد العلامات المسجلة التي تتطابق مع الملف المرجعي فقط. لا توجد نسب احتمال أو أوزان سريرية معايرة، وقد تظهر أمراض متشابهة أو عدوى مختلطة.</p>
        {ranked.slice(0, 6).map((item, index) => <div key={item.disease.id} style={{ padding: 9, border: '1px solid var(--border)', borderRadius: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><strong style={{ fontSize: 12 }}>{index + 1}. {item.disease.name}</strong><span style={{ fontSize: 10, color: 'var(--primary)' }}>{item.supportCount} علامة مطابقة</span></div>
          <p style={{ margin: '5px 0', fontSize: 10, lineHeight: 1.7 }}>{item.matched.map((f) => f.label).join('، ')}</p>
          <SourceLinks ids={[...new Set(item.matched.flatMap((f) => f.sourceIds))]} />
        </div>)}
        {!ranked.length && <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>لم تسجل علامات موجودة بعد؛ سجّل ما فحصته أولًا.</p>}
        {coInfectionNotes.map((item) => <div key={item.id} style={{ padding: 9, borderRadius: 8, background: 'var(--bg-subtle)' }}><strong style={{ fontSize: 11 }}>تنبيه عدوى مصاحبة محتملة: {item.title}</strong><p style={{ margin: '4px 0', fontSize: 10, lineHeight: 1.7 }}>{item.note}</p><SourceLinks ids={item.sourceIds} /></div>)}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}><button type="button" style={button()} onClick={copyReport}><FileText size={13} /> نسخ تقرير الحالة</button><button type="button" style={button()} onClick={reset}>مسح الحالة</button></div>
        {copyState && <small role="status" style={{ color: 'var(--text-muted)' }}>{copyState}</small>}
        <details><summary style={{ cursor: 'pointer', fontSize: 11 }}>معاينة التقرير</summary><pre style={{ whiteSpace: 'pre-wrap', font: 'inherit', fontSize: 10, lineHeight: 1.8 }}>{report}</pre></details>
      </div>
    </>}

    <footer style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: 10, borderRadius: 9, background: 'var(--bg-subtle)' }}>
      <ShieldCheck size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
      <p style={{ margin: 0, fontSize: 10, lineHeight: 1.8, color: 'var(--text-secondary)' }}>هذه قاعدة معرفة تعليمية موسعة من مصادر خارجية. الملخصات صياغة عربية للمعلومات المشار إليها وليست نصوصًا منسوخة. لا تُستخدم نتائج PCR أو الزرع أو ELISA كمدخلات أو عوامل ترتيب. التقييم السريري النهائي يتطلب طبيبًا بيطريًا وقد يتطلب فحوصًا معملية مناسبة. صور المصادر الخارجية لا تُنسخ هنا؛ نوفر روابطها الأصلية احترامًا لحقوق النشر.</p>
    </footer>
  </section>;
};
