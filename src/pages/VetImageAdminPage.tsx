import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  ExternalLink,
  History,
  Layers,
  Milestone,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { LIVESTOCK_ATLAS_DISEASES, POULTRY_ATLAS_DISEASES } from '../data/diseaseAtlasRecords';
import {
  appendAuditLog,
  applyOverrides,
  EXPANSION_STAGES,
  exportDatasetFormat,
  fetchVetCatalog,
  fetchVetCloudStats,
  type VetCloudStats,
  loadAuditLog,
  saveOverride,
  triggerTextDownload,
  VET_CONFIDENCE_META,
  VET_DB_TABLES,
  VET_IMAGE_TYPE_LABEL,
  VET_SOURCE_REGISTRY,
  type VetAnnotationRecord,
  type VetAuditEntry,
  type VetCatalogPayload,
  type VetConfidenceLevel,
  type VetImageRecord,
} from '../data/vetImageDatabase';

type AdminTab = 'review' | 'sources' | 'export' | 'distribution' | 'roadmap' | 'audit';

const diseaseNameMap = new Map<string, string>();
POULTRY_ATLAS_DISEASES.forEach((d) => diseaseNameMap.set(d.id, d.name));
LIVESTOCK_ATLAS_DISEASES.forEach((d) => diseaseNameMap.set(d.id, d.name));

