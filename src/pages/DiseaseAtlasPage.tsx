import React, { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Search, Image as ImageIcon, Microscope, ShieldCheck, Filter, ArrowRight,
  BookOpen, AlertTriangle, ExternalLink,
} from 'lucide-react';
import { DISEASE_ATLAS_SOURCES, DISEASE_ATLAS_IMAGES } from '../data/diseaseAtlasSources';

type Domain = 'poultry' | 'livestock';
type Disease = {
  id: string;
  name: string;
  en: string;
  group: string;
  species: string;
  summary: string;
  tags: string[];
  status: 'seed' | 'review';
  signs: string[];
  lesions: string[];
  differentials: string[];
  tests: string[];
};

const poultry: Disease[] = [
  { id: 'newcastle', name: 'مرض النيوكاسل', en: 'Newcastle disease', group: 'فيروسي', species: 'الدجاج', summary: 'مرض فيروسي قد تظهر معه علامات تنفسية وعصبية وهضمية بدرجات متفاوتة.', tags: ['تنفسي', 'عصبي', 'إسهال'], status: 'seed', signs: ['خمول وانخفاض استهلاك العلف', 'علامات تنفسية متفاوتة', 'قد تظهر علامات عصبية أو إسهال أخضر'], lesions: ['قد توجد احتقانات أو نزوف نقطية في مواضع مختلفة', 'قد تظهر آفات في الجهاز التنفسي أو الهضمي حسب العترة'], differentials: ['إنفلونزا الطيور', 'التهاب الشعب الهوائية المعدي', 'عدوى الإشريكية القولونية'], tests: ['RT-PCR وفق بروتوكول معتمد', 'العزل والتوصيف في المختبر المرجعي'] },
  { id: 'avian-influenza', name: 'إنفلونزا الطيور', en: 'Avian influenza', group: 'فيروسي', species: 'الدجاج والطيور', summary: 'مرض فيروسي مهم وبائيًا؛ لا يعتمد تأكيده على الصورة أو الأعراض وحدها.', tags: ['تنفسي', 'نزف', 'وذمة', 'نفوق'], status: 'seed', signs: ['نفوق مفاجئ أو ارتفاع النفوق', 'خمول وانخفاض إنتاج البيض', 'زرقة أو وذمة في الرأس والعرف في بعض الحالات'], lesions: ['نزوف ووذمات قد تتباين بين الحالات', 'احتقان أو نزف في الأعضاء الداخلية'], differentials: ['النيوكاسل', 'الكوليرا الطيرية', 'الإنتان البكتيري'], tests: ['إبلاغ الجهات البيطرية المختصة عند الاشتباه', 'اختبارات جزيئية في مختبر معتمد'] },
  { id: 'ib', name: 'التهاب الشعب الهوائية المعدي', en: 'Infectious bronchitis', group: 'فيروسي', species: 'الدجاج', summary: 'عدوى تنفسية قد ترتبط بتغيرات كلوية أو تناسلية حسب العترة والعمر.', tags: ['تنفسي', 'كلوي', 'تناسلي'], status: 'seed', signs: ['عطس وخرخرة وإفرازات تنفسية', 'انخفاض إنتاج البيض أو تغير جودته', 'قد تظهر علامات كلوية في بعض العترات'], lesions: ['التهاب أو إفرازات في القصبة الهوائية', 'تضخم أو شحوب الكلى في بعض الصور الكلوية'], differentials: ['الميكوبلازما', 'النيوكاسل', 'التهاب الحنجرة والقصبة الهوائية المعدي'], tests: ['RT-PCR مع تفسير النتيجة حسب العترة والتاريخ'] },
  { id: 'gumboro', name: 'مرض الجمبورو', en: 'Infectious bursal disease', group: 'فيروسي', species: 'الدجاج', summary: 'يؤثر أساسًا في جراب فابريشيوس وقد يسبب تثبيطًا مناعيًا.', tags: ['جراب فابريشيوس', 'مناعي', 'نزف عضلي'], status: 'seed', signs: ['خمول وريش منفوش', 'إسهال مائي وجفاف', 'تفاوت النفوق حسب العمر والمناعة'], lesions: ['تغير حجم ولون جراب فابريشيوس', 'نزوف عضلية في بعض الحالات'], differentials: ['النيوكاسل', 'التسممات', 'عدوى فيروسية مثبطة للمناعة'], tests: ['فحص جراب فابريشيوس نسيجيًا', 'اختبارات المستضد أو RT-PCR حسب الحالة'] },
  { id: 'coccidiosis', name: 'الكوكسيديا', en: 'Coccidiosis', group: 'طفيلي', species: 'الدجاج', summary: 'تختلف الآفات باختلاف نوع الإيميريا وموقعها؛ قد تظهر آفات معوية أو أعورية.', tags: ['أمعاء', 'أعور', 'دم'], status: 'review', signs: ['إسهال متفاوت وقد يكون دمويًا', 'ضعف النمو وتفاوت الأوزان', 'خمول وانخفاض استهلاك العلف'], lesions: ['تحدد الآفات حسب نوع Eimeria وموقعها', 'قد تظهر نزوف أو سماكة أو محتويات مخاطية بالأمعاء أو الأعور'], differentials: ['التهاب الأمعاء النخري', 'الهيستوموناس', 'أسباب النزف المعوي الأخرى'], tests: ['تقييم الآفات وموقعها وفق دليل موحد', 'عد الأكياس البيضية مع مراعاة حدود الاختبار'] },
  { id: 'mycoplasmosis', name: 'الميكوبلازما التنفسية', en: 'Mycoplasmosis', group: 'بكتيري', species: 'الدجاج', summary: 'قد تسبب التهابًا تنفسيًا مزمنًا وتتداخل مع عدوى أخرى.', tags: ['تنفسي', 'أكياس هوائية'], status: 'seed', signs: ['عطس وسعال وخرخرة', 'بطء نمو وتفاوت القطيع', 'تفاقم الأعراض مع العدوى المصاحبة'], lesions: ['التهاب الأكياس الهوائية بدرجات متفاوتة', 'قد يصاحبها التهاب جيوب تحت الحجاج في الديك الرومي'], differentials: ['الإشريكية القولونية', 'التهاب الشعب الهوائية المعدي', 'النيوكاسل'], tests: ['PCR أو عزل متخصص مع ربط النتيجة بالأعراض'] },
  { id: 'colibacillosis', name: 'عدوى الإشريكية القولونية', en: 'Colibacillosis', group: 'بكتيري', species: 'الدجاج', summary: 'قد ترتبط بالتهاب الأكياس الهوائية والتهاب التامور أو محيط الكبد.', tags: ['أكياس هوائية', 'فبرين', 'كبد', 'قلب'], status: 'seed', signs: ['خمول وتراجع النمو', 'علامات تنفسية أو تسمم دموي', 'قد تظهر حالات التهاب السرة في الكتاكيت'], lesions: ['التهاب أكياس هوائية', 'ترسبات فبرينية على الكبد أو التامور', 'التهاب مصليات متعدد'], differentials: ['الميكوبلازما مع عدوى ثانوية', 'السالمونيلا', 'الباستريلا'], tests: ['زرع بكتيري من موضع مناسب قبل العلاج', 'اختبار الحساسية للمضادات عند الحاجة'] },
  { id: 'clostridiosis', name: 'التهاب الأمعاء النخري', en: 'Necrotic enteritis', group: 'بكتيري', species: 'الدجاج', summary: 'مرض معوي قد تظهر معه لويحات أو غشاء نخري على مخاطية الأمعاء.', tags: ['أمعاء', 'نخر'], status: 'seed', signs: ['خمول وانخفاض استهلاك العلف', 'إسهال وقد يرتفع النفوق', 'تراجع سريع في الأداء'], lesions: ['مخاطية أمعاء هشة أو متقرحة', 'غشاء نخري أو مظهر يشبه المنشفة'], differentials: ['الكوكسيديا', 'السالمونيلا', 'التهاب أمعاء غير نوعي'], tests: ['فحص الآفات مع العزل أو الاختبارات المناسبة', 'تفسير PCR بحذر مع الصورة المرضية'] },
];

