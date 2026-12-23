import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Image as ImageIcon,
  RefreshCcw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ChapterData, ChapterImage } from '../types/encyclopedia';
import {
  deleteReplacement,
  getReplacementUrl,
  getImageId,
  loadImageOverrides,
  saveImageOverrides,
  storeReplacement,
  type ImageOverride,
} from '../utils/mediaManager';

interface AdminImage {
  image: ChapterImage;
  chapterSlug: string;
  chapterTitle: string;
  headings: string[];
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export const AdminImagesPage: React.FC = () => {
  const { manifest } = useApp();
  const [items, setItems] = useState<AdminImage[]>([]);
  const [overrides, setOverrides] = useState<Record<string, ImageOverride>>(() => loadImageOverrides());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [query, setQuery] = useState('');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(24);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!manifest) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all(
      manifest.chapters.map(async (chapterMeta) => {
        const response = await fetch(`./data/chapters/${encodeURIComponent(chapterMeta.slug)}.json`);
        if (!response.ok) throw new Error(`تعذّر تحميل الفصل: ${chapterMeta.title}`);
        const chapter = (await response.json()) as ChapterData;
        return chapter.images
          .filter((image) => !loadImageOverrides()[getImageId(image.src)]?.deleted)
          .map((image) => ({
            image,
            chapterSlug: chapter.slug,
            chapterTitle: chapter.title,
            headings: chapter.toc.map((item) => item.text),
          }));
      })
    )
      .then((groups) => {
        if (!active) return;
        setItems(groups.flat());
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذّر تحميل الصور');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [manifest]);

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((item) => {
      if (chapterFilter !== 'all' && item.chapterSlug !== chapterFilter) return false;
      if (!normalized) return true;
      const haystack = [
        item.image.id,
        item.image.caption,
        item.image.sectionHeading,
        item.chapterTitle,
        item.chapterSlug,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [items, query, chapterFilter]);

  const notify = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
  };

  const updateOverrides = (next: Record<string, ImageOverride>) => {
    saveImageOverrides(next);
    setOverrides(next);
  };

  const invalidatePublicData = (chapterSlug: string) => {
    window.dispatchEvent(
      new CustomEvent('poultry-media-updated', { detail: { chapterSlug } })
    );
  };

  const handleReplace = async (item: AdminImage, file: File | undefined) => {
    if (!file) return;
    const id = getImageId(item.image.src);

    if (!ALLOWED_TYPES.has(file.type)) {
      notify('error', 'صيغة الملف غير مدعومة. استخدم JPG أو PNG أو WebP أو GIF.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      notify('error', 'حجم الصورة يتجاوز الحد المسموح 5 ميجابايت.');
      return;
    }

    setBusyId(id);
    setMessage(null);
    try {
      await storeReplacement(id, file);
      const next = {
        ...overrides,
        [id]: { ...overrides[id], replacementId: id, deleted: false },
      };
      updateOverrides(next);
      notify('success', 'تم استبدال الصورة وحفظها على هذا الجهاز.');
      invalidatePublicData(item.chapterSlug);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذّر رفع الصورة البديلة');
    } finally {
      setBusyId(null);
      if (fileInputRefs.current[id]) fileInputRefs.current[id]!.value = '';
    }
  };

  const handleDelete = async (item: AdminImage) => {
    const id = getImageId(item.image.src);
    if (!window.confirm('هل تريد حذف هذه الصورة من الفصل؟')) return;

    setBusyId(id);
    setMessage(null);
    try {
      const next = {
        ...overrides,
        [id]: { ...overrides[id], deleted: true },
      };
      updateOverrides(next);
      setItems((current) => current.filter((entry) => getImageId(entry.image.src) !== id));
      notify('success', 'تم حذف الصورة من الفصل.');
      invalidatePublicData(item.chapterSlug);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذّر حذف الصورة');
    } finally {
      setBusyId(null);
    }
  };

  const handleMetadata = (item: AdminImage, field: 'caption' | 'sectionHeading', value: string) => {
    const id = getImageId(item.image.src);
    updateOverrides({
      ...overrides,
      [id]: { ...overrides[id], [field]: value },
    });
    invalidatePublicData(item.chapterSlug);
  };

  const handleReset = async (item: AdminImage) => {
    const id = getImageId(item.image.src);
    setBusyId(id);
    setMessage(null);
    try {
      await deleteReplacement(id);
      const next = { ...overrides };
      delete next[id];
      updateOverrides(next);
      notify('success', 'تمت إعادة الصورة إلى الحالة الأصلية.');
      invalidatePublicData(item.chapterSlug);
      window.location.reload();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذّر إعادة الصورة');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="center-state admin-loading">
          <div className="spinner" />
          <span>جارٍ تجهيز إدارة الصور...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="center-state">
          <AlertCircle size={36} color="var(--rose)" />
          <strong>{error}</strong>
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container admin-page">
      <Link to="/" className="admin-back-link">
        <ArrowRight size={16} />
        العودة للموسوعة
      </Link>

      <header className="admin-page-header">
        <div>
          <span className="admin-eyebrow">لوحة الإدارة</span>
          <h1>إدارة الصور</h1>
          <p>عرض وتحديث وحذف الصور وربطها بالفصول والأقسام المناسبة.</p>
        </div>
        <div className="admin-image-count">
          <ImageIcon size={20} />
          <strong>{items.length}</strong>
          <span>صورة متاحة</span>
        </div>
      </header>

      {message && (
        <div className={`admin-message ${message.type}`} role="status" aria-live="polite">
          {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="admin-toolbar">
        <input
          type="search"
          className="admin-search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setVisibleCount(24);
          }}
          placeholder="ابحث باسم الصورة أو الفصل أو الوصف..."
        />
        <select
          className="admin-select"
          value={chapterFilter}
          onChange={(event) => {
            setChapterFilter(event.target.value);
            setVisibleCount(24);
          }}
          aria-label="تصفية حسب الفصل"
        >
          <option value="all">جميع الفصول</option>
          {manifest?.chapters.map((chapter) => (
            <option key={chapter.slug} value={chapter.slug}>
              {chapter.order}. {chapter.title}
            </option>
          ))}
        </select>
      </div>

      {filteredItems.length === 0 ? (
        <div className="center-state admin-empty">
          <ImageIcon size={36} />
          <strong>لا توجد صور مطابقة للبحث أو التصفية.</strong>
        </div>
      ) : (
        <>
          <div className="admin-image-grid">
            {filteredItems.slice(0, visibleCount).map((item) => {
              const id = getImageId(item.image.src);
              const override = overrides[id];
              const busy = busyId === id;
              return (
                <article className="admin-image-card" key={`${item.chapterSlug}-${id}`}>
                  <div className="admin-image-preview">
                    {override?.replacementId ? (
                      <ReplacementPreview id={id} fallback={item.image.src} />
                    ) : (
                      <img src={item.image.src} alt={override?.caption ?? item.image.caption} loading="lazy" />
                    )}
                    {override?.replacementId && <span className="admin-replaced-badge">بديلة</span>}
                  </div>

                  <div className="admin-image-body">
                    <div className="admin-card-heading">
                      <div>
                        <strong>{item.image.id}</strong>
                        <span>{item.chapterTitle}</span>
                      </div>
                    </div>

                    <label className="admin-field">
                      <span>الوصف البديل</span>
                      <textarea
                        value={override?.caption ?? item.image.caption}
                        onChange={(event) => handleMetadata(item, 'caption', event.target.value)}
                        rows={2}
                      />
                    </label>

                    <label className="admin-field">
                      <span>القسم المرتبط</span>
                      <select
                        value={override?.sectionHeading ?? item.image.sectionHeading}
                        onChange={(event) => handleMetadata(item, 'sectionHeading', event.target.value)}
                      >
                        {!item.headings.includes(override?.sectionHeading ?? item.image.sectionHeading) && (
                          <option value={override?.sectionHeading ?? item.image.sectionHeading}>
                            {override?.sectionHeading ?? item.image.sectionHeading}
                          </option>
                        )}
                        {item.headings.map((heading) => (
                          <option key={heading} value={heading}>
                            {heading}
                          </option>
                        ))}
                      </select>
                    </label>

                    <input
                      ref={(element) => {
                        fileInputRefs.current[id] = element;
                      }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      hidden
                      onChange={(event) => handleReplace(item, event.target.files?.[0])}
                    />

                    <div className="admin-card-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={busy}
                        onClick={() => fileInputRefs.current[id]?.click()}
                      >
                        {busy ? <RefreshCcw className="spin" size={16} /> : <Upload size={16} />}
                        استبدال
                      </button>
                      <button
                        type="button"
                        className="btn-outline"
                        disabled={busy}
                        onClick={() => handleReset(item)}
                        title="إعادة الصورة الأصلية"
                      >
                        <RotateCcw size={16} />
                        إعادة
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={busy}
                        onClick={() => handleDelete(item)}
                      >
                        <Trash2 size={16} />
                        حذف
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {visibleCount < filteredItems.length && (
            <button
              type="button"
              className="btn-outline admin-load-more"
              onClick={() => setVisibleCount((count) => count + 24)}
            >
              عرض المزيد ({filteredItems.length - visibleCount})
            </button>
          )}
        </>
      )}
    </div>
  );
};

const ReplacementPreview: React.FC<{ id: string; fallback: string }> = ({ id, fallback }) => {
  const [src, setSrc] = useState(fallback);

  useEffect(() => {
    let active = true;
    getReplacementUrl(id).then((url) => {
      if (active && url) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [id]);

  return <img src={src} alt="معاينة الصورة البديلة" />;
};
