import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getSupabaseClient, isCloudConfigured } from '../lib/supabase';
import { BrainCircuit, Camera, Download, FileJson, Image as ImageIcon, Plus, Printer, Save, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { GLOBAL_DISEASES, scoreGlobalCase, type GlobalFinding } from '../data/globalPoultryKnowledge';

type Tab = 'flock' | 'cases' | 'vision' | 'diagnosis' | 'admin';
type CaseRecord = {
  id: string; createdAt: string; flock: string; age: string; breed: string;
  population: string; sick: string; dead: string; mortality: string; onset: string;
  feedIntake: string; waterIntake: string; vaccination: string; medications: string;
  signs: string[]; absent: string[]; notes: string; imageNames: string[];
};
type CustomDisease = {
  id: string; name: string; nameEn: string; group: string; agent: string; hosts: string;
  age: string; summary: string; clinicalFindings: string[]; grossLesions: string[]; sourceUrl: string; reviewed: boolean;
};
type WorkspaceData = { version: 1; cases: CaseRecord[]; customDiseases: CustomDisease[] };
type VisionFinding = { label: string; imageIndex?: number; organ?: string; kind?: string; note?: string };
type VisionOrgan = { imageIndex: number; organ: string; organEn?: string; visibility: 'clear' | 'partial' | 'unclear'; condition: 'no_visible_lesion' | 'lesion' | 'cannot_assess'; description?: string; lesionDescription?: string };
type VisionResponse = { organs?: VisionOrgan[]; findings?: VisionFinding[]; model?: string; disclaimer?: string };
type DiagnosisResponse = {
  summary: string;
  rankedDifferentials: Array<{ diseaseId: string; diseaseName: string; supportingEvidence: string[]; contradictingEvidence: string[]; reasoning: string; supportLevel: 'strong' | 'moderate' | 'weak' }>;
  mixedInfection: { plausible: boolean; reasoning: string };
  missingObservations: string[];
  redFlags: string[];
  abstain: boolean;
  disclaimer: string;
  recommendedConfirmatoryTests?: string[];
  model?: string;
};


const arabicOrgan = (value?: string) => {
  if (!value) return 'غير محدد';
  const known: Record<string, string> = {
    ceca: 'الأعوران', caeca: 'الأعوران', 'cecal pouches': 'الأعوران',
    'small intestine': 'الأمعاء الدقيقة', duodenum: 'الاثنا عشر',
    jejunum: 'الصائم', ileum: 'اللفائفي', 'breast muscle': 'عضلات الصدر',
    'pectoral muscle': 'عضلات الصدر', 'skeletal muscle': 'العضلات الهيكلية',
    'joint': 'المفصل', 'tendon sheath': 'غمد الوتر'
  };
  return known[value.trim().toLowerCase()] || value;
};

const STORAGE_KEY = 'cock-smart-suite-v1';
const panel: React.CSSProperties = { border: '1px solid var(--border)', borderRadius: 13, padding: 13, background: 'var(--bg-elevated)' };
const control: React.CSSProperties = { width: '100%', minWidth: 0, boxSizing: 'border-box', border: '1px solid var(--border-strong)', borderRadius: 9, padding: '9px 10px', background: 'var(--bg)', color: 'var(--text)', font: 'inherit', fontSize: 12 };
const action = (primary = false): React.CSSProperties => ({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 12px', borderRadius: 9, border: '1px solid ' + (primary ? 'var(--primary)' : 'var(--border)'), background: primary ? 'var(--primary)' : 'var(--bg)', color: primary ? '#fff' : 'var(--text)', font: 'inherit', fontSize: 12, fontWeight: 750, cursor: 'pointer' });

function loadWorkspace(): WorkspaceData {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as WorkspaceData | null;
    if (value?.version === 1 && Array.isArray(value.cases) && Array.isArray(value.customDiseases)) return value;
  } catch { /* corrupted local data: start safely */ }
  return { version: 1, cases: [], customDiseases: [] };
}
function saveWorkspace(value: WorkspaceData) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); return true; } catch { return false; }
}
function downloadJson(name: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  URL.revokeObjectURL(url);
}
function Field({ label, value, onChange, placeholder = '', type = 'text' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <label style={{ display: 'grid', gap: 5, fontSize: 11, color: 'var(--text-secondary)' }}>{label}<input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} style={control} /></label>;
}