const livestock: Disease[] = [
  { id: 'mastitis', name: 'التهاب الضرع', en: 'Mastitis', group: 'التهاب/عدوى', species: 'الأبقار والجاموس', summary: 'تقييم الضرع والحليب والحالة العامة مع ضرورة الفحص والاختبارات المناسبة.', tags: ['ضرع', 'حليب', 'تورم'], status: 'review', signs: ['تغير الحليب أو وجود تكتلات', 'سخونة أو ألم أو تورم الضرع', 'قد تظهر حمى أو فقد شهية في الحالات الجهازية'], lesions: ['تغيرات التهابية في نسيج الضرع', 'خراجات أو نخر في بعض الصور الشديدة'], differentials: ['رضوض الضرع', 'وذمة الضرع', 'التهاب جلدي أو خراج موضعي'], tests: ['CMT أو SCC', 'زرع عينة حليب مأخوذة بطريقة صحيحة'] },
  { id: 'ketosis', name: 'الكيتوزيس', en: 'Ketosis', group: 'أيضي', species: 'الأبقار والجاموس', summary: 'اضطراب أيضي يرتبط غالبًا ببداية موسم الحليب ويحتاج تقييمًا أيضيًا.', tags: ['أيضي', 'إنتاج اللبن', 'شهية'], status: 'seed', signs: ['انخفاض الشهية خصوصًا للعلف المركز', 'انخفاض إنتاج اللبن', 'رائحة أسيتون أحيانًا أو علامات عصبية في صور نادرة'], lesions: ['لا توجد آفة تشريحية عيانية نوعية يعتمد عليها وحدها'], differentials: ['انزياح المنفحة', 'نقص الكالسيوم', 'التهاب الرحم أو الضرع'], tests: ['قياس BHBA في الدم أو الحليب', 'تقييم NEFA والطاقة والتاريخ الإنتاجي'] },
  { id: 'milk-fever', name: 'حمى اللبن', en: 'Hypocalcemia', group: 'أيضي', species: 'الأبقار والجاموس', summary: 'نقص كالسيوم الدم حول الولادة؛ التشخيص يعتمد على التاريخ والفحص وقياس الكالسيوم.', tags: ['ولادة', 'كالسيوم', 'عصبي'], status: 'seed', signs: ['ضعف عضلي ورعشة', 'ترنح ثم رقود في الحالات المتقدمة', 'برودة الأطراف وانخفاض الوعي'], lesions: ['لا توجد آفة تشريحية عيانية نوعية'], differentials: ['نقص المغنيسيوم', 'الكيتوزيس', 'إصابات الأعصاب أو العضلات بعد الولادة'], tests: ['قياس كالسيوم الدم', 'تقييم المغنيسيوم والفوسفور حسب الحالة'] },
  { id: 'bloat', name: 'النفاخ', en: 'Rumen tympany', group: 'هضمي', species: 'الأبقار والجاموس', summary: 'تمدّد الكرش بالغاز؛ حالة قد تكون طارئة وتتطلب تقييمًا سريعًا.', tags: ['كرش', 'هضمي', 'طارئ'], status: 'seed', signs: ['انتفاخ واضح بالخاصرة اليسرى', 'ضيق تنفس وقلق', 'تدهور سريع في الحالات الشديدة'], lesions: ['تمدد الكرش بالغاز أو الرغوة', 'ضغط أحشاء البطن والحجاب الحاجز'], differentials: ['انسداد المريء', 'امتلاء الكرش الحاد', 'استسقاء أو تمدد بطني لأسباب أخرى'], tests: ['فحص سريري عاجل وتحديد نوع النفاخ', 'تقييم سبب الانسداد أو الرغوة'] },
  { id: 'pneumonia', name: 'المعقّد التنفسي', en: 'Bovine respiratory disease', group: 'تنفسي', species: 'الأبقار والجاموس', summary: 'مجموعة أسباب وعوامل متداخلة؛ لا يصح اختزالها في مسبب واحد.', tags: ['رئة', 'تنفسي', 'حمى'], status: 'seed', signs: ['حمى وخمول', 'سعال وإفرازات أنفية', 'زيادة معدل التنفس وصعوبة التنفس'], lesions: ['تصلد رئوي وتوزع فصي أو قحفي بطني', 'التهاب قصبي أو جنبي بدرجات مختلفة'], differentials: ['الاستنشاق الرئوي', 'السل', 'الآفات الطفيلية أو الفطرية'], tests: ['عينة تنفسية مناسبة للزرع أو PCR', 'تشريح مرضي مع التاريخ الوبائي'] },
  { id: 'lumpy-skin', name: 'الجلد العقدي', en: 'Lumpy skin disease', group: 'فيروسي', species: 'الأبقار', summary: 'مرض فيروسي يتميز بعقيدات جلدية وقد تصاحبه علامات جهازية.', tags: ['جلد', 'عقد', 'حمى'], status: 'review', signs: ['عقيدات جلدية صلبة', 'حمى وتضخم عقد لمفاوية', 'وذمة وانخفاض إنتاج اللبن أحيانًا'], lesions: ['عقيدات تشمل الجلد والأدمة وقد تمتد للأنسجة', 'تغيرات وعائية والتهابية في بعض الحالات'], differentials: ['الجدري الكاذب', 'الحساسية ولسعات الحشرات', 'أمراض جلدية عقدية أخرى'], tests: ['PCR من خزعة أو قشرة أو عينة مناسبة', 'الإبلاغ وفق اللوائح المحلية'] },
];

