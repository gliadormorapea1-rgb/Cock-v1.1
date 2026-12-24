import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpenText, LoaderCircle, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ChapterData } from '../types/encyclopedia';
import { loadChapter } from '../utils/dataLoader';
import { ChapterLearningStudio } from '../components/ChapterLearningStudio';

export const LearningStudioPage: React.FC = () => {
  const { manifest } = useApp();
  const [slug, setSlug] = useState('');
  const [chapter, setChapter] = useState<ChapterData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug && manifest?.chapters.length) setSlug(manifest.chapters[0].slug);
  }, [manifest, slug]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setBusy(true); setError(''); setChapter(null);
    loadChapter(slug).then((data) => { if (active) setChapter(data); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'تعذر تحميل الفصل.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [slug]);

  return <div className="page-container">
    <div style={{ maxWidth: 1080, margin: '0 auto', display: 'grid', gap: 14 }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 50, height: 50, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'var(--primary-soft)', color: 'var(--primary)' }}><Sparkles size={25} /></div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, fontWeight: 900, color: 'var(--primary)' }}>COCK LEARNING STUDIO</div>
          <h1 style={{ margin: 0, fontSize: 25 }}>استوديو إنشاء المحتوى التعليمي</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 12 }}>اختر أي فصل من الموسوعة، وحوّل محتواه إلى أدوات مذاكرة وتعليم.</p>
        </div>
        <Link to="/" className="btn-outline" style={{ textDecoration: 'none' }}>الموسوعة</Link>
      </header>
      <section style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 13, background: 'var(--bg-elevated)', display: 'grid', gap: 8 }}>
        <label htmlFor="studio-chapter" style={{ fontSize: 12, fontWeight: 800 }}>اختر المرض أو الفصل</label>
        <select id="studio-chapter" value={slug} onChange={(event) => setSlug(event.target.value)} style={{ width: '100%', maxWidth: 650, padding: 11, borderRadius: 9, border: '1px solid var(--border-strong)', background: 'var(--bg)', color: 'var(--text)', font: 'inherit' }}>
          {(manifest?.chapters || []).map((item) => <option key={item.slug} value={item.slug}>{item.order}. {item.title}</option>)}
        </select>
        <small style={{ color: 'var(--text-muted)' }}>نفس الاستوديو موجود أيضًا داخل كل صفحة مرض. أي مادة تنشئها هنا تُحفظ في حسابك وتظهر داخل صفحة الفصل نفسها.</small>
      </section>
      {busy && <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: 35, color: 'var(--text-muted)' }}><LoaderCircle className="spin" /> جارٍ تحميل الفصل...</div>}
      {error && <div role="alert" style={{ color: 'var(--danger, #b45309)', padding: 12 }}>{error}</div>}
      {chapter && <><div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--text-muted)', fontSize: 12 }}><BookOpenText size={15} /> الفصل المحدد: <strong style={{ color: 'var(--text)' }}>{chapter.title}</strong><Link to={'/chapter/' + chapter.slug} style={{ color: 'var(--primary)', textDecoration: 'none' }}>افتح صفحة المرض</Link></div><ChapterLearningStudio chapter={chapter} /></>}
    </div>
  </div>;
};
