import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bot, LoaderCircle, MessageCircle, Send, Trash2, UserRound } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

type ChatMessage = { role: 'user' | 'assistant'; content: string; id: string };
const panel: React.CSSProperties = { border: '1px solid var(--border)', borderRadius: 14, background: 'var(--bg-elevated)' };
const suggestions = [
  'اشرح لي الفرق بين المعدة الغدية والقانصة.',
  'إزاي أفرّق بين الكوكسيديا المعوية والكوكسيديا الأعورية؟',
  'عايز أتعلم تشريح الدجاج خطوة بخطوة.',
  'ما المعلومات المطلوبة لتحليل حالة قطيع تسمين؟',
];

export const AssistantChatPage: React.FC = () => {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [model, setModel] = useState('');

  const send = async (text = draft) => {
    const question = text.trim();
    if (!question || busy) return;
    if (!supabase) { setError('خدمة Supabase غير مهيأة في الموقع.'); return; }
    setError('');
    setDraft('');
    const next: ChatMessage[] = [...messages, { role: 'user', content: question, id: crypto.randomUUID() }];
    setMessages(next);
    setBusy(true);
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const token = data.session?.access_token;
      if (!token) throw new Error('سجّل الدخول من مساحة العمل الذكية أولًا، ثم ارجع للمحادثة.');
      const baseUrl = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, '');
      const response = await fetch(baseUrl + '/functions/v1/poultry-assistant-chat', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(typeof payload?.error === 'string' ? payload.error : 'فشل إرسال الرسالة (' + response.status + ').');
      if (typeof payload?.answer !== 'string' || !payload.answer.trim()) throw new Error('وصل رد غير مكتمل من النموذج.');
      setModel(payload.model || '');
      setMessages((current) => [...current, { role: 'assistant', content: payload.answer, id: crypto.randomUUID() }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر إرسال الرسالة.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="page-container">
    <div style={{ maxWidth: 920, margin: '0 auto', display: 'grid', gap: 14 }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'var(--primary-soft)', color: 'var(--primary)' }}><MessageCircle size={24} /></div>
        <div style={{ flex: 1 }}>
          <div style={{ color: 'var(--primary)', fontSize: 11, fontWeight: 900 }}>COCK AI ASSISTANT</div>
          <h1 style={{ margin: 0, fontSize: 25 }}>المساعد الحواري للدواجن</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 12 }}>اسأل وتعلّم وناقش الحالات خطوة بخطوة باستخدام نفس إعداد Gemini الموجود لتحليل الصور.</p>
        </div>
        <Link to="/smart" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--primary)', fontSize: 12, textDecoration: 'none' }}><ArrowRight size={15} /> مساحة العمل</Link>
      </header>

      <section style={{ ...panel, padding: 13, display: 'flex', alignItems: 'flex-start', gap: 9 }}>
        <Bot size={19} color="var(--primary)" />
        <div style={{ fontSize: 11, lineHeight: 1.8, color: 'var(--text-secondary)' }}>
          <strong>مساعد تعليمي واستشاري أولي:</strong> يشرح معلومات الدواجن ويجيب عن الأسئلة ويتابع سياق المحادثة الحالية. لا يعتبر بديلًا عن الطبيب البيطري، ولا يحوّل الاحتمالات إلى تشخيص مؤكد. يلزم تسجيل الدخول، وتُطبق حدود الاستخدام المجاني الحالية لـ Gemini.
        </div>
      </section>

      <section style={{ ...panel, minHeight: 420, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottom: '1px solid var(--border)', paddingBottom: 9 }}>
          <strong style={{ fontSize: 13 }}>المحادثة</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {model && <small style={{ color: 'var(--text-muted)' }}>{model}</small>}
            <button type="button" onClick={() => { setMessages([]); setError(''); }} disabled={busy || messages.length === 0} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', font: 'inherit', fontSize: 11 }}><Trash2 size={13} /> محادثة جديدة</button>
          </div>
        </div>

        {messages.length === 0 ? <div style={{ flex: 1, display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 13, padding: '28px 8px' }}>
          <Bot size={38} color="var(--primary)" />
          <strong style={{ fontSize: 16 }}>أهلًا بك! اسألني في أي موضوع يخص الدواجن.</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 7, width: '100%' }}>
            {suggestions.map((item) => <button key={item} type="button" onClick={() => void send(item)} disabled={busy} style={{ textAlign: 'right', padding: 10, border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg)', color: 'var(--text)', cursor: 'pointer', font: 'inherit', fontSize: 11, lineHeight: 1.6 }}>{item}</button>)}
          </div>
        </div> : <div aria-live="polite" style={{ display: 'grid', gap: 10, alignContent: 'start', flex: 1, maxHeight: '58vh', overflowY: 'auto', padding: '4px 2px' }}>
          {messages.map((item) => <article key={item.id} style={{ display: 'flex', justifyContent: item.role === 'user' ? 'flex-start' : 'flex-end', gap: 7 }}>
            {item.role === 'user' && <UserRound size={17} style={{ flexShrink: 0, marginTop: 8, color: 'var(--text-muted)' }} />}
            <div style={{ maxWidth: '88%', padding: '10px 12px', borderRadius: 12, background: item.role === 'user' ? 'var(--primary-soft)' : 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 12, lineHeight: 1.9, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.content}</div>
            {item.role === 'assistant' && <Bot size={17} style={{ flexShrink: 0, marginTop: 8, color: 'var(--primary)' }} />}
          </article>)}
          {busy && <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 7, color: 'var(--text-muted)', fontSize: 11 }}><LoaderCircle size={15} className="spin" /> جاري التفكير والرد...</div>}
        </div>}

        {error && <div role="alert" style={{ padding: 9, borderRadius: 8, background: 'var(--bg-subtle)', color: 'var(--danger, #b45309)', fontSize: 11, lineHeight: 1.7 }}>{error}</div>}
        <form onSubmit={(event) => { event.preventDefault(); void send(); }} style={{ display: 'flex', alignItems: 'flex-end', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
          <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} rows={2} placeholder="اكتب سؤالك هنا... (Enter للإرسال، Shift+Enter لسطر جديد)" disabled={busy} style={{ flex: 1, resize: 'vertical', minHeight: 46, maxHeight: 150, padding: 10, border: '1px solid var(--border-strong)', borderRadius: 10, background: 'var(--bg)', color: 'var(--text)', font: 'inherit', fontSize: 12 }} />
          <button type="submit" disabled={busy || !draft.trim()} style={{ minWidth: 46, height: 44, display: 'grid', placeItems: 'center', border: 0, borderRadius: 10, background: 'var(--primary)', color: '#fff', cursor: 'pointer', opacity: busy || !draft.trim() ? .55 : 1 }} aria-label="إرسال الرسالة"><Send size={17} /></button>
        </form>
      </section>
      <small style={{ color: 'var(--text-muted)', fontSize: 10, lineHeight: 1.7 }}>المحادثة محفوظة في ذاكرة الصفحة الحالية فقط؛ تحديث الصفحة أو مغادرتها يبدأ محادثة جديدة. لا يتم تدريب Gemini تلقائيًا على رسائلك.</small>
    </div>
  </div>;
};