type AtlasCase = { id: string; title: string; domain: Domain; tags: string[]; note: string; diseaseIds: string[] };
const mixed: AtlasCase[] = [
  { id: 'respiratory-complex', title: 'مجموعة مقارنة: العلامات التنفسية', domain: 'poultry', tags: ['احتقان', 'التهاب أكياس هوائية', 'إفرازات'], diseaseIds: ['newcastle', 'avian-influenza', 'mycoplasmosis', 'colibacillosis'], note: 'مجموعة تعليمية للمقارنة بين احتمالات مختلفة. لا توجد صورة حالة موحدة موثقة لهذه المجموعة حتى الآن.' },
  { id: 'fibrinous-polyserositis', title: 'مجموعة مقارنة: الترسبات الفبرينية', domain: 'poultry', tags: ['فبرين على الكبد', 'التهاب التامور', 'أكياس هوائية'], diseaseIds: ['colibacillosis'], note: 'هذه الآفات قد تتوافق مع عدوى بكتيرية جهازية، لكن لا تكفي وحدها لتحديد المسبب.' },
  { id: 'enteric-bloody', title: 'مجموعة مقارنة: الآفات المعوية والنزف', domain: 'poultry', tags: ['نزف أعوري', 'محتوى دموي', 'تلف مخاطي'], diseaseIds: ['coccidiosis', 'clostridiosis'], note: 'صورة الكوكسيديا المعروضة مرجع بصري للآفة، وليست توثيقًا لحالة مزرعة أو دليلًا منفردًا على التشخيص.' },
  { id: 'periparturient', title: 'مجموعة مقارنة: اضطرابات حول الولادة', domain: 'livestock', tags: ['ضعف', 'رقود', 'انخفاض شهية'], diseaseIds: ['ketosis', 'milk-fever', 'mastitis'], note: 'للمقارنة بين الاضطرابات الأيضية ومضاعفات ما بعد الولادة؛ يلزم التاريخ والفحص والاختبارات للتمييز.' },
];

