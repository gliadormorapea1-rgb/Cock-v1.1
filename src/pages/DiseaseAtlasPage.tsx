import React, { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Search, Image as ImageIcon, Microscope, ShieldCheck, Filter, ArrowRight,
  AlertTriangle, ExternalLink, BookOpen, Stethoscope,
} from 'lucide-react';
import { DISEASE_ATLAS_SOURCES, DISEASE_ATLAS_IMAGES } from '../data/diseaseAtlasSources';
import { LIVESTOCK_DISEASES, type LivestockDisease } from '../data/livestockDiseasesData';
import { LIVESTOCK_SPECIES } from '../data/livestockData';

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
  organs?: string[];
  signs: string[];
  lesions: string[];
  differentials: string[];
  tests: string[];
  agent?: string;
  transmission?: string[];
  prevention?: string[];
  vaccination?: string;
  zoonotic?: string;
  urgency?: LivestockDisease['urgency'];
  limitations?: string;
  sourceLinks?: { label: string; url: string }[];
  chapterSlug?: string;
};

const POULTRY_CHAPTER_LINKS: Record<string, string> = {
  newcastle: 'newcastle-disease',
  'avian-influenza': 'avian-influenza',
  ib: 'infectious-bronchitis',
  gumboro: 'gumboro-ibd',
  coccidiosis: 'coccidiosis',
  mycoplasmosis: 'mycoplasma-respiratory',
  colibacillosis: 'colibacillosis-respiratory',
  clostridiosis: 'necrotic-enteritis',
  histomoniasis: 'blackhead-histomoniasis',
  campylobacteriosis: 'campylobacter-infection',
  'fowl-cholera': 'fowl-cholera',
  ilt: 'infectious-laryngotracheitis',
  mareks: 'mareks-disease',
};

const LIVESTOCK_TO_ATLAS_ID: Record<string, string> = {
  fmd: 'foot-and-mouth',
  lsd: 'lumpy-skin',
  'mastitis-cattle': 'mastitis',
  'bovine-anaplasmosis': 'anaplasmosis',
};

const CATEGORY_TO_GROUP: Record<LivestockDisease['category'], string> = {
  viral: 'فيروسي',
  bacterial_toxin: 'بكتيري/سموم',
  metabolic: 'أيضي',
  parasitic: 'طفيلي',
  other: 'أخرى',
};

const URGENCY_LABEL: Record<LivestockDisease['urgency'], string> = {
  emergency: 'اشتباه طارئ',
  high: 'يحتاج تدخلًا سريعًا',
  routine: 'متابعة بيطرية',
};

const formatSpecies = (ids: LivestockDisease['speciesIds']) =>
  ids.map((sid) => LIVESTOCK_SPECIES.find((s) => s.id === sid)?.name ?? sid).join(' و');

const AtlasPhoto: React.FC<{ imageUrl: string; alt: string; title: string }> = ({ imageUrl, alt, title }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div style={{ ...photo, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 14, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
        <ImageIcon size={24} opacity={0.6} />
        <span>تعذّر تحميل المعاينة الخارجية حاليًا</span>
        <span style={{ fontSize: 11 }}>{title}</span>
      </div>
    );
  }
  return <img src={imageUrl} alt={alt} loading="lazy" referrerPolicy="no-referrer" style={photo} onError={() => setFailed(true)} />;
};

