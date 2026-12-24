export type GlobalFindingKind = 'clinical' | 'gross';
export type GlobalFinding = {
  id: string;
  label: string;
  kind: GlobalFindingKind;
  organ: string;
  sourceIds: string[];
};
export type GlobalDisease = {
  id: string;
  name: string;
  nameEn: string;
  group: string;
  agent: string;
  hosts: string;
  age: string;
  summary: string;
  clinical: GlobalFinding[];
  gross: GlobalFinding[];
  differentials: string[];
  cautions: string[];
  sourceIds: string[];
};
export type GlobalSource = {
  id: string;
  organization: string;
  title: string;
  year: number;
  url: string;
  evidenceScope: string;
  reuse: string;
};

export const GLOBAL_SOURCES: GlobalSource[] = [
  { id: 'woah-nd', organization: 'WOAH', title: 'Newcastle disease', year: 2026, url: 'https://www.woah.org/en/disease/newcastle-disease/', evidenceScope: 'Clinical variability by strain, bird species, age, concurrent infection and immune status; respiratory, nervous and digestive signs.', reuse: 'مرجع مرتبط؛ لا ننسخ نصوصه أو صوره.' },
  { id: 'woah-nd-factsheet', organization: 'WOAH', title: 'Newcastle disease factsheet', year: 2021, url: 'https://www.woah.org/app/uploads/2021/03/newcastle-disease.pdf', evidenceScope: 'Gross lesions that may occur in virulent Newcastle disease; no pathognomonic gross lesion.', reuse: 'مرجع مرتبط؛ لا ننسخ نصوصه أو صوره.' },
  { id: 'woah-ib', organization: 'WOAH', title: 'Avian infectious bronchitis', year: 2026, url: 'https://www.woah.org/en/disease/avian-infectious-bronchitis/', evidenceScope: 'Respiratory disease, reproductive tract damage in young birds, nephropathogenic forms and urolithiasis.', reuse: 'مرجع مرتبط؛ لا ننسخ نصوصه أو صوره.' },
  { id: 'merck-ibd', organization: 'Merck Veterinary Manual', title: 'Infectious Bursal Disease in Poultry', year: 2024, url: 'https://www.merckvetmanual.com/poultry/infectious-bursal-disease/infectious-bursal-disease-in-poultry', evidenceScope: 'Age susceptibility, clinical course, bursal edema/hemorrhage/atrophy and muscle hemorrhages.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-ai', organization: 'Merck Veterinary Manual', title: 'Avian Influenza in Poultry and Wild Birds', year: 2026, url: 'https://www.merckvetmanual.com/poultry/avian-influenza-in-poultry-and-wild-birds/avian-influenza-in-poultry-and-wild-birds', evidenceScope: 'Variable low- and high-pathogenicity clinical forms; cyanosis, edema, ischemic necrosis and hemorrhages.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-cocci', organization: 'Merck Veterinary Manual', title: 'Coccidiosis in Poultry', year: 2024, url: 'https://www.merckvetmanual.com/poultry/coccidiosis-in-poultry/coccidiosis-in-poultry', evidenceScope: 'Species-specific intestinal sites; Eimeria tenella cecal hemorrhage and cecal cores; Eimeria maxima midgut lesions.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-ne', organization: 'Merck Veterinary Manual', title: 'Necrotic Enteritis in Poultry', year: 2024, url: 'https://www.merckvetmanual.com/poultry/necrotic-enteritis/necrotic-enteritis-in-poultry', evidenceScope: 'Age group, sudden mortality, depression, small-intestinal ballooning, pseudomembrane and association with coccidiosis.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-mg', organization: 'Merck Veterinary Manual', title: 'Mycoplasma gallisepticum Infection in Poultry', year: 2025, url: 'https://www.merckvetmanual.com/poultry/mycoplasmosis/mycoplasma-gallisepticum-infection-in-poultry', evidenceScope: 'Respiratory signs, sinusitis, airsacculitis and polymicrobial interaction with respiratory viruses and E. coli.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-cholera', organization: 'Merck Veterinary Manual', title: 'Fowl Cholera', year: 2024, url: 'https://www.merckvetmanual.com/poultry/fowl-cholera/fowl-cholera', evidenceScope: 'Acute septicemic and chronic localized forms; vascular lesions, liver/spleen changes, arthritis and fibrinous pneumonia.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-asper', organization: 'Merck Veterinary Manual', title: 'Aspergillosis in Poultry', year: 2024, url: 'https://www.merckvetmanual.com/poultry/aspergillosis/aspergillosis-in-poultry', evidenceScope: 'Respiratory clinical signs and white/yellow granulomas or plaques in lungs and air sacs.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-coryza', organization: 'Merck Veterinary Manual', title: 'Infectious Coryza', year: 2024, url: 'https://www.merckvetmanual.com/poultry/infectious-coryza/infectious-coryza', evidenceScope: 'Facial and infraorbital sinus swelling, nasal discharge and gross sinus exudate.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-marek', organization: 'Merck Veterinary Manual', title: "Marek's Disease in Poultry", year: 2025, url: 'https://www.merckvetmanual.com/poultry/neoplasms-in-poultry/marek-s-disease-in-poultry', evidenceScope: 'Peripheral nerve enlargement, paresis and visceral lymphoid tumors.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
  { id: 'merck-histo', organization: 'Merck Veterinary Manual', title: 'Histomoniasis in Poultry', year: 2024, url: 'https://www.merckvetmanual.com/poultry/histomoniasis/histomoniasis-in-poultry', evidenceScope: 'Turkey signs, cecal ulcers/caseous cores and liver target lesions.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق.' },
  { id: 'merck-pox', organization: 'Merck Veterinary Manual', title: 'Fowlpox in Chickens and Turkeys', year: 2024, url: 'https://www.merckvetmanual.com/poultry/fowlpox/fowlpox-in-chickens-and-turkeys', evidenceScope: 'Cutaneous nodules/scabs and diphtheritic oral/laryngeal/tracheal lesions.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق.' },
  { id: 'merck-pullorum', organization: 'Merck Veterinary Manual', title: 'Pullorum Disease in Poultry', year: 2026, url: 'https://www.merckvetmanual.com/poultry/salmonelloses-in-poultry/pullorum-disease-in-poultry', evidenceScope: 'Young chick signs, unabsorbed yolk sacs, gray visceral nodules and cecal cores.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق.' },
  { id: 'merck-ilt', organization: 'Merck Veterinary Manual', title: 'Infectious Laryngotracheitis', year: 2024, url: 'https://www.merckvetmanual.com/poultry/infectious-laryngotracheitis/infectious-laryngotracheitis', evidenceScope: 'Severe respiratory signs, bloody mucus and hemorrhagic/fibrinonecrotic tracheal lesions.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق.' },
  { id: 'merck-ms', organization: 'Merck Veterinary Manual', title: 'Mycoplasma synoviae Infection in Poultry', year: 2025, url: 'https://www.merckvetmanual.com/poultry/mycoplasmosis/mycoplasma-synoviae-infection-in-poultry', evidenceScope: 'Infectious synovitis, lameness, swollen hocks/footpads and viscous yellow-gray synovial exudate.', reuse: 'تلخيص وصفي مع رابط؛ الصور محفوظة الحقوق وتُفتح من المصدر.' },
];

const c = (id: string, label: string, sourceIds: string[], organ = 'القطيع') : GlobalFinding => ({ id, label, kind: 'clinical', organ, sourceIds });
const g = (id: string, label: string, organ: string, sourceIds: string[]) : GlobalFinding => ({ id, label, kind: 'gross', organ, sourceIds });

export const GLOBAL_DISEASES: GlobalDisease[] = [
  {
    id: 'global-newcastle', name: 'النيوكاسل', nameEn: 'Newcastle disease', group: 'فيروسي',
    agent: 'Avian orthoavulavirus 1 (Newcastle disease virus)',
    hosts: 'الدجاج والطيور الأخرى؛ تختلف القابلية حسب النوع والعمر والعترة.',
    age: 'قد يصيب أعمارًا مختلفة؛ الصغار غالبًا أكثر قابلية لبعض الصور المرضية.',
    summary: 'مرض شديد التباين؛ قد يغلب عليه الجهاز التنفسي أو العصبي أو الهضمي، وتتغير الصورة باختلاف العترة والعائل والعمر والعدوى المصاحبة.',
    clinical: [
      c('nd-resp', 'سعال أو عطس أو خرخرة أو صعوبة تنفس', ['woah-nd'], 'الجهاز التنفسي'),
      c('nd-neuro', 'رعشة أو التواء الرقبة أو شلل/ضعف الأرجل والأجنحة', ['woah-nd'], 'الجهاز العصبي'),
      c('nd-digest', 'إسهال أو اضطراب هضمي', ['woah-nd'], 'الجهاز الهضمي'),
      c('nd-egg', 'هبوط إنتاج البيض أو تغير شكله وقشرته', ['woah-nd'], 'الجهاز التناسلي'),
    ],
    gross: [
      g('nd-periorbital-edema', 'قد يظهر تورم حول العين أو الرأس في بعض العترات الضارية', 'الرأس وحول العين', ['woah-nd-factsheet']),
      g('nd-peritracheal-edema', 'قد تظهر وذمة في أنسجة الرقبة أو حول القصبة الهوائية', 'الرقبة والقصبة الهوائية', ['woah-nd-factsheet']),
    ],
    differentials: ['إنفلونزا الطيور', 'التهاب الشعب الهوائية المعدي', 'التهاب الحنجرة والقصبة المعدي', 'الميكوبلازما'],
    cautions: ['لا توجد آفة عيانية نوعية واحدة تثبت النيوكاسل في جميع الحالات؛ التغيرات العيانية تختلف باختلاف العترة.', 'تشابه الصورة السريرية مع إنفلونزا الطيور كبير؛ لا يمكن تأكيد النيوكاسل أو استبعاد إنفلونزا الطيور بالأعراض والتشريح وحدهما.', 'عند الاشتباه بمرض واجب الإبلاغ، تواصل فورًا مع الطبيب والجهة البيطرية المختصة.'],
    sourceIds: ['woah-nd'],
  },
  {
    id: 'global-ibd', name: 'الجمبورو (التهاب جراب فابريشيوس)', nameEn: 'Infectious bursal disease', group: 'فيروسي',
    agent: 'Infectious bursal disease virus (IBDV)',
    hosts: 'الدجاج المنزلي.',
    age: 'تظهر القابلية السريرية بوضوح غالبًا في عمر 3–6 أسابيع؛ تتغير الصورة حسب المناعة الأمية والعترة.',
    summary: 'مرض يصيب الأنسجة اللمفاوية، وتعد آفات جراب فابريشيوس محورًا تشريحيًا مهمًا. قد تكون العدوى تحت سريرية في الأعمار الأصغر.',
    clinical: [
      c('ibd-prostration', 'خمول شديد وانكماش وريش منفوش', ['merck-ibd']),
      c('ibd-diarrhea', 'إسهال مائي واتساخ الريش حول المخرج', ['merck-ibd'], 'الجهاز الهضمي'),
      c('ibd-dehydration', 'جفاف وعدم اتزان', ['merck-ibd']),
    ],
    gross: [
      g('ibd-bursa-edema', 'جراب فابريشيوس متضخم ومتورم وقد يظهر عليه رشح أصفر', 'جراب فابريشيوس', ['merck-ibd']),
      g('ibd-bursa-hemorrhage', 'نزوف على السطح المصلي أو المخاطي للجراب في بعض الحالات', 'جراب فابريشيوس', ['merck-ibd']),
      g('ibd-bursa-atrophy', 'ضمور وصغر جراب فابريشيوس بعد الإصابة أو في بعض الصور تحت السريرية', 'جراب فابريشيوس', ['merck-ibd']),
      g('ibd-muscle-hemorrhage', 'نزوف في عضلات الصدر أو الأرجل مع بعض العترات الضارية', 'العضلات الهيكلية', ['merck-ibd']),
    ],
    differentials: ['أنيميا الدجاج المعدية', 'نيوكاسل', 'تسممات أو حالات نزفية جهازية أخرى'],
    cautions: ['حجم الجراب يتأثر بالعمر والحالة المناعية؛ لا تفسر صغر الجراب دون مراعاة عمر الطائر وتاريخه.', 'الآفات تختلف حسب العترة؛ غياب النزف لا يستبعد كل صور المرض.'],
    sourceIds: ['merck-ibd'],
  },
  {
    id: 'global-ib', name: 'التهاب الشعب الهوائية المعدي', nameEn: 'Avian infectious bronchitis', group: 'فيروسي',
    agent: 'Infectious bronchitis virus (IBV), Gammacoronavirus',
    hosts: 'الدجاج؛ يختلف النمط السريري باختلاف العترة والعمر.',
    age: 'كل الأعمار؛ إصابة الطيور الصغيرة جدًا قد تؤثر لاحقًا في قناة البيض.',
    summary: 'مرض تنفسي سريع الانتشار، وقد تظهر صور كلوية أو تناسلية بحسب العترة ومرحلة الإصابة.',
    clinical: [
      c('ib-sneeze', 'عطس وسعال وخرخرة وإفرازات تنفسية', ['woah-ib'], 'الجهاز التنفسي'),
      c('ib-renal-signs', 'زيادة شرب الماء والزرق المائي/زيادة اليورات عند الصورة الكلوية', ['woah-ib'], 'الكلى'),
      c('ib-egg', 'هبوط إنتاج البيض أو قشرة رقيقة/مشوهة', ['woah-ib'], 'الجهاز التناسلي'),
    ],
    gross: [
      g('ib-tracheal-mucus', 'مخاط أو التهاب في القصبة الهوائية', 'القصبة الهوائية', ['woah-ib']),
      g('ib-nephritis', 'تضخم أو التهاب كلوي وقد تظهر ترسبات يورات بالحالبين', 'الكلى والحالبان', ['woah-ib']),
      g('ib-oviduct', 'تلف أو تغيرات في قناة البيض عند العدوى المبكرة', 'قناة البيض', ['woah-ib']),
    ],
    differentials: ['النيوكاسل', 'إنفلونزا الطيور', 'الميكوبلازما', 'الإيكولاي التنفسي'],
    cautions: ['وجود اليورات أو بلل الفرشة ليس نوعيًا لفيروس IB؛ توجد أسباب كلوية واستقلابية أخرى.', 'الصور النسيجية المجهرية لا تُعامل كآفات عيانية.'],
    sourceIds: ['woah-ib'],
  },
  {
    id: 'global-ai', name: 'إنفلونزا الطيور', nameEn: 'Avian influenza', group: 'فيروسي',
    agent: 'Avian influenza A virus (Orthomyxoviridae)',
    hosts: 'الدجاج والرومي والبط وطيور برية وأليفة أخرى؛ تختلف الصورة حسب النوع والعترة.',
    age: 'كل الأعمار؛ الشدة لا تُستنتج من العمر وحده.',
    summary: 'الصورة متغيرة بشدة؛ العترات منخفضة الضراوة قد تسبب علامات تنفسية أو تناسلية محدودة، بينما قد تسبب العترات عالية الضراوة مرضًا جهازيًا ونفوقًا مفاجئًا.',
    clinical: [
      c('ai-resp', 'سعال أو عطس أو إفرازات أنفية وعينية', ['merck-ai'], 'الجهاز التنفسي'),
      c('ai-neuro', 'خمول أو عدم اتزان أو علامات عصبية في بعض الحالات', ['merck-ai'], 'الجهاز العصبي'),
      c('ai-diarrhea', 'إسهال أخضر في الحالات الشديدة', ['merck-ai'], 'الجهاز الهضمي'),
      c('ai-egg', 'هبوط إنتاج البيض أو اضطراب الخصوبة', ['merck-ai'], 'الجهاز التناسلي'),
    ],
    gross: [
      g('ai-cyanosis', 'زرقة ووذمة في العرف والدلايات والرأس', 'الرأس والعرف والدلايات', ['merck-ai']),
      g('ai-comb-necrosis', 'نخر إقفاري في العرف أو الدلايات', 'العرف والدلايات', ['merck-ai']),
      g('ai-shank-hemorrhage', 'وذمة واحمرار بالساقين مع نزوف تحت الجلد', 'الساقان والقدمان', ['merck-ai']),
      g('ai-visceral-petechiae', 'نزوف نقطية في الأعضاء الداخلية والعضلات', 'الأحشاء والعضلات', ['merck-ai']),
    ],
    differentials: ['النيوكاسل الضاري', 'كوليرا الطيور', 'الإيكولاي/التسمم الدموي'],
    cautions: ['إنفلونزا الطيور مرض حيواني المنشأ وقد يكون واجب الإبلاغ؛ لا تفتح الجثة ولا تجمع عينات بنفسك عند الاشتباه. اعزل المكان وتواصل فورًا مع الطبيب والجهة البيطرية المختصة.', 'الأعراض والآفات لا تؤكد ولا تنفي إنفلونزا الطيور وحدها.'],
    sourceIds: ['merck-ai'],
  },
  {
    id: 'global-cocci-tenella', name: 'كوكسيديا الأعورين (Eimeria tenella)', nameEn: 'Cecal coccidiosis', group: 'طفيلي',
    agent: 'Eimeria tenella',
    hosts: 'الدجاج.',
    age: 'أكثر وضوحًا في الطيور الصغيرة القابلة للتعرض؛ الإصابة قد تحدث في أعمار مختلفة.',
    summary: 'تتميز بإصابة الأعورين؛ موضع الآفة مهم جدًا، لأن أنواع الإيميريا المختلفة تصيب مناطق مختلفة من الأمعاء.',
    clinical: [
      c('cocci-bloody-droppings', 'زرق مدمم أو إسهال دموي', ['merck-cocci'], 'الجهاز الهضمي'),
      c('cocci-depression', 'خمول وانكماش ونقص استهلاك العلف والماء', ['merck-cocci']),
      c('cocci-weight', 'فقد وزن أو تأخر نمو', ['merck-cocci']),
    ],
    gross: [
      g('cocci-cecal-blood', 'نزف واضح وامتلاء الأعورين بالدم', 'الأعوران', ['merck-cocci']),
      g('cocci-cecal-cores', 'قوالب/كتل دموية متجلطة داخل الأعورين في الطيور التي تجاوزت المرحلة الحادة', 'الأعوران', ['merck-cocci']),
    ],
    differentials: ['التهاب الأمعاء النخري', 'التهاب الأمعاء التقرحي', 'الهستوموناس'],
    cautions: ['الزرق الدموي وحده لا يحدد نوع Eimeria؛ موضع الآفة وشكلها أهم.', 'قد تتزامن الكوكسيديا مع التهاب الأمعاء النخري.'],
    sourceIds: ['merck-cocci', 'merck-ne'],
  },
  {
    id: 'global-ne', name: 'التهاب الأمعاء النخري', nameEn: 'Necrotic enteritis', group: 'بكتيري',
    agent: 'Clostridium perfringens',
    hosts: 'الدجاج اللاحم أساسًا، وقد يصيب الرومي وطيورًا أخرى.',
    age: 'غالبًا بداري التسمين بعمر 2–5 أسابيع؛ توجد صور أخرى بحسب النظام والعوامل المهيئة.',
    summary: 'مرض معوي حاد قد يظهر بزيادة مفاجئة في النفوق مع علامات قصيرة المدة، ويرتبط كثيرًا بضرر مخاطية الأمعاء والكوكسيديا المصاحبة.',
    clinical: [
      c('ne-sudden-deaths', 'زيادة مفاجئة في النفوق', ['merck-ne']),
      c('ne-depression', 'خمول شديد وريش منفوش وقلة حركة', ['merck-ne']),
      c('ne-diarrhea', 'إسهال قد يصاحبه اتساخ حول المخرج', ['merck-ne'], 'الجهاز الهضمي'),
    ],
    gross: [
      g('ne-ballooned-intestine', 'الأمعاء الدقيقة منتفخة وهشة وقد تحتوي سائلًا بنيًا كريه الرائحة', 'الصائم واللفائفي', ['merck-ne']),
      g('ne-pseudomembrane', 'غشاء كاذب أصفر/بني يغطي مخاطية الأمعاء', 'الأمعاء الدقيقة', ['merck-ne']),
      g('ne-mucosal-sloughing', 'انفصال أو تسلخ أجزاء من مخاطية الأمعاء في الحالات الشديدة', 'الأمعاء الدقيقة', ['merck-ne']),
    ],
    differentials: ['كوكسيديا الأمعاء الدقيقة', 'التهاب الأمعاء التقرحي', 'الهستوموناس'],
    cautions: ['قد تتزامن الكوكسيديا مع التهاب الأمعاء النخري؛ لا تعتبر وجود أحدهما نافيًا للآخر.', 'اللون والرائحة وحدهما لا يثبتان المسبب.'],
    sourceIds: ['merck-ne', 'merck-cocci'],
  },
  {
    id: 'global-mg', name: 'الميكوبلازما التنفسية', nameEn: 'Mycoplasma gallisepticum infection', group: 'بكتيري/ميكوبلازما',
    agent: 'Mycoplasma gallisepticum',
    hosts: 'الدجاج والرومي وأنواع طيور أخرى.',
    age: 'كل الأعمار؛ قد تكون العدوى كامنة وتشتد العلامات مع الإجهاد أو العدوى المصاحبة.',
    summary: 'تسبب صورة تنفسية مزمنة متفاوتة، وقد تتحول إلى مرض متعدد المسببات عند اجتماعها مع فيروسات تنفسية أو E. coli.',
    clinical: [
      c('mg-rales', 'خرخرة أو صعوبة تنفس أو سعال وعطس', ['merck-mg'], 'الجهاز التنفسي'),
      c('mg-conjunctivitis', 'التهاب ملتحمة أو تورم حول العين', ['merck-mg'], 'العين والجيوب'),
      c('mg-sinus', 'إفراز أنفي أو تورم الجيب تحت الحجاج خاصة في الرومي', ['merck-mg'], 'الجيوب الأنفية'),
    ],
    gross: [
      g('mg-sinusitis', 'التهاب الجيوب الأنفية وإفرازات مخاطية', 'الجيوب تحت الحجاج', ['merck-mg']),
      g('mg-airsacculitis', 'زيادة الإفرازات وسماكة/عتامة الأكياس الهوائية', 'الأكياس الهوائية', ['merck-mg']),
      g('mg-polyserositis', 'التهاب تامور والتهاب محفظة الكبد بترسبات فبرينية عند العدوى الثانوية بالإيكولاي', 'القلب والكبد', ['merck-mg']),
    ],
    differentials: ['التهاب الشعب الهوائية المعدي', 'النيوكاسل', 'إنفلونزا الطيور', 'الكوريزا المعدية', 'الإيكولاي'],
    cautions: ['ترسبات التامور والكبد قد تشير إلى عدوى ثانوية أو مسببات أخرى؛ لا تنسبها تلقائيًا للميكوبلازما وحدها.', 'مرجع Merck يصف تفاعلًا متعدد المسببات بين MG والفيروسات التنفسية وE. coli.'],
    sourceIds: ['merck-mg'],
  },
  {
    id: 'global-cholera', name: 'كوليرا الطيور', nameEn: 'Fowl cholera', group: 'بكتيري',
    agent: 'Pasteurella multocida',
    hosts: 'الدجاج والرومي والبط وطيور منزلية وبرية أخرى.',
    age: 'الطيور الأكبر سنًا قد تكون أكثر قابلية في الدجاج؛ تختلف الصورة حسب العائل والمسار.',
    summary: 'قد تظهر كتسمم دموي حاد أو عدوى مزمنة موضعية؛ تختلف العلامات والآفات باختلاف المسار.',
    clinical: [
      c('cholera-sudden-death', 'نفوق مفاجئ متزايد دون علامات سابقة واضحة في الصورة الحادة', ['merck-cholera']),
      c('cholera-lethargy', 'خمول وفقد شهية وريش منفوش وإسهال', ['merck-cholera']),
      c('cholera-wattles', 'تورم الدلايات أو العرج في الصورة المزمنة', ['merck-cholera']),
      c('cholera-torticollis', 'التواء الرقبة في بعض الإصابات المزمنة', ['merck-cholera'], 'الجهاز العصبي'),
    ],
    gross: [
      g('cholera-hepatosplenomegaly', 'تضخم الكبد والطحال واحتقان عام', 'الكبد والطحال', ['merck-cholera']),
      g('cholera-petechiae', 'نزوف نقطية أو كدمية خاصة تحت التامور والأغشية المصلية', 'القلب والأغشية المصلية', ['merck-cholera']),
      g('cholera-necrotic-foci', 'بؤر نخرية صغيرة متعددة في الكبد والطحال في بعض الحالات', 'الكبد والطحال', ['merck-cholera']),
      g('cholera-fibrinous-pneumonia', 'التهاب رئوي فبريني شديد قد يظهر في الرومي', 'الرئتان', ['merck-cholera']),
      g('cholera-joint-exudate', 'التهاب مفاصل/أغماد أوتار مع إفراز متجبن أو فبريني', 'المفاصل وأغماد الأوتار', ['merck-cholera']),
    ],
    differentials: ['الإيكولاي والتسمم الدموي', 'السالمونيلا', 'الإيريزبيلوثريكس', 'عدوى بكتيرية جهازية أخرى'],
    cautions: ['الآفات النزفية والتسممية غير نوعية وقد تتشابه مع E. coli وSalmonella وغيرها.', 'لا يمكن تأكيد المسبب من شكل الآفة وحده.'],
    sourceIds: ['merck-cholera'],
  },
  {
    id: 'global-asper', name: 'الأسبرجيلوزيس (التهاب رئوي فطري)', nameEn: 'Aspergillosis', group: 'فطري',
    agent: 'Aspergillus spp. (غالبًا A. fumigatus)',
    hosts: 'الدجاج والرومي وأنواع طيور أخرى.',
    age: 'الكتاكيت والطيور الصغيرة أكثر عرضة للصورة التنفسية.',
    summary: 'عدوى فطرية غالبًا تنفسية؛ لا تنتقل عادةً مباشرة من طائر لآخر، وترتبط بالتعرض لكمية كبيرة من الأبواغ والبيئة الملوثة.',
    clinical: [
      c('asper-dyspnea', 'ضيق تنفس أو تنفس مجهد', ['merck-asper'], 'الجهاز التنفسي'),
      c('asper-poor-growth', 'ضعف نمو وهزال وقلة شهية', ['merck-asper']),
      c('asper-torticollis', 'رعشة أو التواء الرقبة في الصورة العصبية الأقل شيوعًا', ['merck-asper'], 'الجهاز العصبي'),
    ],
    gross: [
      g('asper-lung-granulomas', 'عقيدات/حبيبات صلبة بيضاء إلى صفراء في الرئتين', 'الرئتان', ['merck-asper']),
      g('asper-air-sac-granulomas', 'عقيدات فطرية بيضاء أو بنية فاتحة داخل الأكياس الهوائية', 'الأكياس الهوائية', ['merck-asper']),
      g('asper-trachea-plaques', 'لويحات أو عقيدات قد تظهر في القصبة أو أعضاء أخرى', 'القصبة الهوائية وأعضاء أخرى', ['merck-asper']),
    ],
    differentials: ['الإيكولاي التنفسي', 'الميكوبلازما', 'عدوى تنفسية مختلطة'],
    cautions: ['العقيدات البيضاء ليست حصرية للأسبرجيلوزيس؛ يجب ربطها بالعمر والتاريخ والموضع.', 'قد توجد عدوى بكتيرية مرافقة.'],
    sourceIds: ['merck-asper'],
  },
  {
    id: 'global-coryza', name: 'الكوريزا المعدية', nameEn: 'Infectious coryza', group: 'بكتيري',
    agent: 'Avibacterium paragallinarum',
    hosts: 'الدجاج.',
    age: 'تظهر في أعمار مختلفة، وتكون مهمة في قطعان البياض متعددة الأعمار.',
    summary: 'مرض تنفسي علوي يتميز بتورم الوجه والجيوب تحت الحجاج وإفرازات أنفية وعينية.',
    clinical: [
      c('coryza-nasal-discharge', 'إفراز أنفي وعطس وخمول', ['merck-coryza'], 'الجهاز التنفسي'),
      c('coryza-facial-swelling', 'تورم الوجه أو حول العين وقد تنغلق العين في الحالات الشديدة', ['merck-coryza'], 'الرأس والجيوب'),
      c('coryza-eye-discharge', 'إفرازات عينية والتهاب ملتحمة', ['merck-coryza'], 'العين'),
      c('coryza-egg-drop', 'هبوط إنتاج البيض في الدجاج البياض المصاب', ['merck-coryza'], 'الجهاز التناسلي'),
    ],
    gross: [
      g('coryza-sinus-exudate', 'إفراز رمادي شبه سائل داخل الجيوب تحت الحجاج؛ قد يتماسك في الحالات المزمنة', 'الجيوب تحت الحجاج', ['merck-coryza']),
      g('coryza-conjunctivitis', 'التهاب الملتحمة وقد يمتد الالتهاب للقصبة والأكياس الهوائية عند وجود مسببات أخرى', 'العين والجهاز التنفسي', ['merck-coryza']),
    ],
    differentials: ['الميكوبلازما', 'التهاب الشعب الهوائية المعدي', 'إنفلونزا الطيور', 'الإيكولاي'],
    cautions: ['تورم الوجه قد يحدث مع الميكوبلازما وعدوى أخرى؛ موضع الإفراز وتاريخ القطيع مهمان.', 'قد تتداخل العدوى الثانوية مع الصورة.'],
    sourceIds: ['merck-coryza'],
  },
  {
    id: 'global-marek', name: 'مرض الماريك', nameEn: "Marek's disease", group: 'فيروسي/ورمي',
    agent: 'Marek disease virus (Gallid alphaherpesvirus 2)',
    hosts: 'الدجاج أساسًا.',
    age: 'قد يظهر من عمر 3 أسابيع؛ العمر والتاريخ التحصيني والسياق الوبائي عوامل مهمة.',
    summary: 'مرض ورمي/عصبي؛ تشخيص الحالة يعتمد على نمط الأورام والآفات العصبية وليس مجرد وجود الفيروس في القطيع.',
    clinical: [
      c('marek-leg-paresis', 'ضعف أو شلل الأرجل وقد تظهر وضعية رجل للأمام وأخرى للخلف', ['merck-marek'], 'الجهاز العصبي'),
      c('marek-cachexia', 'هزال أو خمول وقد تكون العلامات قليلة قبل النفوق', ['merck-marek']),
      c('marek-ocular', 'تغير لون القزحية أو عدم انتظام الحدقة في الصورة العينية', ['merck-marek'], 'العين'),
    ],
    gross: [
      g('marek-nerve-enlargement', 'تضخم الأعصاب الطرفية وفقدان التخطيط الطبيعي', 'العصب الوركي والضفائر العصبية', ['merck-marek']),
      g('marek-visceral-tumors', 'أورام لمفاوية منتشرة أو عقدية في الكبد والطحال والغدد التناسلية وأعضاء أخرى', 'الأحشاء', ['merck-marek']),
      g('marek-follicles', 'تضخم جريبات الريش/عقيدات جلدية في بعض الطيور', 'الجلد وجريبات الريش', ['merck-marek']),
      g('marek-bursa-atrophy', 'قد يكون جراب فابريشيوس ضامرًا؛ الأورام الجرابية أقل شيوعًا', 'جراب فابريشيوس', ['merck-marek']),
    ],
    differentials: ['اللوكوز الطيري', 'Reticuloendotheliosis', 'إصابات الأعصاب أو أسباب الشلل الأخرى'],
    cautions: ['وجود العدوى في القطيع لا يعني وجود مرض ورمي سريري؛ ركز على الآفات الورمية والعصبية.', 'يجب التفريق عن اللوكوز الطيري وأمراض الأورام الأخرى.'],
    sourceIds: ['merck-marek'],
  },
  {
    id: 'global-histomoniasis', name: 'الهستوموناس (مرض الرأس الأسود)', nameEn: 'Histomoniasis', group: 'طفيلي/أولي',
    agent: 'Histomonas meleagridis', hosts: 'الرومي والطيور الدجاجية؛ الدجاج غالبًا حامل تحت سريري.',
    age: 'الصغار أكثر عرضة للصورة الحادة؛ تختلف الصورة حسب العائل.',
    summary: 'مرض يصيب الأعورين والكبد؛ اجتماع آفات العضوين ذو قيمة تشخيصية عالية. اسم الرأس الأسود مضلل ولا يعني زرقة الرأس.',
    clinical: [c('histo-listlessness','خمول وفقد شهية وريش غير مرتب',['merck-histo']),c('histo-drooping','تدلي الأجنحة والرأس والوقوف لفترات طويلة',['merck-histo']),c('histo-yellow-feces','زرق أصفر/كبريتي في المراحل المتأخرة',['merck-histo'],'الجهاز الهضمي'),c('histo-emaciation','هزال في الحالات المطولة',['merck-histo'])],
    gross: [g('histo-cecal-ulcers','التهاب وتقرحات بالأعورين مع إفراز جبني أصفر مخضر','الأعوران',['merck-histo']),g('histo-cecal-core','قالب جبني جاف داخل الأعورين في المراحل المتقدمة','الأعوران',['merck-histo']),g('histo-liver-target','بؤر كبدية غائرة ذات مظهر الهدف','الكبد',['merck-histo'])],
    differentials: ['التهاب الأمعاء التقرحي','الكوكسيديا الأعورية','السالمونيلا','الدرن أو الأورام الكبدية'],
    cautions: ['مصطلح الرأس الأسود لا يعني زرقة الرأس.','آفات الكبد متغيرة؛ قيّم الأعورين والكبد معًا.'], sourceIds: ['merck-histo'],
  },
  {
    id: 'global-fowlpox', name: 'جدري الطيور', nameEn: 'Fowlpox', group: 'فيروسي',
    agent: 'Fowlpox virus (Avipoxvirus)', hosts: 'الدجاج والرومي.', age: 'كل الأعمار؛ قد يستمر في القطعان متعددة الأعمار.',
    summary: 'له صورة جلدية جافة وصورة مخاطية/دفتيرية رطبة، وقد تجتمع الصورتان في الطائر نفسه.',
    clinical: [c('pox-skin-nodules','عقد جلدية أو قشور سميكة على المناطق غير المغطاة بالريش',['merck-pox'],'الجلد'),c('pox-eye-closure','قشور حول الجفون قد تغلق العين',['merck-pox'],'العين والجلد'),c('pox-feeding','صعوبة الأكل عند وجود آفات بالفم والبلعوم',['merck-pox'],'الفم والبلعوم'),c('pox-respiratory','صعوبة التنفس عند إصابة الحنجرة أو القصبة',['merck-pox'],'الجهاز التنفسي')],
    gross: [g('pox-cutaneous-scabs','عقيدات جلدية مرتفعة تتحول إلى قشور سميكة داكنة','العرف والدلايات والجفون والجلد',['merck-pox']),g('pox-diphtheritic-mouth','لويحات جبنية ملتصقة بمخاطية الفم والبلعوم والحنجرة','الفم والبلعوم والحنجرة',['merck-pox']),g('pox-tracheal-lesions','آفات تكاثرية أو غشائية على مخاطية القصبة','القصبة الهوائية',['merck-pox'])],
    differentials: ['التهاب الحنجرة والقصبة المعدي','الكوريزا','الخدوش والإصابات الجلدية'],
    cautions: ['الآفات الجلدية الصغيرة قد تلتبس مع الخدوش؛ والآفات الدفتيرية قد تلتبس مع ILT.','افصل بين الوصف العياني والتغيرات المجهرية.'], sourceIds: ['merck-pox'],
  },
  {
    id: 'global-pullorum', name: 'البولورم (إسهال الكتاكيت الأبيض)', nameEn: 'Pullorum disease', group: 'بكتيري',
    agent: 'Salmonella enterica serovar Gallinarum biovar Pullorum', hosts: 'الدجاج والرومي، خصوصًا الكتاكيت.',
    age: 'أكثر شيوعًا في الطيور أقل من 4 أسابيع؛ قد توجد حالات حاملة في البالغات.',
    summary: 'تختلف الصورة بين تسمم دموي حاد في الكتاكيت وحالة حاملة أو آفات تناسلية في البالغات.',
    clinical: [c('pullorum-huddle','تجمع الكتاكيت قرب مصدر الحرارة',['merck-pullorum']),c('pullorum-weakness','ضعف وفقد شهية وخمول',['merck-pullorum']),c('pullorum-white-pasting','التصاق زرق أبيض حول المخرج',['merck-pullorum'],'الجهاز الهضمي'),c('pullorum-small-survivors','صغر الحجم وضعف النمو في الناجين',['merck-pullorum'])],
    gross: [g('pullorum-yolk-sac','عدم امتصاص كيس المح','كيس المح والسرة',['merck-pullorum']),g('pullorum-gray-nodules','عقيدات رمادية صغيرة في الكبد والطحال والرئة والقلب والقانصة والأمعاء','الأحشاء',['merck-pullorum']),g('pullorum-cecal-cores','مادة جبنية متماسكة داخل الأعورين','الأعوران',['merck-pullorum']),g('pullorum-ovary-lesions','جريبات مبيضية نزفية أو ضامرة مع محتوى جبني في بعض البالغات','المبيض',['merck-pullorum'])],
    differentials: ['التيفويد الطيري','الإيكولاي/التهاب كيس المح','عدوى كتاكيت تسممية أخرى'],
    cautions: ['قد لا توجد آفات واضحة في التسمم الدموي الحاد؛ وآفات البالغات قد لا تميزها عيانيًا عن التيفويد الطيري.','العلامات والآفات لا تؤكد السالمونيلا وحدها.'], sourceIds: ['merck-pullorum'],
  },
  {
    id: 'global-ilt', name: 'التهاب الحنجرة والقصبة الهوائية المعدي', nameEn: 'Infectious laryngotracheitis', group: 'فيروسي',
    agent: 'Gallid alphaherpesvirus 1 (ILT virus)', hosts: 'الدجاج أساسًا؛ وقد يصيب طيورًا دجاجية أخرى.',
    age: 'كل الأعمار القابلة للإصابة؛ تتباين الشدة بحسب العترة والمناعة.',
    summary: 'مرض تنفسي قد يكون شديدًا مع ضيق تنفس وإفرازات دموية، وتتركز آثاره التشريحية في الحنجرة والقصبة.',
    clinical: [c('ilt-severe-dyspnea','ضيق تنفس شديد ومد الرقبة أو اللهاث',['merck-ilt'],'الجهاز التنفسي'),c('ilt-bloody-mucus','سعال أو إخراج مخاط مدمم',['merck-ilt'],'الجهاز التنفسي'),c('ilt-ocular','إفرازات عينية وأنفية والتهاب ملتحمة في الصورة الأقل حدة',['merck-ilt'],'العين والجهاز التنفسي')],
    gross: [g('ilt-tracheal-hemorrhage','احتقان ونزف وخشونة في مخاطية القصبة الهوائية','الحنجرة والقصبة الهوائية',['merck-ilt']),g('ilt-tracheal-casts','إفرازات مخاطية دموية أو فبرينية نخرية قد تسد تجويف القصبة','القصبة الهوائية',['merck-ilt']),g('ilt-tracheal-edema','وذمة واحتقان مخاطية القصبة في الصور الأخف','الحنجرة والقصبة الهوائية',['merck-ilt'])],
    differentials: ['جدري الطيور الدفتيري','النيوكاسل','إنفلونزا الطيور','الميكوبلازما'],
    cautions: ['الإفراز الدموي ليس نوعيًا وحده؛ يجب تقييم شكل القصبة والآفات الأخرى.','لا تخلط بين الآفات العيانية والتغيرات المجهرية.'], sourceIds: ['merck-ilt'],
  },
  {
    id: 'global-ms', name: 'الميكوبلازما المفصلية (التهاب الغشاء الزليلي)', nameEn: 'Mycoplasma synoviae infection', group: 'بكتيري/ميكوبلازما',
    agent: 'Mycoplasma synoviae',
    hosts: 'الدجاج والرومي وطيور أخرى.',
    age: 'قد يظهر في الأعمار المختلفة؛ تزداد أهمية الصورة المفصلية مع عوامل الإجهاد والعدوى المصاحبة.',
    summary: 'قد تكون العدوى تنفسية تحت سريرية، أو تظهر كالتهاب مفاصل وأوتار مع عرج وتورم مفاصل.',
    clinical: [
      c('ms-lameness', 'عرج وميل للجلوس وقلة الحركة', ['merck-ms'], 'الجهاز الحركي'),
      c('ms-hock-swelling', 'تورم مفصل العرقوب أو باطن القدم', ['merck-ms'], 'المفاصل والأقدام'),
      c('ms-depression', 'خمول وضعف عام في الطيور الأشد إصابة', ['merck-ms']),
    ],
    gross: [
      g('ms-synovial-exudate', 'إفراز زليلي أصفر رمادي لزج أو كريمي داخل المفاصل', 'مفصل العرقوب ومفاصل الأجنحة', ['merck-ms']),
      g('ms-tenosynovitis', 'التهاب الأوتار والأغماد الزليلية', 'الأوتار والأغماد', ['merck-ms']),
      g('ms-sternal-bursitis', 'التهاب الجراب القصي/فقاعات الصدر في بعض الطيور', 'الجراب القصي', ['merck-ms']),
    ],
    differentials: ['التهاب أوتار الريو', 'عدوى Staphylococcus', 'إيكولاي المفاصل', 'إصابة أو تشوه هيكلي'],
    cautions: ['استبعد الإصابة والعيوب الهيكلية قبل نسبة العرج إلى الميكوبلازما.', 'لون الإفراز المفصلي وحده لا يحدد المسبب.'],
    sourceIds: ['merck-ms'],
  },
];

export const GLOBAL_CO_INFECTION_NOTES = [
  {
    id: 'cocci-ne',
    diseases: ['global-cocci-tenella', 'global-ne'],
    title: 'الكوكسيديا مع التهاب الأمعاء النخري',
    note: 'تذكر مراجع Merck أن عدوى Eimeria المصاحبة، خصوصًا بعض الأنواع، ترتبط بكثير من فاشيات التهاب الأمعاء النخري. هذا ارتباط مهيئ/مصاحب وليس قاعدة تثبت وجود المرضين في كل حالة.',
    sourceIds: ['merck-cocci', 'merck-ne'],
  },
  {
    id: 'mg-ecoli',
    diseases: ['global-mg'],
    title: 'الميكوبلازما التنفسية مع عدوى E. coli',
    note: 'تصف مراجعة Merck تفاعلًا متعدد المسببات بين M. gallisepticum والفيروسات التنفسية وE. coli؛ وقد ترتبط العدوى الثانوية بالتهاب الأكياس الهوائية والتامور ومحفظة الكبد. لا يُستنتج وجود E. coli من هذه الآفات وحدها.',
    sourceIds: ['merck-mg'],
  },
];

export function getGlobalSources(ids: string[]): GlobalSource[] {
  return GLOBAL_SOURCES.filter((source) => ids.includes(source.id));
}

export function scoreGlobalCase(observedFindingIds: string[]) {
  const observed = new Set(observedFindingIds);
  return GLOBAL_DISEASES.map((disease) => {
    const all = [...disease.clinical, ...disease.gross];
    const matched = all.filter((finding) => observed.has(finding.id));
    return { disease, matched, supportCount: matched.length, totalRecorded: all.length };
  }).filter((item) => item.supportCount > 0)
    .sort((a, b) => b.supportCount - a.supportCount || a.disease.name.localeCompare(b.disease.name, 'ar'));
}
