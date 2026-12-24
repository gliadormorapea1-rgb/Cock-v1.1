import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenText, Brain, CheckCircle2, ClipboardList, Download, FileText, Headphones, Image, LoaderCircle, Network, Presentation, RefreshCw, Sparkles, Video } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';
import type { ChapterData } from '../types/encyclopedia';

type ArtifactType = 'study_guide' | 'mind_map' | 'flashcards' | 'quiz' | 'slides' | 'infographic' | 'audio_script' | 'video_storyboard' | 'data_table';
type Artifact = { id?: string; artifact_type?: ArtifactType; title: string; [key: string]: any };
type SavedArtifact = { id: string; artifact_type: ArtifactType; title: string; content: Artifact; created_at: string };

const tools: { type: ArtifactType; label: string; icon: React.ElementType; description: string }[] = [
  { type: 'study_guide', label: 'ملخص وتقرير', icon: FileText, description: 'مذكرة مذاكرة منظمة' },
  { type: 'mind_map', label: 'خريطة ذهنية', icon: Network, description: 'ترتيب الأفكار والعلاقات' },
  { type: 'flashcards', label: 'بطاقات مراجعة', icon: Brain, description: 'سؤال وجواب للحفظ' },
  { type: 'quiz', label: 'اختبار تفاعلي', icon: ClipboardList, description: 'أسئلة اختيار من متعدد' },
  { type: 'slides', label: 'عرض تقديمي', icon: Presentation, description: 'شرائح جاهزة للعرض' },
  { type: 'infographic', label: 'إنفوجرافيك', icon: Image, description: 'معلومات مختصرة بصريًا' },
  { type: 'audio_script', label: 'سيناريو بودكاست', icon: Headphones, description: 'حوار صوتي قابل للتحويل لصوت' },
  { type: 'video_storyboard', label: 'سيناريو فيديو', icon: Video, description: 'مشاهد ونص تعليق صوتي' },
  { type: 'data_table', label: 'جدول علمي', icon: BookOpenText, description: 'تلخيص ومقارنة' },
];