export const SmartSuiteWorkbench: React.FC = () => {
  const [tab, setTab] = useState<Tab>('flock');
  const [workspace, setWorkspace] = useState<WorkspaceData>(loadWorkspace);
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [cloudUser, setCloudUser] = useState<{ id: string; email?: string } | null>(null);
  const [cloudEmail, setCloudEmail] = useState('');
  const [cloudPassword, setCloudPassword] = useState('');
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudMessage, setCloudMessage] = useState('');
  const [cloudRevision, setCloudRevision] = useState<number | null>(null);
  const [cloudNeedsPull, setCloudNeedsPull] = useState(false);
  const [flock, setFlock] = useState('دجاج تسمين');
  const [age, setAge] = useState('');
  const [breed, setBreed] = useState('');
  const [population, setPopulation] = useState('');
  const [sick, setSick] = useState('');
  const [dead, setDead] = useState('');
  const [onset, setOnset] = useState('');
  const [feedIntake, setFeedIntake] = useState('');
  const [waterIntake, setWaterIntake] = useState('');
  const [vaccination, setVaccination] = useState('');
  const [medications, setMedications] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedSigns, setSelectedSigns] = useState<string[]>([]);
  const [absentSigns, setAbsentSigns] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [message, setMessage] = useState('');
  const [visionEndpoint, setVisionEndpoint] = useState(() => import.meta.env.VITE_SUPABASE_URL?.trim() ? import.meta.env.VITE_SUPABASE_URL.trim().replace(/\/$/, '') + '/functions/v1/poultry-image-triage' : '');
  const [visionBusy, setVisionBusy] = useState(false);
  const [visionFindings, setVisionFindings] = useState<VisionFinding[]>([]);
  const [visionOrgans, setVisionOrgans] = useState<VisionOrgan[]>([]);
  const [visionModel, setVisionModel] = useState('');
  const [visionError, setVisionError] = useState('');
  const [diagnosisBusy, setDiagnosisBusy] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<DiagnosisResponse | null>(null);
  const [diagnosisError, setDiagnosisError] = useState('');
  const [acceptedVisionFindingIndexes, setAcceptedVisionFindingIndexes] = useState<number[]>([]);
  const [customName, setCustomName] = useState('');
  const [customNameEn, setCustomNameEn] = useState('');
  const [customGroup, setCustomGroup] = useState('غير مصنف');
  const [customAgent, setCustomAgent] = useState('');
  const [customHosts, setCustomHosts] = useState('الدجاج');
  const [customAge, setCustomAge] = useState('');
  const [customSummary, setCustomSummary] = useState('');
  const [customClinical, setCustomClinical] = useState('');
  const [customGross, setCustomGross] = useState('');
  const [customSource, setCustomSource] = useState('');
  const [editingDiseaseId, setEditingDiseaseId] = useState<string | null>(null);
  const [importError, setImportError] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!supabase) return;
    const syncSession = async (session: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']) => {
      const user = session?.user;
      setCloudUser(user ? { id: user.id, email: user.email } : null);
      if (!user) { setCloudRevision(null); setCloudNeedsPull(false); return; }
      const { data, error } = await supabase.from('smart_workspaces').select('revision').eq('user_id', user.id).maybeSingle();
      if (error) { setCloudMessage('تعذر فحص نسخة السحابة: ' + error.message); return; }
      setCloudRevision(data?.revision ?? 0);
      setCloudNeedsPull(Boolean(data));
    };
    void supabase.auth.getSession().then(({ data }) => syncSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer database work until the auth callback releases Supabase's internal auth lock.
      void Promise.resolve().then(() => syncSession(session));
    });
    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  const findingCatalog = useMemo(() => {
    const map = new Map<string, GlobalFinding>();
    GLOBAL_DISEASES.forEach((disease) => [...disease.clinical, ...disease.gross].forEach((finding) => map.set(finding.id, finding)));
    return [...map.values()].sort((a, b) => a.organ.localeCompare(b.organ, 'ar') || a.label.localeCompare(b.label, 'ar'));
  }, []);
  const groups = useMemo(() => [...new Set(findingCatalog.map((finding) => finding.organ))], [findingCatalog]);
  const save = (next: WorkspaceData) => {
    setWorkspace(next);
    setMessage(saveWorkspace(next) ? 'تم الحفظ على هذا الجهاز والمتصفح.' : 'تعذر الحفظ؛ مساحة التخزين قد تكون ممتلئة.');
  };
  const cloudSignIn = async (createAccount = false) => {
    if (!supabase) return;
    setCloudBusy(true); setCloudMessage('');
    try {
      const result = createAccount
        ? await supabase.auth.signUp({ email: cloudEmail.trim(), password: cloudPassword })
        : await supabase.auth.signInWithPassword({ email: cloudEmail.trim(), password: cloudPassword });
      if (result.error) throw result.error;
      if (createAccount && !result.data.session) setCloudMessage('تم إنشاء الحساب. راجع بريدك لتأكيده ثم سجّل الدخول.');
      else setCloudMessage('تم تسجيل الدخول. بياناتك السحابية منفصلة عن حسابات المستخدمين الآخرين.');
    } catch (error) { setCloudMessage(error instanceof Error ? error.message : 'تعذر إتمام تسجيل الدخول.'); }
    finally { setCloudBusy(false); }
  };
  const cloudPush = async () => {
    if (!supabase || !cloudUser) return;
    if (cloudNeedsPull) { setCloudMessage('توجد نسخة سحابية سابقة. حمّلها أولًا أو راجعها قبل الرفع حتى لا تستبدل بيانات أحدث.'); return; }
    setCloudBusy(true); setCloudMessage('');
    try {
      const { data: nextRevision, error } = await supabase.rpc('save_smart_workspace', {
        p_payload: workspace,
        p_expected_revision: cloudRevision ?? 0,
      });
      if (error) {
        if (error.code === '40001' || error.message?.includes('REVISION_CONFLICT')) {
          setCloudNeedsPull(true);
          throw new Error('تغيرت النسخة السحابية منذ آخر مزامنة. حمّل النسخة الأحدث قبل محاولة الرفع.');
        }
        throw error;
      }
      setCloudRevision(Number(nextRevision));
      setCloudNeedsPull(false);
      setCloudMessage('تم رفع نسخة من مساحة العمل إلى حسابك السحابي.');
    } catch (error) { setCloudMessage(error instanceof Error ? error.message : 'فشل رفع النسخة. تأكد من تطبيق SQL وسياسات RLS.'); }
    finally { setCloudBusy(false); }
  };
  const cloudPull = async () => {
    if (!supabase || !cloudUser) return;
    if (!window.confirm('سيتم استبدال بيانات هذا المتصفح بالنسخة السحابية. صدّر نسخة احتياطية أولًا إذا كنت تحتاج البيانات الحالية.')) return;
    setCloudBusy(true); setCloudMessage('');
    try {
      const { data, error } = await supabase.from('smart_workspaces').select('payload,revision').eq('user_id', cloudUser.id).maybeSingle();
      if (error) throw error;
      const payload = data?.payload as WorkspaceData | undefined;
      if (!payload || payload.version !== 1 || !Array.isArray(payload.cases) || !Array.isArray(payload.customDiseases)) throw new Error('لا توجد نسخة سحابية صالحة لهذا الحساب.');
      setWorkspace(payload);
      if (!saveWorkspace(payload)) throw new Error('تم تحميل البيانات لكن تعذر حفظ النسخة المحلية.');
      setCloudRevision(data?.revision ?? 0);
      setCloudNeedsPull(false);
      setCloudMessage('تم تحميل النسخة السحابية واستبدال النسخة المحلية.');
    } catch (error) { setCloudMessage(error instanceof Error ? error.message : 'فشل تحميل النسخة.'); }
    finally { setCloudBusy(false); }
  };
  const cloudSignOut = async () => { if (!supabase) return; const { error } = await supabase.auth.signOut(); setCloudRevision(null); setCloudNeedsPull(false); setCloudMessage(error?.message || 'تم تسجيل الخروج؛ النسخة المحلية لم تُحذف.'); };

  const toggle = (id: string, present: boolean) => {
    if (present) {
      setSelectedSigns((items) => items.includes(id) ? items.filter((x) => x !== id) : [...items, id]);
      setAbsentSigns((items) => items.filter((x) => x !== id));
    } else {
      setAbsentSigns((items) => items.includes(id) ? items.filter((x) => x !== id) : [...items, id]);
      setSelectedSigns((items) => items.filter((x) => x !== id));
    }
  };
  const buildCase = (): CaseRecord => ({
    id: 'case-' + Date.now().toString(36), createdAt: new Date().toISOString(), flock, age, breed,
    population, sick, dead, mortality: population && dead && Number(population) > 0 ? ((Number(dead) / Number(population)) * 100).toFixed(2) + '%' : '',
    onset, feedIntake, waterIntake, vaccination, medications, signs: selectedSigns, absent: absentSigns, notes, imageNames: imageFiles.map((file) => file.name),
  });
  const saveCase = () => {
    if (!selectedSigns.length && !notes.trim()) { setMessage('سجّل علامة واحدة على الأقل أو أضف ملاحظات قبل حفظ الحالة.'); return; }
    const next = { ...workspace, cases: [buildCase(), ...workspace.cases] };
    save(next); setTab('cases');
  };
  const deleteCase = (id: string) => save({ ...workspace, cases: workspace.cases.filter((item) => item.id !== id) });
  const resetForm = () => { setSelectedSigns([]); setAbsentSigns([]); setNotes(''); setImageFiles([]); setMessage('تم تفريغ نموذج الحالة.'); };
  const exportWorkspace = () => downloadJson('cock-smart-workspace-' + new Date().toISOString().slice(0, 10) + '.json', workspace);
  const importWorkspace = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as WorkspaceData;
      if (parsed.version !== 1 || !Array.isArray(parsed.cases) || !Array.isArray(parsed.customDiseases)) throw new Error('صيغة الملف غير متوافقة.');
      if (parsed.cases.some((item) => !item.id || !Array.isArray(item.signs) || !Array.isArray(item.absent))) throw new Error('بعض سجلات الحالات غير صالحة.');
      save({ version: 1, cases: parsed.cases, customDiseases: parsed.customDiseases });
      setImportError('');
    } catch (error) { setImportError(error instanceof Error ? error.message : 'تعذر قراءة الملف.'); }
  };
  const addCustomDisease = () => {
    if (!customName.trim() || !customSummary.trim() || (!customClinical.trim() && !customGross.trim()) || !/^https:\/\//i.test(customSource)) {
      setImportError('أدخل اسم المرض والملخص ورابط مرجع HTTPS صالحًا قبل الإضافة.'); return;
    }
    const disease: CustomDisease = {
      id: editingDiseaseId || 'custom-' + Date.now().toString(36), name: customName.trim(), nameEn: customNameEn.trim(),
      group: customGroup, agent: customAgent.trim(), hosts: customHosts.trim(), age: customAge.trim(),
      summary: customSummary.trim(), clinicalFindings: customClinical.split('\n').map((x) => x.trim()).filter(Boolean),
      grossLesions: customGross.split('\n').map((x) => x.trim()).filter(Boolean), sourceUrl: customSource.trim(), reviewed: false,
    };
    save({ ...workspace, customDiseases: editingDiseaseId ? workspace.customDiseases.map((item) => item.id === editingDiseaseId ? disease : item) : [disease, ...workspace.customDiseases] });
    setEditingDiseaseId(null);
    setCustomName(''); setCustomNameEn(''); setCustomAgent(''); setCustomAge(''); setCustomSummary(''); setCustomClinical(''); setCustomGross(''); setCustomSource('');
    setImportError(editingDiseaseId ? 'تم تحديث المسودة المحلية؛ ما زالت خارج محرك التشخيص حتى المراجعة.' : 'أُضيف السجل كمسودة محلية؛ لم يدخل محرك التشخيص قبل المراجعة العلمية.');
  };
  const deleteCustomDisease = (id: string) => save({ ...workspace, customDiseases: workspace.customDiseases.filter((item) => item.id !== id) });
  const analyzeImage = async () => {
    setVisionError(''); setVisionFindings([]); setVisionOrgans([]); setAcceptedVisionFindingIndexes([]);
    if (!imageFiles.length) { setVisionError('ارفع صورة واحدة على الأقل أولًا.'); return; }
    if (imageFiles.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024)) { setVisionError('استخدم صور JPEG أو PNG أو WebP، بحجم لا يتجاوز 8 ميجابايت للصورة.'); return; }
    if (!/^https:\/\//i.test(visionEndpoint) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(visionEndpoint)) {
      setVisionError('أدخل عنوان HTTPS لخدمة تحليل تملكها أو تثق بها. خدمة التحليل تحتاج نشرًا وضبطًا منفصلًا.'); return;
    }
    setVisionBusy(true);
    try {
      const form = new FormData(); imageFiles.slice(0, 4).forEach((file) => form.append('images', file, file.name));
      form.append('task', 'poultry_organ_inventory_and_gross_lesion_triage');
      form.append('constraints', 'For every image, return a separate inventory of every organ or anatomical structure that is actually visible and identifiable, including organs with no visible gross lesion. Separate organs[] from findings[]. For each organ provide imageIndex, Arabic organ, organEn, visibility (clear/partial/unclear), condition (no_visible_lesion/lesion/cannot_assess), and a short Arabic description. Do not list organs merely because they are expected to exist. Never call an unpictured organ absent or normal. Use no_visible_lesion only when the pictured organ is sufficiently clear and no gross lesion is visible. findings[] must contain only directly visible gross lesions, in Arabic, with kind exactly gross and the matching imageIndex and organ. Do not diagnose a disease from the image.');
      const headers: Record<string, string> = { Accept: 'application/json' };
      const supabaseVisionUrl = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, '') + '/functions/v1/poultry-image-triage';
      if (supabase && visionEndpoint === supabaseVisionUrl) {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) throw new Error('سجّل الدخول إلى حساب السحابة أولًا لاستخدام خدمة تحليل الصور.');
        headers.Authorization = 'Bearer ' + token;
        headers.apikey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
      }
      const response = await fetch(visionEndpoint, { method: 'POST', body: form, headers });
      if (!response.ok) throw new Error('خدمة التحليل ردت برمز ' + response.status);
      const payload = await response.json() as VisionResponse;
      if (!Array.isArray(payload.organs) || !Array.isArray(payload.findings)) throw new Error('استجابة الخدمة لا تطابق الصيغة المطلوبة: organs[] و findings[]');
      setVisionOrgans(payload.organs.filter((item) => item && typeof item.organ === 'string' && Number.isInteger(item.imageIndex)).slice(0, 120));
      setVisionFindings(payload.findings.filter((item) => item && typeof item.label === 'string' && typeof item.kind === 'string' && item.kind.trim().toLowerCase() === 'gross').slice(0, 30).map((item) => ({ ...item, kind: 'gross' })));
      setVisionModel(payload.model || 'نموذج غير محدد');
      setMessage('وصلت اقتراحات النموذج. راجعها يدويًا قبل إضافتها للحالة.');
    } catch (error) { setVisionError(error instanceof Error ? error.message : 'تعذر الاتصال بخدمة تحليل الصور.'); }
    finally { setVisionBusy(false); }
  };

  const runAiDiagnosis = async () => {
    setDiagnosisError(''); setDiagnosisResult(null);
    if (!supabase || !import.meta.env.VITE_SUPABASE_URL?.trim() || !import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()) {
      setDiagnosisError('خدمة التشخيص السحابي غير مهيأة في الموقع.'); return;
    }
    const selectedClinical = selectedSigns.map((id) => findingCatalog.find((finding) => finding.id === id)).filter((finding): finding is GlobalFinding => Boolean(finding && finding.kind === 'clinical'));
    const selectedGross = selectedSigns.map((id) => findingCatalog.find((finding) => finding.id === id)).filter((finding): finding is GlobalFinding => Boolean(finding && finding.kind === 'gross'));
    const absentClinical = absentSigns.map((id) => findingCatalog.find((finding) => finding.id === id)).filter((finding): finding is GlobalFinding => Boolean(finding && finding.kind === 'clinical'));
    const imageGross = visionFindings.filter((finding, index) => acceptedVisionFindingIndexes.includes(index) && finding.kind === 'gross' && finding.label.trim());
    if (!selectedClinical.length && !selectedGross.length && !imageGross.length) {
      setDiagnosisError('سجّل علامة سريرية أو آفة عيانية، أو حلّل صورة وراجع آفة عيانية مقترحة أولًا.'); return;
    }
    setDiagnosisBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error('سجّل الدخول إلى حسابك أولًا لاستخدام التشخيص بالذكاء الاصطناعي.');
      const baseUrl = import.meta.env.VITE_SUPABASE_URL.trim().replace(/\/$/, '');
      const response = await fetch(baseUrl + '/functions/v1/poultry-case-diagnosis', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          flock, age, breed, population, sick, dead, onset, feedIntake, waterIntake, vaccination, medications,
          signs: selectedClinical.map((finding) => finding.label),
          absent: absentClinical.map((finding) => finding.label),
          grossFindings: [
            ...selectedGross.map((finding) => ({ kind: 'gross', label: finding.label, organ: finding.organ })),
            ...imageGross.map((finding) => ({ kind: 'gross', label: finding.label, organ: finding.organ || '', note: finding.note || '' })),
          ],
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(typeof payload?.error === 'string' ? payload.error : 'فشلت خدمة التشخيص برمز ' + response.status);
      if (!payload || !Array.isArray(payload.rankedDifferentials) || typeof payload.abstain !== 'boolean') throw new Error('استجابة خدمة التشخيص غير مكتملة.');
      setDiagnosisResult(payload as DiagnosisResponse);
    } catch (error) { setDiagnosisError(error instanceof Error ? error.message : 'تعذر تشغيل التشخيص.'); }
    finally { setDiagnosisBusy(false); }
  };

  const report = (item: CaseRecord) => [
    'تقرير حالة دواجن — Cock Smart Suite',
    'التاريخ: ' + new Date(item.createdAt).toLocaleString('ar-EG'),
    'القطيع: ' + item.flock + ' | السلالة: ' + (item.breed || 'غير محددة') + ' | العمر: ' + (item.age || 'غير محدد'),
    'إجمالي القطيع: ' + (item.population || 'غير محدد') + ' | مريض: ' + (item.sick || 'غير محدد') + ' | نافق: ' + (item.dead || 'غير محدد') + ' | النفوق: ' + (item.mortality || 'غير محسوب'),
    'بداية المشكلة: ' + (item.onset || 'غير محددة'),
    'استهلاك العلف: ' + (item.feedIntake || 'غير مسجل'), 'استهلاك المياه: ' + (item.waterIntake || 'غير مسجل'),
    'التحصينات السابقة: ' + (item.vaccination || 'غير مسجلة'), 'الأدوية/التدخلات: ' + (item.medications || 'غير مسجلة'),
    'العلامات الموجودة: ' + item.signs.map((id) => findingCatalog.find((f) => f.id === id)?.label || id).join('؛ '),
    'العلامات التي فُحصت ولم تُلاحظ: ' + item.absent.map((id) => findingCatalog.find((f) => f.id === id)?.label || id).join('؛ '),
    'مرشحات مبنية على العلامات المرصودة فقط: ' + (scoreGlobalCase(item.signs).slice(0, 5).map((entry) => entry.disease.name + ' (' + entry.supportCount + ' تطابقات)').join('؛ ') || 'لا توجد مطابقة مسجلة'),
    'ملاحظات: ' + (item.notes || 'لا توجد'),
    'الصور: ' + (item.imageNames.join('، ') || 'لا توجد'),
    'تنبيه: هذا سجل وصفي مساعد وليس تشخيصًا نهائيًا. العلامات المرئية لا تثبت المسبب وحدها.',
  ].join('\n');

  return <section style={{ ...panel, display: 'grid', gap: 12 }}>
    <header style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <div style={{ width: 39, height: 39, display: 'grid', placeItems: 'center', borderRadius: 11, background: 'var(--primary-soft)', color: 'var(--primary)' }}><BrainCircuit size={21} /></div>
      <div style={{ flex: 1 }}><strong style={{ fontSize: 15 }}>منظومة إدارة الحالات والذكاء الاصطناعي</strong><p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: 11 }}>سجل القطيع، أرشيف الحالات، موصل تحليل الصور، وإدارة مسودات المعرفة.</p></div>
      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{workspace.cases.length} حالة محفوظة محليًا</span>
    </header>
    <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {([
        ['flock', 'بيانات القطيع'], ['cases', 'أرشيف الحالات'], ['vision', 'تحليل الصور بالذكاء الاصطناعي'], ['diagnosis', 'التشخيص التفريقي AI'], ['admin', 'إدارة المعرفة']
      ] as [Tab, string][]).map(([key, label]) => <button key={key} type="button" onClick={() => setTab(key)} style={action(tab === key)}>{label}</button>)}
    </nav>
    {message && <div role="status" style={{ padding: 9, borderRadius: 8, background: 'var(--primary-soft)', color: 'var(--text)', fontSize: 11 }}>{message}</div>}
    <section style={{ ...panel, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><strong style={{ fontSize: 12 }}>مزامنة سحابية آمنة</strong><span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{!isCloudConfigured() ? 'غير مهيأة' : cloudUser ? 'متصل: ' + (cloudUser.email || 'حسابك') : 'غير مسجل الدخول'}</span></div>
      {!isCloudConfigured() ? <p style={{ margin: 0, fontSize: 11, lineHeight: 1.8, color: 'var(--text-secondary)' }}>للتفعيل، أنشئ مشروع Supabase وطبّق ملف SQL الموجود في supabase/migrations، ثم أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY إلى إعدادات الاستضافة. لا تضع مفتاح service_role في الواجهة.</p> : !cloudUser ? <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 7 }}><Field label="البريد الإلكتروني" value={cloudEmail} onChange={setCloudEmail} placeholder="name@example.com" /><label style={{ display: 'grid', gap: 5, fontSize: 11 }}>كلمة المرور<input type="password" autoComplete="current-password" value={cloudPassword} onChange={(e) => setCloudPassword(e.target.value)} style={control} /></label></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}><button type="button" disabled={cloudBusy || !cloudEmail.trim() || cloudPassword.length < 8} style={action(true)} onClick={() => void cloudSignIn(false)}>تسجيل الدخول</button><button type="button" disabled={cloudBusy || !cloudEmail.trim() || cloudPassword.length < 8} style={action()} onClick={() => void cloudSignIn(true)}>إنشاء حساب</button></div>
      </> : <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}><button type="button" disabled={cloudBusy || cloudNeedsPull} style={action(true)} onClick={() => void cloudPush()}>رفع النسخة الحالية للسحابة</button><button type="button" disabled={cloudBusy} style={action()} onClick={() => void cloudPull()}>تحميل النسخة السحابية</button><button type="button" disabled={cloudBusy} style={action()} onClick={() => void cloudSignOut()}>تسجيل الخروج</button></div>}
      {cloudMessage && <p role="status" style={{ margin: 0, fontSize: 11, lineHeight: 1.7 }}>{cloudMessage}</p>}
      <small style={{ color: 'var(--text-muted)', fontSize: 10, lineHeight: 1.7 }}>{cloudNeedsPull ? 'توجد نسخة سحابية محفوظة: حمّلها أولًا لمراجعتها قبل السماح بالرفع. يتم فحص رقم المراجعة لتقليل خطر استبدال نسخة أحدث.' : 'المزامنة يدوية. يتم فحص رقم المراجعة قبل الرفع لاكتشاف التعديلات السحابية الأحدث. لكل حساب مساحة خاصة تحميها سياسات RLS؛ لا توجد مشاركة بين أعضاء الفريق في هذا الإصدار.'}</small>
    </section>

    {tab === 'flock' && <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: 9 }}>
        <label style={{ display: 'grid', gap: 5, fontSize: 11 }}>نوع القطيع<select value={flock} onChange={(e) => setFlock(e.target.value)} style={control}><option>دجاج تسمين</option><option>دجاج بياض</option><option>أمهات</option><option>رومي</option><option>بط</option><option>سمان</option><option>أخرى</option></select></label>
        <Field label="العمر/المرحلة" value={age} onChange={setAge} placeholder="مثال: 28 يومًا" />
        <Field label="السلالة" value={breed} onChange={setBreed} placeholder="اختياري" />
        <Field label="إجمالي عدد الطيور" value={population} onChange={setPopulation} type="number" />
        <Field label="عدد الطيور المريضة" value={sick} onChange={setSick} type="number" />
        <Field label="عدد النافق" value={dead} onChange={setDead} type="number" />
        <Field label="بداية ظهور المشكلة" value={onset} onChange={setOnset} placeholder="منذ يومين..." />
        <Field label="تغير استهلاك العلف" value={feedIntake} onChange={setFeedIntake} placeholder="طبيعي/انخفاض/كمية" />
        <Field label="تغير استهلاك المياه" value={waterIntake} onChange={setWaterIntake} placeholder="طبيعي/انخفاض/كمية" />
        <Field label="التحصينات السابقة" value={vaccination} onChange={setVaccination} placeholder="اللقاح والعمر والتاريخ" />
        <Field label="الأدوية أو التدخلات" value={medications} onChange={setMedications} placeholder="المادة/التاريخ/المدة" />
      </div>
      <div style={{ ...panel, background: 'var(--bg-subtle)' }}>
        <strong style={{ fontSize: 12 }}>مؤشرات القطيع المحسوبة</strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 8, fontSize: 12 }}>
          <span>النفوق التراكمي: <b>{population && dead && Number(population) > 0 ? (Number(dead) / Number(population) * 100).toFixed(2) + '%' : 'غير متاح'}</b></span>
          <span>نسبة المرض: <b>{population && sick && Number(population) > 0 ? (Number(sick) / Number(population) * 100).toFixed(2) + '%' : 'غير متاحة'}</b></span>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: 10, marginBottom: 0 }}>هذه نسب وصفية من الأعداد المدخلة، وليست حدودًا وبائية أو معيارًا لتشخيص مرض.</p>
      </div>
      <h3 style={{ margin: '2px 0 0', fontSize: 13 }}>سجل العلامات السريرية والآفات العيانية</h3>
      <p style={{ margin: 0, fontSize: 10, color: 'var(--text-muted)' }}>اختر الموجود أو الغائب بعد الفحص. العلامة غير المختارة تعتبر غير مفحوصة.</p>
      {groups.map((group) => <details key={group} style={{ border: '1px solid var(--border)', borderRadius: 9, padding: 10 }}>
        <summary style={{ cursor: 'pointer', fontSize: 12, fontWeight: 800 }}>{group} ({findingCatalog.filter((f) => f.organ === group).length})</summary>
        <div style={{ display: 'grid', gap: 6, marginTop: 9 }}>
          {findingCatalog.filter((f) => f.organ === group).map((finding) => <div key={finding.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: 7, background: 'var(--bg)', borderRadius: 7 }}>
            <span style={{ fontSize: 11 }}>{finding.label}<small style={{ display: 'block', color: 'var(--text-muted)' }}>{finding.kind === 'gross' ? 'آفة عيانية' : 'علامة سريرية'}</small></span>
            <span style={{ display: 'flex', gap: 4 }}>
              <button type="button" aria-pressed={selectedSigns.includes(finding.id)} onClick={() => toggle(finding.id, true)} style={action(selectedSigns.includes(finding.id))}>موجود</button>
              <button type="button" aria-pressed={absentSigns.includes(finding.id)} onClick={() => toggle(finding.id, false)} style={action(absentSigns.includes(finding.id))}>غائب</button>
            </span>
          </div>)}
        </div>
      </details>)}
      <label style={{ display: 'grid', gap: 5, fontSize: 11 }}>ملاحظات الحالة<textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} style={{ ...control, resize: 'vertical' }} placeholder="وصف تطور الحالة، الاستجابة، ظروف العنبر..." /></label>
      <label style={{ display: 'grid', gap: 6, fontSize: 11 }}>صور الحالة (للتوثيق المحلي)<input type="file" accept="image/*" multiple onChange={(e) => setImageFiles(Array.from(e.target.files || []))} style={{ ...control, padding: 7 }} />{imageFiles.map((file) => <small key={file.name} style={{ color: 'var(--text-muted)' }}>{file.name} · {(file.size / 1024).toFixed(0)} KB</small>)}</label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        <button type="button" onClick={saveCase} style={action(true)}><Save size={14} /> حفظ الحالة في الأرشيف</button>
        <button type="button" onClick={resetForm} style={action()}>تفريغ النموذج</button>
      </div>
    </>}

    {tab === 'cases' && <>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
        <div><strong style={{ fontSize: 13 }}>أرشيف الحالات المحفوظة</strong><p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: 10 }}>البيانات محفوظة في المتصفح الحالي فقط؛ صدّر نسخة احتياطية لنقلها لجهاز آخر.</p></div>
        <button type="button" style={action()} onClick={exportWorkspace}><Download size={14} /> تصدير نسخة احتياطية</button>
      </div>
      {!workspace.cases.length && <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>لا توجد حالات محفوظة بعد.</p>}
      {workspace.cases.map((item) => <article key={item.id} style={{ ...panel, display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><strong style={{ fontSize: 12 }}>{item.flock} · {item.age || 'العمر غير محدد'}</strong><small style={{ color: 'var(--text-muted)' }}>{new Date(item.createdAt).toLocaleString('ar-EG')}</small></div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>القطيع: {item.population || '—'} · مريض: {item.sick || '—'} · نافق: {item.dead || '—'} · النفوق: {item.mortality || '—'}</div>
        <div style={{ fontSize: 11 }}>علامات موجودة: {item.signs.map((id) => findingCatalog.find((f) => f.id === id)?.label || id).join('، ') || 'لم تسجل'}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          <button type="button" style={action()} onClick={() => downloadJson(item.id + '.json', item)}><FileJson size={13} /> تصدير الحالة</button>
          <button type="button" style={action()} onClick={() => { const blob = new Blob([report(item)], { type: 'text/plain;charset=utf-8' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = item.id + '-report.txt'; a.click(); URL.revokeObjectURL(url); }}><Download size={13} /> التقرير النصي</button>
          <button type="button" style={action()} onClick={() => { const w = window.open('', '_blank'); if (w) { w.document.write('<html dir="rtl"><meta charset="utf-8"><title>تقرير حالة</title><body style="font-family:Arial;padding:30px;white-space:pre-wrap;line-height:1.9">' + report(item).replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</body></html>'); w.document.close(); w.print(); } }}><Printer size={13} /> طباعة PDF</button>
          <button type="button" style={action()} onClick={() => deleteCase(item.id)}><Trash2 size={13} /> حذف</button>
        </div>
      </article>)}
    </>}

    {tab === 'vision' && <>
      <div style={{ padding: 11, border: '1px solid var(--border)', borderRadius: 9, background: 'var(--bg-subtle)' }}>
        <strong style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}><ShieldAlert size={15} /> موصل تحليل صور اختياري — ليس نموذجًا مستضافًا</strong>
        <p style={{ fontSize: 11, lineHeight: 1.8, color: 'var(--text-secondary)', marginBottom: 0 }}>تستخدم هذه الخدمة Gemini عبر مفتاح GEMINI_API_KEY المحفوظ كسر داخل Supabase. لا تحتاج إلى وضع مفتاح النموذج في المتصفح أو إضافة وسيلة دفع. يمكنك تغيير عنوان الخدمة فقط إذا كنت تستخدم خادمًا آخر موثوقًا. لا ترسل صورًا حساسة أو بيانات مزرعة دون موافقة. النتائج اقتراحات بصرية تحتاج مراجعة بشرية ولا تثبت المرض.</p>
      </div>
      <Field label="عنوان API لخدمة تحليل الصور (HTTPS)" value={visionEndpoint} onChange={setVisionEndpoint} placeholder="https://your-server.example/api/poultry-image-triage" />
      <label style={{ display: 'grid', gap: 6, fontSize: 11 }}>اختر حتى 4 صور للتشريح العياني<input type="file" accept="image/*" multiple onChange={(e) => setImageFiles(Array.from(e.target.files || []).slice(0, 4))} style={{ ...control, padding: 7 }} /></label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>{imageFiles.map((file) => <span key={file.name} style={{ padding: 7, border: '1px solid var(--border)', borderRadius: 8, fontSize: 10 }}><ImageIcon size={12} style={{ verticalAlign: 'middle' }} /> {file.name}</span>)}</div>
      <button type="button" disabled={visionBusy} onClick={analyzeImage} style={{ ...action(true), opacity: visionBusy ? .6 : 1 }}><Camera size={14} /> {visionBusy ? 'جاري إرسال الصور وتحليلها...' : 'إرسال الصور للتحليل'}</button>
      {visionError && <p role="alert" style={{ color: 'var(--danger, #b45309)', fontSize: 11 }}>{visionError}</p>}
      {visionOrgans.length > 0 && <div style={{ display: 'grid', gap: 8 }}>
        <strong style={{ fontSize: 12 }}>الأعضاء والتراكيب التي تعرّف عليها النموذج ({visionOrgans.length})</strong>
        {visionOrgans.map((organ, index) => <article key={index} style={{ ...panel, background: 'var(--bg)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 12 }}>{organ.organ}{organ.organEn ? ' · ' + organ.organEn : ''}</strong>
            <small style={{ color: 'var(--text-muted)', fontSize: 10 }}>الصورة: {imageFiles[organ.imageIndex]?.name || (organ.imageIndex + 1)}</small>
          </div>
          <small style={{ display: 'block', marginTop: 4, color: 'var(--text-muted)', fontSize: 10 }}>
            الظهور: {organ.visibility === 'clear' ? 'واضح' : organ.visibility === 'partial' ? 'ظاهر جزئيًا' : 'غير واضح'}
            {' · '}
            الحالة: {organ.condition === 'lesion' ? 'توجد آفة موصوفة' : organ.condition === 'no_visible_lesion' ? 'لا تظهر آفة واضحة في الجزء المصوّر' : 'لا يمكن تقييمه من الصورة'}
          </small>
          {organ.description && <p style={{ margin: '5px 0 0', fontSize: 11, lineHeight: 1.7 }}>{organ.description}</p>}
          {organ.lesionDescription && <p style={{ margin: '5px 0 0', fontSize: 11, lineHeight: 1.7 }}>وصف الآفة: {organ.lesionDescription}</p>}
        </article>)}
        <small style={{ color: 'var(--text-muted)' }}>عدم ظهور عضو في القائمة لا يعني أنه غير موجود في الطائر؛ قد يكون خارج إطار الصورة أو محجوبًا.</small>
      </div>}
      {visionFindings.length > 0 && <div style={{ display: 'grid', gap: 8 }}>
        <strong style={{ fontSize: 12 }}>اقتراحات النموذج: {visionModel}</strong>
        {visionFindings.map((finding, index) => <div key={index} style={{ ...panel, background: 'var(--bg)' }}>
          <strong style={{ fontSize: 12 }}>{finding.label}</strong>
          <p style={{ margin: '4px 0', fontSize: 10, color: 'var(--text-muted)' }}>الصورة: {typeof finding.imageIndex === 'number' ? imageFiles[finding.imageIndex]?.name || (finding.imageIndex + 1) : 'غير محددة'} · العضو: {arabicOrgan(finding.organ)} · نوع الآفة: {finding.kind === 'gross' ? 'عيانية' : 'غير محدد'}</p>
          {finding.note && <p style={{ margin: 0, fontSize: 11 }}>{finding.note}</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
            <button type="button" style={action(acceptedVisionFindingIndexes.includes(index))} onClick={() => setAcceptedVisionFindingIndexes((items) => items.includes(index) ? items.filter((value) => value !== index) : [...items, index])}>{acceptedVisionFindingIndexes.includes(index) ? 'تم اعتمادها للتشخيص' : 'اعتماد الآفة للتشخيص'}</button>
            <button type="button" style={action()} onClick={() => setNotes((value) => value + (value ? '\n' : '') + 'مراجعة صورة: ' + finding.label + ' — يلزم تأكيد يدوي.')}>إضافة للملاحظات</button>
          </div>
        </div>)}
        <small style={{ color: 'var(--text-muted)' }}>لا تُضاف اقتراحات الصورة تلقائيًا إلى محرك التشخيص. راجع الوصف وسجله يدويًا بعد فحص العضو.</small>
      </div>}
    </>}

    {tab === 'diagnosis' && <>
      <div style={{ ...panel, background: 'var(--bg-subtle)' }}>
        <strong style={{ fontSize: 12 }}>التشخيص التفريقي بمساعدة AI</strong>
        <p style={{ margin: '6px 0 0', fontSize: 11, lineHeight: 1.8, color: 'var(--text-secondary)' }}>
          يحلل العلامات السريرية والآفات التشريحية العيانية المسجلة، مع العمر والسلالة وبيانات القطيع واستهلاك العلف والمياه والتحصينات والأدوية، ويقارنها بقاعدة الأمراض المعتمدة داخل الخادم باستخدام Gemini. يوضح الأدلة المؤيدة والمعارضة، ويطلب البيانات الناقصة، ويقترح فحوصًا تأكيدية دون اعتبارها نتائج منفذة. يلزم تسجيل الدخول.
        </p>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, fontSize: 11 }}>
        <span>العلامات السريرية الموجودة: <b>{selectedSigns.filter((id) => findingCatalog.find((f) => f.id === id)?.kind === 'clinical').length}</b></span>
        <span>الآفات العيانية المحددة: <b>{selectedSigns.filter((id) => findingCatalog.find((f) => f.id === id)?.kind === 'gross').length + visionFindings.filter((f, index) => f.kind === 'gross' && acceptedVisionFindingIndexes.includes(index)).length}</b></span>
        <span>العلامات السريرية الغائبة: <b>{absentSigns.filter((id) => findingCatalog.find((f) => f.id === id)?.kind === 'clinical').length}</b></span>
      </div>
      <button type="button" disabled={diagnosisBusy} onClick={() => void runAiDiagnosis()} style={{ ...action(true), opacity: diagnosisBusy ? .6 : 1 }}>
        {diagnosisBusy ? 'جاري تحليل الحالة...' : 'حلّل الحالة الحالية'}
      </button>
      {diagnosisError && <p role="alert" style={{ color: 'var(--danger, #b45309)', fontSize: 11, lineHeight: 1.7 }}>{diagnosisError}</p>}
      {diagnosisResult && <div style={{ display: 'grid', gap: 9 }}>
        <div style={{ ...panel, background: 'var(--bg)' }}>
          <strong style={{ fontSize: 12 }}>ملخص التحليل</strong>
          <p style={{ margin: '5px 0 0', fontSize: 11, lineHeight: 1.8 }}>{diagnosisResult.summary || 'لم يقدم النموذج ملخصًا.'}</p>
          {diagnosisResult.abstain && <p style={{ margin: '7px 0 0', fontSize: 11, fontWeight: 800, color: 'var(--danger, #b45309)' }}>الامتناع عن الترجيح: الأدلة الحالية غير كافية.</p>}
        </div>
        <strong style={{ fontSize: 12 }}>الأمراض التفريقية المرتبة</strong>
        {diagnosisResult.rankedDifferentials.map((item, index) => <article key={item.diseaseId} style={{ ...panel, background: 'var(--bg)' }}>
          <strong style={{ fontSize: 12 }}>{index + 1}. {item.diseaseName}</strong>
          <small style={{ display: 'block', marginTop: 4, color: 'var(--text-muted)', fontSize: 10 }}>مستوى دعم وصفي: {item.supportLevel === 'strong' ? 'قوي' : item.supportLevel === 'moderate' ? 'متوسط' : 'ضعيف'}</small>
          {item.supportingEvidence.length > 0 && <p style={{ margin: '6px 0', fontSize: 11, lineHeight: 1.7 }}>ما يدعمه: {item.supportingEvidence.join('؛ ')}</p>}
          {item.contradictingEvidence.length > 0 && <p style={{ margin: '6px 0', fontSize: 11, lineHeight: 1.7 }}>ما يعارضه: {item.contradictingEvidence.join('؛ ')}</p>}
          {item.reasoning && <p style={{ margin: '6px 0 0', fontSize: 11, lineHeight: 1.7 }}>{item.reasoning}</p>}
        </article>)}
        <div style={panel}>
          <strong style={{ fontSize: 12 }}>احتمال العدوى المختلطة</strong>
          <p style={{ margin: '5px 0 0', fontSize: 11, lineHeight: 1.7 }}>{diagnosisResult.mixedInfection?.plausible ? 'محتملة وفق الأدلة المدخلة.' : 'لا توجد أدلة كافية لترجيح عدوى مختلطة.'} {diagnosisResult.mixedInfection?.reasoning || ''}</p>
        </div>
        {diagnosisResult.missingObservations.length > 0 && <div style={panel}><strong style={{ fontSize: 12 }}>ملاحظات سريرية وعيانية ناقصة</strong><ul style={{ margin: '5px 0 0', paddingInlineStart: 20, fontSize: 11, lineHeight: 1.8 }}>{diagnosisResult.missingObservations.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
        {Boolean(diagnosisResult.recommendedConfirmatoryTests?.length) && <div style={panel}><strong style={{ fontSize: 12 }}>فحوص تأكيدية مقترحة (لم تُجرَ بعد)</strong><ul style={{ margin: '5px 0 0', paddingInlineStart: 20, fontSize: 11, lineHeight: 1.8 }}>{diagnosisResult.recommendedConfirmatoryTests?.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
        {diagnosisResult.redFlags.length > 0 && <div style={{ ...panel, borderColor: 'var(--danger, #b45309)' }}><strong style={{ fontSize: 12 }}>تنبيهات مهمة</strong><ul style={{ margin: '5px 0 0', paddingInlineStart: 20, fontSize: 11, lineHeight: 1.8 }}>{diagnosisResult.redFlags.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
        <small style={{ color: 'var(--text-muted)', fontSize: 10, lineHeight: 1.7 }}>{diagnosisResult.disclaimer} هذه أداة دعم قرار وليست تشخيصًا بيطريًا مؤكدًا.</small>
      </div>}
    </>}

    {tab === 'admin' && <>
      <div style={{ padding: 10, borderRadius: 9, background: 'var(--bg-subtle)', fontSize: 11, lineHeight: 1.8 }}>
        <strong>إدارة مسودات المعرفة — Local-first</strong>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>يمكنك إضافة سجلات مرضية ومراجع وحذفها وتصديرها. التغييرات محفوظة على هذا المتصفح فقط ولا تعدّل قاعدة المعرفة العامة أو محرك التشخيص. لا تصبح أي مسودة نشطة قبل مراجعة علمية وتوثيق العلامات والآفات كلٌ على حدة.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 8 }}>
        <Field label="اسم المرض بالعربية *" value={customName} onChange={setCustomName} />
        <Field label="الاسم الإنجليزي" value={customNameEn} onChange={setCustomNameEn} />
        <Field label="المجموعة" value={customGroup} onChange={setCustomGroup} />
        <Field label="المسبب" value={customAgent} onChange={setCustomAgent} />
        <Field label="العائل" value={customHosts} onChange={setCustomHosts} />
        <Field label="العمر/المرحلة" value={customAge} onChange={setCustomAge} />
      </div>
      <label style={{ display: 'grid', gap: 5, fontSize: 11 }}>ملخص علمي *</label><textarea value={customSummary} onChange={(e) => setCustomSummary(e.target.value)} rows={3} style={{ ...control, resize: 'vertical' }} />
      <label style={{ display: 'grid', gap: 5, fontSize: 11 }}>العلامات السريرية (علامة واحدة في كل سطر)<textarea value={customClinical} onChange={(e) => setCustomClinical(e.target.value)} rows={3} style={{ ...control, resize: 'vertical' }} /></label>
      <label style={{ display: 'grid', gap: 5, fontSize: 11 }}>الآفات التشريحية العيانية (آفة واحدة في كل سطر)<textarea value={customGross} onChange={(e) => setCustomGross(e.target.value)} rows={3} style={{ ...control, resize: 'vertical' }} /></label>
      <Field label="رابط المرجع العلمي HTTPS *" value={customSource} onChange={setCustomSource} placeholder="https://..." />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        <button type="button" style={action(true)} onClick={addCustomDisease}><Plus size={14} /> {editingDiseaseId ? 'حفظ تعديل المسودة' : 'إضافة كمسودة'}</button>
        {editingDiseaseId && <button type="button" style={action()} onClick={() => { setEditingDiseaseId(null); setCustomName(''); setCustomNameEn(''); setCustomAgent(''); setCustomAge(''); setCustomSummary(''); setCustomClinical(''); setCustomGross(''); setCustomSource(''); }}>إلغاء التعديل</button>}
        <button type="button" style={action()} onClick={exportWorkspace}><Download size={14} /> تصدير قاعدة العمل</button>
        <button type="button" style={action()} onClick={() => importRef.current?.click()}><Upload size={14} /> استيراد نسخة</button>
        <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={(e) => void importWorkspace(e.target.files?.[0])} />
      </div>
      {importError && <p role="status" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{importError}</p>}
      <div style={{ display: 'grid', gap: 7 }}>
        <strong style={{ fontSize: 12 }}>المسودات المحلية ({workspace.customDiseases.length})</strong>
        {workspace.customDiseases.map((disease) => <article key={disease.id} style={{ ...panel, background: 'var(--bg)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><strong style={{ fontSize: 12 }}>{disease.name}</strong><span style={{ display: 'flex', gap: 5 }}><button type="button" style={action()} onClick={() => { setEditingDiseaseId(disease.id); setCustomName(disease.name); setCustomNameEn(disease.nameEn); setCustomGroup(disease.group); setCustomAgent(disease.agent); setCustomHosts(disease.hosts); setCustomAge(disease.age); setCustomSummary(disease.summary); setCustomClinical(disease.clinicalFindings.join('\n')); setCustomGross(disease.grossLesions.join('\n')); setCustomSource(disease.sourceUrl); setTab('admin'); }}>تعديل</button><button type="button" style={action()} onClick={() => deleteCustomDisease(disease.id)}><Trash2 size={13} /> حذف</button></span></div>
          <p style={{ margin: '5px 0', fontSize: 11 }}>{disease.summary}</p><div style={{ fontSize: 10, lineHeight: 1.8 }}>سريري: {disease.clinicalFindings.join('؛ ') || '—'}<br />عياني: {disease.grossLesions.join('؛ ') || '—'}</div>
          <a href={disease.sourceUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontSize: 10 }}>فتح المرجع</a>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginTop: 5 }}>مسودة غير مراجعة · لا تدخل في الترتيب التشخيصي</small>
        </article>)}
      </div>
    </>}
    <footer style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', borderTop: '1px solid var(--border)', paddingTop: 9 }}>
      <small style={{ color: 'var(--text-muted)', fontSize: 10 }}>الإصدار 1 · حفظ محلي مع مزامنة سحابية اختيارية يدوية</small>
      <button type="button" style={action()} onClick={exportWorkspace}><Download size={13} /> تصدير كل البيانات</button>
    </footer>
  </section>;
};