const poultry: Disease[] = [
  { id: 'newcastle', name: 'مرض النيوكاسل', en: 'Newcastle disease', group: 'فيروسي', species: 'الدجاج', summary: 'مرض فيروسي قد تظهر معه علامات تنفسية وعصبية وهضمية بدرجات متفاوتة.', tags: ['تنفسي', 'عصبي', 'إسهال'], organs: ["القصبة الهوائية","الأمعاء","الدماغ"], status: 'seed', signs: ['خمول وانخفاض استهلاك العلف', 'علامات تنفسية متفاوتة', 'قد تظهر علامات عصبية أو إسهال أخضر'], lesions: ['قد توجد احتقانات أو نزوف نقطية في مواضع مختلفة', 'قد تظهر آفات في الجهاز التنفسي أو الهضمي حسب العترة'], differentials: ['إنفلونزا الطيور', 'التهاب الشعب الهوائية المعدي', 'عدوى الإشريكية القولونية'], tests: ['RT-PCR وفق بروتوكول معتمد', 'العزل والتوصيف في المختبر المرجعي'] },
  { id: 'avian-influenza', name: 'إنفلونزا الطيور', en: 'Avian influenza', group: 'فيروسي', species: 'الدجاج والطيور', summary: 'مرض فيروسي مهم وبائيًا؛ لا يعتمد تأكيده على الصورة أو الأعراض وحدها.', tags: ['تنفسي', 'نزف', 'وذمة', 'نفوق'], organs: ["الجهاز التنفسي","الكبد","الطحال","القلب","العرف والدلايات"], status: 'seed', signs: ['نفوق مفاجئ أو ارتفاع النفوق', 'خمول وانخفاض إنتاج البيض', 'زرقة أو وذمة في الرأس والعرف في بعض الحالات'], lesions: ['نزوف ووذمات قد تتباين بين الحالات', 'احتقان أو نزف في الأعضاء الداخلية'], differentials: ['النيوكاسل', 'الكوليرا الطيرية', 'الإنتان البكتيري'], tests: ['إبلاغ الجهات البيطرية المختصة عند الاشتباه', 'اختبارات جزيئية في مختبر معتمد'] },
  { id: 'ib', name: 'التهاب الشعب الهوائية المعدي', en: 'Infectious bronchitis', group: 'فيروسي', species: 'الدجاج', summary: 'عدوى تنفسية قد ترتبط بتغيرات كلوية أو تناسلية حسب العترة والعمر.', tags: ['تنفسي', 'كلوي', 'تناسلي'], organs: ["القصبة الهوائية","الكلى","قناة البيض"], status: 'seed', signs: ['عطس وخرخرة وإفرازات تنفسية', 'انخفاض إنتاج البيض أو تغير جودته', 'قد تظهر علامات كلوية في بعض العترات'], lesions: ['التهاب أو إفرازات في القصبة الهوائية', 'تضخم أو شحوب الكلى في بعض الصور الكلوية'], differentials: ['الميكوبلازما', 'النيوكاسل', 'التهاب الحنجرة والقصبة الهوائية المعدي'], tests: ['RT-PCR مع تفسير النتيجة حسب العترة والتاريخ'] },
  { id: 'gumboro', name: 'مرض الجمبورو', en: 'Infectious bursal disease', group: 'فيروسي', species: 'الدجاج', summary: 'يؤثر أساسًا في جراب فابريشيوس وقد يسبب تثبيطًا مناعيًا.', tags: ['جراب فابريشيوس', 'مناعي', 'نزف عضلي'], organs: ["جراب فابريشيوس","العضلات"], status: 'seed', signs: ['خمول وريش منفوش', 'إسهال مائي وجفاف', 'تفاوت النفوق حسب العمر والمناعة'], lesions: ['تغير حجم ولون جراب فابريشيوس', 'نزوف عضلية في بعض الحالات'], differentials: ['النيوكاسل', 'التسممات', 'عدوى فيروسية مثبطة للمناعة'], tests: ['فحص جراب فابريشيوس نسيجيًا', 'اختبارات المستضد أو RT-PCR حسب الحالة'] },
  { id: 'coccidiosis', name: 'الكوكسيديا', en: 'Coccidiosis', group: 'طفيلي', species: 'الدجاج', summary: 'تختلف الآفات باختلاف نوع الإيميريا وموقعها؛ قد تظهر آفات معوية أو أعورية.', tags: ['أمعاء', 'أعور', 'دم'], organs: ["الأعوران","الأمعاء الدقيقة","الأمعاء الوسطى"], status: 'review', signs: ['إسهال متفاوت وقد يكون دمويًا', 'ضعف النمو وتفاوت الأوزان', 'خمول وانخفاض استهلاك العلف'], lesions: ['تحدد الآفات حسب نوع Eimeria وموقعها', 'قد تظهر نزوف أو سماكة أو محتويات مخاطية بالأمعاء أو الأعور'], differentials: ['التهاب الأمعاء النخري', 'الهيستوموناس', 'أسباب النزف المعوي الأخرى'], tests: ['تقييم الآفات وموقعها وفق دليل موحد', 'عد الأكياس البيضية مع مراعاة حدود الاختبار'] },
  { id: 'mycoplasmosis', name: 'الميكوبلازما التنفسية', en: 'Mycoplasmosis', group: 'بكتيري', species: 'الدجاج', summary: 'قد تسبب التهابًا تنفسيًا مزمنًا وتتداخل مع عدوى أخرى.', tags: ['تنفسي', 'أكياس هوائية'], organs: ["الأكياس الهوائية","الجيوب تحت الحجاج","القصبة الهوائية"], status: 'seed', signs: ['عطس وسعال وخرخرة', 'بطء نمو وتفاوت القطيع', 'تفاقم الأعراض مع العدوى المصاحبة'], lesions: ['التهاب الأكياس الهوائية بدرجات متفاوتة', 'قد يصاحبها التهاب جيوب تحت الحجاج في الديك الرومي'], differentials: ['الإشريكية القولونية', 'التهاب الشعب الهوائية المعدي', 'النيوكاسل'], tests: ['PCR أو عزل متخصص مع ربط النتيجة بالأعراض'] },
  { id: 'colibacillosis', name: 'عدوى الإشريكية القولونية', en: 'Colibacillosis', group: 'بكتيري', species: 'الدجاج', summary: 'قد ترتبط بالتهاب الأكياس الهوائية والتهاب التامور أو محيط الكبد.', tags: ['أكياس هوائية', 'فبرين', 'كبد', 'قلب'], organs: ["الأكياس الهوائية","الكبد","التامور","القلب"], status: 'seed', signs: ['خمول وتراجع النمو', 'علامات تنفسية أو تسمم دموي', 'قد تظهر حالات التهاب السرة في الكتاكيت'], lesions: ['التهاب أكياس هوائية', 'ترسبات فبرينية على الكبد أو التامور', 'التهاب مصليات متعدد'], differentials: ['الميكوبلازما مع عدوى ثانوية', 'السالمونيلا', 'الباستريلا'], tests: ['زرع بكتيري من موضع مناسب قبل العلاج', 'اختبار الحساسية للمضادات عند الحاجة'] },
  { id: 'clostridiosis', name: 'التهاب الأمعاء النخري', en: 'Necrotic enteritis', group: 'بكتيري', species: 'الدجاج', summary: 'مرض معوي قد تظهر معه لويحات أو غشاء نخري على مخاطية الأمعاء.', tags: ['أمعاء', 'نخر'], organs: ["الأمعاء الدقيقة","اللفائفي","الاثنا عشر"], status: 'seed', signs: ['خمول وانخفاض استهلاك العلف', 'إسهال وقد يرتفع النفوق', 'تراجع سريع في الأداء'], lesions: ['مخاطية أمعاء هشة أو متقرحة', 'غشاء نخري أو مظهر يشبه المنشفة'], differentials: ['الكوكسيديا', 'السالمونيلا', 'التهاب أمعاء غير نوعي'], tests: ['فحص الآفات مع العزل أو الاختبارات المناسبة', 'تفسير PCR بحذر مع الصورة المرضية'] },

  { id: 'histomoniasis', name: 'مرض الرأس الأسود (الهيستوموناس)', en: 'Histomoniasis / Blackhead disease', group: 'طفيلي', species: 'الدجاج الرومي والدجاج', summary: 'مرض طفيلي يصيب الأعورين والكبد؛ تختلف شدة الإصابة وقابلية الأنواع، ولا تكفي آفة واحدة لتأكيده.', tags: ['أعور', 'كبد', 'نخر', 'طفيلي'], organs: ['الأعوران', 'الكبد'], status: 'review', signs: ['خمول وفقد شهية', 'إسهال أصفر كبريتي قد يظهر في بعض الحالات', 'هزال وانخفاض النمو'], lesions: ['التهاب أعوري نخري مع سماكة وجدار متغير', 'بؤر نخرية دائرية أو غير منتظمة بالكبد في بعض الحالات'], differentials: ['الكوكسيديا الأعورية', 'السالمونيلا', 'التهاب الأمعاء البكتيري'], tests: ['فحص الآفات مع تأكيد مخبري مناسب', 'تقييم وجود الطفيل والسياق الوبائي'] },
  { id: 'campylobacteriosis', name: 'عدوى الكامبيلوباكتر', en: 'Campylobacteriosis', group: 'بكتيري', species: 'الدجاج والطيور', summary: 'قد توجد أنواع Campylobacter في الطيور دون مرض ظاهر؛ يجب التفريق بين حمل البكتيريا والمرض السريري.', tags: ['أمعاء', 'بكتيري', 'حمل دون أعراض'], organs: ['الأمعاء', 'الكبد'], status: 'seed', signs: ['قد لا تظهر علامات واضحة في الطيور', 'قد يحدث التهاب أمعاء أو تراجع أداء في ظروف معينة'], lesions: ['لا توجد آفة عيانية نوعية ثابتة يمكن الاعتماد عليها وحدها'], differentials: ['السالمونيلا', 'الإشريكية القولونية', 'التهاب الأمعاء النخري'], tests: ['زرع أو PCR من عينة مناسبة', 'تفسير النتيجة في ضوء الأعراض والآفات'] },
  { id: 'fowl-cholera', name: 'كوليرا الطيور', en: 'Fowl cholera', group: 'بكتيري', species: 'الدجاج والطيور', summary: 'عدوى Pasteurella multocida قد تظهر بصورة تسممية حادة أو عدوى مزمنة موضعية.', tags: ['تسمم دموي', 'كبد', 'تنفسي'], organs: ['الكبد', 'الرئة', 'المفاصل'], status: 'seed', signs: ['نفوق مفاجئ في الصورة الحادة', 'خمول وفقد شهية', 'تورم المفاصل أو الدلايات في بعض الصور المزمنة'], lesions: ['احتقان ونزوف نقطية قد تظهر في الصورة الحادة', 'بؤر نخرية صغيرة بالكبد في بعض الحالات', 'التهاب مفاصل أو مواضع موضعية مزمنة'], differentials: ['إنفلونزا الطيور', 'النيوكاسل', 'السالمونيلا والإشريكية القولونية'], tests: ['عزل بكتيري من طائر حديث النفوق أو موضع مناسب', 'اختبار الحساسية عند الحاجة'] },
  { id: 'ilt', name: 'التهاب الحنجرة والقصبة الهوائية المعدي', en: 'Infectious laryngotracheitis', group: 'فيروسي', species: 'الدجاج', summary: 'مرض فيروسي تنفسي؛ قد تتراوح الآفات من التهاب مخاطي إلى سدادات دموية أو مخاطية في الحالات الشديدة.', tags: ['حنجرة', 'قصبة هوائية', 'تنفسي', 'نزف'], organs: ['الحنجرة', 'القصبة الهوائية'], status: 'seed', signs: ['سعال ومد الرقبة وصعوبة التنفس', 'إفرازات تنفسية', 'قد يظهر مخاط مدمم في الحالات الشديدة'], lesions: ['التهاب ونزف في الحنجرة والقصبة', 'سدادات مخاطية أو دموية داخل القصبة في بعض الحالات'], differentials: ['جدري الطيور الدفتيري', 'النيوكاسل', 'إنفلونزا الطيور'], tests: ['PCR أو فحص نسيجي وفق البروتوكول المعتمد', 'ربط النتيجة بصورة الآفات والتاريخ التحصيني'] },
  { id: 'mareks', name: 'مرض الماريك', en: 'Marek disease', group: 'فيروسي', species: 'الدجاج', summary: 'مرض فيروسي ورمي/عصبي قد يسبب تضخم الأعصاب وأورامًا حشوية؛ لا تنفيه أو تثبته صورة منفردة.', tags: ['أعصاب', 'أورام', 'عين'], organs: ['العصب الوركي', 'الأعصاب الطرفية', 'الكبد', 'الطحال'], status: 'seed', signs: ['شلل غير متماثل أو وضعيات غير طبيعية للأطراف', 'فقد وزن', 'تغيرات قزحية أو بصرية في بعض الصور'], lesions: ['تضخم الأعصاب وفقدان مظهرها المخطط', 'أورام لمفاوية في أعضاء داخلية في بعض الصور'], differentials: ['اللوكوزيس اللمفاوي', 'نيوكاسل عصبي', 'إصابات الأعصاب ونقص الفيتامينات'], tests: ['فحص نسيجي للآفة', 'اختبارات جزيئية مع تفسيرها حسب حالة التحصين والعدوى'] },
]; 