export const VetImageAdminPage: React.FC = () => {
  const [catalog, setCatalog] = useState<VetCatalogPayload | null>(null);
  const [images, setImages] = useState<VetImageRecord[]>([]);
  const [audit, setAudit] = useState<VetAuditEntry[]>([]);
  const [tab, setTab] = useState<AdminTab>('review');
  const [reviewerName, setReviewerName] = useState('طبيب بيطري مراجع');
  const [notice, setNotice] = useState('');
  const [cloudStats, setCloudStats] = useState<VetCloudStats | null>(null);
  const [cloudError, setCloudError] = useState('');

  // Quick annotation draft
  const [annotatingId, setAnnotatingId] = useState<string | null>(null);
  const [annKind, setAnnKind] = useState<VetAnnotationRecord['kind']>('gross_description');
  const [annLabel, setAnnLabel] = useState('');
  const [annCannotAlone, setAnnCannotAlone] = useState(false);

  const reload = async () => {
    const data = await fetchVetCatalog();
    setCatalog(data);
    setImages(applyOverrides(data.images));
    setAudit(loadAuditLog());
  };

  useEffect(() => {
    reload().catch(() => setNotice('تعذر قراءة ملف catalog.json.'));
    fetchVetCloudStats()
      .then(setCloudStats)
      .catch((error) => setCloudError(error instanceof Error ? error.message : 'تعذر الاتصال بقاعدة Supabase.'));
  }, []);

  const stats = useMemo(() => {
    const verified = images.filter((i) => i.confidenceLevel === 'Verified').length;
    const supported = images.filter((i) => i.confidenceLevel === 'Supported').length;
    const unverified = images.filter((i) => i.confidenceLevel === 'Unverified').length;
    const rejected = images.filter((i) => i.confidenceLevel === 'Rejected').length;
    const training = images.filter(
      (i) =>
        i.confidenceLevel === 'Verified' &&
        i.trainingEligible &&
        i.allowAiTraining &&
        i.allowStorage &&
        i.diagnosisVerified === true &&
        i.licenseVerified === true &&
        i.trainingApprovalStatus === 'approved' &&
        i.aiGeneratedRisk === 'none' &&
        !i.isTamperedSuspect,
    ).length;
    const splits = {
      train: images.filter((i) => i.datasetSplit === 'train').length,
      val: images.filter((i) => i.datasetSplit === 'val').length,
      test: images.filter((i) => i.datasetSplit === 'test').length,
    };
    return { total: images.length, verified, supported, unverified, rejected, training, splits };
  }, [images]);

  const updateStatus = (img: VetImageRecord, level: VetConfidenceLevel) => {
    const eligible = (level === 'Verified' || level === 'Supported') && img.allowAiTraining;
    saveOverride(img.id, {
      confidenceLevel: level,
      trainingEligible: eligible,
      reviewedBy: reviewerName.trim() || 'مراجع غير مسمى',
      reviewedAt: new Date().toISOString().slice(0, 10),
    });
    const entry = appendAuditLog({
      actor: reviewerName.trim() || 'مراجع',
      action: level === 'Verified' ? 'verify' : level === 'Supported' ? 'support' : level === 'Rejected' ? 'reject' : 'unverify',
      imageId: img.id,
      summary: `تحديث حالة الصورة ${img.id} من ${img.confidenceLevel} إلى ${level}`,
    });
    setAudit((prev) => [entry, ...prev]);
    if (catalog) setImages(applyOverrides(catalog.images));
    setNotice(`تم حفظ حالة «${img.titleAr}» كـ ${VET_CONFIDENCE_META[level].labelAr} (محليًا في المتصفح).`);
  };

  const saveAnnotation = (img: VetImageRecord) => {
    if (!annLabel.trim()) return;
    const nextAnn: VetAnnotationRecord = {
      id: crypto.randomUUID(),
      imageId: img.id,
      reviewerName: reviewerName.trim() || 'مراجع',
      createdAt: new Date().toISOString(),
      kind: annKind,
      label: annLabel.trim(),
      diseaseId: img.diseaseIds[0],
      cannotDiagnoseAlone: annCannotAlone,
      version: img.annotations.length + 1,
    };
    const prevAdded = img.annotations.filter((a) => !catalog?.images.find((c) => c.id === img.id)?.annotations.some((ca) => ca.id === a.id));
    saveOverride(img.id, { addedAnnotations: [...prevAdded, nextAnn] });
    const entry = appendAuditLog({
      actor: nextAnn.reviewerName,
      action: 'annotate',
      imageId: img.id,
      summary: `إضافة تعليق [${annKind}] على ${img.id}: ${annLabel.trim()}`,
    });
    setAudit((prev) => [entry, ...prev]);
    if (catalog) setImages(applyOverrides(catalog.images));
    setAnnLabel('');
    setAnnCannotAlone(false);
    setAnnotatingId(null);
    setNotice(`تم تسجيل تعليق علمي جديد للصورة ${img.id}.`);
  };

  const runExport = (format: 'coco' | 'yolo' | 'csv' | 'json' | 'segmentation' | 'huggingface') => {
    const res = exportDatasetFormat(images, format);
    triggerTextDownload(res.filename, res.content, res.mime);
    const entry = appendAuditLog({
      actor: reviewerName.trim() || 'مراجع',
      action: 'export',
      summary: `تصدير ${res.count} صورة مؤهلة بصيغة ${format.toUpperCase()} (${res.filename})`,
    });
    setAudit((prev) => [entry, ...prev]);
    setNotice(`تم تصدير ${res.count} صورة معتمدة للتدريب بصيغة ${format.toUpperCase()}.`);
  };

  const byDisease = useMemo(() => {
    const m = new Map<string, number>();
    for (const img of images) for (const d of img.diseaseIds) m.set(d, (m.get(d) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [images]);

  const byOrgan = useMemo(() => {
    const m = new Map<string, number>();
    for (const img of images) m.set(img.organ, (m.get(img.organ) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [images]);

  const byType = useMemo(() => {
    const m = new Map<string, number>();
    for (const img of images) m.set(img.imageType, (m.get(img.imageType) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [images]);

  return (
    <main className="page-container" style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 16px 68px' }}>
      <section style={hero}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.9, marginBottom: 6 }}>DATA GOVERNANCE & AI TRAINING READINESS</div>
            <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.4rem,3vw,2rem)' }}>لوحة إدارة قاعدة الصور البيطرية</h1>
            <p style={{ margin: 0, maxWidth: 780, fontSize: 13.5, lineHeight: 1.8, opacity: 0.94 }}>
              قرارات المراجعة المحلية لا تمنح صلاحية تدريب. اعتماد التدريب لا يتم إلا من قاعدة البيانات بعد تأكيد التشخيص والترخيص ومراجعة مخوّل. قاعدة Supabase أُنشئت، وربط واجهة الإدارة بها ما زال قيد الاستكمال.
            </p>
          </div>
          <Link to="/image-database" style={heroBtn}><Database size={15} /> مستودع الصور العام</Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 9, marginTop: 18 }}>
          <div style={statBox}><strong>{stats.total}</strong><span>إجمالي السجلات الفعلية</span></div>
          <div style={statBox}><strong>{stats.verified}</strong><span>موثّقة Verified</span></div>
          <div style={statBox}><strong>{stats.supported}</strong><span>مدعومة Supported</span></div>
          <div style={statBox}><strong>{stats.unverified}</strong><span>غير مؤكدة Unverified</span></div>
          <div style={statBox}><strong>{stats.rejected}</strong><span>مرفوضة Rejected</span></div>
          <div style={statBox}><strong>{stats.training}</strong><span>مؤهلة للتدريب</span></div>
          <div style={statBox}><strong>{catalog?.duplicateGroups.length ?? 0}</strong><span>مجموعات تكرار/زوايا</span></div>
          <div style={statBox}><strong>{stats.splits.train}/{stats.splits.val}/{stats.splits.test}</strong><span>Train / Val / Test</span></div>
        </div>
      </section>

      <section style={{ ...card, marginTop: 14, display: 'grid', gap: 8 }}>
        <strong style={{ fontSize: 14 }}>حالة قاعدة البيانات السحابية (Supabase)</strong>
        {cloudStats ? (
          <>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12.5 }}>
              <span>السجلات السحابية: <b>{cloudStats.total_images}</b></span>
              <span>الحالات: <b>{cloudStats.total_cases}</b></span>
              <span>صور مرجعية منشورة: <b>{cloudStats.public_reference_images}</b></span>
              <span>صور مؤهلة للتدريب: <b>{cloudStats.training_approved_images}</b></span>
              <span>ملفات Storage مرتبطة: <b>{cloudStats.storage_objects_linked}</b></span>
            </div>
            <div style={small}>مراجعة تراخيص معلقة: {cloudStats.pending_license_reviews} · مصادر معلقة: {cloudStats.pending_source_reviews} · مراجعات تدريب معلقة: {cloudStats.pending_training_reviews}</div>
            <div style={{ color: 'var(--success)', fontSize: 12, fontWeight: 800 }}>اتصال Supabase ناجح — قراءة إحصاءات قاعدة البيانات مباشرة.</div>
          </>
        ) : (
          <div style={{ color: cloudError ? 'var(--warning)' : 'var(--text-muted)', fontSize: 12.5 }}>
            {cloudError || 'جارٍ التحقق من الاتصال بقاعدة Supabase...'}
          </div>
        )}
      </section>

      {notice && (
        <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 10, background: 'var(--primary-soft)', border: '1px solid var(--primary)', fontSize: 13, fontWeight: 700 }}>
          {notice}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '18px 0', alignItems: 'center' }}>
        <button type="button" onClick={() => setTab('review')} style={tabBtn(tab === 'review')}><ClipboardList size={15} /> المراجعة والتعليقات</button>
        <button type="button" onClick={() => setTab('sources')} style={tabBtn(tab === 'sources')}><Layers size={15} /> التكرار والمصادر</button>
        <button type="button" onClick={() => setTab('export')} style={tabBtn(tab === 'export')}><Download size={15} /> تصدير التدريب (AI)</button>
        <button type="button" onClick={() => setTab('distribution')} style={tabBtn(tab === 'distribution')}><BarChart3 size={15} /> التوزيع والإحصاءات</button>
        <button type="button" onClick={() => setTab('roadmap')} style={tabBtn(tab === 'roadmap')}><Milestone size={15} /> خطة المليون صورة وSQL</button>
        <button type="button" onClick={() => setTab('audit')} style={tabBtn(tab === 'audit')}><History size={15} /> سجل التعديلات ({audit.length})</button>
      </div>

      {/* TAB 1: REVIEW & ANNOTATIONS */}
      {tab === 'review' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ ...card, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <strong style={{ fontSize: 13 }}>اسم المراجع المسجّل في السجل:</strong>
            <input value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} style={{ ...input, maxWidth: 280 }} />
            <span style={small}>تُسجل كل عملية اعتماد أو رفض أو تعليق علمي تلقائيًا في سجل التدقيق.</span>
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {images.map((img) => {
              const conf = VET_CONFIDENCE_META[img.confidenceLevel];
              return (
                <article key={img.id} style={card}>
                  <div style={{ display: 'grid', gridTemplateColumns: '120px minmax(0,1fr)', gap: 14, alignItems: 'start' }} className="admin-row">
                    <img src={img.localImageUrl} alt={img.titleAr} style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 10, background: 'var(--bg-subtle)' }} />
                    <div style={{ display: 'grid', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <div>
                          <strong style={{ fontSize: 14 }}>{img.titleAr}</strong>
                          <div style={small}>الحالة: <code>{img.caseId}</code> · Split: <code>{img.datasetSplit}</code> · {img.species} · {img.organ} · جودة {img.qualityScore}/100</div>
                        </div>
                        <span style={{ ...tag, background: conf.bg, color: conf.color, fontWeight: 800 }}>
                          <ShieldCheck size={12} style={{ marginLeft: 3 }} /> {conf.labelAr}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        <button type="button" onClick={() => updateStatus(img, 'Verified')} style={actBtn('var(--success)')}><CheckCircle2 size={13} /> Verified</button>
                        <button type="button" onClick={() => updateStatus(img, 'Supported')} style={actBtn('var(--primary)')}>Supported</button>
                        <button type="button" onClick={() => updateStatus(img, 'Unverified')} style={actBtn('var(--warning)')}>Unverified</button>
                        <button type="button" onClick={() => updateStatus(img, 'Rejected')} style={actBtn('var(--danger)')}><XCircle size={13} /> Reject</button>
                        <button type="button" disabled style={{ ...ghostBtn, opacity: 0.65, cursor: 'not-allowed' }} title="لا يمكن منح أهلية التدريب من المتصفح">
                          التدريب: {img.trainingEligible && img.diagnosisVerified && img.licenseVerified && img.trainingApprovalStatus === 'approved' ? 'معتمد من قاعدة البيانات' : 'محجوب حتى التحقق العلمي والترخيص'}
                        </button>
                        <button type="button" onClick={() => setAnnotatingId(annotatingId === img.id ? null : img.id)} style={ghostBtn}>
                          + إضافة Annotation ({img.annotations.length})
                        </button>
                      </div>

                      {annotatingId === img.id && (
                        <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-subtle)', display: 'grid', gap: 8 }}>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <select value={annKind} onChange={(e) => setAnnKind(e.target.value as VetAnnotationRecord['kind'])} style={input}>
                              <option value="classification">تصنيف الصورة بالكامل</option>
                              <option value="organ_label">تحديد العضو</option>
                              <option value="gross_description">وصف تغيرات تشريحية</option>
                              <option value="microscopic_description">وصف تغيرات مجهرية</option>
                              <option value="bounding_box">Bounding Box (مكان الآفة)</option>
                              <option value="segmentation_mask">Segmentation Mask</option>
                              <option value="normal_vs_affected">طبيعي مقابل مصاب</option>
                              <option value="differential">تشخيص تفريقي</option>
                            </select>
                            <label style={{ fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <input type="checkbox" checked={annCannotAlone} onChange={(e) => setAnnCannotAlone(e.target.checked)} />
                              لا يمكن التشخيص من الصورة وحدها
                            </label>
                          </div>
                          <input value={annLabel} onChange={(e) => setAnnLabel(e.target.value)} placeholder="اكتب الوصف أو الإحداثيات أو العلامة المرضية..." style={input} />
                          <div><button type="button" onClick={() => saveAnnotation(img)} style={primaryBtn}>حفظ التعليق في السجل</button></div>
                        </div>
                      )}

                      {img.annotations.length > 0 && (
                        <ul style={{ margin: 0, paddingRight: 18, fontSize: 12 }}>
                          {img.annotations.map((a) => (
                            <li key={a.id}>
                              <strong>[{a.kind} v{a.version}]</strong> {a.label} {a.cannotDiagnoseAlone ? '(لا يكفي وحده للتشخيص)' : ''} — <em>{a.reviewerName}</em>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: DUPLICATES & SOURCES */}
      {tab === 'sources' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <section style={card}>
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>مجموعات التكرار والصور متعددة الزوايا (SHA-256 + dHash)</h2>
            {catalog?.duplicateGroups.length ? (
              catalog.duplicateGroups.map((g, i) => (
                <div key={i} style={{ padding: 12, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)', fontSize: 13 }}>
                  <strong>{g.matchType === 'same_case_multi_angle' ? 'زوايا متعددة لنفس الحالة (محفوظة تلقائيًا)' : g.matchType}</strong>
                  <div>Hamming Distance: {g.hammingDistance} · Hash: <code>{g.representativeHash}</code></div>
                  <div>الصور: {g.imageIds.join(' ، ')}</div>
                  <div>السياسة: {g.preserveAllAngles ? 'الاحتفاظ بجميع الزوايا داخل نفس الحالة لمنع التسريب.' : 'مراجعة يدوية قبل الدمج.'}</div>
                </div>
              ))
            ) : <p style={small}>لا توجد تطابقات SHA-256 مكررة أو مجموعات تشابه حرجة.</p>}
          </section>

          <section style={card}>
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>سجل المصادر العلمية والسياسة القانونية (12 مصدرًا)</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,290px),1fr))', gap: 12 }}>
              {VET_SOURCE_REGISTRY.map((s) => (
                <div key={s.id} style={{ padding: 13, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>
                    <strong style={{ fontSize: 13.5 }}>{s.name}</strong>
                    <span style={{ ...tag, fontSize: 10.5 }}>{s.access === 'open' ? 'مفتوح' : s.access === 'api' ? 'API' : s.access === 'restricted' ? 'محمي' : 'إذن/مرجع'}</span>
                  </div>
                  <div style={small}>{s.type}</div>
                  <p style={{ fontSize: 12.5, lineHeight: 1.7, margin: '6px 0' }}>{s.trainingRule}</p>
                  <a href={s.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', fontSize: 12, fontWeight: 800, textDecoration: 'none', display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                    زيارة المصدر <ExternalLink size={12} />
                  </a>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: AI EXPORT */}
      {tab === 'export' && (
        <section style={card}>
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>تصدير مجموعات التدريب لـ AI محلي (Case-Level Split)</h2>
          <p style={{ fontSize: 13.5, lineHeight: 1.8, color: 'var(--text-secondary)' }}>
            تُستبعد تلقائيًا أي صورة غير مؤكدة (<code>Unverified</code>) أو مرفوضة (<code>Rejected</code>) أو ذات ترخيص مقيد (<code>NC/ND/Restricted</code>) أو مشتبه بتوليدها آليًا. التقسيم يتم على مستوى الحالة (<code>case_id</code>) لمنع تسريب نفس الحالة بين التدريب والاختبار: <strong>Train: {stats.splits.train}</strong> · <strong>Val: {stats.splits.val}</strong> · <strong>Test (Holdout): {stats.splits.test}</strong>.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginTop: 14 }}>
            {([
              ['coco', 'COCO JSON', 'تصنيف + Bounding Boxes جاهز لكشف الآفات'],
              ['yolo', 'YOLO Manifest', 'قائمة فئات وتسميات مطبّعة لـ YOLO'],
              ['csv', 'Classification CSV', 'جدول تصنيف كامل قابل للتحميل في Pandas'],
              ['json', 'Classification JSON', 'بيانات وصفية كاملة مع SHA-256 والمصدر'],
              ['segmentation', 'Segmentation Masks', 'مخطط أقنعة/مضلعات تقسيم الآفات'],
              ['huggingface', 'Hugging Face JSONL', 'metadata.jsonl متوافق مع Datasets'],
            ] as const).map(([fmt, title, desc]) => (
              <div key={fmt} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', display: 'grid', gap: 8 }}>
                <strong>{title}</strong>
                <span style={small}>{desc}</span>
                <button type="button" onClick={() => runExport(fmt)} style={primaryBtn}><Download size={14} /> تنزيل ({stats.training} صورة)</button>
              </div>
            ))}
          </div>
          <div style={{ ...small, marginTop: 14, padding: 10, borderRadius: 10, background: 'var(--bg-subtle)' }}>
            ملاحظة للتشغيل على خط أنابيب الخادم أو CI: السكربتات الجاهزة موجودة في <code>scripts/vet-image-db/collect_open_sources.mjs</code> و<code>hash_and_dedupe.mjs</code> و<code>export_ai_datasets.mjs</code>.
          </div>
        </section>
      )}

      {/* TAB 4: DISTRIBUTION */}
      {tab === 'distribution' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))', gap: 14 }}>
          <section style={card}>
            <h3 style={{ marginTop: 0 }}>توزيع الصور حسب المرض</h3>
            {byDisease.map(([id, count]) => (
              <div key={id} style={barRow}>
                <span>{diseaseNameMap.get(id) || id}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </section>
          <section style={card}>
            <h3 style={{ marginTop: 0 }}>توزيع الصور حسب العضو</h3>
            {byOrgan.map(([organ, count]) => (
              <div key={organ} style={barRow}>
                <span>{organ}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </section>
          <section style={card}>
            <h3 style={{ marginTop: 0 }}>توزيع الصور حسب نوع الصورة (14 تصنيفًا)</h3>
            {byType.map(([t, count]) => (
              <div key={t} style={barRow}>
                <span>{VET_IMAGE_TYPE_LABEL[t as keyof typeof VET_IMAGE_TYPE_LABEL] || t}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* TAB 5: 1M ROADMAP & 17-TABLE SQL */}
      {tab === 'roadmap' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <section style={card}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>خطة التوسع التدريجي نحو 1,000,000 صورة (أرقام فعلية وليست تقديرية)</h2>
            <p style={small}>لا تدّعي قاعدة البيانات امتلاك مليون صورة قبل وجود مليون سجل موثق فعليًا. العداد الفعلي الآن: <strong>{stats.total} صورة محلية موثقة/مدعومة</strong> (مؤهلة للتدريب: <strong>{stats.training}</strong>).</p>
            <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
              {EXPANSION_STAGES.map((st) => {
                const pct = Math.min(100, (stats.total / st.target) * 100);
                return (
                  <div key={st.stage} style={{ padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <strong>{st.title}: {st.target.toLocaleString('en-US')} صورة</strong>
                      <span style={small}>{stats.total} / {st.target.toLocaleString('en-US')} ({pct.toFixed(pct < 1 ? 3 : 1)}%)</span>
                    </div>
                    <div style={{ height: 7, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden', margin: '7px 0' }}>
                      <div style={{ width: `${Math.max(pct, stats.total > 0 ? 1 : 0)}%`, height: '100%', background: 'var(--primary)' }} />
                    </div>
                    <div style={small}>{st.focus}</div>
                  </div>
                );
              })}
            </div>
          </section>

          <section style={card}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>مخطط قاعدة البيانات (17 جدولًا في Supabase PostgreSQL)</h2>
            <p style={small}>الملف: <code>supabase/migrations/202612300001_veterinary_image_database.sql</code> — يفصل بين Metadata DB وObject Storage وTraining-Approved وRestricted وAnnotations وEvaluation Holdout، مع فهارس GIN / trigram / SHA-256 / pHash ودعم تعدد الأمراض والآفات في الصورة الواحدة.</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              {VET_DB_TABLES.map((t) => <code key={t} style={{ ...tag, fontWeight: 700 }}>{t}</code>)}
            </div>
          </section>
        </div>
      )}

      {/* TAB 6: AUDIT LOG */}
      {tab === 'audit' && (
        <section style={card}>
          <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>سجل التعديلات والاعتمادات (Audit Log)</h2>
          {audit.length === 0 ? (
            <p style={small}>لا توجد عمليات مراجعة أو تصدير مسجلة في هذه الجلسة بعد.</p>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {audit.map((a) => (
                <div key={a.id} style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg)', fontSize: 12.5 }}>
                  <strong>[{a.action}]</strong> {a.summary}
                  <div style={small}>بواسطة: {a.actor} · {new Date(a.timestamp).toLocaleString('ar-EG')}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <style>{`@media (max-width:640px){.admin-row{grid-template-columns:1fr!important}}`}</style>
    </main>
  );
};

const hero: React.CSSProperties = { borderRadius: 20, padding: '24px 26px', background: 'linear-gradient(135deg,#1c3b4d 0%,#0f5c5c 100%)', color: '#fff', boxShadow: 'var(--shadow-md)' };
const heroBtn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 10, background: 'rgba(255,255,255,.15)', color: '#fff', border: '1px solid rgba(255,255,255,.28)', textDecoration: 'none', fontWeight: 800, fontSize: 12.5 };
const statBox: React.CSSProperties = { background: 'rgba(255,255,255,.11)', border: '1px solid rgba(255,255,255,.18)', borderRadius: 11, padding: '9px 11px', display: 'grid', gap: 2, fontSize: 12 };
const card: React.CSSProperties = { padding: 16, borderRadius: 14, border: '1px solid var(--border)', background: 'var(--bg-elevated)' };
const tag: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', padding: '3px 8px', borderRadius: 7, background: 'var(--bg-subtle)', border: '1px solid var(--border)', fontSize: 11.5 };
const small: React.CSSProperties = { fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 };
const input: React.CSSProperties = { padding: '8px 10px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 13 };
const tabBtn = (active: boolean): React.CSSProperties => ({ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 13px', borderRadius: 10, border: active ? '1px solid var(--primary)' : '1px solid var(--border)', background: active ? 'var(--primary-soft)' : 'var(--bg-elevated)', color: active ? 'var(--primary)' : 'var(--text)', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 800, cursor: 'pointer' });
const primaryBtn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 13px', borderRadius: 9, border: '1px solid var(--primary)', background: 'var(--primary)', color: 'var(--primary-contrast)', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 800, cursor: 'pointer' };
const ghostBtn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' };
const actBtn = (color: string): React.CSSProperties => ({ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 9px', borderRadius: 8, border: `1px solid ${color}`, background: 'transparent', color, fontFamily: 'inherit', fontSize: 11.5, fontWeight: 800, cursor: 'pointer' });
const barRow: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 };