const panel: React.CSSProperties = { border: '1px solid var(--border)', borderRadius: 13, background: 'var(--bg-elevated)' };
const buttonStyle: React.CSSProperties = { border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', borderRadius: 9, padding: '10px 11px', textAlign: 'right', cursor: 'pointer', font: 'inherit' };

export const ChapterLearningStudio: React.FC<{ chapter: ChapterData }> = ({ chapter }) => {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [busy, setBusy] = useState<ArtifactType | null>(null);
  const [error, setError] = useState('');
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [activeType, setActiveType] = useState<ArtifactType | null>(null);
  const [saved, setSaved] = useState<SavedArtifact[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => {
    let alive = true;
    setArtifact(null); setActiveType(null); setSaved([]); setError('');
    if (!supabase) return () => { alive = false; };
    supabase.from('poultry_learning_artifacts').select('id,artifact_type,title,content,created_at')
      .eq('chapter_slug', chapter.slug).order('created_at', { ascending: false }).limit(8)
      .then(({ data }) => { if (alive && data) setSaved(data as SavedArtifact[]); });
    return () => { alive = false; };
  }, [supabase, chapter.slug]);

  const generate = async (type: ArtifactType) => {
    if (!supabase || busy) return;
    setBusy(type); setError(''); setArtifact(null); setActiveType(type); setFlipped([]); setAnswers({}); setShowAnswers(false);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const session = sessionData.session;
      if (!session?.access_token || !session.user) throw new Error('سجّل الدخول من مساحة العمل الذكية أولًا لاستخدام الاستوديو.');
      const baseUrl = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, '');
      const response = await fetch(baseUrl + '/functions/v1/poultry-learning-studio', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + session.access_token, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY || '', 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ artifactType: type, chapter: { slug: chapter.slug, title: chapter.title, description: chapter.description, blocks: chapter.blocks } }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(typeof payload?.error === 'string' ? payload.error : 'فشل إنشاء المحتوى (' + response.status + ').');
      const generated = payload.artifact as Artifact;
      setArtifact(generated);
      const { data: savedRow, error: saveError } = await supabase.from('poultry_learning_artifacts').insert({
        user_id: session.user.id, chapter_slug: chapter.slug, chapter_title: chapter.title,
        artifact_type: type, title: generated.title || chapter.title, content: generated,
        source_manifest: payload.sourceManifest || [],
      }).select('id,artifact_type,title,content,created_at').single();
      if (saveError) setError('تم إنشاء المادة، لكن تعذر حفظها في حسابك: ' + saveError.message);
      else if (savedRow) setSaved((current) => [savedRow as SavedArtifact, ...current].slice(0, 8));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر إنشاء المحتوى.');
    } finally { setBusy(null); }
  };

  const loadSaved = (item: SavedArtifact) => {
    setArtifact(item.content); setActiveType(item.artifact_type); setError(''); setFlipped([]); setAnswers({}); setShowAnswers(false);
  };

  const exportText = () => {
    if (!artifact) return;
    const text = JSON.stringify(artifact, null, 2);
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = (artifact.title || 'learning-material') + '.json'; a.click();
    URL.revokeObjectURL(url);
  };

  const renderArtifact = () => {
    if (!artifact || !activeType) return null;
    if (activeType === 'study_guide') return <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 13 }}>{artifact.markdown || 'لم يتم إنشاء نص الملخص.'}</div>;
    if (activeType === 'mind_map') return <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ margin: '0 auto', padding: '10px 18px', borderRadius: 999, background: 'var(--primary-soft)', color: 'var(--primary)', fontWeight: 900, textAlign: 'center' }}>{artifact.root}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 9 }}>{(artifact.branches || []).map((branch: any, i: number) => <div key={i} style={{ ...panel, padding: 11 }}><strong style={{ color: 'var(--primary)', fontSize: 13 }}>{branch.title}</strong><ul style={{ margin: '7px 0 0', paddingInlineStart: 18, fontSize: 12, lineHeight: 1.8 }}>{(branch.children || []).map((x: string, j: number) => <li key={j}>{x}</li>)}</ul></div>)}</div>
    </div>;
    if (activeType === 'flashcards') return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 9 }}>{(artifact.cards || []).map((card: any, i: number) => <button key={i} type="button" onClick={() => setFlipped((v) => v.includes(i) ? v.filter((x) => x !== i) : [...v, i])} style={{ ...panel, padding: 14, minHeight: 105, textAlign: 'center', color: 'var(--text)', cursor: 'pointer' }}><small style={{ color: 'var(--text-muted)' }}>بطاقة {i + 1} · اضغط للقلب</small><div style={{ marginTop: 8, fontWeight: 700, fontSize: 13, lineHeight: 1.8 }}>{flipped.includes(i) ? card.back : card.front}</div></button>)}</div>;
    if (activeType === 'quiz') return <div style={{ display: 'grid', gap: 12 }}>{(artifact.questions || []).map((q: any, i: number) => <div key={i} style={{ ...panel, padding: 12 }}><strong style={{ fontSize: 13 }}>{i + 1}. {q.question}</strong><div style={{ display: 'grid', gap: 6, marginTop: 9 }}>{(q.options || []).map((option: string, j: number) => <button key={j} type="button" onClick={() => setAnswers((v) => ({ ...v, [i]: j }))} style={{ ...buttonStyle, borderColor: answers[i] === j ? 'var(--primary)' : 'var(--border)', background: answers[i] === j ? 'var(--primary-soft)' : 'var(--bg)', fontSize: 12 }}>{String.fromCharCode(65 + j)}. {option}</button>)}</div>{showAnswers && <p style={{ fontSize: 12, lineHeight: 1.8, color: 'var(--text-secondary)', marginBottom: 0 }}>الإجابة: {q.options?.[q.answerIndex]}<br />{q.explanation}</p>}</div>)}<button type="button" className="btn-primary" onClick={() => setShowAnswers(true)} style={{ justifySelf: 'start' }}>إظهار الإجابات والتفسير</button></div>;
    if (activeType === 'slides') return <div style={{ display: 'grid', gap: 10 }}>{(artifact.slides || []).map((slide: any, i: number) => <div key={i} style={{ ...panel, padding: 14 }}><small style={{ color: 'var(--text-muted)' }}>شريحة {i + 1}</small><h3 style={{ margin: '5px 0 8px', fontSize: 17, color: 'var(--primary)' }}>{slide.title}</h3><ul style={{ margin: 0, paddingInlineStart: 20, fontSize: 13, lineHeight: 1.9 }}>{(slide.bullets || []).map((b: string, j: number) => <li key={j}>{b}</li>)}</ul>{slide.speakerNotes && <details style={{ marginTop: 8, fontSize: 12 }}><summary>ملاحظات المتحدث</summary><p>{slide.speakerNotes}</p></details>}</div>)}</div>;
    if (activeType === 'infographic') return <div style={{ ...panel, padding: 16, display: 'grid', gap: 12 }}><h3 style={{ margin: 0, textAlign: 'center', color: 'var(--primary)' }}>{artifact.title}</h3>{artifact.subtitle && <p style={{ textAlign: 'center', margin: 0, color: 'var(--text-muted)' }}>{artifact.subtitle}</p>}<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 8 }}>{(artifact.sections || []).map((section: any, i: number) => <div key={i} style={{ padding: 12, borderRadius: 10, background: 'var(--bg-subtle)' }}><strong>{section.heading}</strong><ul style={{ paddingInlineStart: 18, fontSize: 12, lineHeight: 1.8 }}>{(section.items || []).map((x: string, j: number) => <li key={j}>{x}</li>)}</ul></div>)}</div><strong style={{ textAlign: 'center' }}>{artifact.takeaway}</strong></div>;
    if (activeType === 'audio_script') return <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 13 }}>{artifact.script}</div>;
    if (activeType === 'video_storyboard') return <div style={{ display: 'grid', gap: 9 }}>{(artifact.scenes || []).map((scene: any, i: number) => <div key={i} style={{ ...panel, padding: 12 }}><strong>المشهد {i + 1}: {scene.title}</strong><p style={{ fontSize: 12, marginBottom: 4 }}><b>الصورة:</b> {scene.visual}</p><p style={{ fontSize: 12, marginBottom: 0 }}><b>التعليق الصوتي:</b> {scene.narration}</p></div>)}</div>;
    if (activeType === 'data_table') return <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}><thead><tr>{(artifact.columns || []).map((c: string, i: number) => <th key={i} style={{ textAlign: 'right', padding: 9, borderBottom: '2px solid var(--border)' }}>{c}</th>)}</tr></thead><tbody>{(artifact.rows || []).map((row: string[], i: number) => <tr key={i}>{row.map((cell, j) => <td key={j} style={{ padding: 9, borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>{cell}</td>)}</tr>)}</tbody></table></div>;
    return <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(artifact, null, 2)}</pre>;
  };

  return <section style={{ ...panel, padding: 14, margin: '18px 0', display: 'grid', gap: 13 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--primary-soft)', color: 'var(--primary)', display: 'grid', placeItems: 'center' }}><Sparkles size={22} /></div>
      <div style={{ flex: 1 }}><div style={{ fontSize: 10, fontWeight: 900, color: 'var(--primary)' }}>COCK LEARNING STUDIO</div><h2 style={{ margin: 0, fontSize: 19 }}>حوّل هذا الفصل إلى مادة تعليمية</h2><p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: 11 }}>المحتوى يتولد من نص هذا الفصل فقط، مع حفظ المواد في حسابك.</p></div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: 8 }}>
      {tools.map((tool) => { const Icon = tool.icon; return <button key={tool.type} type="button" disabled={!!busy} onClick={() => void generate(tool.type)} style={{ ...buttonStyle, display: 'flex', alignItems: 'center', gap: 9, opacity: busy && busy !== tool.type ? .5 : 1 }}><Icon size={19} color="var(--primary)" /><span style={{ display: 'grid', gap: 2 }}><b style={{ fontSize: 12 }}>{tool.label}</b><small style={{ color: 'var(--text-muted)', fontSize: 10 }}>{tool.description}</small></span>{busy === tool.type && <LoaderCircle className="spin" size={16} />}</button>; })}
    </div>
    {busy && <div style={{ color: 'var(--text-muted)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 7 }}><LoaderCircle className="spin" size={15} /> جاري إنشاء المادة من محتوى الفصل...</div>}
    {error && <div role="alert" style={{ padding: 10, borderRadius: 9, background: 'var(--bg-subtle)', color: 'var(--danger, #b45309)', fontSize: 12, lineHeight: 1.7 }}>{error}</div>}
    {artifact && <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'grid', gap: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><CheckCircle2 size={17} color="var(--primary)" /><h3 style={{ margin: 0, flex: 1, fontSize: 16 }}>{artifact.title}</h3><button type="button" onClick={exportText} style={{ ...buttonStyle, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 9px', fontSize: 11 }}><Download size={14} /> تصدير JSON</button><button type="button" onClick={() => window.print()} style={{ ...buttonStyle, padding: '7px 9px', fontSize: 11 }}>طباعة</button></div>
      {renderArtifact()}
      <small style={{ color: 'var(--text-muted)', fontSize: 10 }}>المصدر: فصل «{chapter.title}» من موسوعة Cock. السيناريو الصوتي والفيديو هنا نصوص تحضيرية وليست ملفات صوت أو فيديو فعلية.</small>
    </div>}
    {saved.length > 0 && <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'grid', gap: 7 }}><strong style={{ fontSize: 12 }}>المواد المحفوظة لهذا الفصل</strong>{saved.map((item) => <button key={item.id} type="button" onClick={() => loadSaved(item)} style={{ ...buttonStyle, display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}><RefreshCw size={13} color="var(--primary)" /><span style={{ flex: 1 }}>{item.title}</span><small style={{ color: 'var(--text-muted)' }}>{new Date(item.created_at).toLocaleDateString('ar-EG')}</small></button>)}</div>}
  </section>;
};