const livestock: Disease[] = [
  { id: 'mastitis', name: 'التهاب الضرع', en: 'Mastitis', group: 'التهاب/عدوى', species: 'الأبقار والجاموس', summary: 'تقييم الضرع والحليب والحالة العامة مع ضرورة الفحص والاختبارات المناسبة.', tags: ['ضرع', 'حليب', 'تورم'], organs: ["الضرع","الحلمات"], status: 'review', signs: ['تغير الحليب أو وجود تكتلات', 'سخونة أو ألم أو تورم الضرع', 'قد تظهر حمى أو فقد شهية في الحالات الجهازية'], lesions: ['تغيرات التهابية في نسيج الضرع', 'خراجات أو نخر في بعض الصور الشديدة'], differentials: ['رضوض الضرع', 'وذمة الضرع', 'التهاب جلدي أو خراج موضعي'], tests: ['CMT أو SCC', 'زرع عينة حليب مأخوذة بطريقة صحيحة'] },
  { id: 'ketosis', name: 'الكيتوزيس', en: 'Ketosis', group: 'أيضي', species: 'الأبقار والجاموس', summary: 'اضطراب أيضي يرتبط غالبًا ببداية موسم الحليب ويحتاج تقييمًا أيضيًا.', tags: ['أيضي', 'إنتاج اللبن', 'شهية'], organs: ["الكبد","الدم"], status: 'seed', signs: ['انخفاض الشهية خصوصًا للعلف المركز', 'انخفاض إنتاج اللبن', 'رائحة أسيتون أحيانًا أو علامات عصبية في صور نادرة'], lesions: ['لا توجد آفة تشريحية عيانية نوعية يعتمد عليها وحدها'], differentials: ['انزياح المنفحة', 'نقص الكالسيوم', 'التهاب الرحم أو الضرع'], tests: ['قياس BHBA في الدم أو الحليب', 'تقييم NEFA والطاقة والتاريخ الإنتاجي'] },
  { id: 'milk-fever', name: 'حمى اللبن', en: 'Hypocalcemia', group: 'أيضي', species: 'الأبقار والجاموس', summary: 'نقص كالسيوم الدم حول الولادة؛ التشخيص يعتمد على التاريخ والفحص وقياس الكالسيوم.', tags: ['ولادة', 'كالسيوم', 'عصبي'], organs: ["الدم","العضلات","الأعصاب"], status: 'seed', signs: ['ضعف عضلي ورعشة', 'ترنح ثم رقود في الحالات المتقدمة', 'برودة الأطراف وانخفاض الوعي'], lesions: ['لا توجد آفة تشريحية عيانية نوعية'], differentials: ['نقص المغنيسيوم', 'الكيتوزيس', 'إصابات الأعصاب أو العضلات بعد الولادة'], tests: ['قياس كالسيوم الدم', 'تقييم المغنيسيوم والفوسفور حسب الحالة'] },
  { id: 'bloat', name: 'النفاخ', en: 'Rumen tympany', group: 'هضمي', species: 'الأبقار والجاموس', summary: 'تمدّد الكرش بالغاز؛ حالة قد تكون طارئة وتتطلب تقييمًا سريعًا.', tags: ['كرش', 'هضمي', 'طارئ'], organs: ["الكرش","المريء","الحجاب الحاجز"], status: 'seed', signs: ['انتفاخ واضح بالخاصرة اليسرى', 'ضيق تنفس وقلق', 'تدهور سريع في الحالات الشديدة'], lesions: ['تمدد الكرش بالغاز أو الرغوة', 'ضغط أحشاء البطن والحجاب الحاجز'], differentials: ['انسداد المريء', 'امتلاء الكرش الحاد', 'استسقاء أو تمدد بطني لأسباب أخرى'], tests: ['فحص سريري عاجل وتحديد نوع النفاخ', 'تقييم سبب الانسداد أو الرغوة'] },
  { id: 'pneumonia', name: 'المعقّد التنفسي', en: 'Bovine respiratory disease', group: 'تنفسي', species: 'الأبقار والجاموس', summary: 'مجموعة أسباب وعوامل متداخلة؛ لا يصح اختزالها في مسبب واحد.', tags: ['رئة', 'تنفسي', 'حمى'], organs: ["الرئة","القصبة الهوائية","غشاء الجنب"], status: 'seed', signs: ['حمى وخمول', 'سعال وإفرازات أنفية', 'زيادة معدل التنفس وصعوبة التنفس'], lesions: ['تصلد رئوي وتوزع فصي أو قحفي بطني', 'التهاب قصبي أو جنبي بدرجات مختلفة'], differentials: ['الاستنشاق الرئوي', 'السل', 'الآفات الطفيلية أو الفطرية'], tests: ['عينة تنفسية مناسبة للزرع أو PCR', 'تشريح مرضي مع التاريخ الوبائي'] },
  { id: 'lumpy-skin', name: 'الجلد العقدي', en: 'Lumpy skin disease', group: 'فيروسي', species: 'الأبقار', summary: 'مرض فيروسي يتميز بعقيدات جلدية وقد تصاحبه علامات جهازية.', tags: ['جلد', 'عقد', 'حمى'], organs: ["الجلد","العقد اللمفاوية","الأدمة"], status: 'review', signs: ['عقيدات جلدية صلبة', 'حمى وتضخم عقد لمفاوية', 'وذمة وانخفاض إنتاج اللبن أحيانًا'], lesions: ['عقيدات تشمل الجلد والأدمة وقد تمتد للأنسجة', 'تغيرات وعائية والتهابية في بعض الحالات'], differentials: ['الجدري الكاذب', 'الحساسية ولسعات الحشرات', 'أمراض جلدية عقدية أخرى'], tests: ['PCR من خزعة أو قشرة أو عينة مناسبة', 'الإبلاغ وفق اللوائح المحلية'] },

  { id: 'foot-and-mouth', name: 'الحمى القلاعية', en: 'Foot-and-mouth disease', group: 'فيروسي وبائي', species: 'الأبقار والجاموس', summary: 'مرض فيروسي شديد العدوى يصيب الحيوانات مشقوقة الظلف؛ الاشتباه يستلزم الإبلاغ الفوري واتباع تعليمات السلطات البيطرية.', tags: ['فم', 'حوافر', 'حويصلات', 'حمى'], organs: ['اللسان', 'اللثة', 'الضرع', 'الحافر'], status: 'review', signs: ['حمى وانخفاض الشهية', 'لعاب غزير وصعوبة المضغ', 'عرج وامتناع عن الحركة أو انخفاض اللبن'], lesions: ['حويصلات وتآكلات بالفم واللسان واللثة', 'آفات بين الظلفين أو على الحلمات', 'قد تظهر آفات عضلة القلب في صغار الحيوانات'], differentials: ['التهاب الفم الحويصلي حيث ينطبق', 'التهاب الضرع أو إصابات الفم والحافر', 'أسباب العرج غير المعدية'], tests: ['إبلاغ الطبيب والجهة البيطرية المختصة فور الاشتباه', 'تأكيد مخبري وفق إجراءات السلطة البيطرية؛ لا يعتمد التشخيص على الصورة وحدها'] },
  { id: 'haemorrhagic-septicaemia', name: 'التسمم الدموي النزفي', en: 'Haemorrhagic septicaemia', group: 'بكتيري وبائي', species: 'الأبقار والجاموس', summary: 'عدوى حادة مرتبطة بـ Pasteurella multocida؛ الجاموس والأبقار معرضة وقد تتطور الحالة سريعًا.', tags: ['تسمم دموي', 'وذمة', 'تنفسي', 'حمى'], organs: ['البلعوم', 'الرقبة', 'الرئة', 'العقد اللمفاوية'], status: 'review', signs: ['حمى وخمول شديد', 'تورم تحت الفك والرقبة في بعض الحالات', 'صعوبة تنفس وقد يحدث نفوق سريع'], lesions: ['وذمة تحت الجلد خاصة بمنطقة الرأس والرقبة', 'نزوف واحتقان بالأعضاء', 'التهاب رئوي أو تغيرات صدرية في بعض الحالات'], differentials: ['الجمرة الخبيثة', 'الحمى القلاعية', 'عدوى تنفسية بكتيرية حادة أخرى'], tests: ['التعامل مع النافق وفق تعليمات السلامة وعدم فتح الجثة عند الاشتباه بالجمرة الخبيثة', 'أخذ عينات وتأكيد مخبري بواسطة الجهة البيطرية'] },
  { id: 'bovine-babesiosis', name: 'البابيزيا (حمى القراد)', en: 'Bovine babesiosis', group: 'طفيلي دموي', species: 'الأبقار والجاموس', summary: 'مرض طفيلي منقول بالقراد وقد يسبب فقر دم وانحلال دم؛ الصورة السريرية تتأثر بالنوع والمناعة.', tags: ['قراد', 'فقر دم', 'يرقان', 'بول داكن'], organs: ['الدم', 'الطحال', 'الكبد', 'الكلى'], status: 'seed', signs: ['حمى وخمول', 'شحوب أو يرقان الأغشية المخاطية', 'بول أحمر أو بني في بعض الحالات'], lesions: ['فقر دم ويرقان', 'تضخم الطحال', 'تغير لون البول والأنسجة بسبب الهيموغلوبين في الحالات الشديدة'], differentials: ['الأنابلازما', 'الثايليريا', 'الهيموغلوبينوريا بعد الولادة'], tests: ['لطاخة دم وفحص طفيلي', 'PCR أو اختبارات مصلية حسب الإمكانات'] },
  { id: 'anaplasmosis', name: 'الأنابلازما', en: 'Bovine anaplasmosis', group: 'طفيلي دموي', species: 'الأبقار والجاموس', summary: 'عدوى كريات دم حمراء تسبب فقر دم انحلاليًا؛ يختلف ظهور الهيموغلوبين في البول عن البابيزيا.', tags: ['فقر دم', 'يرقان', 'قراد'], organs: ['الدم', 'الطحال', 'الكبد'], status: 'seed', signs: ['حمى وضعف وخمول', 'شحوب ثم يرقان', 'انخفاض إنتاج اللبن وفقد وزن'], lesions: ['فقر دم ويرقان', 'تضخم الطحال', 'قد يظهر احتقان أو تغيرات ثانوية مرتبطة بفقر الدم'], differentials: ['البابيزيا', 'الثايليريا', 'أسباب فقر الدم الأخرى'], tests: ['لطاخة دم مع تحديد العامل', 'PCR أو اختبار مصلي وفق المرحلة'] },
  { id: 'fasciolosis', name: 'الفاشيولا (ديدان الكبد)', en: 'Fasciolosis', group: 'طفيلي', species: 'الأبقار والجاموس', summary: 'عدوى ديدان كبدية تؤثر في القنوات الصفراوية وقد تسبب خسائر إنتاجية وفقر دم أو وذمة.', tags: ['كبد', 'قنوات صفراوية', 'فقر دم', 'وذمة'], organs: ['الكبد', 'القنوات الصفراوية'], status: 'seed', signs: ['ضعف وفقد وزن تدريجي', 'شحوب أو وذمة تحت الفك في الحالات المزمنة', 'انخفاض إنتاج اللبن'], lesions: ['تضخم أو تليف الكبد في بعض المراحل', 'سماكة وتليف القنوات الصفراوية', 'وجود ديدان أو مسارات هجرة في الكبد حسب المرحلة'], differentials: ['أمراض الكبد المزمنة', 'نقص التغذية والطفيليات الدموية', 'أمراض تسبب وذمة تحت الفك'], tests: ['فحص براز للبيض مع مراعاة أن الحساسية تختلف حسب المرحلة', 'اختبارات مصلية أو تقييم الكبد عند الحاجة'] },
  { id: 'brucellosis', name: 'البروسيلا (الحمى المالطية)', en: 'Bovine brucellosis', group: 'بكتيري مشترك', species: 'الأبقار والجاموس', summary: 'مرض مشترك مهم صحيًا؛ يسبب اضطرابات تناسلية وإجهاضًا وقد ينتقل للإنسان. تجنب التعامل غير المحمي مع الأجنة والمشيمة.', tags: ['إجهاض', 'تناسل', 'مرض مشترك'], organs: ['المشيمة', 'الرحم', 'الخصية', 'الضرع'], status: 'review', signs: ['إجهاض خاصة في أواخر الحمل', 'احتباس مشيمة أو التهاب رحم', 'قد يحدث التهاب خصية أو التهاب ضرع في بعض الحالات'], lesions: ['التهاب مشيمة ونخر أو سماكة بالأغشية الجنينية', 'التهاب رحم أو آفات تناسلية بحسب الحالة'], differentials: ['الليستيريا', 'الكامبيلوباكتر الجنيني', 'أسباب الإجهاض المعدية وغير المعدية'], tests: ['اختبارات مصلية أو PCR وفق برنامج الجهة المختصة', 'التعامل مع العينات كخطر حيوي وعدم فتح الأجنة دون حماية وتوجيه بيطري'] },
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

const enrichedLivestock: Disease[] = (() => {
  const byAtlasId = new Map<string, LivestockDisease>();
  for (const d of LIVESTOCK_DISEASES) {
    byAtlasId.set(LIVESTOCK_TO_ATLAS_ID[d.id] ?? d.id, d);
  }
  const merged = livestock.map((item) => {
    const ref = byAtlasId.get(item.id);
    if (!ref) return item;
    byAtlasId.delete(item.id);
    return {
      ...item,
      agent: ref.agent,
      transmission: ref.transmission,
      prevention: ref.prevention,
      vaccination: ref.vaccination,
      zoonotic: ref.zoonotic,
      urgency: ref.urgency,
      limitations: ref.limitations,
      sourceLinks: ref.sourceLinks,
    };
  });
  for (const [atlasId, ref] of byAtlasId.entries()) {
    merged.push({
      id: atlasId,
      name: ref.nameAr,
      en: ref.nameEn,
      group: CATEGORY_TO_GROUP[ref.category],
      species: formatSpecies(ref.speciesIds),
      summary: ref.summary,
      tags: [CATEGORY_TO_GROUP[ref.category], URGENCY_LABEL[ref.urgency]],
      status: 'review',
      signs: ref.clinicalSigns,
      lesions: ref.lesions,
      differentials: ref.differentials,
      tests: ref.diagnostics,
      agent: ref.agent,
      transmission: ref.transmission,
      prevention: ref.prevention,
      vaccination: ref.vaccination,
      zoonotic: ref.zoonotic,
      urgency: ref.urgency,
      limitations: ref.limitations,
      sourceLinks: ref.sourceLinks,
    });
  }
  return merged;
})();

const enrichedPoultry: Disease[] = poultry.map((item) => ({
  ...item,
  chapterSlug: POULTRY_CHAPTER_LINKS[item.id],
}));

export const DiseaseAtlasPage: React.FC = () => {
  const location = useLocation();
  const { id } = useParams<{ id?: string }>();
  const domain: Domain = location.pathname.startsWith('/livestock') ? 'livestock' : 'poultry';
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('الكل');
  const [tab, setTab] = useState<'gallery' | 'diseases' | 'cases'>('gallery');
  const records = domain === 'poultry' ? enrichedPoultry : enrichedLivestock;
  const selected = records.find((item) => item.id === id);
  const groups = ['الكل', ...Array.from(new Set(records.map((item) => item.group)))];

  const filtered = useMemo(() => records.filter((item) => {
    const imageTerms = DISEASE_ATLAS_IMAGES.filter((image) => image.domain === domain && image.diseaseIds.includes(item.id)).flatMap((image) => [image.organ, ...image.lesionTags]);
    const searchable = [item.name, item.en, item.summary, item.species, item.agent ?? '', ...item.tags, ...(item.organs ?? []), ...item.signs, ...item.lesions, ...item.differentials, ...imageTerms].join(' ').toLocaleLowerCase();
    return (group === 'الكل' || item.group === group) && searchable.includes(query.trim().toLocaleLowerCase());
  }), [records, domain, group, query]);

  const domainImages = DISEASE_ATLAS_IMAGES.filter((image) => image.domain === domain);
  const filteredImages = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) return domainImages;
    return domainImages.filter((img) => {
      const diseaseNames = img.diseaseIds.map((did) => records.find((r) => r.id === did)?.name ?? '').join(' ');
      return [img.title, img.caption, img.organ, img.species, img.creator ?? '', diseaseNames, ...img.lesionTags].join(' ').toLocaleLowerCase().includes(q);
    });
  }, [domainImages, query, records]);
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
        <p style={{ maxWidth: 760, lineHeight: 1.9, margin: 0 }}>تُعرض الصور السريرية والتشريحية مفتوحة الترخيص مباشرة مع رابط المصدر والترخيص أسفل كل صورة، إلى جانب ملفات الأمراض والمقارنة التفريقية. الصور المرجعية لا تُعامل كتشخيص نهائي.</p>
        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', marginTop: 18 }}>
          <span style={heroPill}>{domainImages.length} صورة معروضة مباشرة</span><span style={heroPill}>{records.length} ملف مرضي</span><span style={heroPill}>رابط المصدر أسفل كل صورة</span>
        </div>
      </header>

      {!id && (
        <div style={{ display: 'flex', gap: 8, margin: '22px 0 14px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setTab('gallery')} style={tabStyle(tab === 'gallery')}>معرض الصور الموثقة ({domainImages.length})</button>
          <button type="button" onClick={() => setTab('diseases')} style={tabStyle(tab === 'diseases')}>الأمراض حسب التصنيف ({records.length})</button>
          <button type="button" onClick={() => setTab('cases')} style={tabStyle(tab === 'cases')}>حالات ومجموعات متعددة الآفات</button>
        </div>
      )}

      {id && selected ? (
        <section style={{ marginTop: 22 }}>
          <div style={card}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={tag}>{selected.group} · {selected.species}</span>
              {selected.urgency && <span style={{ ...tag, borderColor: selected.urgency === 'emergency' ? 'var(--warning)' : 'var(--border)', fontWeight: 800 }}>{URGENCY_LABEL[selected.urgency]}</span>}
            </div>
            <h2 style={{ marginBottom: 4 }}>{selected.name}</h2>
            <div style={smallText}>{selected.en}</div>
            <p>{selected.summary}</p>
            {selected.agent && <p style={{ fontSize: 13 }}><strong>المسبب:</strong> {selected.agent}</p>}
            {(selected.chapterSlug || domain === 'poultry') && (
              <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', margin: '12px 0 18px' }}>
                {selected.chapterSlug && (
                  <Link to={`/chapter/${selected.chapterSlug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 10, background: 'var(--primary)', color: 'var(--primary-contrast)', textDecoration: 'none', fontWeight: 800, fontSize: 13 }}>
                    <BookOpen size={15} /> قراءة الفصل العلمي الكامل
                  </Link>
                )}
                {domain === 'poultry' && (
                  <Link to="/diagnosis" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 10, background: 'var(--primary-soft)', color: 'var(--primary)', border: '1px solid var(--primary)', textDecoration: 'none', fontWeight: 800, fontSize: 13 }}>
                    <Stethoscope size={15} /> مقارنة في التشخيص التفريقي
                  </Link>
                )}
              </div>
            )}
            <div style={grid}>
              <section><h3>العلامات الإكلينيكية</h3><ul>{selected.signs.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section><h3>الآفات التشريحية المحتملة</h3><ul>{selected.lesions.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section><h3>التشخيصات التفريقية</h3><ul>{selected.differentials.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section><h3>الفحوصات والتأكيد</h3><ul>{selected.tests.map((item) => <li key={item}>{item}</li>)}</ul></section>
              {selected.transmission && <section><h3>طرق الانتقال أو عوامل الحدوث</h3><ul>{selected.transmission.map((item) => <li key={item}>{item}</li>)}</ul></section>}
              {selected.prevention && <section><h3>الوقاية والسيطرة</h3><ul>{selected.prevention.map((item) => <li key={item}>{item}</li>)}</ul></section>}
            </div>
            {(selected.vaccination || selected.zoonotic || selected.limitations) && (
              <div style={{ ...grid, marginTop: 14 }}>
                {selected.vaccination && <div style={mutedBox}><strong>التحصين:</strong> {selected.vaccination}</div>}
                {selected.zoonotic && <div style={mutedBox}><strong>العدوى المشتركة مع الإنسان:</strong> {selected.zoonotic}</div>}
                {selected.limitations && <div style={mutedBox}><strong>حدود الاستخدام:</strong> {selected.limitations}</div>}
              </div>
            )}
            {selected.sourceLinks && selected.sourceLinks.length > 0 && (
              <section style={{ marginTop: 16 }}>
                <h3>المصادر العلمية المرجعية</h3>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {selected.sourceLinks.map((src) => (
                    <a key={src.url} href={src.url} target="_blank" rel="noreferrer" style={{ ...tag, color: 'var(--accent)', textDecoration: 'none', alignItems: 'center', gap: 5 }}>
                      {src.label} <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              </section>
            )}

            <section style={{ marginTop: 24 }}>
              <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><ImageIcon size={19} /> معرض الصور الموثقة لهذا المرض ({diseaseImages.length})</h3>
              {diseaseImages.length ? (
                <div style={imageGrid}>
                  {diseaseImages.map((image) => (
                    <article key={image.id} style={imageCard}>
                      <a href={image.imageUrl} target="_blank" rel="noreferrer" aria-label={'فتح الصورة الأصلية: ' + image.title}>
                        <AtlasPhoto imageUrl={image.imageUrl} alt={image.alt} title={image.title} />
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
      ) : tab === 'gallery' ? (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <label style={searchLabel}><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث في الصور بالمرض أو العضو أو الآفة أو المصور..." style={searchInput} /></label>
          </div>
          <div style={imageGrid}>
            {filteredImages.map((image) => {
              const linkedDiseases = image.diseaseIds.map((did) => records.find((r) => r.id === did)).filter((x): x is Disease => Boolean(x));
              return (
                <article key={image.id} style={imageCard}>
                  <a href={image.imageUrl} target="_blank" rel="noreferrer" aria-label={'فتح الصورة الأصلية: ' + image.title}>
                    <AtlasPhoto imageUrl={image.imageUrl} alt={image.alt} title={image.title} />
                  </a>
                  <div style={{ padding: 13 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 7 }}>
                      {linkedDiseases.map((d) => (
                        <Link key={d.id} to={domain === 'poultry' ? `/poultry/diseases/${d.id}` : `/livestock/diseases/${d.id}`} style={{ ...tag, color: 'var(--primary)', borderColor: 'var(--primary)', background: 'var(--primary-soft)', textDecoration: 'none', fontWeight: 800 }}>
                          {d.name}
                        </Link>
                      ))}
                      <span style={tag}>{image.organ}</span>
                    </div>
                    <strong style={{ display: 'block', fontSize: 13 }}>{image.title}</strong>
                    <p style={{ ...smallText, margin: '6px 0' }}>{image.caption}</p>
                    <div style={smallText}>المصدر/المصور: {image.creator || 'غير محدد'}</div>
                    <div style={smallText}>الترخيص: {licenseLabel[image.license] || image.license} {image.licenseVersion ? `(${image.licenseVersion})` : ''}</div>
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
                      <a href={image.sourceUrl} target="_blank" rel="noreferrer" style={{ ...sourceLink, marginTop: 0 }}>رابط المصدر الأصلي <ExternalLink size={13} /></a>
                      {image.licenseUrl && <a href={image.licenseUrl} target="_blank" rel="noreferrer" style={{ ...sourceLink, marginTop: 0, color: 'var(--text-muted)' }}>الترخيص <ExternalLink size={12} /></a>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {!filteredImages.length && <p style={mutedBox}>لا توجد صور مطابقة للبحث الحالي.</p>}
        </>
      ) : tab === 'diseases' ? (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <label style={searchLabel}><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث باسم المرض أو العضو أو الآفة أو العلامة..." style={searchInput} /></label>
            <label style={filterLabel}><Filter size={17} /><select value={group} onChange={(event) => setGroup(event.target.value)} style={selectStyle}>{groups.map((item) => <option key={item}>{item}</option>)}</select></label>
          </div>
          <div style={diseaseGrid}>
            {filtered.map((disease) => {
              const matchedImages = domainImages.filter((image) => image.diseaseIds.includes(disease.id));
              const cover = matchedImages[0];
              const count = matchedImages.length;
              return (
                <article key={disease.id} style={{ ...card, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                  {cover && (
                    <div style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                      <Link to={domain === 'poultry' ? `/poultry/diseases/${disease.id}` : `/livestock/diseases/${disease.id}`} style={{ display: 'block' }}>
                        <AtlasPhoto imageUrl={cover.imageUrl} alt={cover.alt} title={cover.title} />
                      </Link>
                      <div style={{ padding: '7px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', borderTop: '1px solid var(--border)' }}>
                        <span>{cover.creator || 'مصدر مفتوح'} · {licenseLabel[cover.license] || cover.license}</span>
                        <a href={cover.sourceUrl} target="_blank" rel="noreferrer" style={{ ...sourceLink, marginTop: 0, fontSize: 11 }}>رابط المصدر <ExternalLink size={11} /></a>
                      </div>
                    </div>
                  )}
                  <Link to={domain === 'poultry' ? `/poultry/diseases/${disease.id}` : `/livestock/diseases/${disease.id}`} style={{ padding: 17, textDecoration: 'none', color: 'var(--text)', display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><span style={tag}>{disease.group}</span><span style={smallText}>{disease.urgency ? URGENCY_LABEL[disease.urgency] : (disease.status === 'review' ? 'مراجعة أولية' : 'ملف تأسيسي')}</span></div>
                    <h2 style={{ fontSize: '1.15rem', margin: '14px 0 3px' }}>{disease.name}</h2>
                    <div style={smallText}>{disease.en} · {disease.species}</div>
                    <p style={{ lineHeight: 1.8, fontSize: '.92rem', flex: 1 }}>{disease.summary}</p>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{disease.tags.map((item) => <span key={item} style={tag}>{item}</span>)}</div>
                    <div style={{ marginTop: 15, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 7, alignItems: 'center', fontSize: 12, color: 'var(--text-muted)' }}><ImageIcon size={15} /> {count} صورة مرجعية معروضة · فتح الملف</div>
                  </Link>
                </article>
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
                        <a href={image.imageUrl} target="_blank" rel="noreferrer"><AtlasPhoto imageUrl={image.imageUrl} alt={image.alt} title={image.title} /></a>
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
        <h2 style={{ fontSize: '1.1rem', marginTop: 0 }}>روابط مراجع وأطالس خارجية إضافية</h2>
        <p style={{ lineHeight: 1.8 }}>الصور المفتوحة الترخيص ({domainImages.length} صورة) معروضة مباشرة في المعرض أعلاه مع رابط المصدر أسفل كل صورة. الروابط التالية هي مراجع إضافية خارجية (بعضها محمي بحقوق نشر مثل MSD وMerck وAAAP) وتبقى كروابط للمراجعة فقط دون نسخ صورها.</p>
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
