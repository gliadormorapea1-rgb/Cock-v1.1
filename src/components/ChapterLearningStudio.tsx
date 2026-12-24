import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpenText, Brain, CheckCircle2, ClipboardList, Download, FileText, Headphones, Image, LoaderCircle, Network, Presentation, RefreshCw, Sparkles, Video } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';
import type { ChapterData } from '../types/encyclopedia';

type ArtifactType = 'study_guide' | 'mind_map' | 'flashcards' | 'quiz' | 'slides' | 'infographic' | 'audio_script' | 'video_storyboard' | 'data_table';
type Artifact = { id?: string; artifact_type?: ArtifactType; title: string; [key: string]: any };
type SavedArtifact = { id: string; artifact_type: ArtifactType; title: string; content: Artifact; source_manifest?: Array<{ type: string; title: string; ref?: string }>; created_at: string };
type SavedSource = { id: string; source_type: string; title: string; source_ref: string; extracted_text: string; metadata: Record<string, any>; created_at: string };

const tools: { type: ArtifactType; label: string; icon: React.ElementType; description: string }[] = [
  { type: 'study_guide', label: 'ملخص وتقرير', icon: FileText, description: 'مذكرة مذاكرة منظمة' },
  { type: 'mind_map', label: 'خريطة ذهنية', icon: Network, description: 'ترتيب الأفكار والعلاقات' },
  { type: 'flashcards', label: 'بطاقات مراجعة', icon: Brain, description: 'سؤال وجواب للحفظ' },
  { type: 'quiz', label: 'اختبار تفاعلي', icon: ClipboardList, description: 'أسئلة اختيار من متعدد' },
  { type: 'slides', label: 'عرض تقديمي', icon: Presentation, description: 'شرائح جاهزة للعرض' },
  { type: 'infographic', label: 'إنفوجرافيك', icon: Image, description: 'معلومات مختصرة بصريًا' },
  { type: 'audio_script', label: 'بودكاست صوتي', icon: Headphones, description: 'إنشاء ملف WAV بصوت عربي' },
  { type: 'video_storyboard', label: 'فيديو تعليمي', icon: Video, description: 'فيديو متحرك مع تعليق صوتي' },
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
  const [sourceManifest, setSourceManifest] = useState<Array<{ type: string; title: string; ref?: string }>>([]);
  const [notebookId, setNotebookId] = useState<string | null>(null);
  const [sources, setSources] = useState<SavedSource[]>([]);
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);
  const [sourceText, setSourceText] = useState('');
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceBusy, setSourceBusy] = useState(false);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showAnswers, setShowAnswers] = useState(false);
  const [expandedBranches, setExpandedBranches] = useState<number[]>([0]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [mediaBusy, setMediaBusy] = useState<'audio' | 'video' | null>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [mediaProgress, setMediaProgress] = useState('');
  const ttsEngineRef = useRef<any>(null);
  const sourceItemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const mediaObjectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    let alive = true;
    setArtifact(null); setActiveType(null); setSaved([]); setSourceManifest([]); setSources([]); setNotebookId(null); setError(''); setActiveSlide(0);
    if (!supabase) return () => { alive = false; };
    supabase.from('poultry_learning_artifacts').select('id,artifact_type,title,content,source_manifest,created_at')
      .eq('chapter_slug', chapter.slug).order('created_at', { ascending: false }).limit(8)
      .then(({ data }) => { if (alive && data) setSaved(data as SavedArtifact[]); });
    const loadSources = async () => {
      const description = 'chapter:' + chapter.slug;
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) return;
      let { data: notebook } = await supabase.from('poultry_notebooks').select('id')
        .eq('description', description).maybeSingle();
      if (!notebook) {
        const { data: created } = await supabase.from('poultry_notebooks')
          .insert({ user_id: authData.user.id, title: 'مصادر: ' + chapter.title, description }).select('id').single();
        notebook = created;
      }
      if (!alive || !notebook?.id) return;
      setNotebookId(notebook.id);
      const { data: rows } = await supabase.from('poultry_notebook_sources')
        .select('id,source_type,title,source_ref,extracted_text,metadata,created_at')
        .eq('notebook_id', notebook.id).order('created_at', { ascending: false });
      if (alive && rows) setSources(rows as SavedSource[]);
    };
    void loadSources();
    return () => { alive = false; };
  }, [supabase, chapter.slug, chapter.title]);

  const addTextSource = async () => {
    if (!supabase || !sourceText.trim() || sourceBusy) return;
    setSourceBusy(true); setError('');
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('سجّل الدخول أولًا لإضافة المصادر.');
      let targetNotebook = notebookId;
      if (!targetNotebook) {
        const { data: created, error: createError } = await supabase.from('poultry_notebooks')
          .insert({ user_id: auth.user.id, title: 'مصادر: ' + chapter.title, description: 'chapter:' + chapter.slug })
          .select('id').single();
        if (createError) throw createError;
        targetNotebook = created.id; setNotebookId(created.id);
      }
      const title = sourceTitle.trim() || 'نص مضاف يدويًا';
      const { data, error: insertError } = await supabase.from('poultry_notebook_sources').insert({
        user_id: auth.user.id, notebook_id: targetNotebook, source_type: 'pasted_text',
        title, source_ref: 'text:' + crypto.randomUUID(), extracted_text: sourceText.trim(),
        metadata: { chapter_slug: chapter.slug },
      }).select('id,source_type,title,source_ref,extracted_text,metadata,created_at').single();
      if (insertError) throw insertError;
      setSources((current) => [data as SavedSource, ...current]);
      setSourceText(''); setSourceTitle('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'تعذرت إضافة المصدر.'); }
    finally { setSourceBusy(false); }
  };

  const addPdfSource = async (file: File) => {
    if (!supabase || sourceBusy) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('ارفع ملف PDF فقط في الوقت الحالي.'); return;
    }
    if (file.size > 8 * 1024 * 1024) { setError('الحد الأقصى لحجم ملف PDF هو 8 ميجابايت.'); return; }
    setSourceBusy(true); setError('');
    let uploadedPath = '';
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('سجّل الدخول أولًا لإضافة المصادر.');
      let targetNotebook = notebookId;
      if (!targetNotebook) {
        const { data: created, error: createError } = await supabase.from('poultry_notebooks')
          .insert({ user_id: auth.user.id, title: 'مصادر: ' + chapter.title, description: 'chapter:' + chapter.slug })
          .select('id').single();
        if (createError) throw createError;
        targetNotebook = created.id; setNotebookId(created.id);
      }
      uploadedPath = auth.user.id + '/' + targetNotebook + '/' + crypto.randomUUID() + '.pdf';
      const { error: uploadError } = await supabase.storage.from('poultry-learning-sources')
        .upload(uploadedPath, file, { contentType: 'application/pdf', upsert: false });
      if (uploadError) throw uploadError;
      const { data: sessionData } = await supabase.auth.getSession();
      const baseUrl = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, '');
      const response = await fetch(baseUrl + '/functions/v1/poultry-learning-studio', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + sessionData.session?.access_token, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY || '', 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'ingest_pdf', filePath: uploadedPath, fileName: file.name, chapter: { slug: chapter.slug, title: chapter.title } }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'تعذر استخراج نص ملف PDF.');
      const { data, error: insertError } = await supabase.from('poultry_notebook_sources').insert({
        user_id: auth.user.id, notebook_id: targetNotebook, source_type: 'pdf',
        title: payload.title || file.name, source_ref: uploadedPath,
        extracted_text: payload.extractedText, metadata: { storage_path: uploadedPath, file_name: file.name, file_size: file.size, page_count: payload.pageCount || null, chapter_slug: chapter.slug },
      }).select('id,source_type,title,source_ref,extracted_text,metadata,created_at').single();
      if (insertError) throw insertError;
      setSources((current) => [data as SavedSource, ...current]);
    } catch (cause) {
      if (uploadedPath) await supabase.storage.from('poultry-learning-sources').remove([uploadedPath]);
      setError(cause instanceof Error ? cause.message : 'تعذرت معالجة ملف PDF.');
    } finally { setSourceBusy(false); }
  };

  const removeSource = async (source: SavedSource) => {
    if (!supabase) return;
    setError('');
    const { error: deleteError } = await supabase.from('poultry_notebook_sources').delete().eq('id', source.id);
    if (deleteError) { setError(deleteError.message); return; }
    const path = source.metadata?.storage_path;
    if (path) await supabase.storage.from('poultry-learning-sources').remove([path]);
    setSources((current) => current.filter((item) => item.id !== source.id));
  };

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
        body: JSON.stringify({ artifactType: type, chapter: { slug: chapter.slug, title: chapter.title, description: chapter.description, blocks: chapter.blocks }, sources: sources.slice(0, 8).map((source) => ({ title: source.title, type: source.source_type, ref: source.source_ref, text: source.extracted_text.slice(0, 10000) })) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(typeof payload?.error === 'string' ? payload.error : 'فشل إنشاء المحتوى (' + response.status + ').');
      const generated = payload.artifact as Artifact;
      setArtifact(generated); setSourceManifest(payload.sourceManifest || []); setActiveSlide(0);
      const { data: savedRow, error: saveError } = await supabase.from('poultry_learning_artifacts').insert({
        user_id: session.user.id, notebook_id: notebookId, chapter_slug: chapter.slug, chapter_title: chapter.title,
        artifact_type: type, title: generated.title || chapter.title, content: generated,
        source_manifest: payload.sourceManifest || [],
      }).select('id,artifact_type,title,content,source_manifest,created_at').single();
      if (saveError) setError('تم إنشاء المادة، لكن تعذر حفظها في حسابك: ' + saveError.message);
      else if (savedRow) setSaved((current) => [savedRow as SavedArtifact, ...current].slice(0, 8));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر إنشاء المحتوى.');
    } finally { setBusy(null); }
  };

  const loadSaved = (item: SavedArtifact) => {
    setArtifact(item.content); setActiveType(item.artifact_type); setSourceManifest(item.source_manifest || []); setError(''); setFlipped([]); setAnswers({}); setShowAnswers(false); setActiveSlide(0);
  };

  useEffect(() => () => { mediaObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url)); mediaObjectUrlsRef.current = []; }, []);

  const narrationText = () => activeType === 'audio_script'
    ? String(artifact?.script || '').replace(/(?:المقدم الأول|المقدم الثاني|المذيع الأول|المذيع الثاني|المقدم|الضيف)\s*[:：]/g, '')
    : (artifact?.scenes || []).map((scene: any) => String(scene.narration || '')).filter(Boolean).join('\n\n');

  const synthesizeArabic = async (text: string) => {
    // Nabra runs locally in the browser; the text is not sent to a speech API.
    if (!ttsEngineRef.current) {
      setMediaProgress('تحميل نموذج الصوت العربي لأول مرة...');
      // @ts-ignore - browser-loaded ESM package
      const module = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/nabra-tts@0/+esm');
      ttsEngineRef.current = await module.NabraTTS.load({
        dtype: 'fp16',
        onProgress: ({ loaded, total }: { loaded: number; total: number }) => {
          const percent = total > 0 ? Math.round((loaded / total) * 100) : 0;
          setMediaProgress('تحميل مكونات الصوت: ' + percent + '%');
        },
      });
    }
    setMediaProgress('تحويل النص العربي إلى كلام...');
    const result = await ttsEngineRef.current.generate(text.slice(0, 9000));
    return ttsEngineRef.current.toWav(result.audio);
  };

  const createAudioFile = async () => {
    if (!artifact || mediaBusy) return;
    const text = narrationText();
    if (text.trim().length < 30) { setMediaError('لا يوجد نص صوتي كافٍ في المادة الحالية.'); return; }
    setMediaBusy('audio'); setMediaError(''); setMediaProgress('بدء تجهيز الصوت...');
    try {
      const wav = await synthesizeArabic(text);
      const url = URL.createObjectURL(wav);
      mediaObjectUrlsRef.current.push(url);
      setAudioUrl((old) => { if (old) URL.revokeObjectURL(old); return url; });
      setMediaProgress('اكتمل إنشاء الملف الصوتي.');
    } catch (cause) {
      setMediaError(cause instanceof Error ? cause.message : 'تعذر إنشاء الملف الصوتي على هذا الجهاز.');
    } finally { setMediaBusy(null); }
  };

  const createVideoFile = async () => {
    if (!artifact || mediaBusy) return;
    const scenes = (artifact.scenes || []).filter((scene: any) => scene.title || scene.narration);
    if (!scenes.length) { setMediaError('لا توجد مشاهد كافية لإنشاء الفيديو.'); return; }
    if (!('MediaRecorder' in window) || !HTMLCanvasElement.prototype.captureStream) {
      setMediaError('المتصفح الحالي لا يدعم تسجيل الفيديو. جرّب Chrome أو Edge على الكمبيوتر.');
      return;
    }
    setMediaBusy('video'); setMediaError(''); setMediaProgress('تجهيز التعليق الصوتي...');
    let audioContext: AudioContext | null = null;
    let animationFrame = 0;
    try {
      const narration = scenes.map((scene: any) => String(scene.narration || '')).join('\n\n');
      const wav = await synthesizeArabic(narration);
      audioContext = new AudioContext();
      const audioBuffer = await audioContext.decodeAudioData(await wav.arrayBuffer());
      const canvas = document.createElement('canvas');
      canvas.width = 1280; canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('تعذر تجهيز لوحة الفيديو.');
      const videoStream = canvas.captureStream(24);
      const audioDestination = audioContext.createMediaStreamDestination();
      const audioSource = audioContext.createBufferSource();
      audioSource.buffer = audioBuffer;
      audioSource.connect(audioDestination);
      videoStream.addTrack(audioDestination.stream.getAudioTracks()[0]);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus' : 'video/webm';
      const recorder = new MediaRecorder(videoStream, { mimeType, videoBitsPerSecond: 2400000 });
      const chunks: BlobPart[] = [];
      const drawWrapped = (value: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) => {
        const words = value.split(/\s+/); let line = ''; let count = 0;
        for (const word of words) {
          const test = line ? line + ' ' + word : word;
          if (ctx.measureText(test).width > maxWidth && line) {
            ctx.fillText(line, x, y + count * lineHeight); count++; line = word;
            if (count >= maxLines) break;
          } else line = test;
        }
        if (line && count < maxLines) ctx.fillText(line, x, y + count * lineHeight);
      };
      const drawScene = (index: number, progress: number) => {
        const scene = scenes[index];
        const gradient = ctx.createLinearGradient(0, 0, 1280, 720);
        gradient.addColorStop(0, '#102c27'); gradient.addColorStop(1, '#174e43');
        ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1280, 720);
        ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.arc(1110, 110, 250, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8be0bd'; ctx.font = 'bold 25px sans-serif'; ctx.textAlign = 'right'; ctx.direction = 'rtl';
        ctx.fillText('COCK · LEARNING STUDIO', 1170, 68);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 48px sans-serif';
        drawWrapped(String(scene.title || 'شرح علمي'), 1160, 210, 1030, 64, 2);
        ctx.fillStyle = '#e3f3ed'; ctx.font = '30px sans-serif';
        drawWrapped(String(scene.narration || scene.visual || ''), 1160, 340, 1030, 48, 5);
        if (scene.visual) {
          ctx.fillStyle = '#a8d9c6'; ctx.font = '20px sans-serif';
          drawWrapped('مشهد توضيحي: ' + String(scene.visual), 1160, 600, 1030, 30, 2);
        }
        ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(70, 670, 1140, 8);
        ctx.fillStyle = '#7de0b4'; ctx.fillRect(70, 670, 1140 * progress, 8);
        ctx.fillStyle = '#ffffff'; ctx.font = '18px sans-serif'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
        ctx.fillText((index + 1) + ' / ' + scenes.length, 70, 640);
      };
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      const completed = new Promise<void>((resolve, reject) => {
        recorder.onerror = () => reject(new Error('حدث خطأ أثناء تسجيل الفيديو.'));
        recorder.onstop = () => resolve();
      });
      const startedAt = performance.now();
      const totalDuration = audioBuffer.duration;
      const weights = scenes.map((scene: any) => Math.max(1, String(scene.narration || scene.visual || '').length));
      const weightTotal = weights.reduce((sum: number, value: number) => sum + value, 0);
      const boundaries: number[] = [];
      let accumulated = 0;
      for (const weight of weights) { accumulated += weight / weightTotal * totalDuration; boundaries.push(accumulated); }
      const paint = () => {
        const elapsed = Math.min((performance.now() - startedAt) / 1000, totalDuration);
        const index = Math.min(scenes.length - 1, boundaries.findIndex((edge) => elapsed <= edge) < 0 ? scenes.length - 1 : boundaries.findIndex((edge) => elapsed <= edge));
        drawScene(index, elapsed / totalDuration);
        if (elapsed < totalDuration) animationFrame = requestAnimationFrame(paint);
      };
      drawScene(0, 0);
      recorder.start(1000);
      animationFrame = requestAnimationFrame(paint);
      await audioContext.resume();
      audioSource.onended = () => recorder.stop();
      audioSource.start();
      await completed;
      cancelAnimationFrame(animationFrame);
      videoStream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(chunks, { type: 'video/webm' });
      if (!blob.size) throw new Error('لم يتم إنتاج ملف فيديو صالح.');
      const url = URL.createObjectURL(blob);
      mediaObjectUrlsRef.current.push(url);
      setVideoUrl((old) => { if (old) URL.revokeObjectURL(old); return url; });
      setMediaProgress('اكتمل إنشاء الفيديو.');
    } catch (cause) {
      setMediaError(cause instanceof Error ? cause.message : 'تعذر إنشاء الفيديو على هذا الجهاز.');
    } finally {
      if (audioContext && audioContext.state !== 'closed') await audioContext.close();
      setMediaBusy(null);
    }
  };

  const exportText = () => {
    if (!artifact) return;
    const text = JSON.stringify(artifact, null, 2);
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = (artifact.title || 'learning-material') + '.json'; a.click();
    URL.revokeObjectURL(url);
  };

  const openCitationSource = (citation: string) => {
    const normalized = citation.replace(/^\[|\]$/g, '').trim().toLocaleLowerCase('ar');
    const source = sources.find((item) => {
      const title = item.title.trim().toLocaleLowerCase('ar');
      const firstPart = normalized.split(/[،,؛;]/)[0].trim();
      return title && (normalized.includes(title) || firstPart.includes(title) || title.includes(firstPart));
    });
    if (!source) return false;
    setExpandedSourceId(source.id);
    window.setTimeout(() => sourceItemRefs.current[source.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    return true;
  };

  const renderArtifact = () => {
    if (!artifact || !activeType) return null;
    if (activeType === 'study_guide') {
      const lines = String(artifact.markdown || 'لم يتم إنشاء نص الملخص.').split(/\r?\n/);
      const renderInline = (value: string) => value.split(/(\[[^\]]+\]|\*\*[^*]+\*\*)/g).map((part, index) => {
        if (part.startsWith('[') && part.endsWith(']')) { const citation = part.slice(1, -1).toLocaleLowerCase('ar'); const linked = sources.some((source) => { const title = source.title.trim().toLocaleLowerCase('ar'); const firstPart = citation.split(/[،,؛;]/)[0].trim(); return !!title && (citation.includes(title) || firstPart.includes(title) || title.includes(firstPart)); }); return <button key={index} type="button" onClick={() => openCitationSource(part)} disabled={!linked} title={linked ? 'اضغط لفتح المصدر الأصلي' : 'إحالة غير مرتبطة بمصدر محفوظ'} style={{ display: 'inline-block', margin: '0 2px', padding: '1px 6px', border: 0, borderRadius: 6, background: 'var(--primary-soft)', color: 'var(--primary)', fontSize: '.88em', cursor: linked ? 'pointer' : 'default', opacity: linked ? 1 : .7, font: 'inherit' }}>{part}{linked ? ' ↗' : ''}</button>; }
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
        return <React.Fragment key={index}>{part}</React.Fragment>;
      });
      const nodes: React.ReactNode[] = [];
      let list: string[] = [];
      const flushList = () => { if (list.length) { nodes.push(<ul key={'list-' + nodes.length} style={{ margin: '4px 0 13px', paddingInlineStart: 22, lineHeight: 1.9 }}>{list.map((item, i) => <li key={i}>{renderInline(item)}</li>)}</ul>); list = []; } };
      lines.forEach((line, index) => {
        const value = line.trim();
        if (!value) { flushList(); return; }
        if (/^[-*•]\s+/.test(value)) { list.push(value.replace(/^[-*•]\s+/, '')); return; }
        flushList();
        if (/^###\s+/.test(value)) nodes.push(<h4 key={index} style={{ margin: '12px 0 5px', fontSize: 14, color: 'var(--primary)' }}>{renderInline(value.replace(/^###\s+/, ''))}</h4>);
        else if (/^##\s+/.test(value)) nodes.push(<h3 key={index} style={{ margin: '18px 0 7px', paddingBottom: 5, borderBottom: '1px solid var(--border)', fontSize: 16 }}>{renderInline(value.replace(/^##\s+/, ''))}</h3>);
        else if (/^#\s+/.test(value)) nodes.push(<h2 key={index} style={{ margin: '8px 0 12px', fontSize: 19, color: 'var(--primary)' }}>{renderInline(value.replace(/^#\s+/, ''))}</h2>);
        else if (/^>\s?/.test(value)) nodes.push(<blockquote key={index} style={{ margin: '7px 0', padding: '7px 12px', borderInlineStart: '3px solid var(--primary)', background: 'var(--bg-subtle)' }}>{renderInline(value.replace(/^>\s?/, ''))}</blockquote>);
        else if (/^---+$/.test(value)) nodes.push(<hr key={index} style={{ border: 0, borderTop: '1px solid var(--border)', margin: '10px 0' }} />);
        else nodes.push(<p key={index} style={{ margin: '5px 0 10px', lineHeight: 1.9 }}>{renderInline(value)}</p>);
      });
      flushList();
      return <article style={{ fontSize: 13, lineHeight: 1.9, maxWidth: 900, margin: '0 auto' }}>{nodes}</article>;
    }
    if (activeType === 'mind_map') return <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ margin: '0 auto', padding: '12px 22px', borderRadius: 999, background: 'var(--primary-soft)', color: 'var(--primary)', fontWeight: 900, textAlign: 'center', border: '1px solid var(--primary)' }}>{artifact.root}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 9 }}>{(artifact.branches || []).map((branch: any, i: number) => <div key={i} style={{ ...panel, padding: 11, alignSelf: 'start' }}>
        <button type="button" aria-expanded={expandedBranches.includes(i)} onClick={() => setExpandedBranches((v) => v.includes(i) ? v.filter((x) => x !== i) : [...v, i])} style={{ ...buttonStyle, width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--primary)', fontWeight: 800 }}><span>{branch.title}</span><span>{expandedBranches.includes(i) ? '−' : '+'}</span></button>
        {expandedBranches.includes(i) && <ul style={{ margin: '9px 0 0', paddingInlineStart: 18, fontSize: 12, lineHeight: 1.9 }}>{(branch.children || []).map((x: string, j: number) => <li key={j}>{x}</li>)}</ul>}
      </div>)}</div>
      <small style={{ color: 'var(--text-muted)' }}>اضغط على أي فرع لفتح تفاصيله أو إخفائها.</small>
    </div>;
    if (activeType === 'flashcards') return <div style={{ display: 'grid', gap: 9 }}><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>راجعت {flipped.length} من {(artifact.cards || []).length} بطاقة</div><div style={{ height: 6, background: 'var(--bg-subtle)', borderRadius: 99, overflow: 'hidden' }}><div style={{ height: '100%', width: ((flipped.length / Math.max(1, (artifact.cards || []).length)) * 100) + '%', background: 'var(--primary)', transition: 'width .2s' }} /></div><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 9 }}>{(artifact.cards || []).map((card: any, i: number) => <button key={i} type="button" onClick={() => setFlipped((v) => v.includes(i) ? v.filter((x) => x !== i) : [...v, i])} style={{ ...panel, padding: 14, minHeight: 105, textAlign: 'center', color: 'var(--text)', cursor: 'pointer' }}><small style={{ color: 'var(--text-muted)' }}>بطاقة {i + 1} · اضغط للقلب</small><div style={{ marginTop: 8, fontWeight: 700, fontSize: 13, lineHeight: 1.8 }}>{flipped.includes(i) ? card.back : card.front}</div></button>)}</div></div>;
    if (activeType === 'quiz') {
      const questions = artifact.questions || [];
      const score = questions.reduce((total: number, q: any, i: number) => total + (answers[i] === q.answerIndex ? 1 : 0), 0);
      return <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ ...panel, padding: 10, display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
          <span>تمت الإجابة عن {Object.keys(answers).length} من {questions.length}</span>
          {showAnswers && <strong style={{ color: 'var(--primary)' }}>نتيجتك: {score} / {questions.length}</strong>}
        </div>
        {questions.map((q: any, i: number) => <div key={i} style={{ ...panel, padding: 12 }}>
          <strong style={{ fontSize: 13 }}>{i + 1}. {q.question}</strong>
          <div style={{ display: 'grid', gap: 6, marginTop: 9 }}>{(q.options || []).map((option: string, j: number) => {
            const correct = showAnswers && j === q.answerIndex;
            const wrongSelected = showAnswers && answers[i] === j && j !== q.answerIndex;
            return <button key={j} type="button" disabled={showAnswers} onClick={() => setAnswers((v) => ({ ...v, [i]: j }))} style={{ ...buttonStyle, borderColor: correct ? 'var(--success, #16834a)' : answers[i] === j ? 'var(--primary)' : 'var(--border)', background: correct ? 'rgba(22,131,74,.10)' : answers[i] === j ? 'var(--primary-soft)' : 'var(--bg)', fontSize: 12 }}>{String.fromCharCode(65 + j)}. {option}{correct ? ' ✓' : wrongSelected ? ' ✕' : ''}</button>;
          })}</div>
          {showAnswers && <p style={{ fontSize: 12, lineHeight: 1.8, color: 'var(--text-secondary)', marginBottom: 0 }}>الإجابة الصحيحة: {q.options?.[q.answerIndex]}<br />{q.explanation}</p>}
        </div>)}
        {!showAnswers ? <button type="button" className="btn-primary" disabled={Object.keys(answers).length !== questions.length} onClick={() => setShowAnswers(true)} style={{ justifySelf: 'start' }}>صحّح الاختبار واعرض النتيجة</button> : <button type="button" onClick={() => { setAnswers({}); setShowAnswers(false); }} style={{ ...buttonStyle, justifySelf: 'start' }}>إعادة الاختبار</button>}
      </div>;
    }
    if (activeType === 'slides') { const slides = artifact.slides || []; const slide = slides[Math.min(activeSlide, Math.max(0, slides.length - 1))]; return <div style={{ display: 'grid', gap: 10 }}>{slide && <div style={{ ...panel, padding: 18, minHeight: 250, display: 'grid', alignContent: 'start', gap: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: 11 }}><span>عرض تقديمي</span><span>{activeSlide + 1} / {slides.length}</span></div><div style={{ height: 5, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden' }}><div style={{ height: '100%', width: (((activeSlide + 1) / Math.max(1, slides.length)) * 100) + '%', background: 'var(--primary)', transition: 'width .2s' }} /></div><h3 style={{ margin: '12px 0 4px', fontSize: 20, color: 'var(--primary)' }}>{slide.title}</h3><ul style={{ margin: 0, paddingInlineStart: 22, fontSize: 14, lineHeight: 2 }}>{(slide.bullets || []).map((b: string, j: number) => <li key={j}>{b}</li>)}</ul>{slide.speakerNotes && <details style={{ marginTop: 8, fontSize: 12 }}><summary>ملاحظات المتحدث</summary><p>{slide.speakerNotes}</p></details>}</div>}<div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><button type='button' disabled={activeSlide <= 0} onClick={() => setActiveSlide((v) => Math.max(0, v - 1))} style={{ ...buttonStyle, opacity: activeSlide <= 0 ? .45 : 1 }}>الشريحة السابقة</button><button type='button' disabled={activeSlide >= slides.length - 1} onClick={() => setActiveSlide((v) => Math.min(slides.length - 1, v + 1))} style={{ ...buttonStyle, opacity: activeSlide >= slides.length - 1 ? .45 : 1 }}>الشريحة التالية</button></div></div>; }
    if (activeType === 'infographic') return <div style={{ ...panel, padding: 16, display: 'grid', gap: 12 }}><h3 style={{ margin: 0, textAlign: 'center', color: 'var(--primary)' }}>{artifact.title}</h3>{artifact.subtitle && <p style={{ textAlign: 'center', margin: 0, color: 'var(--text-muted)' }}>{artifact.subtitle}</p>}<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 8 }}>{(artifact.sections || []).map((section: any, i: number) => <div key={i} style={{ padding: 12, borderRadius: 10, background: 'var(--bg-subtle)' }}><strong>{section.heading}</strong><ul style={{ paddingInlineStart: 18, fontSize: 12, lineHeight: 1.8 }}>{(section.items || []).map((x: string, j: number) => <li key={j}>{x}</li>)}</ul></div>)}</div><strong style={{ textAlign: 'center' }}>{artifact.takeaway}</strong></div>;
    if (activeType === 'audio_script') return <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 13 }}>{artifact.script}</div>;
    if (activeType === 'video_storyboard') return <div style={{ display: 'grid', gap: 9 }}>{(artifact.scenes || []).map((scene: any, i: number) => <div key={i} style={{ ...panel, padding: 12 }}><strong>المشهد {i + 1}: {scene.title}</strong><p style={{ fontSize: 12, marginBottom: 4 }}><b>الصورة:</b> {scene.visual}</p><p style={{ fontSize: 12, marginBottom: 0 }}><b>التعليق الصوتي:</b> {scene.narration}</p></div>)}</div>;
    if (activeType === 'data_table') return <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}><thead><tr>{(artifact.columns || []).map((c: string, i: number) => <th key={i} style={{ textAlign: 'right', padding: 9, borderBottom: '2px solid var(--border)' }}>{c}</th>)}</tr></thead><tbody>{(artifact.rows || []).map((row: string[], i: number) => <tr key={i}>{row.map((cell, j) => <td key={j} style={{ padding: 9, borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>{cell}</td>)}</tr>)}</tbody></table></div>;
    return <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(artifact, null, 2)}</pre>;
  };

  return <section style={{ ...panel, padding: 14, margin: '18px 0', display: 'grid', gap: 13 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--primary-soft)', color: 'var(--primary)', display: 'grid', placeItems: 'center' }}><Sparkles size={22} /></div>
      <div style={{ flex: 1 }}><div style={{ fontSize: 10, fontWeight: 900, color: 'var(--primary)' }}>COCK LEARNING STUDIO</div><h2 style={{ margin: 0, fontSize: 19 }}>حوّل هذا الفصل إلى مادة تعليمية</h2><p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: 11 }}>المحتوى يتولد من الفصل ومصادرك المضافة، مع حفظ المواد في حسابك.</p></div>
    </div>
    <div style={{ ...panel, padding: 12, display: 'grid', gap: 9 }}>
      <div><strong style={{ fontSize: 13 }}>مصادرك الإضافية</strong><p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: 11 }}>أضف نصًا من مرجع أو ارفع PDF؛ وسيُستخدم مع محتوى الفصل في التوليد.</p></div>
      <input value={sourceTitle} onChange={(event) => setSourceTitle(event.target.value)} placeholder="عنوان المصدر (اختياري)" style={{ ...buttonStyle, width: '100%', boxSizing: 'border-box' }} />
      <textarea value={sourceText} onChange={(event) => setSourceText(event.target.value)} placeholder="الصق نصًا من كتاب أو مرجع علمي هنا..." rows={4} style={{ ...buttonStyle, width: '100%', boxSizing: 'border-box', resize: 'vertical' }} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" disabled={sourceBusy || !sourceText.trim()} onClick={() => void addTextSource()} style={{ ...buttonStyle, background: 'var(--primary-soft)', borderColor: 'var(--primary)', fontSize: 11 }}>إضافة النص للمصادر</button>
        <label style={{ ...buttonStyle, display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, opacity: sourceBusy ? .55 : 1, cursor: sourceBusy ? 'wait' : 'pointer' }}>
          <FileText size={14} /> رفع PDF (حتى 8MB)
          <input type="file" accept="application/pdf,.pdf" disabled={sourceBusy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void addPdfSource(file); event.currentTarget.value = ''; }} style={{ display: 'none' }} />
        </label>
        {sourceBusy && <small style={{ color: 'var(--text-muted)' }}>جاري تجهيز المصدر...</small>}
      </div>
      {sources.length > 0 && <div style={{ display: 'grid', gap: 6 }}>
        <strong style={{ fontSize: 11 }}>المصادر المضافة ({sources.length})</strong>
        {sources.map((source) => <div key={source.id} ref={(node) => { sourceItemRefs.current[source.id] = node; }} style={{ ...panel, padding: '7px 9px', display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr) auto auto', alignItems: 'center', gap: 8 }}>
          <FileText size={14} color="var(--primary)" /><span style={{ flex: 1, minWidth: 0, fontSize: 11 }}>{source.title}<small style={{ display: 'block', color: 'var(--text-muted)' }}>{source.source_type === 'pdf' ? 'ملف PDF' : 'نص مضاف'} · {Math.ceil(source.extracted_text.length / 1000)} ألف حرف تقريبًا</small></span>
          <button type="button" onClick={() => setExpandedSourceId((current) => current === source.id ? null : source.id)} style={{ ...buttonStyle, padding: '5px 7px', fontSize: 10 }}>{expandedSourceId === source.id ? 'إخفاء النص' : 'معاينة النص'}</button>
          <button type="button" onClick={() => void removeSource(source)} style={{ ...buttonStyle, padding: '5px 7px', fontSize: 10 }}>حذف</button>
          {expandedSourceId === source.id && <pre style={{ gridColumn: '1 / -1', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 260, overflow: 'auto', margin: '7px 0 0', padding: 9, borderRadius: 8, background: 'var(--bg-subtle)', fontSize: 10, lineHeight: 1.7 }}>{source.extracted_text}</pre>}
        </div>)}
      </div>}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: 8 }}>
      {tools.map((tool) => { const Icon = tool.icon; return <button key={tool.type} type="button" disabled={!!busy} onClick={() => void generate(tool.type)} style={{ ...buttonStyle, display: 'flex', alignItems: 'center', gap: 9, opacity: busy && busy !== tool.type ? .5 : 1 }}><Icon size={19} color="var(--primary)" /><span style={{ display: 'grid', gap: 2 }}><b style={{ fontSize: 12 }}>{tool.label}</b><small style={{ color: 'var(--text-muted)', fontSize: 10 }}>{tool.description}</small></span>{busy === tool.type && <LoaderCircle className="spin" size={16} />}</button>; })}
    </div>
    {busy && <div style={{ color: 'var(--text-muted)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 7 }}><LoaderCircle className="spin" size={15} /> جاري إنشاء المادة من محتوى الفصل...</div>}
    {error && <div role="alert" style={{ padding: 10, borderRadius: 9, background: 'var(--bg-subtle)', color: 'var(--danger, #b45309)', fontSize: 12, lineHeight: 1.7 }}>{error}</div>}
    {artifact && <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'grid', gap: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><CheckCircle2 size={17} color="var(--primary)" /><h3 style={{ margin: 0, flex: 1, fontSize: 16 }}>{artifact.title}</h3><button type="button" onClick={exportText} style={{ ...buttonStyle, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 9px', fontSize: 11 }}><Download size={14} /> تصدير JSON</button><button type="button" onClick={() => window.print()} style={{ ...buttonStyle, padding: '7px 9px', fontSize: 11 }}>طباعة</button></div>
      {renderArtifact()}
      {(activeType === 'audio_script' || activeType === 'video_storyboard') && <div style={{ ...panel, padding: 12, display: 'grid', gap: 9 }}>
        <strong style={{ fontSize: 13 }}>{activeType === 'audio_script' ? 'إنشاء ملف صوتي فعلي' : 'إنشاء فيديو تعليمي فعلي'}</strong>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 11, lineHeight: 1.8 }}>{activeType === 'audio_script' ? 'سيتم تحويل النص إلى كلام عربي على جهازك، ثم توفير ملف WAV للتشغيل والتنزيل. أول مرة يتم تحميل نموذج الصوت (حوالي 16 ميجابايت عند دعم fp16).' : 'سيتم إنشاء فيديو WebM متحرك من المشاهد مع تعليق صوتي عربي، باستخدام موارد جهازك دون خدمة فيديو مدفوعة.'}</p>
        <button type="button" disabled={!!mediaBusy} onClick={() => void (activeType === 'audio_script' ? createAudioFile() : createVideoFile())} className="btn-primary" style={{ justifySelf: 'start', padding: '9px 14px' }}>{mediaBusy ? <><LoaderCircle className="spin" size={15} /> {mediaProgress || 'جاري تجهيز الوسائط...'}</> : activeType === 'audio_script' ? 'حوّل النص إلى ملف صوتي WAV' : 'أنشئ الفيديو مع التعليق الصوتي'}</button>
        {mediaProgress && !mediaBusy && <small style={{ color: 'var(--text-muted)' }}>{mediaProgress}</small>}
        {activeType === 'audio_script' && audioUrl && <div style={{ display: 'grid', gap: 7 }}><audio controls src={audioUrl} style={{ width: '100%' }} /><a href={audioUrl} download={(artifact.title || 'cock-audio') + '.wav'} style={{ color: 'var(--primary)', fontSize: 12 }}>تنزيل الملف الصوتي WAV</a></div>}
        {activeType === 'video_storyboard' && videoUrl && <div style={{ display: 'grid', gap: 7 }}><video controls src={videoUrl} style={{ width: '100%', borderRadius: 10, background: '#111' }} /><a href={videoUrl} download={(artifact.title || 'cock-video') + '.webm'} style={{ color: 'var(--primary)', fontSize: 12 }}>تنزيل الفيديو WebM</a></div>}
        {mediaError && <div role="alert" style={{ color: 'var(--danger, #b45309)', fontSize: 11 }}>{mediaError}</div>}
      </div>}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 9, display: 'grid', gap: 5 }}>
        <strong style={{ fontSize: 11 }}>المراجع المستخدمة في الإنشاء</strong>
        {sourceManifest.map((source, i) => <div key={i} style={{ fontSize: 10, color: 'var(--text-muted)' }}>• {source.title} · {source.type === 'encyclopedia_chapter' ? 'موسوعة Cock' : source.type === 'pdf' ? 'ملف PDF' : 'نص مضاف'}</div>)}
      </div>
      <small style={{ color: 'var(--text-muted)', fontSize: 10 }}>الملفات الصوتية والفيديو يتم توليدها محليًا في المتصفح عند الطلب؛ لا يتم رفع نصوصك إلى خدمة تحويل صوت خارجية.</small>
    </div>}
    {saved.length > 0 && <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'grid', gap: 7 }}><strong style={{ fontSize: 12 }}>المواد المحفوظة لهذا الفصل</strong>{saved.map((item) => <button key={item.id} type="button" onClick={() => loadSaved(item)} style={{ ...buttonStyle, display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}><RefreshCw size={13} color="var(--primary)" /><span style={{ flex: 1 }}>{item.title}</span><small style={{ color: 'var(--text-muted)' }}>{new Date(item.created_at).toLocaleDateString('ar-EG')}</small></button>)}</div>}
  </section>;
};
