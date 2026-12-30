import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Database,
  ExternalLink,
  Filter,
  FolderKanban,
  GitCompareArrows,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import { LIVESTOCK_ATLAS_DISEASES, POULTRY_ATLAS_DISEASES } from '../data/diseaseAtlasRecords';
import {
  applyOverrides,
  fetchVetCatalog,
  VET_CONFIDENCE_META,
  VET_IMAGE_TYPE_LABEL,
  VET_IMAGE_TYPES,
  type VetCatalogPayload,
  type VetImageRecord,
} from '../data/vetImageDatabase';

const diseaseNameMap = new Map<string, { name: string; domain: 'poultry' | 'livestock' }>();
POULTRY_ATLAS_DISEASES.forEach((d) => diseaseNameMap.set(d.id, { name: d.name, domain: 'poultry' }));
LIVESTOCK_ATLAS_DISEASES.forEach((d) => diseaseNameMap.set(d.id, { name: d.name, domain: 'livestock' }));

export const VetImageRepositoryPage: React.FC = () => {
  const [catalog, setCatalog] = useState<VetCatalogPayload | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<'all' | 'poultry' | 'livestock'>('all');
  const [speciesFilter, setSpeciesFilter] = useState('الكل');
  const [typeFilter, setTypeFilter] = useState('الكل');
  const [organFilter, setOrganFilter] = useState('الكل');
  const [confFilter, setConfFilter] = useState<'all_public' | 'Verified' | 'Supported'>('all_public');
  const [trainingOnly, setTrainingOnly] = useState(false);

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);
  const [zoomImage, setZoomImage] = useState<VetImageRecord | null>(null);

  useEffect(() => {
    fetchVetCatalog()
      .then((data) => {
        setCatalog(data);
        setLoading(false);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : 'تعذر تحميل فهرس قاعدة الصور');
        setLoading(false);
      });
  }, []);

  // STRICT rule: Public repository ONLY displays Verified / Supported records (never Unverified / Rejected)
  const publicImages = useMemo(() => {
    if (!catalog) return [];
    return applyOverrides(catalog.images).filter(
      (i) => i.confidenceLevel === 'Verified' || i.confidenceLevel === 'Supported',
    );
  }, [catalog]);

  const hiddenPendingCount = useMemo(() => {
    if (!catalog) return 0;
    return applyOverrides(catalog.images).filter(
      (i) => i.confidenceLevel === 'Unverified' || i.confidenceLevel === 'Rejected',
    ).length;
  }, [catalog]);

  const speciesOpts = useMemo(
    () => ['الكل', ...new Set(publicImages.map((i) => i.species))],
    [publicImages],
  );
  const organOpts = useMemo(
    () => ['الكل', ...new Set(publicImages.map((i) => i.organ))],
    [publicImages],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return publicImages.filter((img) => {
      if (domainFilter !== 'all' && img.domain !== domainFilter) return false;
      if (speciesFilter !== 'الكل' && img.species !== speciesFilter) return false;
      if (typeFilter !== 'الكل' && img.imageType !== typeFilter) return false;
      if (organFilter !== 'الكل' && img.organ !== organFilter) return false;
      if (confFilter !== 'all_public' && img.confidenceLevel !== confFilter) return false;
      if (trainingOnly && !img.trainingEligible) return false;
      if (!q) return true;
      const dNames = img.diseaseIds.map((id) => diseaseNameMap.get(id)?.name || id);
      const hay = [
        img.titleAr,
        img.titleEn,
        img.species,
        img.organ,
        img.system,
        img.lesionDescriptionAr,
        img.lesionLocation,
        img.creator,
        img.caseId,
        img.sha256,
        ...img.lesionTags,
        ...dNames,
      ]
        .join(' ')
        .toLocaleLowerCase();
      return hay.includes(q);
    });
  }, [publicImages, query, domainFilter, speciesFilter, typeFilter, organFilter, confFilter, trainingOnly]);

  const compareImages = useMemo(
    () => compareIds.map((id) => publicImages.find((i) => i.id === id)).filter((x): x is VetImageRecord => Boolean(x)),
    [compareIds, publicImages],
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 4 ? [...prev.slice(1), id] : [...prev, id],
    );
  };

  const resetFilters = () => {
    setQuery('');
    setDomainFilter('all');
    setSpeciesFilter('الكل');
    setTypeFilter('الكل');
    setOrganFilter('الكل');
    setConfFilter('all_public');
    setTrainingOnly(false);
  };

  const verifiedCount = publicImages.filter((i) => i.confidenceLevel === 'Verified').length;
  const supportedCount = publicImages.filter((i) => i.confidenceLevel === 'Supported').length;
  const normalCount = publicImages.filter(
    (i) => i.imageType === 'normal_organ_ref' || i.imageType === 'normal_negative_control',
  ).length;

  return (
    <main className="page-container" style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 16px 68px' }}>
      <section style={hero}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 380px' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span style={heroPill}><Database size={13} style={{ marginLeft: 5 }} /> مستودع الصور البيطرية المرضية</span>
              <span style={heroPill}>هدف طويل المدى: 1,000,000 صورة (الفعلي حاليًا: {publicImages.length})</span>
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.45rem,3vw,2.1rem)' }}>قاعدة بيانات الصور البيطرية الموثقة</h1>
            <p style={{ margin: 0, lineHeight: 1.85, opacity: 0.94, fontSize: 14, maxWidth: 820 }}>
              مستودع بحثي مفصول فيه الصور السريرية والتشريحية والمجهرية والأعضاء السليمة، مرتبط بأطلس الدواجن والأبقار والجاموس (دون الإبل أو الأغنام أو الماعز). تُعرض هنا فقط الصور الموثّقة أو المدعومة، وتبقى الصور غير المؤكدة أو المرفوضة معزولة في لوحة الإدارة.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to="/admin/image-database" style={heroBtn}>
              <Settings2 size={15} /> لوحة الإدارة والتصدير
            </Link>
            <Link to="/poultry/diseases" style={heroBtn}>أطلس الدواجن</Link>
            <Link to="/livestock/diseases" style={heroBtn}>أطلس الأبقار والجاموس</Link>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))', gap: 10, marginTop: 18 }}>
          <div style={heroStat}><strong>{publicImages.length}</strong><span>صورة مرجعية معروضة</span></div>
          <div style={heroStat}><strong>{verifiedCount}</strong><span>موثّقة (Verified)</span></div>
          <div style={heroStat}><strong>{supportedCount}</strong><span>مدعومة (Supported)</span></div>
          <div style={heroStat}><strong>{normalCount}</strong><span>صور طبيعية للمقارنة</span></div>
          <div style={heroStat}><strong>{hiddenPendingCount}</strong><span>معزولة باللوحة الإدارية</span></div>
        </div>
      </section>

      {loading && <div style={{ ...card, marginTop: 18 }}>جارٍ تحميل قاعدة البيانات المحلية والتحقق من البصمات...</div>}
      {error && <div style={{ ...card, marginTop: 18, borderColor: 'var(--danger)' }}>تعذّر تحميل الفهرس: {error}</div>}

      {!loading && !error && (
        <>
          <div style={filterBar}>
            <label style={searchLabel}>
              <Search size={17} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالمرض، العضو، الآفة، النوع، المصور، رقم الحالة أو بصمة SHA-256..."
                style={searchInput}
              />
            </label>
            <label style={filterLabel}>
              <Filter size={14} />
              <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value as 'all' | 'poultry' | 'livestock')} style={selectStyle}>
                <option value="all">التخصص: الكل</option>
                <option value="poultry">الإنتاج الداجني</option>
                <option value="livestock">الأبقار والجاموس فقط</option>
              </select>
            </label>
            <label style={filterLabel}>
              <select value={speciesFilter} onChange={(e) => setSpeciesFilter(e.target.value)} style={selectStyle}>
                {speciesOpts.map((s) => <option key={s} value={s}>{s === 'الكل' ? 'النوع الحيواني: الكل' : s}</option>)}
              </select>
            </label>
            <label style={filterLabel}>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={selectStyle}>
                <option value="الكل">نوع الصورة (14 تصنيفًا): الكل</option>
                {VET_IMAGE_TYPES.map((t) => <option key={t.id} value={t.id}>{t.labelAr}</option>)}
              </select>
            </label>
            <label style={filterLabel}>
              <select value={organFilter} onChange={(e) => setOrganFilter(e.target.value)} style={selectStyle}>
                {organOpts.map((o) => <option key={o} value={o}>{o === 'الكل' ? 'العضو: الكل' : o}</option>)}
              </select>
            </label>
            <label style={filterLabel}>
              <select value={confFilter} onChange={(e) => setConfFilter(e.target.value as 'all_public' | 'Verified' | 'Supported')} style={selectStyle}>
                <option value="all_public">التوثيق: الموثّقة والمدعومة</option>
                <option value="Verified">موثّق (Verified) فقط</option>
                <option value="Supported">مدعوم (Supported) فقط</option>
              </select>
            </label>
            <label style={{ ...filterLabel, cursor: 'pointer', fontSize: 12.5, fontWeight: 700 }}>
              <input type="checkbox" checked={trainingOnly} onChange={(e) => setTrainingOnly(e.target.checked)} />
              صالحة للتدريب فقط
            </label>
            <button type="button" onClick={resetFilters} style={ghostBtn}><RotateCcw size={14} /> إعادة ضبط</button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
            <span style={smallText}>عرض {filtered.length} من {publicImages.length} صورة مرجعية موثقة/مدعومة</span>
            {compareIds.length >= 2 && (
              <button type="button" onClick={() => setShowCompareDrawer(true)} style={primaryBtn}>
                <GitCompareArrows size={15} /> مقارنة الصور المختارة جنبًا إلى جنب ({compareIds.length})
              </button>
            )}
          </div>

          <div style={grid}>
            {filtered.map((img) => {
              const conf = VET_CONFIDENCE_META[img.confidenceLevel];
              const isPicked = compareIds.includes(img.id);
              return (
                <article key={img.id} style={imgCard}>
                  <button type="button" onClick={() => setZoomImage(img)} style={imgBtn}>
                    <img src={img.localImageUrl} alt={img.titleAr} loading="lazy" style={photo} />
                    <span style={typeBadge}>{VET_IMAGE_TYPE_LABEL[img.imageType]}</span>
                    <span style={zoomHint}><ZoomIn size={13} /> تكبير داخلي</span>
                  </button>
                  <div style={{ padding: 13, display: 'grid', gap: 6, flex: 1 }}>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      <span style={{ ...tag, background: conf.bg, color: conf.color, fontWeight: 800, fontSize: 11 }}>
                        <ShieldCheck size={12} style={{ marginLeft: 3 }} /> {conf.labelAr}
                      </span>
                      <span style={{ ...tag, fontSize: 11 }}>{img.species}</span>
                      <span style={{ ...tag, fontSize: 11 }}>جودة {img.qualityScore}/100</span>
                    </div>
                    <strong style={{ fontSize: 13.5, lineHeight: 1.45 }}>{img.titleAr}</strong>
                    <p style={{ ...smallText, margin: 0 }}>{img.lesionDescriptionAr}</p>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {img.diseaseIds.map((did) => {
                        const info = diseaseNameMap.get(did);
                        const path = info?.domain === 'livestock' ? `/livestock/diseases/${did}` : `/poultry/diseases/${did}`;
                        return (
                          <Link key={did} to={path} style={{ ...tag, color: 'var(--primary)', borderColor: 'var(--primary)', background: 'var(--primary-soft)', textDecoration: 'none', fontWeight: 800, fontSize: 11 }}>
                            {info?.name || did}
                          </Link>
                        );
                      })}
                      <span style={{ ...tag, fontSize: 11 }}>{img.organ}</span>
                    </div>
                    <div style={smallText}>
                      <strong>الحالة:</strong>{' '}
                      <Link to={`/image-database/case/${img.caseId}`} style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>
                        {img.caseId}
                      </Link>{' '}
                      · Split: <code>{img.datasetSplit}</code>
                    </div>
                    <div style={{ ...smallText, fontFamily: 'monospace', fontSize: 11, direction: 'ltr', textAlign: 'right' }}>
                      SHA-256: {img.sha256.slice(0, 14)}… · {img.widthPx}×{img.heightPx}
                    </div>
                    <div style={{ marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Link to={`/image-database/case/${img.caseId}`} style={{ ...linkStyle, fontSize: 12 }}>
                        <FolderKanban size={13} /> صفحة الحالة
                      </Link>
                      <button type="button" onClick={() => toggleCompare(img.id)} style={{ ...chipBtn(isPicked) }}>
                        {isPicked ? <Check size={12} /> : <GitCompareArrows size={12} />}
                        {isPicked ? 'محددة' : 'قارن'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {!filtered.length && (
            <div style={{ ...card, textAlign: 'center', marginTop: 14 }}>
              لا توجد صور مطابقة. (ملاحظة: فئات الهستوباثولوجي والأعضاء الطبيعية Controls والـ Radiology جاهزة في البنية وتنتظر استيراد مجموعات مفتوحة ومراجعة خبير بيطري).
            </div>
          )}
        </>
      )}

      {/* Side-by-Side Comparison Modal */}
      {showCompareDrawer && compareImages.length >= 2 && (
        <div role="dialog" aria-modal="true" style={overlay} onClick={() => setShowCompareDrawer(false)}>
          <div style={dialog} onClick={(e) => e.stopPropagation()}>
            <div style={dialogHead}>
              <strong>مقارنة الصور جنبًا إلى جنب ({compareImages.length})</strong>
              <button type="button" onClick={() => setShowCompareDrawer(false)} style={iconBtn}><X size={18} /></button>
            </div>
            <div style={{ padding: 16, overflow: 'auto', display: 'grid', gridTemplateColumns: `repeat(${compareImages.length}, minmax(240px, 1fr))`, gap: 14 }}>
              {compareImages.map((img) => (
                <div key={img.id} style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', background: 'var(--bg)' }}>
                  <img src={img.localImageUrl} alt={img.titleAr} style={{ ...photo, aspectRatio: '4 / 3' }} />
                  <div style={{ padding: 10, fontSize: 12.5, lineHeight: 1.75 }}>
                    <strong style={{ display: 'block' }}>{img.titleAr}</strong>
                    <div><strong>نوع الصورة:</strong> {VET_IMAGE_TYPE_LABEL[img.imageType]}</div>
                    <div><strong>العضو:</strong> {img.organ}</div>
                    <div><strong>النوع الحيواني:</strong> {img.species}</div>
                    <div><strong>التوثيق:</strong> {VET_CONFIDENCE_META[img.confidenceLevel].labelAr}</div>
                    <div><strong>الترخيص:</strong> {img.licenseCode}</div>
                    <div><strong>الوصف:</strong> {img.lesionDescriptionAr}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Single Image Inspector Modal */}
      {zoomImage && (
        <div role="dialog" aria-modal="true" style={overlay} onClick={() => setZoomImage(null)}>
          <div style={{ ...dialog, maxWidth: 1080 }} onClick={(e) => e.stopPropagation()}>
            <div style={dialogHead}>
              <strong>{zoomImage.titleAr}</strong>
              <button type="button" onClick={() => setZoomImage(null)} style={iconBtn}><X size={18} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(280px,1fr)', overflow: 'auto' }} className="repo-modal-grid">
              <div style={{ background: '#0b1220', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, minHeight: 300 }}>
                <img src={zoomImage.localImageUrl} alt={zoomImage.titleAr} style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }} />
              </div>
              <div style={{ padding: 16, fontSize: 12.5, lineHeight: 1.85, display: 'grid', gap: 8, alignContent: 'start' }}>
                <div><strong>التصنيف العلمي:</strong> {VET_IMAGE_TYPE_LABEL[zoomImage.imageType]}</div>
                <div><strong>درجة التوثيق:</strong> {VET_CONFIDENCE_META[zoomImage.confidenceLevel].labelAr}</div>
                <div><strong>العضو والموضع:</strong> {zoomImage.organ} — {zoomImage.lesionLocation}</div>
                <div><strong>وصف الآفة:</strong> {zoomImage.lesionDescriptionAr}</div>
                <div><strong>طريقة التأكيد:</strong> {zoomImage.confirmationMethod}</div>
                <div><strong>المراجع:</strong> {zoomImage.reviewedBy} ({zoomImage.reviewedAt})</div>
                <div><strong>المصور/المصدر:</strong> {zoomImage.creator}</div>
                <div><strong>الترخيص والإسناد:</strong> {zoomImage.licenseCode} — {zoomImage.attribution}</div>
                <div><strong>الأهلية للتدريب:</strong> {zoomImage.trainingEligible ? 'مؤهلة (بانتظار مراجعة نهائية حسب الدفعة)' : 'غير مؤهلة للتدريب'}</div>
                <div style={{ fontFamily: 'monospace', fontSize: 11, direction: 'ltr', textAlign: 'right', background: 'var(--bg-subtle)', padding: 8, borderRadius: 8 }}>
                  <div>SHA-256: {zoomImage.sha256}</div>
                  <div>dHash: {zoomImage.perceptualHash || 'N/A'}</div>
                  <div>Dims: {zoomImage.widthPx}×{zoomImage.heightPx} | {Math.round(zoomImage.fileSizeBytes / 1024)} KB | Q={zoomImage.qualityScore}</div>
                </div>
                {zoomImage.ambiguityNotes && <div style={{ padding: 8, borderRadius: 8, background: 'var(--amber-soft)', color: 'var(--warning)' }}><strong>ملاحظة:</strong> {zoomImage.ambiguityNotes}</div>}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  <Link to={`/image-database/case/${zoomImage.caseId}`} onClick={() => setZoomImage(null)} style={primaryBtn}>فتح صفحة الحالة</Link>
                  <a href={zoomImage.sourceUrl} target="_blank" rel="noreferrer" style={ghostBtn}>المصدر الأصلي <ExternalLink size={12} /></a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`@media (max-width:780px){.repo-modal-grid{grid-template-columns:1fr!important}}`}</style>
    </main>
  );
};

const hero: React.CSSProperties = { borderRadius: 20, padding: '24px 26px', background: 'linear-gradient(135deg,#0f4c5c 0%,#12283a 100%)', color: '#fff', boxShadow: 'var(--shadow-md)' };
const heroPill: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', padding: '5px 10px', borderRadius: 999, background: 'rgba(255,255,255,.15)', fontSize: 12, fontWeight: 800 };
const heroStat: React.CSSProperties = { background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.18)', borderRadius: 12, padding: '10px 12px', display: 'grid', gap: 2 };
const heroBtn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 10, background: 'rgba(255,255,255,.15)', color: '#fff', border: '1px solid rgba(255,255,255,.28)', textDecoration: 'none', fontWeight: 800, fontSize: 12.5 };
const card: React.CSSProperties = { padding: 16, borderRadius: 14, border: '1px solid var(--border)', background: 'var(--bg-elevated)' };
const filterBar: React.CSSProperties = { display: 'flex', gap: 8, flexWrap: 'wrap', margin: '18px 0 12px', alignItems: 'stretch' };
const searchLabel: React.CSSProperties = { flex: '1 1 260px', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 12, background: 'var(--bg-elevated)' };
const searchInput: React.CSSProperties = { border: 0, outline: 0, background: 'transparent', color: 'var(--text)', width: '100%', fontFamily: 'inherit', fontSize: 13 };
const filterLabel: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 12, background: 'var(--bg-elevated)' };
const selectStyle: React.CSSProperties = { border: 0, background: 'transparent', color: 'var(--text)', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 700, maxWidth: 210 };
const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,280px),1fr))', gap: 14 };
const imgCard: React.CSSProperties = { overflow: 'hidden', borderRadius: 14, border: '1px solid var(--border)', background: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column' };
const imgBtn: React.CSSProperties = { position: 'relative', display: 'block', width: '100%', padding: 0, border: 0, background: 'var(--bg-subtle)', cursor: 'zoom-in' };
const photo: React.CSSProperties = { display: 'block', width: '100%', aspectRatio: '4 / 3', objectFit: 'contain', background: 'var(--bg-subtle)' };
const typeBadge: React.CSSProperties = { position: 'absolute', top: 8, right: 8, padding: '3px 8px', borderRadius: 999, background: 'rgba(15,23,42,.8)', color: '#fff', fontSize: 10.5, fontWeight: 700 };
const zoomHint: React.CSSProperties = { position: 'absolute', bottom: 8, left: 8, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 999, background: 'rgba(15,23,42,.75)', color: '#fff', fontSize: 11, fontWeight: 700 };
const tag: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', padding: '3px 8px', borderRadius: 7, background: 'var(--bg-subtle)', border: '1px solid var(--border)', fontSize: 11.5 };
const smallText: React.CSSProperties = { fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.65 };
const linkStyle: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--primary)', fontWeight: 800, textDecoration: 'none' };
const primaryBtn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 10, border: '1px solid var(--primary)', background: 'var(--primary)', color: 'var(--primary-contrast)', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 800, cursor: 'pointer', textDecoration: 'none' };
const ghostBtn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', textDecoration: 'none' };
const chipBtn = (active: boolean): React.CSSProperties => ({ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 9px', borderRadius: 8, border: active ? '1px solid var(--primary)' : '1px solid var(--border)', background: active ? 'var(--primary-soft)' : 'transparent', color: active ? 'var(--primary)' : 'var(--text-secondary)', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 800, cursor: 'pointer' });
const overlay: React.CSSProperties = { position: 'fixed', inset: 0, zIndex: 2500, background: 'rgba(6,12,24,.82)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14 };
const dialog: React.CSSProperties = { width: 'min(1180px,100%)', maxHeight: '92vh', display: 'flex', flexDirection: 'column', borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-elevated)', boxShadow: 'var(--shadow-lg)' };
const dialogHead: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' };
const iconBtn: React.CSSProperties = { width: 34, height: 34, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-subtle)', color: 'var(--text)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };
