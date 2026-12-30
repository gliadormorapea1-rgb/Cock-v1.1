import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Filter,
  GitCompareArrows,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DISEASE_ATLAS_IMAGES,
  DISEASE_ATLAS_SOURCES,
  type AtlasImageRecord,
} from '../data/diseaseAtlasSources';
import {
  ATLAS_COMPARISON_PRESETS,
  LIVESTOCK_ATLAS_DISEASES,
  POULTRY_ATLAS_DISEASES,
  URGENCY_LABEL,
  type AtlasDiseaseRecord,
  type AtlasDomain,
} from '../data/diseaseAtlasRecords';

type TabKey = 'diseases' | 'gallery' | 'compare' | 'references';

const LICENSE_LABEL: Record<string, string> = {
  CC0: 'CC0',
  'CC-BY': 'CC BY',
  'CC-BY-SA': 'CC BY-SA',
  'public-domain': 'ملكية عامة',
  'written-permission': 'إذن كتابي',
  'external-reference-only': 'مرجع خارجي فقط',
  pending: 'قيد التحقق',
};

const IMAGE_TYPE_LABEL: Record<AtlasImageRecord['imageType'], string> = {
  'gross-lesion': 'آفة تشريحية',
  'clinical-farm': 'صورة سريرية ميدانية',
  histopathology: 'صورة مجهرية / عامل مسبب',
  'normal-anatomy': 'تشريح طبيعي',
  radiology: 'تصوير شعاعي',
};

const AtlasPhoto: React.FC<{
  src: string;
  alt: string;
  title: string;
  style?: React.CSSProperties;
}> = ({ src, alt, title, style }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (failed) {
    return (
      <div style={{ ...photoStyle, ...style, display: 'grid', placeItems: 'center', padding: 14, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
        تعذّر عرض الصورة المحلية داخل المتصفح. تحقّق من توفر الملف ضمن قاعدة صور الموقع.
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      title={title}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{ ...photoStyle, ...style }}
    />
  );
};

function computeSharedPoints(selected: AtlasDiseaseRecord[]) {
  if (selected.length < 2) return { sharedOrgans: [] as string[], sharedTags: [] as string[], sharedDiffs: [] as string[] };
  const intersect = (lists: string[][]) => {
    const counts = new Map<string, number>();
    for (const list of lists) {
      for (const item of new Set(list.map((s) => s.trim()).filter(Boolean))) {
        counts.set(item, (counts.get(item) || 0) + 1);
      }
    }
    return [...counts.entries()].filter(([, c]) => c >= 2).map(([k]) => k);
  };
  return {
    sharedOrgans: intersect(selected.map((d) => d.organs)),
    sharedTags: intersect(selected.map((d) => d.tags)),
    sharedDiffs: intersect(selected.map((d) => d.differentials)),
  };
}

export const DiseaseAtlasPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const domain: AtlasDomain = location.pathname.startsWith('/livestock') ? 'livestock' : 'poultry';
  const basePath = domain === 'poultry' ? '/poultry/diseases' : '/livestock/diseases';

  const records = domain === 'poultry' ? POULTRY_ATLAS_DISEASES : LIVESTOCK_ATLAS_DISEASES;
  const domainImages = useMemo(
    () => DISEASE_ATLAS_IMAGES.filter((img) => img.domain === domain),
    [domain],
  );
  const presets = useMemo(
    () => ATLAS_COMPARISON_PRESETS.filter((p) => p.domain === domain),
    [domain],
  );

  // Tab & filter state
  const [tab, setTab] = useState<TabKey>('diseases');
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('الكل');
  const [systemFilter, setSystemFilter] = useState('الكل');
  const [photoAvailability, setPhotoAvailability] = useState<'all' | 'with-photos' | 'no-photos'>('all');

  // Gallery-specific filters
  const [gallerySpecies, setGallerySpecies] = useState('الكل');
  const [gallerySystem, setGallerySystem] = useState('الكل');
  const [galleryOrgan, setGalleryOrgan] = useState('الكل');
  const [galleryType, setGalleryType] = useState('الكل');
  const [galleryLicense, setGalleryLicense] = useState('الكل');

  // Interactive comparison state (2-4 diseases)
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparePicker, setComparePicker] = useState('');

  // In-app Lightbox modal state
  const [lightboxList, setLightboxList] = useState<AtlasImageRecord[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number>(-1);
  const [zoom, setZoom] = useState(1);

  // Reset domain-local filters cleanly on domain switch
  useEffect(() => {
    setQuery('');
    setGroupFilter('الكل');
    setSystemFilter('الكل');
    setPhotoAvailability('all');
    setGallerySpecies('الكل');
    setGallerySystem('الكل');
    setGalleryOrgan('الكل');
    setGalleryType('الكل');
    setGalleryLicense('الكل');
    setCompareIds(
      domain === 'poultry'
        ? ['newcastle', 'avian-influenza']
        : ['foot-and-mouth', 'lumpy-skin'],
    );
    setLightboxIdx(-1);
    setZoom(1);
  }, [domain]);

  // Lightbox keyboard support
  useEffect(() => {
    if (lightboxIdx < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(-1);
      else if (e.key === 'ArrowRight') {
        setZoom(1);
        setLightboxIdx((cur) => (cur - 1 + lightboxList.length) % lightboxList.length);
      } else if (e.key === 'ArrowLeft') {
        setZoom(1);
        setLightboxIdx((cur) => (cur + 1) % lightboxList.length);
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)));
      } else if (e.key === '-') {
        setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)));
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [lightboxIdx, lightboxList.length]);

  const openLightbox = (list: AtlasImageRecord[], startIndex: number) => {
    setLightboxList(list);
    setLightboxIdx(startIndex);
    setZoom(1);
  };

  const groups = useMemo(() => ['الكل', ...new Set(records.map((r) => r.group))], [records]);
  const systems = useMemo(() => ['الكل', ...new Set(records.map((r) => r.system))], [records]);

  const gallerySpeciesOpts = useMemo(() => ['الكل', ...new Set(domainImages.map((i) => i.species))], [domainImages]);
  const gallerySystemOpts = useMemo(() => ['الكل', ...new Set(domainImages.map((i) => i.system))], [domainImages]);
  const galleryOrganOpts = useMemo(() => ['الكل', ...new Set(domainImages.map((i) => i.organ))], [domainImages]);
  const galleryLicenseOpts = useMemo(() => ['الكل', ...new Set(domainImages.map((i) => i.license))], [domainImages]);

  const imagesByDiseaseId = useMemo(() => {
    const map = new Map<string, AtlasImageRecord[]>();
    for (const img of domainImages) {
      for (const did of img.diseaseIds) {
        const list = map.get(did) ?? [];
        list.push(img);
        map.set(did, list);
      }
    }
    return map;
  }, [domainImages]);

  const coveredCount = useMemo(
    () => records.filter((r) => (imagesByDiseaseId.get(r.id)?.length ?? 0) > 0).length,
    [records, imagesByDiseaseId],
  );

  const selected = id ? records.find((r) => r.id === id) : undefined;
  const selectedImages = selected ? (imagesByDiseaseId.get(selected.id) ?? []) : [];

  const filteredDiseases = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return records.filter((item) => {
      const count = imagesByDiseaseId.get(item.id)?.length ?? 0;
      if (groupFilter !== 'الكل' && item.group !== groupFilter) return false;
      if (systemFilter !== 'الكل' && item.system !== systemFilter) return false;
      if (photoAvailability === 'with-photos' && count === 0) return false;
      if (photoAvailability === 'no-photos' && count > 0) return false;
      if (!q) return true;
      const hay = [
        item.name,
        item.en,
        item.group,
        item.system,
        item.species,
        item.summary,
        item.lesionLocation,
        item.differentialKey,
        ...item.tags,
        ...item.organs,
        ...item.signs,
        ...item.lesions,
      ]
        .join(' ')
        .toLocaleLowerCase();
      return hay.includes(q);
    });
  }, [records, imagesByDiseaseId, query, groupFilter, systemFilter, photoAvailability]);

  const filteredGallery = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return domainImages.filter((img) => {
      if (gallerySpecies !== 'الكل' && img.species !== gallerySpecies) return false;
      if (gallerySystem !== 'الكل' && img.system !== gallerySystem) return false;
      if (galleryOrgan !== 'الكل' && img.organ !== galleryOrgan) return false;
      if (galleryType !== 'الكل' && img.imageType !== galleryType) return false;
      if (galleryLicense !== 'الكل' && img.license !== galleryLicense) return false;
      if (!q) return true;
      const diseaseNames = img.diseaseIds
        .map((did) => records.find((r) => r.id === did))
        .filter((x): x is AtlasDiseaseRecord => Boolean(x))
        .flatMap((d) => [d.name, d.en, ...d.signs, ...d.lesions]);
      const hay = [
        img.title,
        img.titleAr,
        img.species,
        img.system,
        img.organ,
        img.caption,
        img.creator || '',
        img.license,
        ...img.lesionTags,
        ...diseaseNames,
      ]
        .join(' ')
        .toLocaleLowerCase();
      return hay.includes(q);
    });
  }, [domainImages, records, query, gallerySpecies, gallerySystem, galleryOrgan, galleryType, galleryLicense]);

  const compareRecords = useMemo(
    () =>
      compareIds
        .map((cid) => records.find((r) => r.id === cid))
        .filter((x): x is AtlasDiseaseRecord => Boolean(x)),
    [compareIds, records],
  );
  const sharedPoints = useMemo(() => computeSharedPoints(compareRecords), [compareRecords]);

  const toggleCompareDisease = (diseaseId: string, jumpToTab = false) => {
    setCompareIds((prev) => {
      if (prev.includes(diseaseId)) {
        return jumpToTab ? prev : prev.filter((x) => x !== diseaseId);
      }
      if (prev.length >= 4) return [...prev.slice(1), diseaseId];
      return [...prev, diseaseId];
    });
    if (jumpToTab) setTab('compare');
  };

  const resetDiseaseFilters = () => {
    setQuery('');
    setGroupFilter('الكل');
    setSystemFilter('الكل');
    setPhotoAvailability('all');
  };

  const resetGalleryFilters = () => {
    setQuery('');
    setGallerySpecies('الكل');
    setGallerySystem('الكل');
    setGalleryOrgan('الكل');
    setGalleryType('الكل');
    setGalleryLicense('الكل');
  };

  const activeLightboxImage = lightboxIdx >= 0 ? lightboxList[lightboxIdx] : null;
  const activeLightboxDiseases = useMemo(() => {
    if (!activeLightboxImage) return [];
    return activeLightboxImage.diseaseIds
      .map((did) => records.find((r) => r.id === did))
      .filter((x): x is AtlasDiseaseRecord => Boolean(x));
  }, [activeLightboxImage, records]);

  const title =
    domain === 'poultry'
      ? 'أطلس أمراض وصور للإنتاج الداجني'
      : 'أطلس أمراض وصور للإنتاج الحيواني';

  const subtitle =
    domain === 'poultry'
      ? 'مرجع بصري وعلمي منظم لأمراض الدواجن مصنّف حسب الجهاز المصاب ونوع المرض، مع صور موثقة محفوظة محليًا وأداة مقارنة تفريقية.'
      : 'مرجع بصري وعلمي منظم لأمراض الأبقار والجاموس فقط، مصنّف حسب الجهاز المصاب ونوع المرض، مع صور موثقة محفوظة محليًا وأداة مقارنة تفريقية.';

  return (
    <main className="page-container atlas-page" style={{ maxWidth: 1260, margin: '0 auto', padding: '20px 16px 64px' }}>
      {/* Hero Banner */}
      <section
        style={{
          borderRadius: 20,
          padding: '24px 26px',
          background:
            domain === 'poultry'
              ? 'linear-gradient(135deg,#0f5c5c 0%,#0b3b3b 100%)'
              : 'linear-gradient(135deg,#1e4d6b 0%,#143045 100%)',
          color: '#fff',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 360px' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span style={heroPill}>
                <Stethoscope size={14} style={{ marginLeft: 5 }} />
                {domain === 'poultry' ? 'الإنتاج الداجني' : 'الأبقار والجاموس فقط'}
              </span>
              <span style={heroPill}>{records.length} مرضًا واضطرابًا</span>
              <span style={heroPill}>{domainImages.length} صورة موثقة محليًا</span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.45rem,3vw,2.15rem)', margin: '0 0 8px', lineHeight: 1.3 }}>{title}</h1>
            <p style={{ maxWidth: 780, margin: 0, lineHeight: 1.85, opacity: 0.94, fontSize: 14 }}>{subtitle}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link
              to={domain === 'poultry' ? '/livestock/diseases' : '/poultry/diseases'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 14px',
                borderRadius: 10,
                background: 'rgba(255,255,255,.15)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,.28)',
                textDecoration: 'none',
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              <ArrowLeftRight size={15} />
              {domain === 'poultry' ? 'الانتقال لأطلس الأبقار والجاموس' : 'الانتقال لأطلس الدواجن'}
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))',
            gap: 10,
            marginTop: 18,
          }}
        >
          <div style={heroStat}>
            <strong>{records.length}</strong>
            <span>ملف مرضي مصنّف</span>
          </div>
          <div style={heroStat}>
            <strong>{domainImages.length}</strong>
            <span>صورة محفوظة داخل الموقع</span>
          </div>
          <div style={heroStat}>
            <strong>
              {coveredCount} / {records.length}
            </strong>
            <span>أمراض مغطاة بصور موثقة</span>
          </div>
          <div style={heroStat}>
            <strong>{systems.length - 1}</strong>
            <span>أجهزة حيوية مصنّفة</span>
          </div>
        </div>
      </section>

      {/* Tabs when viewing atlas index */}
      {!id && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            margin: '18px 0',
            alignItems: 'center',
          }}
        >
          <button type="button" onClick={() => setTab('diseases')} style={tabStyle(tab === 'diseases')}>
            <Layers size={15} /> الأمراض حسب التصنيف ({records.length})
          </button>
          <button type="button" onClick={() => setTab('gallery')} style={tabStyle(tab === 'gallery')}>
            <ImageIcon size={15} /> معرض الصور الموثقة ({domainImages.length})
          </button>
          <button type="button" onClick={() => setTab('compare')} style={tabStyle(tab === 'compare')}>
            <GitCompareArrows size={15} /> المقارنة والتشخيص التفريقي ({compareIds.length})
          </button>
          <button type="button" onClick={() => setTab('references')} style={tabStyle(tab === 'references')}>
            <ShieldCheck size={15} /> المراجع ومعايير التوثيق
          </button>
        </div>
      )}

      {/* ==================== DISEASE DETAIL PAGE ==================== */}
      {selected ? (
        <section style={{ marginTop: 20 }}>
          <nav aria-label="مسار التنقل" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 13, marginBottom: 14, color: 'var(--text-muted)' }}>
            <Link to={domain === 'poultry' ? '/poultry' : '/livestock'} style={inlineLink}>
              {domain === 'poultry' ? 'الدواجن' : 'الإنتاج الحيواني'}
            </Link>
            <span>/</span>
            <Link to={basePath} style={inlineLink}>
              {title}
            </Link>
            <span>/</span>
            <strong style={{ color: 'var(--text)' }}>{selected.name}</strong>
          </nav>

          <div style={{ ...card, padding: '22px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 320px' }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                  <span style={{ ...tag, background: 'var(--primary-soft)', color: 'var(--primary)', borderColor: 'var(--primary)', fontWeight: 800 }}>
                    {selected.group}
                  </span>
                  <span style={tag}>{selected.system}</span>
                  <span style={tag}>{selected.species}</span>
                  {selected.urgency && (
                    <span
                      style={{
                        ...tag,
                        fontWeight: 800,
                        background: selected.urgency === 'emergency' ? 'var(--rose-soft)' : 'var(--amber-soft)',
                        color: selected.urgency === 'emergency' ? 'var(--danger)' : 'var(--warning)',
                        borderColor: selected.urgency === 'emergency' ? 'var(--danger)' : 'var(--warning)',
                      }}
                    >
                      {URGENCY_LABEL[selected.urgency]}
                    </span>
                  )}
                  {selected.zoonotic && (
                    <span style={{ ...tag, background: 'var(--rose-soft)', color: 'var(--danger)', borderColor: 'var(--danger)', fontWeight: 800 }}>
                      <ShieldAlert size={13} style={{ marginLeft: 4 }} /> مرض مشترك مع الإنسان
                    </span>
                  )}
                </div>
                <h2 style={{ fontSize: 'clamp(1.35rem,2.4vw,1.8rem)', margin: '0 0 4px' }}>{selected.name}</h2>
                <div style={{ color: 'var(--text-muted)', fontSize: 13.5, direction: 'ltr', textAlign: 'right' }}>{selected.en}</div>
                {selected.agent && (
                  <div style={{ fontSize: 13, marginTop: 8 }}>
                    <strong>العامل المسبب:</strong> {selected.agent}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    toggleCompareDisease(selected.id, true);
                    navigate(basePath);
                  }}
                  style={primaryActionBtn}
                >
                  <GitCompareArrows size={15} /> مقارنة مع أمراض أخرى
                </button>
                {selected.chapterSlug && (
                  <Link to={`/chapter/${selected.chapterSlug}`} style={secondaryActionBtn}>
                    <BookOpen size={15} /> فتح الفصل في الموسوعة
                  </Link>
                )}
                {domain === 'poultry' && (
                  <Link to="/diagnosis" style={secondaryActionBtn}>
                    <Stethoscope size={15} /> التشخيص التفريقي التفاعلي
                  </Link>
                )}
              </div>
            </div>

            <p style={{ lineHeight: 1.9, margin: '14px 0 18px', fontSize: 14.5 }}>{selected.summary}</p>

            {/* Key Differential Callout */}
            <div style={calloutBox}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, color: 'var(--primary)' }}>
                <GitCompareArrows size={16} /> أهم نقاط التفريق التشخيصي
              </strong>
              <p style={{ margin: 0, lineHeight: 1.85, fontSize: 13.5 }}>{selected.differentialKey}</p>
            </div>

            {/* Location & Organs */}
            <div style={{ ...grid2, marginTop: 14 }}>
              <div style={mutedBox}>
                <strong>الأعضاء المصابة:</strong>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 7 }}>
                  {selected.organs.map((o) => (
                    <span key={o} style={tag}>{o}</span>
                  ))}
                </div>
              </div>
              <div style={mutedBox}>
                <strong>مكان ظهور الآفة:</strong>
                <div style={{ marginTop: 6, lineHeight: 1.8 }}>{selected.lesionLocation}</div>
              </div>
            </div>

            {/* Core Clinical / Pathological Sections */}
            <div style={{ ...grid2, marginTop: 18 }}>
              <section style={infoPanel}>
                <h3 style={sectionTitle}>العلامات الإكلينيكية</h3>
                <ul style={cleanList}>{selected.signs.map((s) => <li key={s}>{s}</li>)}</ul>
              </section>
              <section style={infoPanel}>
                <h3 style={sectionTitle}>الآفات التشريحية الظاهرة</h3>
                <ul style={cleanList}>{selected.lesions.map((s) => <li key={s}>{s}</li>)}</ul>
              </section>
              <section style={infoPanel}>
                <h3 style={sectionTitle}>التشخيص التفريقي</h3>
                <ul style={cleanList}>
                  {selected.differentials.map((diffName) => {
                    const matched = records.find(
                      (r) =>
                        r.id !== selected.id &&
                        (r.name.includes(diffName) || diffName.includes(r.name.split(' (')[0])),
                    );
                    return (
                      <li key={diffName}>
                        {matched ? (
                          <Link to={`${basePath}/${matched.id}`} style={inlineLink}>
                            {diffName}
                          </Link>
                        ) : (
                          diffName
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
              <section style={infoPanel}>
                <h3 style={sectionTitle}>الفحوصات المعملية والتأكيد</h3>
                <ul style={cleanList}>{selected.tests.map((s) => <li key={s}>{s}</li>)}</ul>
              </section>
              {selected.transmission && (
                <section style={infoPanel}>
                  <h3 style={sectionTitle}>طرق الانتقال أو عوامل الحدوث</h3>
                  <ul style={cleanList}>{selected.transmission.map((s) => <li key={s}>{s}</li>)}</ul>
                </section>
              )}
              {selected.prevention && (
                <section style={infoPanel}>
                  <h3 style={sectionTitle}>الوقاية والسيطرة</h3>
                  <ul style={cleanList}>{selected.prevention.map((s) => <li key={s}>{s}</li>)}</ul>
                </section>
              )}
            </div>

            {(selected.vaccination || selected.zoonotic || selected.limitations) && (
              <div style={{ ...grid2, marginTop: 14 }}>
                {selected.vaccination && <div style={mutedBox}><strong>التحصين:</strong> {selected.vaccination}</div>}
                {selected.zoonotic && <div style={{ ...mutedBox, borderColor: 'var(--danger)', background: 'var(--rose-soft)' }}><strong>العدوى المشتركة مع الإنسان:</strong> {selected.zoonotic}</div>}
                {selected.limitations && <div style={mutedBox}><strong>حدود الاستخدام:</strong> {selected.limitations}</div>}
              </div>
            )}

            {/* Verified Local Disease Photos */}
            <section style={{ marginTop: 26 }}>
              <h3 style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '0 0 12px' }}>
                <ImageIcon size={20} color="var(--primary)" />
                معرض الصور الموثقة لهذا المرض ({selectedImages.length})
              </h3>
              {selectedImages.length > 0 ? (
                <div style={imageGrid}>
                  {selectedImages.map((image, idx) => (
                    <article key={image.id} style={imageCard}>
                      <button
                        type="button"
                        onClick={() => openLightbox(selectedImages, idx)}
                        style={imageBtn}
                        aria-label={'تكبير الصورة داخل الموقع: ' + image.titleAr}
                      >
                        <AtlasPhoto src={image.localImageUrl} alt={image.alt} title={image.titleAr} />
                        <span style={zoomHint}>
                          <ZoomIn size={14} /> فحص داخل الموقع
                        </span>
                      </button>
                      <div style={{ padding: 13 }}>
                        <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 4 }}>{image.titleAr}</strong>
                        <div style={{ ...smallText, direction: 'ltr', textAlign: 'right', opacity: 0.85 }}>{image.title}</div>
                        <p style={{ ...smallText, margin: '8px 0' }}>{image.caption}</p>
                        <div style={smallText}><strong>العضو:</strong> {image.organ}</div>
                        <div style={smallText}><strong>نوع الصورة:</strong> {IMAGE_TYPE_LABEL[image.imageType]}</div>
                        <div style={smallText}><strong>المصور / المصدر:</strong> {image.creator || 'غير محدد'}</div>
                        <div style={smallText}>
                          <strong>الترخيص:</strong> {LICENSE_LABEL[image.license] || image.license}{' '}
                          {image.licenseVersion ? `(${image.licenseVersion})` : ''}
                        </div>
                        <div style={smallText}><strong>الإسناد:</strong> {image.attribution}</div>
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
                          <button type="button" onClick={() => openLightbox(selectedImages, idx)} style={linkBtn}>
                            <ZoomIn size={13} /> فتح بحجم كبير
                          </button>
                          <a href={image.sourceUrl} target="_blank" rel="noreferrer" style={sourceLink}>
                            المصدر الأصلي <ExternalLink size={12} />
                          </a>
                          {image.licenseUrl && (
                            <a href={image.licenseUrl} target="_blank" rel="noreferrer" style={{ ...sourceLink, color: 'var(--text-muted)' }}>
                              نص الترخيص <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div style={mutedBox}>
                  <strong>الصورة غير متوفرة حاليًا:</strong> لا توجد صورة مفتوحة الترخيص وموثقة المصدر مرتبطة بهذا المرض داخل قاعدة صور الموقع حتى الآن.
                  {selected.chapterSlug && (
                    <span>
                      {' '}يمكنك مراجعة الرسوم والصور التوضيحية المضمنة في{' '}
                      <Link to={`/chapter/${selected.chapterSlug}`} style={inlineLink}>فصل الموسوعة المقابل</Link>.
                    </span>
                  )}
                </div>
              )}
            </section>

            {selected.sourceLinks && selected.sourceLinks.length > 0 && (
              <section style={{ marginTop: 22 }}>
                <h3 style={sectionTitle}>المصادر العلمية المرجعية</h3>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {selected.sourceLinks.map((src) => (
                    <a key={src.url} href={src.url} target="_blank" rel="noreferrer" style={{ ...tag, color: 'var(--accent)', textDecoration: 'none', alignItems: 'center', gap: 5 }}>
                      {src.label} <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              </section>
            )}

            <div style={{ marginTop: 24, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to={basePath} style={secondaryActionBtn}>
                <ChevronRight size={15} /> العودة لفهرس الأمراض
              </Link>
              <Link to={basePath} onClick={() => setTab('gallery')} style={secondaryActionBtn}>
                <ImageIcon size={15} /> استعراض معرض الصور الكامل
              </Link>
            </div>
          </div>
        </section>
      ) : id ? (
        <div style={{ ...card, marginTop: 22 }}>
          <h2>المرض غير موجود في هذا الفهرس</h2>
          <p style={{ color: 'var(--text-muted)' }}>تحقّق من اختيار التخصص الصحيح (الإنتاج الداجني أو الأبقار والجاموس).</p>
          <Link to={basePath} style={secondaryActionBtn}>العودة إلى فهرس الأمراض</Link>
        </div>
      ) : tab === 'diseases' ? (
        /* ==================== TAB 1: DISEASE CATALOG ==================== */
        <>
          <div style={filterBar}>
            <label style={searchLabel}>
              <Search size={18} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم المرض أو العضو أو الآفة أو العلامة الإكلينيكية..."
                style={searchInput}
              />
            </label>
            <label style={filterLabel}>
              <Filter size={15} />
              <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} style={selectStyle} aria-label="تصفية حسب نوع المرض">
                {groups.map((g) => <option key={g} value={g}>{g === 'الكل' ? 'النوع: الكل' : g}</option>)}
              </select>
            </label>
            <label style={filterLabel}>
              <select value={systemFilter} onChange={(e) => setSystemFilter(e.target.value)} style={selectStyle} aria-label="تصفية حسب الجهاز المصاب">
                {systems.map((s) => <option key={s} value={s}>{s === 'الكل' ? 'الجهاز: الكل' : s}</option>)}
              </select>
            </label>
            <label style={filterLabel}>
              <select value={photoAvailability} onChange={(e) => setPhotoAvailability(e.target.value as 'all' | 'with-photos' | 'no-photos')} style={selectStyle} aria-label="تصفية حسب توفر الصور">
                <option value="all">الصور: الكل</option>
                <option value="with-photos">بصور موثقة ({coveredCount})</option>
                <option value="no-photos">بدون صور موثقة ({records.length - coveredCount})</option>
              </select>
            </label>
            {(query || groupFilter !== 'الكل' || systemFilter !== 'الكل' || photoAvailability !== 'all') && (
              <button type="button" onClick={resetDiseaseFilters} style={ghostBtn}>
                <RotateCcw size={14} /> إعادة ضبط
              </button>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
            <span style={smallText}>عرض {filteredDiseases.length} من {records.length} مرضًا</span>
            {compareIds.length >= 2 && (
              <button type="button" onClick={() => setTab('compare')} style={primaryActionBtn}>
                <GitCompareArrows size={15} /> فتح مقارنة الأمراض المختارة ({compareIds.length})
              </button>
            )}
          </div>

          <div style={diseaseGrid}>
            {filteredDiseases.map((item) => {
              const itemImgs = imagesByDiseaseId.get(item.id) ?? [];
              const cover = itemImgs[0];
              const isInCompare = compareIds.includes(item.id);
              return (
                <article key={item.id} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10, padding: 0, overflow: 'hidden' }}>
                  <Link to={`${basePath}/${item.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                    {cover ? (
                      <div style={{ position: 'relative' }}>
                        <AtlasPhoto src={cover.localImageUrl} alt={cover.alt} title={cover.titleAr} style={{ aspectRatio: '16 / 10' }} />
                        <span style={photoBadge}>
                          <ImageIcon size={12} /> {itemImgs.length}
                        </span>
                      </div>
                    ) : (
                      <div style={{ aspectRatio: '16 / 10', background: 'var(--bg-subtle)', display: 'grid', placeItems: 'center', color: 'var(--text-muted)', fontSize: 12, borderBottom: '1px solid var(--border)', padding: 12, textAlign: 'center' }}>
                        <span>لا تتوفر صورة موثقة مفتوحة الترخيص بعد</span>
                      </div>
                    )}
                    <div style={{ padding: '14px 15px 6px' }}>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 7 }}>
                        <span style={{ ...tag, fontSize: 11, background: 'var(--primary-soft)', color: 'var(--primary)', borderColor: 'var(--primary)', fontWeight: 800 }}>
                          {item.group}
                        </span>
                        <span style={{ ...tag, fontSize: 11 }}>{item.system}</span>
                      </div>
                      <h2 style={{ fontSize: '1.08rem', margin: '0 0 2px', lineHeight: 1.4 }}>{item.name}</h2>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right' }}>{item.en}</div>
                      <p style={{ fontSize: 12.8, lineHeight: 1.75, margin: '8px 0 6px', color: 'var(--text-secondary)' }}>{item.summary}</p>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {item.organs.slice(0, 3).map((o) => (
                          <span key={o} style={{ ...tag, fontSize: 11 }}>{o}</span>
                        ))}
                      </div>
                    </div>
                  </Link>

                  <div style={{ marginTop: 'auto', padding: '10px 15px 13px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Link to={`${basePath}/${item.id}`} style={{ ...inlineLink, fontSize: 12.5, fontWeight: 800 }}>
                      فتح الملف الكامل
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompareDisease(item.id, false)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '5px 9px',
                        borderRadius: 8,
                        border: isInCompare ? '1px solid var(--primary)' : '1px solid var(--border)',
                        background: isInCompare ? 'var(--primary-soft)' : 'transparent',
                        color: isInCompare ? 'var(--primary)' : 'var(--text-secondary)',
                        fontFamily: 'inherit',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {isInCompare ? <Check size={13} /> : <GitCompareArrows size={13} />}
                      {isInCompare ? 'مضاف للمقارنة' : 'أضف للمقارنة'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          {!filteredDiseases.length && (
            <div style={{ ...mutedBox, marginTop: 14, textAlign: 'center' }}>
              لا توجد أمراض مطابقة لخيارات البحث الحالية. <button type="button" onClick={resetDiseaseFilters} style={linkBtn}>إعادة ضبط المرشحات</button>
            </div>
          )}
        </>
      ) : tab === 'gallery' ? (
        /* ==================== TAB 2: PATHOLOGY IMAGE DATABASE ==================== */
        <>
          <div style={filterBar}>
            <label style={searchLabel}>
              <Search size={18} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم المرض، العضو، الآفة، العلامة التشريحية، أو المصور..."
                style={searchInput}
              />
            </label>
            <label style={filterLabel}>
              <select value={gallerySpecies} onChange={(e) => setGallerySpecies(e.target.value)} style={selectStyle} aria-label="تصفية حسب النوع الحيواني">
                {gallerySpeciesOpts.map((s) => <option key={s} value={s}>{s === 'الكل' ? 'النوع: الكل' : s}</option>)}
              </select>
            </label>
            <label style={filterLabel}>
              <select value={gallerySystem} onChange={(e) => setGallerySystem(e.target.value)} style={selectStyle} aria-label="تصفية حسب الجهاز المصاب">
                {gallerySystemOpts.map((s) => <option key={s} value={s}>{s === 'الكل' ? 'الجهاز: الكل' : s}</option>)}
              </select>
            </label>
            <label style={filterLabel}>
              <select value={galleryOrgan} onChange={(e) => setGalleryOrgan(e.target.value)} style={selectStyle} aria-label="تصفية حسب العضو">
                {galleryOrganOpts.map((s) => <option key={s} value={s}>{s === 'الكل' ? 'العضو: الكل' : s}</option>)}
              </select>
            </label>
            <label style={filterLabel}>
              <select value={galleryType} onChange={(e) => setGalleryType(e.target.value)} style={selectStyle} aria-label="تصفية حسب نوع الصورة">
                <option value="الكل">نوع الصورة: الكل</option>
                <option value="gross-lesion">آفة تشريحية</option>
                <option value="clinical-farm">صورة سريرية ميدانية</option>
                <option value="histopathology">مجهرية / عامل مسبب</option>
              </select>
            </label>
            <label style={filterLabel}>
              <select value={galleryLicense} onChange={(e) => setGalleryLicense(e.target.value)} style={selectStyle} aria-label="تصفية حسب الترخيص">
                {galleryLicenseOpts.map((l) => <option key={l} value={l}>{l === 'الكل' ? 'الترخيص: الكل' : LICENSE_LABEL[l] || l}</option>)}
              </select>
            </label>
            {(query || gallerySpecies !== 'الكل' || gallerySystem !== 'الكل' || galleryOrgan !== 'الكل' || galleryType !== 'الكل' || galleryLicense !== 'الكل') && (
              <button type="button" onClick={resetGalleryFilters} style={ghostBtn}>
                <RotateCcw size={14} /> إعادة ضبط
              </button>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <span style={smallText}>عرض {filteredGallery.length} من {domainImages.length} صورة موثقة محفوظة محليًا داخل الموقع</span>
            <span style={smallText}>اضغط على أي صورة لفتحها وتكبيرها داخل الموقع دون الانتقال لموقع خارجي.</span>
          </div>

          <div style={imageGrid}>
            {filteredGallery.map((image, idx) => {
              const linked = image.diseaseIds
                .map((did) => records.find((r) => r.id === did))
                .filter((x): x is AtlasDiseaseRecord => Boolean(x));
              return (
                <article key={image.id} style={imageCard}>
                  <button
                    type="button"
                    onClick={() => openLightbox(filteredGallery, idx)}
                    style={imageBtn}
                    aria-label={'فتح الصورة داخل الموقع: ' + image.titleAr}
                  >
                    <AtlasPhoto src={image.localImageUrl} alt={image.alt} title={image.titleAr} />
                    <span style={zoomHint}>
                      <ZoomIn size={14} /> تكبير وفحص التفاصيل
                    </span>
                  </button>
                  <div style={{ padding: 13 }}>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 8 }}>
                      {linked.map((d) => (
                        <Link
                          key={d.id}
                          to={`${basePath}/${d.id}`}
                          style={{ ...tag, fontSize: 11, color: 'var(--primary)', borderColor: 'var(--primary)', background: 'var(--primary-soft)', textDecoration: 'none', fontWeight: 800 }}
                        >
                          {d.name}
                        </Link>
                      ))}
                      <span style={{ ...tag, fontSize: 11 }}>{image.organ}</span>
                      <span style={{ ...tag, fontSize: 11 }}>{IMAGE_TYPE_LABEL[image.imageType]}</span>
                    </div>
                    <strong style={{ display: 'block', fontSize: 13.5, lineHeight: 1.45 }}>{image.titleAr}</strong>
                    <div style={{ ...smallText, direction: 'ltr', textAlign: 'right', opacity: 0.8 }}>{image.title}</div>
                    <p style={{ ...smallText, margin: '6px 0' }}>{image.caption}</p>
                    <div style={smallText}><strong>النوع الحيواني:</strong> {image.species} · <strong>الجهاز:</strong> {image.system}</div>
                    <div style={smallText}><strong>المصور / الناشر:</strong> {image.creator || 'غير محدد'}</div>
                    <div style={smallText}>
                      <strong>الترخيص:</strong> {LICENSE_LABEL[image.license] || image.license}{' '}
                      {image.licenseVersion ? `(${image.licenseVersion})` : ''}
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 9, alignItems: 'center' }}>
                      <button type="button" onClick={() => openLightbox(filteredGallery, idx)} style={linkBtn}>
                        <ZoomIn size={13} /> عرض كامل
                      </button>
                      {linked[0] && (
                        <button type="button" onClick={() => toggleCompareDisease(linked[0].id, true)} style={linkBtn}>
                          <GitCompareArrows size={13} /> قارن المرض
                        </button>
                      )}
                      <a href={image.sourceUrl} target="_blank" rel="noreferrer" style={{ ...sourceLink, marginTop: 0, marginRight: 'auto' }}>
                        المصدر <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {!filteredGallery.length && (
            <div style={{ ...mutedBox, marginTop: 14, textAlign: 'center' }}>
              لا توجد صور مطابقة لمعايير البحث الحالية. <button type="button" onClick={resetGalleryFilters} style={linkBtn}>إعادة ضبط المرشحات</button>
            </div>
          )}
        </>
      ) : tab === 'compare' ? (
        /* ==================== TAB 3: INTERACTIVE COMPARISON ==================== */
        <div style={{ display: 'grid', gap: 18 }}>
          {/* Interactive Disease Selector */}
          <section style={card}>
            <h2 style={{ fontSize: '1.15rem', margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <GitCompareArrows size={20} color="var(--primary)" /> أداة المقارنة والتشخيص التفريقي التفاعلية
            </h2>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
              اختر مرضين إلى 4 أمراض لمقارنة العضو المصاب، مكان وشكل الآفة، العلامات الإكلينيكية، أوجه التشابه المشتركة، الفروق التشخيصية المميزة، الفحوصات المؤكدة، والصور الموثقة جنبًا إلى جنب.
            </p>

            {/* Quick Presets */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', alignSelf: 'center' }}>مجموعات جاهزة:</span>
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCompareIds(p.diseaseIds)}
                  style={{
                    ...tag,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontWeight: 700,
                    background:
                      compareIds.length === p.diseaseIds.length && p.diseaseIds.every((x) => compareIds.includes(x))
                        ? 'var(--primary-soft)'
                        : 'var(--bg-subtle)',
                    color:
                      compareIds.length === p.diseaseIds.length && p.diseaseIds.every((x) => compareIds.includes(x))
                        ? 'var(--primary)'
                        : 'var(--text)',
                    borderColor:
                      compareIds.length === p.diseaseIds.length && p.diseaseIds.every((x) => compareIds.includes(x))
                        ? 'var(--primary)'
                        : 'var(--border)',
                  }}
                >
                  {p.title}
                </button>
              ))}
            </div>

            {/* Selected chips & add dropdown */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {compareRecords.map((r) => (
                <span key={r.id} style={{ ...tag, background: 'var(--primary-soft)', color: 'var(--primary)', borderColor: 'var(--primary)', fontWeight: 800, gap: 6, alignItems: 'center' }}>
                  {r.name}
                  <button
                    type="button"
                    onClick={() => setCompareIds((prev) => prev.filter((x) => x !== r.id))}
                    style={{ border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                    aria-label={'إزالة ' + r.name}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
              {compareIds.length < 4 && (
                <label style={{ ...filterLabel, padding: '6px 10px' }}>
                  <select
                    value={comparePicker}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val && !compareIds.includes(val)) setCompareIds((prev) => [...prev, val]);
                      setComparePicker('');
                    }}
                    style={selectStyle}
                    aria-label="أضف مرضًا للمقارنة"
                  >
                    <option value="">+ أضف مرضًا للمقارنة...</option>
                    {records
                      .filter((r) => !compareIds.includes(r.id))
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.group})
                        </option>
                      ))}
                  </select>
                </label>
              )}
            </div>
          </section>

          {/* Shared Overlaps Summary */}
          {compareRecords.length >= 2 && (
            <section style={calloutBox}>
              <strong style={{ display: 'block', marginBottom: 6, color: 'var(--primary)' }}>ملخص أوجه التشابه بين الأمراض المختارة:</strong>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13 }}>
                <div>
                  <strong>أعضاء مشتركة:</strong>{' '}
                  {sharedPoints.sharedOrgans.length ? sharedPoints.sharedOrgans.join('، ') : 'لا يوجد تطابق مباشر بالاسم'}
                </div>
                <div>
                  <strong>تشخيصات تفريقية متقاطعة:</strong>{' '}
                  {sharedPoints.sharedDiffs.length ? sharedPoints.sharedDiffs.join('، ') : 'محدودة'}
                </div>
                <div>
                  <strong>وسوم متشابهة:</strong>{' '}
                  {sharedPoints.sharedTags.length ? sharedPoints.sharedTags.join('، ') : 'غير مشتركة'}
                </div>
              </div>
            </section>
          )}

          {/* Side-by-Side Comparison Matrix */}
          {compareRecords.length >= 2 ? (
            <div style={{ overflowX: 'auto', borderRadius: 16, border: '1px solid var(--border)', background: 'var(--bg-elevated)' }}>
              <table className="sci-table" style={{ width: '100%', borderCollapse: 'collapse', minWidth: 680 }}>
                <thead>
                  <tr>
                    <th style={thStyle}>وجه المقارنة</th>
                    {compareRecords.map((r) => (
                      <th key={r.id} style={thStyle}>
                        <Link to={`${basePath}/${r.id}`} style={{ color: 'inherit', textDecoration: 'underline' }}>
                          {r.name}
                        </Link>
                        <div style={{ fontWeight: 500, fontSize: 11, opacity: 0.85, marginTop: 2 }}>{r.group} · {r.species}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={tdHead}>الصور الموثقة</td>
                    {compareRecords.map((r) => {
                      const imgs = imagesByDiseaseId.get(r.id) ?? [];
                      return (
                        <td key={r.id} style={tdStyle}>
                          {imgs.length > 0 ? (
                            <div style={{ display: 'grid', gap: 8 }}>
                              {imgs.slice(0, 2).map((img, i) => (
                                <button
                                  key={img.id}
                                  type="button"
                                  onClick={() => openLightbox(imgs, i)}
                                  style={{ ...imageBtn, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}
                                >
                                  <AtlasPhoto src={img.localImageUrl} alt={img.alt} title={img.titleAr} style={{ aspectRatio: '4 / 3' }} />
                                  <div style={{ padding: '5px 7px', fontSize: 11, textAlign: 'right', background: 'var(--bg-subtle)' }}>{img.organ}</div>
                                </button>
                              ))}
                              {imgs.length > 2 && <div style={smallText}>+{imgs.length - 2} صور إضافية في ملف المرض</div>}
                            </div>
                          ) : (
                            <span style={{ ...smallText, fontStyle: 'italic' }}>لا توجد صورة موثقة متاحة بعد</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td style={tdHead}>الجهاز المصاب</td>
                    {compareRecords.map((r) => <td key={r.id} style={tdStyle}>{r.system}</td>)}
                  </tr>
                  <tr>
                    <td style={tdHead}>العضو المصاب ومكان الآفة</td>
                    {compareRecords.map((r) => (
                      <td key={r.id} style={tdStyle}>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
                          {r.organs.map((o) => <span key={o} style={{ ...tag, fontSize: 11 }}>{o}</span>)}
                        </div>
                        <div style={{ fontSize: 12.5 }}>{r.lesionLocation}</div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={tdHead}>شكل الآفات التشريحية</td>
                    {compareRecords.map((r) => (
                      <td key={r.id} style={tdStyle}>
                        <ul style={compactList}>{r.lesions.map((l) => <li key={l}>{l}</li>)}</ul>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={tdHead}>العلامات الإكلينيكية</td>
                    {compareRecords.map((r) => (
                      <td key={r.id} style={tdStyle}>
                        <ul style={compactList}>{r.signs.map((s) => <li key={s}>{s}</li>)}</ul>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={tdHead}>الفروق التشخيصية المميزة</td>
                    {compareRecords.map((r) => (
                      <td key={r.id} style={{ ...tdStyle, background: 'var(--primary-soft)' }}>
                        <strong>{r.differentialKey}</strong>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={tdHead}>الفحوصات التأكيدية</td>
                    {compareRecords.map((r) => (
                      <td key={r.id} style={tdStyle}>
                        <ul style={compactList}>{r.tests.map((t) => <li key={t}>{t}</li>)}</ul>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div style={mutedBox}>اختر مرضين على الأقل لتظهر مصفوفة المقارنة والصور جنبًا إلى جنب.</div>
          )}

          {/* Presets Detail Notice */}
          <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start', fontSize: 12.5, color: 'var(--text-muted)' }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>تساعد هذه المقارنة على ترتيب الاحتمالات التشخيصية وتوجيه أخذ العينات فقط، ولا تغني عن الفحص البيطري والتأكيد المعملي خصوصًا في الأمراض الوبائية الواجب الإبلاغ عنها.</span>
          </div>
        </div>
      ) : (
        /* ==================== TAB 4: STANDARDS & REFERENCES ==================== */
        <div style={{ display: 'grid', gap: 16 }}>
          <section style={card}>
            <div style={{ display: 'flex', gap: 9, alignItems: 'center', fontWeight: 900, marginBottom: 8 }}>
              <ShieldCheck size={20} color="var(--primary)" /> معيار اعتماد وتوثيق صور الأطلس
            </div>
            <ul style={{ ...cleanList, lineHeight: 1.9 }}>
              <li>لا تُستخدم صور مولّدة بالذكاء الاصطناعي باعتبارها صورًا مرضية أو تشريحية حقيقية.</li>
              <li>جميع الصور المعروضة حاليًا ({domainImages.length} صورة في هذا القسم) هي صور مفتوحة الترخيص أو ملكية عامة من Wikimedia Commons / USDA / NIAID / LLNL / CDC PHIL، ومخزنة محليًا داخل قاعدة صور الموقع.</li>
              <li>الضغط على أي صورة يفتحها ويكبّرها داخل الموقع مباشرة مع عرض اسم المرض والعضو والآفة والمصور والترخيص وشروط الإسناد.</li>
              <li>الأمراض التي لا تتوفر لها صورة مفتوحة الترخيص موثقة تُترك بوضوح دون صورة بدل اختلاق مرجع أو نسخ مواد محمية بحقوق النشر.</li>
            </ul>
          </section>

          <section style={card}>
            <h2 style={{ fontSize: '1.1rem', marginTop: 0 }}>روابط مراجع وأطالس خارجية إضافية</h2>
            <p style={{ lineHeight: 1.8, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              الروابط التالية تضم أطالس ومراجع علمية عالمية (بعضها محمي بحقوق نشر مثل MSD وMerck وAAAP وPoultryMed)، وتبقى كروابط للمراجعة العلمية فقط دون نسخ صورها المحمية.
            </p>
            <div style={grid2}>
              {DISEASE_ATLAS_SOURCES.filter((s) => s.scope === domain || s.scope === 'both').map((source) => (
                <a
                  key={source.id}
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ ...infoPanel, color: 'var(--text)', textDecoration: 'none', display: 'block' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                    <strong>{source.title}</strong>
                    <span
                      style={{
                        ...tag,
                        fontSize: 10.5,
                        background: source.reuse === 'open-license-archived' ? 'var(--primary-soft)' : 'var(--bg-subtle)',
                        color: source.reuse === 'open-license-archived' ? 'var(--primary)' : 'var(--text-muted)',
                      }}
                    >
                      {source.reuse === 'open-license-archived'
                        ? 'مفتوح ومحفوظ محليًا'
                        : source.reuse === 'permission-required'
                          ? 'مرجع محمي'
                          : 'مرجع علمي'}
                    </span>
                  </div>
                  <div style={{ ...smallText, marginTop: 3 }}>{source.organization}</div>
                  <p style={{ fontSize: 13, lineHeight: 1.7, margin: '8px 0' }}>{source.material}</p>
                  <span style={{ fontSize: 12, display: 'inline-flex', gap: 5, alignItems: 'center', color: 'var(--accent)', fontWeight: 700 }}>
                    {source.note} <ExternalLink size={12} />
                  </span>
                </a>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== IN-APP LIGHTBOX INSPECTOR ==================== */}
      {activeLightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxImage.titleAr}
          onClick={() => setLightboxIdx(-1)}
          style={lightboxOverlay}
        >
          <div onClick={(e) => e.stopPropagation()} style={lightboxDialog}>
            {/* Top Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elevated)' }}>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {activeLightboxImage.titleAr}
                </strong>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  صورة {lightboxIdx + 1} من {lightboxList.length} · محفوظة محليًا داخل الموقع
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                <button type="button" onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))} style={iconBtn} aria-label="تصغير">
                  <ZoomOut size={16} />
                </button>
                <button type="button" onClick={() => setZoom(1)} style={{ ...iconBtn, width: 'auto', padding: '0 8px', fontSize: 12, fontWeight: 800 }}>
                  {Math.round(zoom * 100)}%
                </button>
                <button type="button" onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} style={iconBtn} aria-label="تكبير">
                  <ZoomIn size={16} />
                </button>
                <button type="button" onClick={() => setLightboxIdx(-1)} style={{ ...iconBtn, background: 'var(--rose-soft)', color: 'var(--danger)' }} aria-label="إغلاق">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Content Split */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(280px, 1fr)', flex: 1, minHeight: 0, overflow: 'auto' }} className="atlas-lightbox-grid">
              {/* Image Canvas */}
              <div style={{ position: 'relative', background: '#0b1220', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'auto', minHeight: 300, padding: 12 }}>
                <img
                  src={activeLightboxImage.localImageUrl}
                  alt={activeLightboxImage.alt}
                  style={{
                    maxWidth: zoom === 1 ? '100%' : 'none',
                    maxHeight: zoom === 1 ? '68vh' : 'none',
                    width: zoom === 1 ? 'auto' : `${zoom * 100}%`,
                    objectFit: 'contain',
                    borderRadius: 6,
                    transition: 'width .18s ease',
                  }}
                />
                {lightboxList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setZoom(1);
                        setLightboxIdx((cur) => (cur - 1 + lightboxList.length) % lightboxList.length);
                      }}
                      style={{ ...navFloatBtn, right: 12 }}
                      aria-label="الصورة السابقة"
                    >
                      <ChevronRight size={22} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setZoom(1);
                        setLightboxIdx((cur) => (cur + 1) % lightboxList.length);
                      }}
                      style={{ ...navFloatBtn, left: 12 }}
                      aria-label="الصورة التالية"
                    >
                      <ChevronLeft size={22} />
                    </button>
                  </>
                )}
              </div>

              {/* Metadata Panel */}
              <div style={{ padding: 18, overflowY: 'auto', background: 'var(--bg-elevated)', display: 'grid', gap: 10, alignContent: 'start' }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {activeLightboxDiseases.map((d) => (
                    <Link
                      key={d.id}
                      to={`${basePath}/${d.id}`}
                      onClick={() => setLightboxIdx(-1)}
                      style={{ ...tag, color: 'var(--primary)', borderColor: 'var(--primary)', background: 'var(--primary-soft)', textDecoration: 'none', fontWeight: 800 }}
                    >
                      {d.name}
                    </Link>
                  ))}
                  <span style={tag}>{IMAGE_TYPE_LABEL[activeLightboxImage.imageType]}</span>
                </div>

                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right' }}>{activeLightboxImage.title}</div>
                  <p style={{ margin: '6px 0 0', lineHeight: 1.8, fontSize: 13.5 }}>{activeLightboxImage.caption}</p>
                </div>

                <div style={metaBox}>
                  <div><strong>النوع الحيواني:</strong> {activeLightboxImage.species}</div>
                  <div><strong>الجهاز المصاب:</strong> {activeLightboxImage.system}</div>
                  <div><strong>العضو:</strong> {activeLightboxImage.organ}</div>
                  <div><strong>الوسوم:</strong> {activeLightboxImage.lesionTags.join('، ')}</div>
                </div>

                <div style={metaBox}>
                  <div><strong>المصور / الجهة الناشرة:</strong> {activeLightboxImage.creator || 'غير محدد'}</div>
                  <div>
                    <strong>الترخيص:</strong> {LICENSE_LABEL[activeLightboxImage.license] || activeLightboxImage.license}{' '}
                    {activeLightboxImage.licenseVersion ? `(${activeLightboxImage.licenseVersion})` : ''}
                  </div>
                  <div><strong>شروط الإسناد:</strong> {activeLightboxImage.attribution}</div>
                  <div><strong>الحالة التشخيصية:</strong> صورة مرجعية موثقة وليست تشخيصًا نهائيًا لحالة مزرعة.</div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {activeLightboxDiseases[0] && (
                    <button
                      type="button"
                      onClick={() => {
                        setLightboxIdx(-1);
                        toggleCompareDisease(activeLightboxDiseases[0].id, true);
                        if (id) navigate(basePath);
                      }}
                      style={primaryActionBtn}
                    >
                      <GitCompareArrows size={14} /> قارن هذا المرض
                    </button>
                  )}
                  <a href={activeLightboxImage.sourceUrl} target="_blank" rel="noreferrer" style={secondaryActionBtn}>
                    صفحة المصدر الأصلي <ExternalLink size={13} />
                  </a>
                  {activeLightboxImage.licenseUrl && (
                    <a href={activeLightboxImage.licenseUrl} target="_blank" rel="noreferrer" style={secondaryActionBtn}>
                      نص الترخيص <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 780px) {
          .atlas-lightbox-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
};

// ---------- Styles using Cock theme tokens ----------
const grid2: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,280px),1fr))',
  gap: 14,
};
const diseaseGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,280px),1fr))',
  gap: 14,
};
const imageGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,265px),1fr))',
  gap: 14,
};
const heroPill: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '5px 10px',
  borderRadius: 999,
  background: 'rgba(255,255,255,.15)',
  fontSize: 12,
  fontWeight: 800,
};
const heroStat: React.CSSProperties = {
  background: 'rgba(255,255,255,.11)',
  border: '1px solid rgba(255,255,255,.18)',
  borderRadius: 12,
  padding: '10px 12px',
  display: 'grid',
  gap: 2,
};
const tag: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '4px 9px',
  borderRadius: 8,
  background: 'var(--bg-subtle)',
  border: '1px solid var(--border)',
  fontSize: 12,
};
const card: React.CSSProperties = {
  padding: 18,
  borderRadius: 16,
  border: '1px solid var(--border)',
  background: 'var(--bg-elevated)',
};
const infoPanel: React.CSSProperties = {
  padding: 14,
  borderRadius: 12,
  border: '1px solid var(--border)',
  background: 'var(--bg)',
};
const calloutBox: React.CSSProperties = {
  padding: '12px 15px',
  borderRadius: 12,
  border: '1px solid var(--primary)',
  background: 'var(--primary-soft)',
};
const imageCard: React.CSSProperties = {
  overflow: 'hidden',
  borderRadius: 14,
  border: '1px solid var(--border)',
  background: 'var(--bg-elevated)',
  display: 'flex',
  flexDirection: 'column',
};
const photoStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  aspectRatio: '4 / 3',
  objectFit: 'contain',
  background: 'var(--bg-subtle)',
};
const imageBtn: React.CSSProperties = {
  position: 'relative',
  display: 'block',
  width: '100%',
  padding: 0,
  border: 0,
  background: 'var(--bg-subtle)',
  cursor: 'zoom-in',
};
const zoomHint: React.CSSProperties = {
  position: 'absolute',
  bottom: 8,
  left: 8,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '4px 8px',
  borderRadius: 999,
  background: 'rgba(15, 23, 42, .74)',
  color: '#fff',
  fontSize: 11,
  fontWeight: 700,
};
const photoBadge: React.CSSProperties = {
  position: 'absolute',
  top: 8,
  left: 8,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '3px 8px',
  borderRadius: 999,
  background: 'rgba(15, 23, 42, .78)',
  color: '#fff',
  fontSize: 11,
  fontWeight: 800,
};
const smallText: React.CSSProperties = {
  fontSize: 12,
  color: 'var(--text-muted)',
  lineHeight: 1.7,
};
const sourceLink: React.CSSProperties = {
  display: 'inline-flex',
  gap: 4,
  alignItems: 'center',
  color: 'var(--accent)',
  fontSize: 12,
  fontWeight: 800,
  textDecoration: 'none',
};
const inlineLink: React.CSSProperties = {
  color: 'var(--primary)',
  textDecoration: 'none',
};
const linkBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  border: 0,
  background: 'transparent',
  color: 'var(--primary)',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 800,
  padding: 0,
  cursor: 'pointer',
};
const mutedBox: React.CSSProperties = {
  padding: 13,
  borderRadius: 12,
  border: '1px dashed var(--border-strong)',
  background: 'var(--bg-subtle)',
  color: 'var(--text-secondary)',
  fontSize: 13,
  lineHeight: 1.8,
};
const metaBox: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 10,
  background: 'var(--bg-subtle)',
  border: '1px solid var(--border)',
  fontSize: 12.5,
  lineHeight: 1.85,
  display: 'grid',
  gap: 2,
};
const sectionTitle: React.CSSProperties = {
  fontSize: '1rem',
  margin: '0 0 8px',
  color: 'var(--primary)',
};
const cleanList: React.CSSProperties = {
  margin: 0,
  paddingRight: 18,
  lineHeight: 1.85,
  fontSize: 13.5,
};
const compactList: React.CSSProperties = {
  margin: 0,
  paddingRight: 16,
  lineHeight: 1.7,
  fontSize: 12.5,
};
const filterBar: React.CSSProperties = {
  display: 'flex',
  gap: 9,
  flexWrap: 'wrap',
  marginBottom: 14,
  alignItems: 'stretch',
};
const searchLabel: React.CSSProperties = {
  flex: '1 1 250px',
  display: 'flex',
  alignItems: 'center',
  gap: 9,
  padding: '10px 13px',
  border: '1px solid var(--border)',
  borderRadius: 12,
  background: 'var(--bg-elevated)',
};
const searchInput: React.CSSProperties = {
  border: 0,
  outline: 0,
  background: 'transparent',
  color: 'var(--text)',
  width: '100%',
  fontFamily: 'inherit',
  fontSize: 13.5,
};
const filterLabel: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 11px',
  border: '1px solid var(--border)',
  borderRadius: 12,
  background: 'var(--bg-elevated)',
};
const selectStyle: React.CSSProperties = {
  border: 0,
  background: 'transparent',
  color: 'var(--text)',
  fontFamily: 'inherit',
  fontSize: 12.5,
  fontWeight: 700,
  maxWidth: 200,
};
const tabStyle = (active: boolean): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
  background: active ? 'var(--primary-soft)' : 'var(--bg-elevated)',
  color: active ? 'var(--primary)' : 'var(--text)',
  borderRadius: 11,
  padding: '10px 14px',
  fontFamily: 'inherit',
  fontSize: 13,
  fontWeight: 800,
  cursor: 'pointer',
});
const primaryActionBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '9px 14px',
  borderRadius: 10,
  border: '1px solid var(--primary)',
  background: 'var(--primary)',
  color: 'var(--primary-contrast)',
  fontFamily: 'inherit',
  fontSize: 12.5,
  fontWeight: 800,
  cursor: 'pointer',
  textDecoration: 'none',
};
const secondaryActionBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '9px 13px',
  borderRadius: 10,
  border: '1px solid var(--border-strong)',
  background: 'var(--bg-elevated)',
  color: 'var(--text)',
  fontFamily: 'inherit',
  fontSize: 12.5,
  fontWeight: 800,
  cursor: 'pointer',
  textDecoration: 'none',
};
const ghostBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  padding: '8px 12px',
  borderRadius: 12,
  border: '1px dashed var(--border-strong)',
  background: 'transparent',
  color: 'var(--text-secondary)',
  fontFamily: 'inherit',
  fontSize: 12.5,
  fontWeight: 700,
  cursor: 'pointer',
};
const thStyle: React.CSSProperties = {
  padding: '12px 13px',
  borderBottom: '1px solid var(--border)',
  borderLeft: '1px solid var(--border)',
  textAlign: 'right',
  verticalAlign: 'top',
  fontSize: 13,
  fontWeight: 900,
};
const tdHead: React.CSSProperties = {
  padding: '12px 13px',
  borderBottom: '1px solid var(--border)',
  borderLeft: '1px solid var(--border)',
  fontWeight: 800,
  fontSize: 12.5,
  background: 'var(--bg-subtle)',
  verticalAlign: 'top',
  width: 150,
};
const tdStyle: React.CSSProperties = {
  padding: '12px 13px',
  borderBottom: '1px solid var(--border)',
  borderLeft: '1px solid var(--border)',
  verticalAlign: 'top',
  fontSize: 13,
  lineHeight: 1.7,
};
const lightboxOverlay: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 2500,
  background: 'rgba(6, 12, 24, 0.82)',
  backdropFilter: 'blur(4px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
};
const lightboxDialog: React.CSSProperties = {
  width: 'min(1180px, 100%)',
  maxHeight: '92vh',
  display: 'flex',
  flexDirection: 'column',
  borderRadius: 18,
  overflow: 'hidden',
  border: '1px solid var(--border)',
  background: 'var(--bg-elevated)',
  boxShadow: 'var(--shadow-lg)',
};
const iconBtn: React.CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: 9,
  border: '1px solid var(--border)',
  background: 'var(--bg-subtle)',
  color: 'var(--text)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};
const navFloatBtn: React.CSSProperties = {
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  width: 42,
  height: 42,
  borderRadius: '50%',
  border: '1px solid rgba(255,255,255,.35)',
  background: 'rgba(15, 23, 42, .65)',
  color: '#fff',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};
