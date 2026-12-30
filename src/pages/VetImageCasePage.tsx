import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, ExternalLink, FolderKanban, Layers, ShieldCheck } from 'lucide-react';
import { LIVESTOCK_ATLAS_DISEASES, POULTRY_ATLAS_DISEASES } from '../data/diseaseAtlasRecords';
import {
  applyOverrides,
  fetchVetCatalog,
  VET_CONFIDENCE_META,
  VET_IMAGE_TYPE_LABEL,
  type VetCatalogPayload,
} from '../data/vetImageDatabase';

const diseaseNameMap = new Map<string, { name: string; domain: 'poultry' | 'livestock' }>();
POULTRY_ATLAS_DISEASES.forEach((d) => diseaseNameMap.set(d.id, { name: d.name, domain: 'poultry' }));
LIVESTOCK_ATLAS_DISEASES.forEach((d) => diseaseNameMap.set(d.id, { name: d.name, domain: 'livestock' }));

export const VetImageCasePage: React.FC = () => {
  const { caseId } = useParams();
  const [catalog, setCatalog] = useState<VetCatalogPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVetCatalog()
      .then((c) => { setCatalog(c); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const caseImages = useMemo(() => {
    if (!catalog || !caseId) return [];
    return applyOverrides(catalog.images).filter((i) => i.caseId === caseId);
  }, [catalog, caseId]);

  const relatedGroups = useMemo(() => {
    if (!catalog) return [];
    const ids = new Set(caseImages.map((i) => i.id));
    return catalog.duplicateGroups.filter((g) => g.imageIds.some((id) => ids.has(id)));
  }, [catalog, caseImages]);

  if (loading) return <main className="page-container" style={{ maxWidth: 1120, margin: '0 auto', padding: 24 }}>جارٍ تحميل ملف الحالة...</main>;
  if (!caseImages.length) {
    return (
      <main className="page-container" style={{ maxWidth: 1120, margin: '0 auto', padding: 24 }}>
        <div style={card}>
          <h2>الحالة غير موجودة في قاعدة البيانات</h2>
          <Link to="/image-database" style={{ color: 'var(--primary)', fontWeight: 800 }}>العودة لمستودع الصور</Link>
        </div>
      </main>
    );
  }

  const head = caseImages[0];
  const allDiseases = [...new Set(caseImages.flatMap((i) => i.diseaseIds))];

  return (
    <main className="page-container" style={{ maxWidth: 1160, margin: '0 auto', padding: '20px 16px 64px' }}>
      <nav style={{ fontSize: 13, marginBottom: 12, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', color: 'var(--text-muted)' }}>
        <Link to="/image-database" style={{ color: 'var(--primary)', textDecoration: 'none' }}>مستودع الصور</Link>
        <span>/</span>
        <strong style={{ color: 'var(--text)' }}>{caseId}</strong>
      </nav>

      <section style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
              <span style={{ ...tag, fontWeight: 800, background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                <FolderKanban size={13} style={{ marginLeft: 4 }} /> ملف حالة مستقل
              </span>
              <span style={tag}>تقسيم Case-level: <strong>{head.datasetSplit}</strong></span>
              <span style={tag}>{caseImages.length} صورة/زاوية</span>
              <span style={tag}>{head.species}</span>
            </div>
            <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>{head.titleAr}</h1>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {allDiseases.map((did) => {
                const info = diseaseNameMap.get(did);
                const to = info?.domain === 'livestock' ? `/livestock/diseases/${did}` : `/poultry/diseases/${did}`;
                return (
                  <Link key={did} to={to} style={{ ...tag, color: 'var(--primary)', borderColor: 'var(--primary)', textDecoration: 'none', fontWeight: 800 }}>
                    الانتقال لصفحة المرض: {info?.name || did}
                  </Link>
                );
              })}
            </div>
          </div>
          <Link to="/image-database" style={btn}><ChevronRight size={15} /> العودة للمستودع</Link>
        </div>

        {relatedGroups.length > 0 && (
          <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: 'var(--primary-soft)', border: '1px solid var(--primary)', fontSize: 13 }}>
            <Layers size={15} style={{ verticalAlign: 'middle', marginLeft: 6 }} />
            <strong>مجموعة زوايا/تشابه محفوظة:</strong> رصد نظام pHash وجود {relatedGroups[0].imageIds.length} صور مرتبطة بهذه الحالة (Hamming Distance: {relatedGroups[0].hammingDistance})، وتم الاحتفاظ بها جميعًا لتعدد الزوايا ولعدم تسريبها بين مجموعتي التدريب والاختبار.
          </div>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,340px),1fr))', gap: 16, marginTop: 18 }}>
        {caseImages.map((img) => {
          const conf = VET_CONFIDENCE_META[img.confidenceLevel];
          return (
            <article key={img.id} style={card}>
              <img src={img.localImageUrl} alt={img.titleAr} style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'contain', background: 'var(--bg-subtle)', borderRadius: 10, marginBottom: 12 }} />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                <span style={{ ...tag, background: conf.bg, color: conf.color, fontWeight: 800 }}>
                  <ShieldCheck size={12} style={{ marginLeft: 3 }} /> {conf.labelAr}
                </span>
                <span style={tag}>{VET_IMAGE_TYPE_LABEL[img.imageType]}</span>
                <span style={tag}>جودة {img.qualityScore}/100</span>
              </div>
              <h2 style={{ fontSize: '1.08rem', margin: '0 0 6px' }}>{img.titleAr}</h2>
              <p style={{ fontSize: 13, lineHeight: 1.8, margin: '0 0 10px' }}>{img.lesionDescriptionAr}</p>
              <div style={{ fontSize: 12.5, lineHeight: 1.85, color: 'var(--text-secondary)' }}>
                <div><strong>العضو والموضع:</strong> {img.organ} — {img.lesionLocation}</div>
                <div><strong>طريقة التأكيد:</strong> {img.confirmationMethod}</div>
                <div><strong>المراجع:</strong> {img.reviewedBy} ({img.reviewedAt})</div>
                <div><strong>المصور / المصدر:</strong> {img.creator}</div>
                <div><strong>الترخيص:</strong> {img.licenseCode} ({img.attribution})</div>
                <div><strong>أهلية التدريب:</strong> {img.trainingEligible ? 'مؤهلة' : 'غير مؤهلة'} · الطبقة: <code>{img.storageTier}</code></div>
              </div>
              <div style={{ marginTop: 10, padding: 8, borderRadius: 8, background: 'var(--bg-subtle)', fontFamily: 'monospace', fontSize: 11, direction: 'ltr', textAlign: 'right' }}>
                <div>file: {img.originalFilename}</div>
                <div>SHA-256: {img.sha256}</div>
                <div>dHash: {img.perceptualHash || 'N/A'} | {img.widthPx}×{img.heightPx} | {Math.round(img.fileSizeBytes / 1024)} KB</div>
              </div>
              {img.annotations.length > 0 && (
                <div style={{ marginTop: 10, fontSize: 12.5 }}>
                  <strong>التعليقات العلمية ({img.annotations.length}):</strong>
                  <ul style={{ margin: '6px 0 0', paddingRight: 18 }}>
                    {img.annotations.map((a) => (
                      <li key={a.id}>[{a.kind}] {a.label} — <em>{a.reviewerName}</em></li>
                    ))}
                  </ul>
                </div>
              )}
              <a href={img.sourceUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 10, color: 'var(--accent)', fontSize: 12.5, fontWeight: 800, textDecoration: 'none' }}>
                رابط المصدر الأصلي للتحقق <ExternalLink size={12} />
              </a>
            </article>
          );
        })}
      </div>
    </main>
  );
};

const card: React.CSSProperties = { padding: 18, borderRadius: 16, border: '1px solid var(--border)', background: 'var(--bg-elevated)' };
const tag: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', padding: '4px 9px', borderRadius: 8, background: 'var(--bg-subtle)', border: '1px solid var(--border)', fontSize: 11.5 };
const btn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-subtle)', color: 'var(--text)', textDecoration: 'none', fontWeight: 800, fontSize: 12.5 };