const licenseLabel: Record<string, string> = {
  'CC0': 'CC0',
  'CC-BY': 'CC BY',
  'CC-BY-SA': 'CC BY-SA',
  'public-domain': 'ملكية عامة',
  'written-permission': 'إذن كتابي',
  'external-reference-only': 'مرجع خارجي فقط',
  pending: 'قيد التحقق',
};

export const DiseaseAtlasPage: React.FC = () => {
  const location = useLocation();
  const { id } = useParams<{ id?: string }>();
  const domain: Domain = location.pathname.startsWith('/livestock') ? 'livestock' : 'poultry';
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('الكل');
  const [tab, setTab] = useState<'diseases' | 'cases'>('diseases');
  const records = domain === 'poultry' ? poultry : livestock;
  const selected = records.find((item) => item.id === id);
  const groups = ['الكل', ...Array.from(new Set(records.map((item) => item.group)))];

  const filtered = useMemo(() => records.filter((item) => {
    const searchable = [item.name, item.en, item.summary, item.species, ...item.tags, ...item.signs, ...item.lesions, ...item.differentials].join(' ').toLocaleLowerCase();
    return (group === 'الكل' || item.group === group) && searchable.includes(query.trim().toLocaleLowerCase());
  }), [records, group, query]);

  const domainImages = DISEASE_ATLAS_IMAGES.filter((image) => image.domain === domain);
  const diseaseImages = selected ? domainImages.filter((image) => image.diseaseIds.includes(selected.id)) : [];
  const cases = mixed.filter((item) => item.domain === domain);

  return (
    <main className="page-container" dir="rtl" style={{ maxWidth: 1220, margin: '0 auto', padding: '24px 18px' }}>
      <Link to={domain === 'poultry' ? '/poultry' : '/livestock'} style={{ display: 'inline-flex', gap: 7, alignItems: 'center', color: 'var(--accent)', fontWeight: 800, textDecoration: 'none' }}>
        <ArrowRight size={17} /> الرجوع للقسم
      </Link>

      <header style={{ padding: '28px 24px', marginTop: 16, borderRadius: 22, background: 'linear-gradient(125deg,#123b32,#176b57)', color: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, fontWeight: 800, opacity: .85 }}><Microscope size={19} /> COCK · ATLAS</div>
        <h1 style={{ fontSize: 'clamp(1.7rem,4vw,2.5rem)', margin: '12px 0 8px' }}>{domain === 'poultry' ? 'أطلس أمراض وصور الدواجن' : 'أطلس أمراض وصور الإنتاج الحيواني'}</h1>
        <p style={{ maxWidth: 760, lineHeight: 1.9, margin: 0 }}>موسوعة منظمة حسب المرض والعضو والآفة، مع مساحة للمقارنة بين الحالات متعددة العلامات. الصور المرجعية لا تُعامل كتشخيص نهائي ولا تُنسب إلى مزرعة دون توثيق.</p>
        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', marginTop: 18 }}>
          <span style={heroPill}>ملفات مرضية مستقلة</span><span style={heroPill}>بحث بالآفات والأعضاء</span><span style={heroPill}>توثيق مصدر وترخيص الصور</span>
        </div>
      </header>

      {!id && (
        <div style={{ display: 'flex', gap: 8, margin: '22px 0 14px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setTab('diseases')} style={tabStyle(tab === 'diseases')}>الأمراض حسب التصنيف</button>
          <button type="button" onClick={() => setTab('cases')} style={tabStyle(tab === 'cases')}>حالات ومجموعات متعددة الآفات</button>
        </div>
      )}

      {id && selected ? (
        <section style={{ marginTop: 22 }}>
          <div style={card}>
            <span style={tag}>{selected.group} · {selected.species}</span>
            <h2>{selected.name}</h2>
            <p>{selected.summary}</p>
            <div style={grid}>
              <section><h3>العلامات الإكلينيكية</h3><ul>{selected.signs.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section><h3>الآفات التشريحية المحتملة</h3><ul>{selected.lesions.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section><h3>التشخيصات التفريقية</h3><ul>{selected.differentials.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section><h3>الفحوصات والتأكيد</h3><ul>{selected.tests.map((item) => <li key={item}>{item}</li>)}</ul></section>
            </div>

            <section style={{ marginTop: 24 }}>
              <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><ImageIcon size={19} /> معرض الصور الموثقة لهذا المرض ({diseaseImages.length})</h3>
              {diseaseImages.length ? (
                <div style={imageGrid}>
                  {diseaseImages.map((image) => (
                    <article key={image.id} style={imageCard}>
                      <a href={image.imageUrl} target="_blank" rel="noreferrer" aria-label={'فتح الصورة الأصلية: ' + image.title}>
                        <img src={image.imageUrl} alt={image.alt} loading="lazy" style={photo} />
                      </a>
                      <div style={{ padding: 13 }}>
                        <strong>{image.title}</strong>
                        <p style={smallText}>{image.caption}</p>
                        <div style={smallText}>النوع: {image.imageType === 'gross-lesion' ? 'آفة تشريحية' : image.imageType === 'clinical-farm' ? 'صورة سريرية ميدانية' : image.imageType}</div>
                        <div style={smallText}>المصدر/المصور: {image.creator || 'غير محدد'}</div>
                        <div style={smallText}>الترخيص: {licenseLabel[image.license] || image.license} {image.licenseVersion ? `(${image.licenseVersion})` : ''}</div>
                        {image.licenseUrl && <a href={image.licenseUrl} target="_blank" rel="noreferrer" style={sourceLink}>نص الترخيص <ExternalLink size={13} /></a>}
                        <a href={image.sourceUrl} target="_blank" rel="noreferrer" style={sourceLink}>صفحة المصدر والتحقق من الحقوق <ExternalLink size={13} /></a>
                        <div style={{ ...smallText, marginTop: 7 }}>التصنيف: {image.diagnosticConfidence === 'reference-image' ? 'صورة مرجعية وليست حالة مؤكدة' : image.diagnosticConfidence}</div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p style={mutedBox}>لا توجد صورة اجتازت التوثيق وربطها بهذا المرض حتى الآن. لن نضع صورة غير متحققة لمجرد ملء المعرض.</p>
              )}
            </section>
            <div style={{ marginTop: 20 }}><Link to={domain === 'poultry' ? '/poultry/diseases' : '/livestock/diseases'}>العودة لفهرس الأمراض</Link></div>
          </div>
        </section>
      ) : id ? (
        <div style={{ ...card, marginTop: 22 }}><h2>المرض غير موجود في هذا الفهرس</h2><Link to={domain === 'poultry' ? '/poultry/diseases' : '/livestock/diseases'}>العودة إلى فهرس الأمراض</Link></div>
      ) : tab === 'diseases' ? (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <label style={searchLabel}><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث باسم المرض أو العضو أو الآفة أو العلامة..." style={searchInput} /></label>
            <label style={filterLabel}><Filter size={17} /><select value={group} onChange={(event) => setGroup(event.target.value)} style={selectStyle}>{groups.map((item) => <option key={item}>{item}</option>)}</select></label>
          </div>
          <div style={diseaseGrid}>
            {filtered.map((disease) => {
              const count = domainImages.filter((image) => image.diseaseIds.includes(disease.id)).length;
              return (
                <Link key={disease.id} to={domain === 'poultry' ? `/poultry/diseases/${disease.id}` : `/livestock/diseases/${disease.id}`} style={{ ...card, textDecoration: 'none', color: 'var(--text)', display: 'block' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><span style={tag}>{disease.group}</span><span style={smallText}>ملف تأسيسي · قيد التوثيق</span></div>
                  <h2 style={{ fontSize: '1.15rem', margin: '14px 0 3px' }}>{disease.name}</h2>
                  <div style={smallText}>{disease.en} · {disease.species}</div>
                  <p style={{ lineHeight: 1.8, fontSize: '.92rem' }}>{disease.summary}</p>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{disease.tags.map((item) => <span key={item} style={tag}>{item}</span>)}</div>
                  <div style={{ marginTop: 15, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 7, alignItems: 'center', fontSize: 12, color: 'var(--text-muted)' }}><ImageIcon size={15} /> {count} صورة مرجعية مرتبطة · فتح الملف</div>
                </Link>
              );
            })}
          </div>
          {!filtered.length && <p>لا توجد نتائج مطابقة.</p>}
        </>
      ) : (
        <div style={diseaseGrid}>
          {cases.map((item) => {
            const relatedImages = domainImages.filter((image) => image.diseaseIds.some((diseaseId) => item.diseaseIds.includes(diseaseId)));
            return (
              <article key={item.id} style={card}>
                <h2 style={{ fontSize: '1.12rem' }}>{item.title}</h2>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{item.tags.map((value) => <span key={value} style={tag}>{value}</span>)}</div>
                <p style={{ fontSize: '.9rem', lineHeight: 1.8 }}>{item.note}</p>
                <div style={{ margin: '12px 0', fontSize: 12, color: 'var(--text-muted)' }}>أمراض تدخل في المقارنة: {item.diseaseIds.map((diseaseId) => records.find((disease) => disease.id === diseaseId)?.name).filter(Boolean).join('، ')}</div>
                {relatedImages.length > 0 ? (
                  <div style={imageGrid}>
                    {relatedImages.map((image) => (
                      <div key={image.id} style={imageCard}>
                        <a href={image.imageUrl} target="_blank" rel="noreferrer"><img src={image.imageUrl} alt={image.alt} loading="lazy" style={photo} /></a>
                        <div style={{ padding: 10 }}>
                          <strong style={{ fontSize: 13 }}>{image.title}</strong>
                          <div style={smallText}>{image.caption}</div>
                          <div style={smallText}>الترخيص: {licenseLabel[image.license] || image.license} {image.licenseVersion ? `(${image.licenseVersion})` : ''}</div>
                          {image.licenseUrl && <a href={image.licenseUrl} target="_blank" rel="noreferrer" style={sourceLink}>نص الترخيص <ExternalLink size={13} /></a>}
                          <a href={image.sourceUrl} target="_blank" rel="noreferrer" style={sourceLink}>صفحة المصدر <ExternalLink size={13} /></a>
                          <div style={{ ...smallText, marginTop: 5 }}>صورة مرجعية لمرض ضمن المقارنة، وليست صورة لحالة مركبة مؤكدة.</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <div style={mutedBox}>لا تتوفر صورة موثقة لهذه المجموعة حاليًا؛ المعروض هنا مقارنة تعليمية نصية فقط.</div>}
                <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start', fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}><AlertTriangle size={16} /> لا تستخدم هذه المجموعة لتأكيد التشخيص دون فحص الحالة والاختبارات المناسبة.</div>
              </article>
            );
          })}
        </div>
      )}

      <section style={{ marginTop: 24, padding: 18, border: '1px solid var(--border)', borderRadius: 16, background: 'var(--bg-elevated)' }}>
        <div style={{ display: 'flex', gap: 9, alignItems: 'center', fontWeight: 900 }}><ShieldCheck size={20} /> معيار اعتماد الصور</div>
        <p style={{ lineHeight: 1.9, marginBottom: 0 }}>لا تُوسم أي صورة بأنها حالة مؤكدة إلا بعد تسجيل المصدر وحقوق الاستخدام، والنوع والعمر والعضو والآفة، ومراجعة الوصف. الصور المرجعية تُعرض بوضوح على أنها مراجع وليست حالات مزرعة. الصور التي تجمع عدة آفات ستُربط بكل آفة على حدة فقط بعد مراجعة الدليل المصور. لا تُستخدم الصور وحدها لتأكيد الأمراض الوبائية أو المعدية.</p>
      </section>

      <section style={{ marginTop: 18, padding: 18, border: '1px solid var(--border)', borderRadius: 16, background: 'var(--bg-elevated)' }}>
        <h2 style={{ fontSize: '1.1rem', marginTop: 0 }}>مكتبة المصادر المصورة</h2>
        <p style={{ lineHeight: 1.8 }}>عدد الصور المرتبطة بهذا القسم: <strong>{domainImages.length}</strong>. الروابط التالية مراجع للمراجعة؛ وجود المصدر في القائمة لا يعني امتلاك حق نسخ كل صوره.</p>
        <div style={grid}>
          {DISEASE_ATLAS_SOURCES.filter((source) => source.scope === domain || source.scope === 'both').map((source) => (
            <a key={source.id} href={source.url} target="_blank" rel="noreferrer" style={{ ...card, color: 'var(--text)', textDecoration: 'none' }}>
              <strong>{source.title}</strong>
              <div style={smallText}>{source.organization}</div>
              <p style={{ fontSize: 13, lineHeight: 1.7 }}>{source.material}</p>
              <span style={{ fontSize: 12, display: 'inline-flex', gap: 5, alignItems: 'center', color: 'var(--accent)' }}>{source.note} <ExternalLink size={13} /></span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
};

const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,240px),1fr))', gap: 14 };
const diseaseGrid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,290px),1fr))', gap: 14 };
const imageGrid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,250px),1fr))', gap: 14 };
const heroPill: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', padding: '5px 10px', borderRadius: 999, background: 'rgba(255,255,255,.13)', fontSize: 12, fontWeight: 800 };
const tag: React.CSSProperties = { display: 'inline-flex', padding: '5px 9px', borderRadius: 8, background: 'var(--bg-subtle)', border: '1px solid var(--border)', fontSize: 12 };
const card: React.CSSProperties = { padding: 17, borderRadius: 16, border: '1px solid var(--border)', background: 'var(--bg-elevated)' };
const imageCard: React.CSSProperties = { overflow: 'hidden', borderRadius: 14, border: '1px solid var(--border)', background: 'var(--bg-elevated)' };
const photo: React.CSSProperties = { display: 'block', width: '100%', aspectRatio: '4 / 3', objectFit: 'contain', background: 'var(--bg-subtle)' };
const smallText: React.CSSProperties = { fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 };
const sourceLink: React.CSSProperties = { display: 'inline-flex', gap: 5, alignItems: 'center', marginTop: 8, color: 'var(--accent)', fontSize: 12, fontWeight: 800 };
const mutedBox: React.CSSProperties = { padding: 13, borderRadius: 10, border: '1px dashed var(--border)', color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.8 };
const searchLabel: React.CSSProperties = { flex: '1 1 260px', display: 'flex', alignItems: 'center', gap: 9, padding: '11px 13px', border: '1px solid var(--border)', borderRadius: 12, background: 'var(--bg-elevated)' };
const searchInput: React.CSSProperties = { border: 0, outline: 0, background: 'transparent', color: 'var(--text)', width: '100%', fontFamily: 'inherit' };
const filterLabel: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 12 };
const selectStyle: React.CSSProperties = { border: 0, background: 'transparent', color: 'var(--text)', fontFamily: 'inherit' };
const tabStyle = (active: boolean): React.CSSProperties => ({ border: active ? '1px solid var(--accent)' : '1px solid var(--border)', background: active ? 'var(--accent-soft)' : 'var(--bg-elevated)', color: 'var(--text)', borderRadius: 10, padding: '10px 14px', fontFamily: 'inherit', fontWeight: 800, cursor: 'pointer' });
