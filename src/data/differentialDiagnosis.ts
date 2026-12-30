export type FlockType = 'broiler' | 'layer' | 'breeder' | 'turkey_duck';
export type AgeStage = 'day_7' | 'w2_4' | 'w5_8' | 'adult';
export type MortalityPattern = 'low' | 'moderate' | 'high_gradual' | 'sudden_spike';

export type SignCategory =
  | 'respiratory'
  | 'digestive_droppings'
  | 'nervous_locomotor'
  | 'necropsy_respiratory_heart'
  | 'necropsy_digestive_liver'
  | 'necropsy_renal_immune_blood'
  | 'production_egg_general';

export interface SignCategoryMeta {
  key: SignCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export interface ClinicalSign {
  id: string;
  label: string;
  category: SignCategory;
  hallmark?: boolean;
  hint?: string;
  /** Arabic/English terms used to find the same clinical or necropsy finding. */
  searchTerms?: string[];
}

export interface DiseaseLink {
  chapterSlug?: string;
  archiveDocId?: string;
  archivePage?: number;
  label: string;
}

export interface DiseaseProfile {
  id: string;
  name: string;
  nameEn: string;
  type: 'viral' | 'bacterial' | 'parasitic' | 'fungal' | 'toxic' | 'nutritional' | 'management';
  typeLabel: string;
  agent: string;
  incubation: string;
  flockTypes: FlockType[];
  ages: AgeStage[];
  mortality: MortalityPattern[];
  summary: string;
  /** Weight per clinical sign (1 = supportive, 2 = strong, 3 = very strong, 4 = hallmark/pathognomonic) */
  signs: Record<string, number>;
  /** Signs that strongly argue against this disease if present */
  contradicts?: Record<string, number>;
  /** Core differentiators shown in matrices & cards */
  matrix: {
    respiratory: string;
    droppings: string;
    keyLesions: string;
    synovialOrEgg: string;
  };
  labTests: string[];
  actionPlan: string[];
  warnings: string[];
  disinfection: {
    label: string;
    protocol: string;
  };
  links: DiseaseLink[];
}

export const FLOCK_TYPES: Array<{ key: FlockType; label: string }> = [
  { key: 'broiler', label: 'تسمين (Broilers)' },
  { key: 'layer', label: 'بياض (Layers)' },
  { key: 'breeder', label: 'أمهات (Breeders)' },
  { key: 'turkey_duck', label: 'بط ورومي (Ducks / Turkey)' },
];

export const AGE_STAGES: Array<{ key: AgeStage; label: string }> = [
  { key: 'day_7', label: 'عمر يوم – أسبوع' },
  { key: 'w2_4', label: '2 – 4 أسابيع' },
  { key: 'w5_8', label: '5 – 8 أسابيع' },
  { key: 'adult', label: 'بالغ / إنتاج بيض' },
];

export const MORTALITY_PATTERNS: Array<{ key: MortalityPattern; label: string }> = [
  { key: 'low', label: 'منخفض / بطء نمو فقط' },
  { key: 'moderate', label: 'متوسط ومتدرج' },
  { key: 'high_gradual', label: 'مرتفع متصاعد' },
  { key: 'sudden_spike', label: 'نفوق مفاجئ وحاد' },
];

export const SIGN_CATEGORIES: SignCategoryMeta[] = [
  {
    key: 'respiratory',
    label: 'الأعراض التنفسية والوجه والعين',
    shortLabel: 'تنفسي ووجه',
    description: 'طبيعة الصوت التنفسي، السعال، تورم الوجه والعينين، والإفرازات.',
  },
  {
    key: 'digestive_droppings',
    label: 'الزرق والإسهال',
    shortLabel: 'الزرق والإسهال',
    description: 'لون وقوام الإسهال ودرجة بلل الفرشة وبقايا العلف غير المهضوم.',
  },
  {
    key: 'nervous_locomotor',
    label: 'الأعراض العصبية والحركية والمفاصل',
    shortLabel: 'عصبي ومفاصل',
    description: 'التواء الرقبة، الشلل، العرج، تورم المفاصل، وهشاشة العظام.',
  },
  {
    key: 'necropsy_respiratory_heart',
    label: 'التشريح: القصبة والرئة والأكياس الهوائية والقلب',
    shortLabel: 'تشريح تنفسي/قلب',
    description: 'الدم أو التجبنات في القصبة، الأكياس الهوائية، وغشاء التامور.',
  },
  {
    key: 'necropsy_digestive_liver',
    label: 'التشريح: الكبد والمعدة والأمعاء والبنكرياس',
    shortLabel: 'تشريح هضمي/كبد',
    description: 'لون وآفات الكبد، المعدة الغدية، القانصة، الأمعاء، والأعورين.',
  },
  {
    key: 'necropsy_renal_immune_blood',
    label: 'التشريح: الكلى والبرسا والمناعة والدم',
    shortLabel: 'كلى/برسا/دم',
    description: 'تضخم الكلى واليورات، غدة فابريشيوس، نخاع العظم، والأعصاب.',
  },
  {
    key: 'production_egg_general',
    label: 'الإنتاج وجودة البيض والعلامات الظاهرية',
    shortLabel: 'بيض وعلامات عامة',
    description: 'إنتاج البيض وتشوهات القشرة، التقزم، الريش، والسلوك العام للقطيع.',
  },
];

export const CLINICAL_SIGNS: ClinicalSign[] = [
  // Respiratory & Face
  { id: 'resp_rapid_sneeze', label: 'عطاس وصفير وخنفرة تنفسية تنتشر بسرعة داخل القطيع', category: 'respiratory', hint: 'شائعة في التهاب الشعب المعدي، لكنها ليست نوعية له؛ قد تظهر أيضاً مع النيوكاسل والميكوبلازما والميتابنيموفيروس والعدوى الثانوية.' },
  { id: 'resp_pump_handle', label: 'شهيق حاد مع مد الرقبة لأعلى والأمام (Pump-handle)', category: 'respiratory' },
  { id: 'resp_blood_cough', label: 'سعال دموي وتناثر بقع دم على الجدران أو الفرشة', category: 'respiratory', hallmark: true },
  { id: 'resp_rattling', label: 'حشرجة وخرخرة تنفسية حادة مع فتح الفم', category: 'respiratory' },
  { id: 'resp_facial_edema', label: 'تورم الوجه والجيوب الأنفية (Facial edema / رأس متورم)', category: 'respiratory' },
  { id: 'resp_conjunctivitis', label: 'التهاب ملتحمة صديدي وإغلاق العينين مع إفرازات', category: 'respiratory' },
  { id: 'resp_foam_eye', label: 'رغوة في العين وإفرازات أنفية مزمنة برائحة أو بدونها', category: 'respiratory' },
  { id: 'resp_silent_gasp', label: 'لهاث سريع وصعوبة تنفس بدون صوت خشن في كتاكيت صغيرة', category: 'respiratory' },
  { id: 'resp_eye_close', label: 'وقوف الطائر مغمض العين («تقليص حجم العين») وخمول', category: 'respiratory' },
  { id: 'pox_cutaneous_scabs', label: 'عقيدات ثؤلولية وقشور سميكة داكنة على العرف والدلايات والجفون (جدري جاف)', category: 'respiratory', hallmark: true },
  { id: 'pox_diphtheritic_mouth', label: 'لويحات وأغشية كاذبة صفراء جبنية ملتصقة بالفم والحنجرة (جدري رطب)', category: 'respiratory', hallmark: true },

  // Digestive & Droppings
  { id: 'drop_green_oily', label: 'إسهال مائي أخضر زيتي ملتصق بريش الذيل', category: 'digestive_droppings' },
  { id: 'drop_white_chalky', label: 'زرق أبيض طباشيري أو جيري؛ قد يزداد مع قلة الأكل أو الجفاف وطرح اليورات', category: 'digestive_droppings' },
  { id: 'drop_white_watery_wet', label: 'إسهال مائي أبيض غزير مع تبلل كلي للفرشة (يورات)', category: 'digestive_droppings' },
  { id: 'drop_bloody', label: 'إسهال مدمم صريح أو بني مائي مع أنسجة مخاطية', category: 'digestive_droppings' },
  { id: 'drop_orange_undigested', label: 'إسهال برتقالي مع علف غير مهضوم في الزرق', category: 'digestive_droppings' },
  { id: 'drop_pasty_vent', label: 'إسهال أبيض ملتصق بالمخرج في كتاكيت صغيرة (Pasty vent)', category: 'digestive_droppings' },
  { id: 'drop_brown_mucoid', label: 'إسهال أصفر مخاطي أو بني محمر', category: 'digestive_droppings' },
  { id: 'drop_sulfur_yellow', label: 'زرق أصفر أو أصفر مخضر قد يُشاهد في الهستوموناس وأسباب معوية أخرى', category: 'digestive_droppings' },

  // Nervous & Locomotor & Joints
  { id: 'neuro_torticollis', label: 'التواء الرقبة (Torticollis) ودوران الطائر حول نفسه', category: 'nervous_locomotor' },
  { id: 'neuro_tremor', label: 'رعشة واهتزاز بالرأس والرقبة في كتاكيت عمر أسبوع–أسبوعين', category: 'nervous_locomotor' },
  { id: 'neuro_leg_split', label: 'شلل أرجل (رجل للأمام والأخرى للخلف) وتدلي جناح', category: 'nervous_locomotor' },
  { id: 'neuro_curled_toe', label: 'التفاف أصابع القدم للداخل والمشي على العرقوب', category: 'nervous_locomotor' },
  { id: 'neuro_limberneck', label: 'شلل رخو كامل وارتخاء الرقبة للأمام (Limberneck)', category: 'nervous_locomotor', hallmark: true },
  { id: 'neuro_ataxia_fall', label: 'فقدان توازن وسقوط للخلف أو الجانب وتقلصات (تلين دماغ)', category: 'nervous_locomotor' },
  { id: 'joint_swelling', label: 'عرج وتورم بالمفاصل أو وسادة القدم', category: 'nervous_locomotor' },
  { id: 'joint_green_skin', label: 'تلون جلد المفصل بالأخضر مع تليف أو تمزق أوتار', category: 'nervous_locomotor', hallmark: true },
  { id: 'joint_synovial_creamy', label: 'سائل مفصلي كريمي سميك', category: 'nervous_locomotor' },
  { id: 'joint_synovial_yellow', label: 'سائل مفصلي أصفر شاحب', category: 'nervous_locomotor' },
  { id: 'joint_synovial_grey', label: 'إفراز زلالي لزج كريمي إلى أصفر رمادي', category: 'nervous_locomotor' },
  { id: 'joint_synovial_caseous', label: 'مواد متجبنة داخل المفصل', category: 'nervous_locomotor' },
  { id: 'bone_brittle_rickets', label: 'هشاشة وكسور سهلة بعظام الأرجل أو تنكرز رأس عظمة الفخذ', category: 'nervous_locomotor' },

  // Necropsy: Respiratory & Heart
  { id: 'pm_trachea_caseous_plug', label: 'تجمعات مخاطية كثيفة أو سدادات صفراء/تجبنية عند تفرع القصبة الهوائية (Syrinx)', category: 'necropsy_respiratory_heart', hint: 'المخاط الكثيف قد يصاحب IB؛ أما السدادة التجبنية الصلبة فقد تشير إلى عدوى ثانوية أو تشخيص آخر، ولا تُعد علامة نوعية لفيروس IB وحده.' },
  { id: 'pm_trachea_blood_cast', label: 'تجلطات دموية (Blood Cast) أو غشاء كاذب دامي بالقصبة', category: 'necropsy_respiratory_heart', hallmark: true },
  { id: 'pm_trachea_ring_hem', label: 'خطوط ونقاط نزفية حلقية على جدار القصبة دون انسداد دمي', category: 'necropsy_respiratory_heart' },
  { id: 'pm_airsac_thick', label: 'تضبب وعتمة وتجبن سميك في الأكياس الهوائية', category: 'necropsy_respiratory_heart' },
  { id: 'pm_pericarditis_perihep', label: 'التهاب غشاء التامور (Pericarditis) والغلاف الكبدي الفيبريني', category: 'necropsy_respiratory_heart' },
  { id: 'pm_hydropericardium', label: 'استسقاء غشاء التامور بسائل أصفر صافي حول القلب (HPS)', category: 'necropsy_respiratory_heart', hallmark: true },
  { id: 'pm_lung_nodules', label: 'عقيدات بيضاء أو صفراء متجبنة في الرئة والأكياس الهوائية', category: 'necropsy_respiratory_heart' },
  { id: 'pm_heart_hem', label: 'نقاط نزفية على دهن القلب وعضلة القلب أو التهاب عضلة القلب', category: 'necropsy_respiratory_heart' },

  // Necropsy: Digestive & Liver
  { id: 'pm_provent_hem', label: 'نزوف في حلمات المعدة الغدية (قد تظهر في بعض العترات الضارية وأسباب أخرى)', category: 'necropsy_digestive_liver' },
  { id: 'pm_provent_swollen', label: 'تضخم وتورم ووذمة جدار المعدة الغدية', category: 'necropsy_digestive_liver' },
  { id: 'pm_gizzard_erosion', label: 'تقرحات أو تآكل واضح في بطانة القانصة (AGE)', category: 'necropsy_digestive_liver', hallmark: true },
  { id: 'pm_liver_ibh', label: 'تضخم وشحوب وهشاشة الكبد مع بقع نخرية أرجوانية/نزفية', category: 'necropsy_digestive_liver', hallmark: true },
  { id: 'pm_liver_bronze', label: 'تضخم الكبد وهشاشته مع تلون صفراوي/أخضر محتمل (ليس علامة تأكيدية منفردة)', category: 'necropsy_digestive_liver', hallmark: true },
  { id: 'pm_liver_focal_necrosis', label: 'نقاط بيضاء/صفراء متنكرزة على الكبد والطحال والكلية', category: 'necropsy_digestive_liver' },
  { id: 'pm_liver_caseous_surface', label: 'مواد أو كتل صفراء متجبنة ملتصقة بسطح الكبد (Caseous material)', category: 'necropsy_digestive_liver', hint: 'المادة المتجبنة المتماسكة تختلف عن الغشاء الفبريني؛ لا تسجّل الطبقة الفبرينية هنا، ولا تحدد هذه الآفة المسبب بمفردها.', searchTerms: ['تجبن', 'تجبنات', 'كتل متجبنة', 'مادة متجبنة', 'caseous', 'caseous exudate', 'caseous plaques'] },
  { id: 'pm_liver_fibrinous_coating', label: 'طبقة أو خيوط ترسبات فبرينية بيضاء/صفراء تغطي سطح الكبد (Fibrinous perihepatitis)', category: 'necropsy_digestive_liver', hint: 'غالباً غشاء أو طبقة ليفية ملتصقة بمحفظة الكبد، وقد تترافق مع التهاب التامور والأكياس الهوائية.', searchTerms: ['فبرين', 'فبرينية', 'ترسبات فبرينية', 'غشاء فبريني', 'غلاف كبدي', 'fibrin', 'fibrinous', 'perihepatitis'] },
  { id: 'pm_liver_surface_blood_clots', label: 'كتلة دموية كبيرة متجلطة داخل التجويف البطني، غالباً منشؤها تمزق كبد دهني هش (Hemoperitoneum / hepatic rupture)', category: 'necropsy_digestive_liver', hallmark: true, hint: 'المقصود جلطة دموية كبيرة داخل التجويف البطني (Hemoperitoneum)، غالباً بسبب تمزق كبد دهني هش. لا تسجّل هنا مجرد بقع نزفية صغيرة داخل نسيج الكبد؛ فهذه قد تُشاهد في IBH/HHS وأمراض أخرى.', searchTerms: ['جلطة دموية كبيرة', 'كتلة دموية في البطن', 'نزيف التجويف البطني', 'نزف التجويف البطني', 'دم متجلط بالبطن', 'hemoperitoneum', 'large blood clot', 'clotted blood in abdomen', 'hepatic rupture'] },
  { id: 'pm_liver_blackhead', label: 'بقع دائرية منخفضة ومتنكرزة في الكبد (قد ترافق الهستوموناس)', category: 'necropsy_digestive_liver', hallmark: true, hint: 'لا يشترط وجود آفات كبدية نموذجية في كل حالات الهستوموناس؛ افحص الأعورين أيضاً وسجّل آفتهما بشكل مستقل.' },
  { id: 'pm_liver_fatty_pale', label: 'كبد شاحب/دهني متضخم مع نزف أو هشاشة (سموم فطرية)', category: 'necropsy_digestive_liver' },
  { id: 'pm_cecal_tonsils', label: 'تنكرز وتقرح نزفي في لوزتي الأعورين وبقع باير', category: 'necropsy_digestive_liver' },
  { id: 'pm_ceca_blood_cores', label: 'امتلاء الأعورين بدم صريح أو قوالب دموية (آفة نزفية)', category: 'necropsy_digestive_liver', hallmark: true, hint: 'تُسجّل هنا الآفة الدموية داخل الأعورين؛ أما الجدار السميك والمحتوى النخري/المتجبن دون امتلاء دموي فيُسجّل كعلامة منفصلة.' },
  { id: 'pm_ceca_wall_thick_necrotic', label: 'سماكة وتضخم جدار الأعورين مع محتوى نخري أو متجبن (Typhlitis)', category: 'necropsy_digestive_liver', hallmark: true, hint: 'قد تظهر في الهستوموناس حتى دون آفات كبدية نموذجية أو زرق أصفر كبريتي؛ وتحتاج إلى التفريق عن التهاب الأمعاء التقرحي وأسباب أخرى.' },
  { id: 'pm_larynx_trachea_diphtheritic_membrane', label: 'غشاء كاذب متجبن/دفتيري ملتصق بالحنجرة والقصبة الهوائية', category: 'necropsy_respiratory_heart', hallmark: true, hint: 'قد يظهر في ILT الشديد، لكنه ليس حصرياً له؛ افحص القصبة والحنجرة وأكد التشخيص بـ PCR أو النسيج.' },
  { id: 'pm_shank_foot_ecchymosis', label: 'كدمات أو نزوف نقطية تحت جلد الساقين والأقدام (Shank/foot ecchymosis)', category: 'necropsy_renal_immune_blood', hint: 'قد تظهر مع إنفلونزا الطيور عالية الضراوة ضمن الصورة الجهازية، لكنها ليست نوعية بمفردها.' },
  { id: 'pm_intestine_necrotic', label: 'أمعاء متضخمة بغشاء نخري كاذب («فوطة تركية») ورائحة كريهة', category: 'necropsy_digestive_liver', hallmark: true },
  { id: 'pm_intestine_pale_undigested', label: 'أمعاء باهتة منتفخة تحتوي علفاً غير مهضوم', category: 'necropsy_digestive_liver' },
  { id: 'pm_pancreas_atrophy', label: 'ضمور شديد أو نزف في البنكرياس', category: 'necropsy_digestive_liver' },

  // Necropsy: Renal, Immune & Blood
  { id: 'pm_kidney_urates', label: 'تضخم وشحوب الكليتين وترسب بلورات اليورات البيضاء بالحالبين', category: 'necropsy_renal_immune_blood', hint: 'قد يدعم العترة الكلوية من IB عند توافق الصورة السريرية؛ لكنه ليس خاصاً بها، إذ قد يحدث مع الجفاف وأسباب كلوية أو غذائية أخرى.' },
  { id: 'pm_bursa_lesion', label: 'تورم جيلاتيني/نزفي أو ضمور حاد في غدة فابريشيوس (البرسا)', category: 'necropsy_renal_immune_blood', hallmark: true },
  { id: 'pm_bone_marrow_fatty', label: 'نخاع عظم دهني أو مائي شاحب للغاية (فقر دم لاتنسجي)', category: 'necropsy_renal_immune_blood', hallmark: true },
  { id: 'pm_blue_wing_hem', label: 'أنزفة تحت جلد الأجنحة (الجناح الأزرق) وبعضلات الصدر والفخذ', category: 'necropsy_renal_immune_blood', hallmark: true },
  { id: 'pm_thigh_muscle_hem', label: 'أنزفة وتكدمات على عضلات الصدر والفخذين', category: 'necropsy_renal_immune_blood' },
  { id: 'pm_sciatic_nerve', label: 'تضخم الأعصاب الطرفية (العصب الوركي) أو أورام بالأعضاء الداخلية', category: 'necropsy_renal_immune_blood', hallmark: true },
  { id: 'pm_omphalitis', label: 'التهاب السرة وعدم امتصاص كيس المح بكتاكيت الأسبوع الأول', category: 'necropsy_renal_immune_blood' },

  // Production, Egg Quality & General
  { id: 'prod_egg_drop_severe', label: 'انخفاض حاد في إنتاج البيض (20 – 70%)', category: 'production_egg_general' },
  { id: 'prod_egg_shell_watery', label: 'بيض مشوّه بقشرة رقيقة/مجعدة مع سيولة الزلال (Watery albumen)', category: 'production_egg_general' },
  { id: 'prod_false_layer', label: 'ظاهرة الدجاج المبيض المزيف / تكيس قناة البيض (Cystic Oviduct)', category: 'production_egg_general', hallmark: true },
  { id: 'prod_egg_eds_clean', label: 'بيض بدون قشرة (برشت) أو باهت دون أعراض تنفسية واضحة', category: 'production_egg_general' },
  { id: 'gen_stunting_helicopter', label: 'تفاوت شديد في الأوزان مع ريش أجنحة بارز («الهليكوبتر»)', category: 'production_egg_general', hallmark: true },
  { id: 'gen_pale_bird', label: 'شحوب واختفاء اللون الأصفر من المنقار والأرجل (Pale Bird)', category: 'production_egg_general' },
  { id: 'gen_cyanosis_comb', label: 'احتقان واسوداد أو ازرقاق العرف والداليات وأنزفة بالأرجل', category: 'production_egg_general' },
  { id: 'gen_pale_anemia', label: 'شحوب شديد في العرف والداليات والوجه (أنيميا)', category: 'production_egg_general' },
  { id: 'gen_swollen_wattles', label: 'تورم الداليات بحدة أو التهابها', category: 'production_egg_general' },
  { id: 'gen_ammonia_heat', label: 'رائحة أمونيا نفاذة أو حرارة ورطوبة مرتفعة وتجمع/لهث جماعي', category: 'production_egg_general' },
  { id: 'gen_bad_feed_mold', label: 'علف رطب/متعفن أو تخزين سيئ قبل ظهور الحالة', category: 'production_egg_general' },
  { id: 'gen_egg_peritonitis', label: 'التهاب الصفاق البيضي وانفجار الصفار في التجويف البطني', category: 'production_egg_general' },
];

export const SIGN_MAP: Record<string, ClinicalSign> = CLINICAL_SIGNS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<string, ClinicalSign>
);

export const DISEASE_PROFILES: DiseaseProfile[] = [
  {
    id: 'nd',
    name: 'مرض النيوكاسل الضاري (ND)',
    nameEn: 'Newcastle Disease (APMV-1 / VVND)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Paramyxoviridae — APMV-1 (عترات ضارية Velogenic)',
    incubation: '2–15 يوماً (غالباً 4–6 أيام)',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['day_7', 'w2_4', 'w5_8', 'adult'],
    mortality: ['high_gradual', 'sudden_spike'],
    summary: 'مرض فيروسي جهازي تختلف صورته حسب ضراوة العترة ومناعة القطيع؛ قد يغلب عليه التنفس أو الجهاز الهضمي أو الجهاز العصبي. تدعم الاشتباه آفات نزفية أو نخرية في المعدة الغدية والأمعاء واللوزتين الأعوريتين في بعض العترات الضارية، لكن لا توجد علامة سريرية أو تشريحية منفردة تشخّصه.',
    signs: {
      drop_green_oily: 3,
      neuro_torticollis: 3,
      pm_provent_hem: 4,
      pm_cecal_tonsils: 4,
      pm_trachea_ring_hem: 2,
      resp_rattling: 2,
      resp_facial_edema: 1,
      prod_egg_drop_severe: 2,
      gen_cyanosis_comb: 1,
    },
    contradicts: {},
    matrix: {
      respiratory: 'قد تظهر حشرجة وضيق تنفس؛ وتختلف الصورة حسب العترة ومناعة القطيع، ولا يُستخدم غياب السعال الدموي وحده لاستبعاد المرض.',
      droppings: 'إسهال مائي أخضر زيتي مميز ملتصق بريش الذيل',
      keyLesions: 'أنزفة حلقية بالقصبة + نزف حلمات المعدة الغدية + تنكرز لوزتي الأعورين',
      synovialOrEgg: 'انخفاض حاد في إنتاج البيض وتشوه القشرة',
    },
    labTests: [
      'RT-PCR لجين F ثم تحليل موقع القطع البروتيني (F cleavage site) أو ICPI لتقييم الضراوة وفق المختبر المرجعي',
      'HI أو ELISA لمتابعة الأجسام المضادة والتحصين؛ لا يُستخدم وحده لإثبات الضراوة أو التشخيص الحاد',
      'الفحص النسيجي للوزتي الأعورين وبقع باير، أو العزل في أجنة البيض (ECE)',
    ],
    actionPlan: [
      'اعزل القطيع وقلل حركة الطيور والأفراد والمعدات، واطلب تقييماً بيطرياً عاجلاً مع الإبلاغ للجهة البيطرية المختصة وفق اللوائح المحلية.',
      'أرسل عينات مناسبة للتأكيد الجزيئي وتحديد ضراوة العترة؛ لا تعتمد على العلامات أو التحصين كبديل للتشخيص.',
      'لا يوجد علاج مضاد للفيروس؛ يقتصر الدعم ومعالجة العدوى البكتيرية الثانوية على خطة يحددها الطبيب بعد التقييم.',
    ],
    warnings: [
      'لا تستخدم التحصين الاضطراري أو الأدوية أو المطهرات على الطيور كإجراء تلقائي أثناء التفشي؛ يحدد الطبيب والسلطة البيطرية الخطة المناسبة للعترة وحالة القطيع.',
    ],
    disinfection: {
      label: 'بروتوكول تطهير فيروسي شديد',
      protocol: 'Biocid-30 بتركيز 1 لتر/100 لتر للعنابر الموبوءة، أو Virkon-S (1:100) + TH4 (1:200) أو تبخير الفورمالين.',
    },
    links: [
      { chapterSlug: 'newcastle-disease', label: 'فصل النيوكاسل' },
      { archiveDocId: 'newcastle-disease-nd', archivePage: 1, label: 'أرشيف PDF النيوكاسل' },
      { archiveDocId: 'infectious-bronchitis-ib', archivePage: 14, label: 'جدول التفريق IB/ILT/ND' },
    ],
  },
  {
    id: 'ib',
    name: 'التهاب الشعب الهوائية المعدي (IB)',
    nameEn: 'Infectious Bronchitis Virus (IBV)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Coronaviridae — Gammacoronavirus (Mass, 4/91, Var2, QX)',
    incubation: '18–36 ساعة (قصيرة جداً)',
    flockTypes: ['broiler', 'layer', 'breeder'],
    ages: ['day_7', 'w2_4', 'w5_8', 'adult'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'فيروس تنفسي شديد العدوى؛ يسبب عطاساً وسعالاً وحشرجة مع مخاط زائد بالقصبة. قد تسبب بعض العترات إصابة كلوية مع تضخم الكلى وترسب اليورات، كما قد تؤثر العترات التناسلية في قناة البيض وجودة القشرة وإنتاج البيض. التجبنات الشديدة قد تعكس عدوى ثانوية ولا تثبت IB وحده.',
    signs: {
      resp_rapid_sneeze: 3,
      pm_trachea_caseous_plug: 2,
      pm_kidney_urates: 3,
      drop_white_watery_wet: 3,
      prod_egg_shell_watery: 4,
      prod_false_layer: 3,
      prod_egg_drop_severe: 3,
      pm_airsac_thick: 2,
      pm_provent_swollen: 1,
      resp_rattling: 2,
      resp_facial_edema: 1,
    },
    contradicts: {},
    matrix: {
      respiratory: 'عطاس وسعال وحشرجة مع زيادة المخاط بالقصبة؛ وتختلف الشدة حسب العترة والعمر والعدوى المصاحبة.',
      droppings: 'قد يظهر بلل زائد بالفرشة مع العترات الكلوية، لكنه ليس علامة منفردة كافية للتشخيص.',
      keyLesions: 'مخاط زائد بالقصبة؛ وقد تظهر آفات كلوية وترسبات يورات مع بعض العترات، بينما السدادات التجبنية الصلبة تستدعي البحث عن عدوى مصاحبة',
      synovialOrEgg: 'قشرة رقيقة/مجعدة، زلال مائي، أو متلازمة الدجاج المبيض المزيف (QX)',
    },
    labTests: [
      'RT-PCR يستهدف جين الشوكة السطحية (S1 gene) لتحديد العترة الكلوية أو المتحورة (Var2 / IS885 / QX)',
      'كيمياء الدم: ارتفاع حاد في حامض اليوريك (Uric Acid) والكرياتينين في العترات الكلوية',
      'اختبار ELISA لمتابعة مستوى التتر وتجانس التحصين',
    ],
    actionPlan: [
      'حسّن التهوية ودرجة الحرارة وفق عمر الطيور وقياسات العنبر، ووفّر ماءً نظيفاً وراقب استهلاك المياه والفرشة.',
      'في الاشتباه بالعترة الكلوية، قيّم حالة المياه والكلى والعليقة مع الطبيب؛ لا تُخفض البروتين أو تستخدم مدرات البول دون تشخيص وتحليل للعليقة.',
      'لا تعالج الفيروس بالمضادات الحيوية؛ لا تُستخدم المضادات إلا عند إثبات عدوى بكتيرية ثانوية وباختيار بيطري يستند إلى الحساسية وفترة السحب.',
    ],
    warnings: [
      'لا يمكن تعميم قائمة أدوية آمنة أو ممنوعة لكل حالة كلوية؛ تجنب وصف الأدوية أو المدرات دون تقييم وظائف الكلى ومراجعة الطبيب وفترة السحب.',
    ],
    disinfection: {
      label: 'تطهير فيروسي شامل + خطوط المياه',
      protocol: 'Virkon-S (1:100) للعنبر و(1:200) لخطوط المياه، أو GPC-8 (1:200) أو TH4 مع غسيل Quatovet للخطوط.',
    },
    links: [
      { chapterSlug: 'infectious-bronchitis', label: 'فصل IB' },
      { archiveDocId: 'infectious-bronchitis-ib', archivePage: 1, label: 'أرشيف PDF لمرض IB' },
      { archiveDocId: 'infectious-bronchitis-ib', archivePage: 20, label: 'بروتوكول العلاج الداعم' },
    ],
  },
  {
    id: 'ilt',
    name: 'التهاب الحنجرة والقصبة الهوائية المعدي (ILT)',
    nameEn: 'Infectious Laryngotracheitis (ILT)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Herpesviridae — Gallid herpesvirus 1',
    incubation: '6–12 يوماً',
    flockTypes: ['layer', 'breeder', 'broiler'],
    ages: ['w5_8', 'adult'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'عدوى فيروسية تصيب الحنجرة والقصبة الهوائية؛ تتراوح من التهاب تنفسي خفيف إلى صورة شديدة بها سعال وإخراج مخاط مدمم، والتهاب قصبة نزفي مع إفرازات قد تسد مجراها. يدعم السعال الدموي والآفات القصبية الاشتباه بقوة، ويُؤكد التشخيص بـ PCR أو الفحص النسيجي.',
    signs: {
      resp_pump_handle: 3,
      resp_blood_cough: 4,
      pm_trachea_blood_cast: 4,
      pm_larynx_trachea_diphtheritic_membrane: 3,
      resp_conjunctivitis: 2,
      resp_rattling: 2,
      prod_egg_drop_severe: 1,
    },
    contradicts: {},
    matrix: {
      respiratory: 'شهيق حاد مع مد الرقبة لأعلى (Pump-handle) وسعال دموي صريح',
      droppings: 'زرق طبيعي أو أبيض خفيف (لا يوجد إسهال مميز)',
      keyLesions: 'تجلطات دموية (Blood Cast) وغشاء متخثر وتقشر الغشاء المخاطي بالقصبة الهوائية',
      synovialOrEgg: 'انخفاض مؤقت في البيض والتهاب ملتحمة حاد',
    },
    labTests: [
      'PCR لعينات القصبة الهوائية والملتحمة',
      'الفحص النسيجي للبحث عن الأجسام المشتملة داخل نواة خلايا القصبة الهوائية',
    ],
    actionPlan: [
      'قلل حركة الطيور والأفراد والمعدات، واطلب تأكيداً بـ PCR أو الفحص النسيجي وتقييماً بيطرياً لتحديد نطاق العدوى. لا يُتخذ قرار تحصين الطيور المجاورة إلا ضمن خطة بيطرية.',
      'حسّن التهوية وقلل الغبار والأمونيا؛ لا يُختار نوع اللقاح أو توقيت التحصين إلا ضمن خطة بيطرية تراعي تاريخ التحصين والانتشار.',
    ],
    warnings: [
      'لا تُعطِ لقاحات ILT الحية من أصل أجنة البيض (CEO) بشكل عشوائي لخطورة ارتداد الضراوة وانتشارها عبر العنابر.',
    ],
    disinfection: {
      label: 'تطهير فيروسي ممتد المفعول',
      protocol: 'تطهير ثنائي: يودوفور (Biocid-30 1:250) يليه TH4 (1:200) أو Virkon-S (1:100) مع فترة تفريغ كافية.',
    },
    links: [
      { chapterSlug: 'infectious-laryngotracheitis', label: 'فصل ILT' },
      { archiveDocId: 'infectious-bronchitis-ib', archivePage: 14, label: 'المقارنة السريرية IB/ILT/ND' },
    ],
  },
  {
    id: 'ai_hpai',
    name: 'إنفلونزا الطيور عالية الضراوة (HPAI)',
    nameEn: 'Highly Pathogenic Avian Influenza (H5N1 / H5N8)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Orthomyxoviridae — Influenza A (H5N1 / H5N8)',
    incubation: 'ساعات إلى 3–5 أيام',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['day_7', 'w2_4', 'w5_8', 'adult'],
    mortality: ['sudden_spike', 'high_gradual'],
    summary: 'عدوى بفيروس إنفلونزا الطيور عالي الضراوة قد تسبب مرضاً جهازياً حاداً ونفوقاً مفاجئاً، مع زرقة ووذمة الرأس والعرف والداليات ونزف أو نخر متعدد الأعضاء في بعض الحالات. تختلف الآفات باختلاف العترة والعائل ومرحلة المرض، ولا تكفي العلامات الظاهرية وحدها للتشخيص.',
    signs: {
      gen_cyanosis_comb: 3,
      resp_facial_edema: 3,
      pm_shank_foot_ecchymosis: 3,
      pm_heart_hem: 2,
      pm_provent_hem: 1,
      pm_thigh_muscle_hem: 2,
      prod_egg_drop_severe: 2,
      drop_green_oily: 1,
      neuro_torticollis: 1,
    },
    contradicts: {},
    matrix: {
      respiratory: 'احتقان حاد وضيق تنفس مع تورم شديد بالوجه والعرف والداليات',
      droppings: 'إسهال أخضر/مائي أحياناً مع نفوق حاد',
      keyLesions: 'أنزفة واسعة تحت الجلد والأرجل وعضلات الصدر وعلى دهن القلب والمعدة الغدية',
      synovialOrEgg: 'توقف شبه كامل أو انهيار مفاجئ في إنتاج البيض',
    },
    labTests: [
      'RT-PCR للكشف عن Influenza A وتحديد H5/H7؛ ثم تحليل موقع القطع في HA أو التسلسل لتحديد الضراوة والنمط الفرعي',
      'الاختبارات المصلية مثل HI تُستخدم وفق الغرض الوبائي؛ لا تستبدل RT-PCR والتوصيف الجزيئي',
    ],
    actionPlan: [
      'عزل المزرعة بالكامل ومنع حركة الطيور والبيض والعمال والإبلاغ البيطري الفوري.',
      'تطبيق إجراءات الحماية الشخصية (كمامات وقفازات) لأن الفيروس ذو خطر مشترك على الإنسان.',
    ],
    warnings: [
      'اختيار اللقاح أو استخدامه يخضع للسلطة البيطرية والبرنامج الوطني والعترة المتداولة؛ التحصين لا يستبدل الإبلاغ والعزل والتأكيد المعملي وإجراءات المكافحة.',
    ],
    disinfection: {
      label: 'تطهير وبائي صارم',
      protocol: 'إزالة الفرشة ودفن/حرق آمن، ثم Virkon-S (1:100) وتبخير الفورمالين أو Aldecol V.A (1%).',
    },
    links: [
      { chapterSlug: 'avian-influenza', label: 'فصل إنفلونزا الطيور' },
      { archiveDocId: 'avian-influenza-salmonella', archivePage: 1, label: 'أرشيف PDF الإنفلونزا' },
    ],
  },
  {
    id: 'ai_lpai',
    name: 'إنفلونزا الطيور منخفضة الضراوة (H9N2)',
    nameEn: 'Low Pathogenic Avian Influenza (LPAI - H9N2)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Orthomyxoviridae — Influenza A (H9N2)',
    incubation: '1–5 أيام',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8', 'adult'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'عدوى منخفضة الضراوة غالباً ما تسبب أعراضاً تنفسية خفيفة أو انخفاضاً في إنتاج البيض؛ وقد تشتد الصورة مع العدوى المصاحبة مثل E. coli أو الميكوبلازما. التجبنات الشديدة أو الآفات الجهازية لا تُنسب إلى الفيروس وحده دون فحص العدوى الثانوية والتشخيص المعملي.',
    signs: {
      pm_trachea_caseous_plug: 1,
      resp_rattling: 2,
      resp_facial_edema: 1,
      pm_airsac_thick: 2,
      prod_egg_drop_severe: 2,
      resp_conjunctivitis: 1,
      pm_kidney_urates: 1,
    },
    matrix: {
      respiratory: 'حشرجة وتورم خفيف بالوجه وسدادات تجبنية عند التداخل البكتيري',
      droppings: 'طبيعي أو إسهال خفيف',
      keyLesions: 'سدادات تجبنية بالقصبة الهوائية + تضبب الأكياس الهوائية عند التداخل مع E. coli/MG',
      synovialOrEgg: 'انخفاض إنتاج البيض وجودة القشرة',
    },
    labTests: [
      'RT-PCR للتحقق من H9N2 واستبعاد H5/ND/IB المصاحب',
      'اختبار HI لتقييم الاستجابة للقاحات الزيتية',
    ],
    actionPlan: [
      'حسّن جودة الهواء والتهوية وقلل الأمونيا والغبار، وقيّم وجود عدوى فيروسية أو بكتيرية متزامنة.',
      'لا تستخدم المضادات الحيوية ضد H9N2 نفسه؛ تُعالج العدوى البكتيرية الثانوية فقط بعد تقييم بيطري واختبار الحساسية عند ملاءمته.',
    ],
    warnings: [
      'وجود سدادات القصبة في H9N2 يتشابه مع IB التنفسي؛ لا تحسم التشخيص بدون PCR.',
    ],
    disinfection: {
      label: 'تطهير فيروسي قياسي',
      protocol: 'Biocid-30 (1:250) أو Virkon-S (1:100) وتطهير مغاطس السيارات والأقدام باستمرار.',
    },
    links: [
      { chapterSlug: 'avian-influenza', label: 'فصل إنفلونزا الطيور' },
      { archiveDocId: 'avian-influenza-salmonella', archivePage: 15, label: 'LPAI (H9N2) في المرجع' },
    ],
  },
  {
    id: 'ibd',
    name: 'مرض الجمبورو (IBD)',
    nameEn: 'Infectious Bursal Disease (Gumboro)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Birnaviridae — Avibirnavirus (Serotype 1)',
    incubation: '2–3 أيام',
    flockTypes: ['broiler', 'layer', 'breeder'],
    ages: ['w2_4', 'w5_8'],
    mortality: ['high_gradual', 'sudden_spike'],
    summary: 'يستهدف غدة فابريشيوس (البرسا) بأعمار 3–6 أسابيع مسبباً كبتاً مناعياً حاداً، منحنى نفوق جرسي، إسهالاً أبيض طباشيرياً، وأنزفة على عضلات الصدر والفخذين وتضخم الكلى.',
    signs: {
      pm_bursa_lesion: 4,
      drop_white_chalky: 4,
      pm_thigh_muscle_hem: 4,
      pm_kidney_urates: 3,
      pm_provent_hem: 2,
      gen_pale_anemia: 1,
    },
    contradicts: {
      neuro_torticollis: 3,
      drop_green_oily: 2,
      resp_blood_cough: 2,
    },
    matrix: {
      respiratory: 'لا توجد أعراض تنفسية أولية',
      droppings: 'إسهال أبيض طباشيري/حليبي جاف محاط بسائل مائي شفاف (حمض يوريك)',
      keyLesions: 'تورم جيلاتيني/نزفي أو ضمور بالبرسا + أنزفة عضلات الصدر والفخذين + كلى متضخمة',
      synovialOrEgg: 'تثبيط مناعي شديد يفتح الباب لعدوى E. coli/IBH لاحقاً',
    },
    labTests: [
      'RT-PCR يستهدف جين VP2 لتحديد العترة (vvIBD / Classic / Variant)',
      'الفحص النسيجي لتفريغ وضمور غدة فابريشيوس',
      'معادلة Deventer مع ELISA لتحديد أنسب يوم للتحصين في الدورات التالية',
    ],
    actionPlan: [
      'لا يوجد علاج نوعي مضاد لفيروس الجمبورو؛ قدّم رعاية داعمة وماءً نظيفاً وقلل الإجهاد واضبط البيئة بالتنسيق مع الطبيب.',
      'افحص البرسا نسيجياً واستخدم RT-PCR لتأكيد الفيروس وتوصيفه؛ راقب العدوى الثانوية ومشكلات الكلى دون إعطاء مدرات بول تلقائياً.',
    ],
    warnings: [
      'اللقاح ليس علاجاً للطيور المصابة؛ يُراجع برنامج التحصين المستقبلي وتوقيت الجرعات وفق الأجسام المضادة الأمومية والعترة وتقييم الطبيب.',
    ],
    disinfection: {
      label: 'بروتوكول تطهير مقاوم (فيروس شديد الثبات)',
      protocol: 'مشتقات اليودوفور (Biocid-30) أو GPC-8 (1:200) أو Virkon-S (1:100) أو تبخير الفورمالين لأن فيروس الجمبورو شديد المقاومة.',
    },
    links: [
      { chapterSlug: 'gumboro-ibd', label: 'فصل الجمبورو' },
      { archiveDocId: 'gumboro-ibd', archivePage: 1, label: 'أرشيف PDF الجمبورو' },
    ],
  },
  {
    id: 'cav',
    name: 'فيروس فقر الدم المعدي (CAV / CIA)',
    nameEn: 'Chicken Anemia Virus (Gyrovirus)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Anelloviridae — Gyrovirus (ssDNA شديد المقاومة)',
    incubation: '7–14 يوماً (عدوى عمودية غالباً)',
    flockTypes: ['broiler', 'layer', 'breeder'],
    ages: ['day_7', 'w2_4'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'مرض الجناح الأزرق المثبط للمناعة؛ يصيب الخلايا الأمية للدم والتائية، مسبباً شحوباً وأنيميا حادة، نخاع عظم دهني/مائي شاحب، وأنزفة تحت الأجنحة وعلى الصدر والأمعاء والكبد.',
    signs: {
      pm_bone_marrow_fatty: 4,
      pm_blue_wing_hem: 4,
      gen_pale_anemia: 3,
      pm_thigh_muscle_hem: 3,
      pm_bursa_lesion: 2,
      pm_liver_fatty_pale: 1,
    },
    matrix: {
      respiratory: 'لا توجد أعراض تنفسية أولية',
      droppings: 'طبيعي أو تغيرات ثانوية',
      keyLesions: 'نخاع عظم دهني/مائي شاحب + أنزفة تحت الأجنحة (الجناح الأزرق) وضمور التيموس والبرسا',
      synovialOrEgg: 'فقر دم لاتنسجي (Hematocrit < 27%) وكبت مناعي شديد',
    },
    labTests: [
      'قياس الهيماتوكريت ومقارنته بالقيم المرجعية لعمر الطائر والطيور السليمة؛ الانخفاض يدعم الاشتباه ولا يؤكد وحده',
      'اختبار PCR أو ELISA لتأكيد وجود الفيروس',
    ],
    actionPlan: [
      'لا يوجد علاج نوعي للفيروس؛ التركيز على دعم المناعة والفيتامينات والوقاية من العدوى البكتيرية الثانوية.',
      'الحل الجذري هو تحصين الأمهات قبل الإنتاج لنقل الأجسام المضادة الأمومية للكتاكيت.',
    ],
    warnings: [
      'يجب تمييزه عن الجمبورو والتسمم بالسلفا ونقص فيتامين ك والأفلاتوكسين والتهاب الكبد الاحتوائي (IBH).',
    ],
    disinfection: {
      label: 'تطهير ضد فيروسات DNA المقاومة',
      protocol: 'فيروس شديد المقاومة بيئياً — استخدم غسيلاً ساخناً ومنظفاً ثم تبخير الفورمالين أو Aldecol V.A / Virkon-S مع فترة تفريغ طويلة.',
    },
    links: [
      { archiveDocId: 'cav-reovirus', archivePage: 1, label: 'مرجع CAV والريو (ص 1–3)' },
    ],
  },
  {
    id: 'reovirus',
    name: 'فيروس الريو / التقزم والتهاب المفاصل',
    nameEn: 'Avian Reovirus (Tenosynovitis / Stunting)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Reoviridae — Orthoreovirus (dsRNA)',
    incubation: '3–14 يوماً',
    flockTypes: ['broiler', 'breeder', 'turkey_duck'],
    ages: ['day_7', 'w2_4', 'w5_8'],
    mortality: ['low', 'moderate'],
    summary: 'يسبب متلازمة التقزم/الهليكوبتر وسوء الهضم، شحوب المنقار والأرجل (Pale Bird)، التهاب المفاصل والأوتار مع تلون جلد المفصل بالأخضر، ضمور البنكرياس، وهشاشة العظام.',
    signs: {
      gen_stunting_helicopter: 4,
      gen_pale_bird: 4,
      joint_green_skin: 4,
      pm_pancreas_atrophy: 4,
      drop_orange_undigested: 4,
      joint_swelling: 3,
      bone_brittle_rickets: 3,
      pm_intestine_pale_undigested: 3,
      pm_provent_swollen: 2,
      pm_heart_hem: 1,
    },
    matrix: {
      respiratory: 'نادراً أعراض تنفسية أولية',
      droppings: 'إسهال برتقالي مع علف غير مهضوم في الزرق (سوء هضم)',
      keyLesions: 'ضمور البنكرياس + أمعاء باهتة منتفخة + تليف وتمزق أوتار المفصل ولون أخضر بجلد المفصل',
      synovialOrEgg: 'تفاوت شديد بالأوزان (5–50%) وريش «الهليكوبتر» وشحوب الأرجل',
    },
    labTests: [
      'PCR وتشريح الأوتار والبنكرياس والمعدة الغدية',
      'التفريق عن المفاصل البكتيرية عبر فحص نوع السائل الزلالي والعزل الميكروبي',
    ],
    actionPlan: [
      'لا يوجد علاج مضاد للفيروس؛ ركّز على دعم القطيع وتصحيح الإدارة والتغذية بعد تقييم السبب، ولا تفترض أن الإنزيمات أو الفيتامينات تعالج العدوى.',
      'تُراجع وقاية الأمهات والتحصين قبل الإنتاج وفق اللقاح المتاح والعترة والبرنامج البيطري المحلي؛ لا يُعمم جدول جرعات واحد على كل القطعان.',
    ],
    warnings: [
      'الإسهال البرتقالي في 10% فقط من القطيع بعمر مبكر قد يخدع المربي ويعالجه خطأً ككوكسيديا أو كلوستريديا دون داعٍ.',
    ],
    disinfection: {
      label: 'تطهير قوي (مقاوم لليود والفورمالين منفرداً)',
      protocol: 'فيروس الريو مقاوم للحرارة 56°م وبعض المطهرات؛ يُنصح بالتآزر باستخدام GPC-8 (1:200) أو Virkon-S (1:100) مع غسيل ساخن بالمنظفات أولاً.',
    },
    links: [
      { chapterSlug: 'reovirus-infection', label: 'فصل الريو' },
      { chapterSlug: 'malabsorption-syndrome', label: 'متلازمة سوء الامتصاص' },
      { archiveDocId: 'cav-reovirus', archivePage: 4, label: 'مرجع الريو (ص 4–11)' },
    ],
  },
  {
    id: 'ibh_hps',
    name: 'عدوى فيروس الأدينو (IBH / HPS / AGE)',
    nameEn: 'Avian Adenovirus (FAdV 2, 4, 8a, 8b)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Adenoviridae — Aviadenovirus (FAdV 1–12, dsDNA)',
    incubation: '3–14 يوماً (قد يظهر عمر 15–21 يوماً عند الانتقال الرأسي)',
    flockTypes: ['broiler', 'layer', 'breeder'],
    ages: ['w2_4', 'w5_8'],
    mortality: ['moderate', 'high_gradual', 'sudden_spike'],
    summary: 'مسبّب التهاب الكبد ذي الأجسام الاحتوائية (IBH)، استسقاء غشاء التامور (HPS بسيروتيب 4C)، وتآكل جدار القانصة (AGE بسيروتيب 1 و8a و8b). يتميز بنفوق مفاجئ مع كبد شاحب هش وبقع نخرية أرجوانية.',
    signs: {
      pm_hydropericardium: 4,
      pm_liver_ibh: 4,
      pm_gizzard_erosion: 4,
      resp_eye_close: 3,
      gen_pale_anemia: 2,
      drop_brown_mucoid: 2,
      pm_kidney_urates: 2,
      pm_bone_marrow_fatty: 2,
      pm_bursa_lesion: 1,
    },
    matrix: {
      respiratory: 'خمول ووقوف مغمض العين («تقليص حجم العين») ونفوق دون مقدمات',
      droppings: 'إسهال مخاطي أصفر أو بني محمر أحياناً',
      keyLesions: 'كبد متضخم أصفر/أرجواني هش + سائل صافي حول القلب (HPS) + تآكل القانصة (AGE)',
      synovialOrEgg: 'علامة مجهرية فاصلة: أجسام مشتملة داخل أنوية خلايا الكبد',
    },
    labTests: [
      'PCR بعمر يوم (لإثبات الانتقال الرأسي من الأمهات) أو أثناء التفشي وتحديد النمط المصلي (4 أو 8)',
      'الفحص النسيجي للكبد بحثاً عن Intranuclear inclusion bodies',
    ],
    actionPlan: [
      'دعم الكبد ورفع المناعة ومنع الإجهاد، ومضاد حيوي فقط لمنع العدوى البكتيرية الثانوية.',
      'تحصين الأمهات بلقاح زيتي غير حي (Serotypes 4 & 8) عند 8 و18 أسبوعاً.',
    ],
    warnings: [
      'لا تُنسب زيادة النفوق إلى مكمل أو دواء بعينه دون دليل موثق؛ لا تستخدم إضافات أو أدوية علاجية عشوائياً أثناء التفشي.',
    ],
    disinfection: {
      label: 'تطهير فيروسي قوي لفيروس dsDNA مقاوم',
      protocol: 'مقاوم للحرارة (60°م/30 دقيقة) وpH 3–9 والمذيبات الدهنية؛ استخدم منظفاً ثم Virkon-S (1:100) وتبخير الفورمالين أو Aldecol V.A.',
    },
    links: [
      { chapterSlug: 'inclusion-body-hepatitis', label: 'فصل IBH' },
      { archiveDocId: 'avian-adenovirus', archivePage: 1, label: 'أرشيف PDF الأدينوفيروس' },
    ],
  },
  {
    id: 'eds',
    name: 'متلازمة انخفاض البيض (EDS)',
    nameEn: 'Egg Drop Syndrome (DAdV-1)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Adenoviridae — Atadenovirus (DAdV-1)',
    incubation: '7–14 يوماً',
    flockTypes: ['layer', 'breeder', 'turkey_duck'],
    ages: ['adult'],
    mortality: ['low'],
    summary: 'فيروس يصيب البياض والأمهات مسبباً هبوطاً مفاجئاً بإنتاج البيض وبيضاً باهتاً أو بدون قشرة (برشت) غالباً مع زلال مائي، لكن بدون أعراض تنفسية واضحة.',
    signs: {
      prod_egg_eds_clean: 4,
      prod_egg_drop_severe: 4,
      prod_egg_shell_watery: 2,
    },
    contradicts: {
      resp_rapid_sneeze: 2,
      resp_blood_cough: 3,
      neuro_torticollis: 3,
    },
    matrix: {
      respiratory: 'لا توجد أعراض تنفسية واضحة (عكس IB)',
      droppings: 'طبيعي غالباً',
      keyLesions: 'ضمور أو وذمة خفيفة بقناة البيض (الرحم/غدة القشرة)',
      synovialOrEgg: 'بيض برشت أو رقيق/باهت القشرة دون علامات مرضية عامة',
    },
    labTests: [
      'اختبار تثبيط التجمع الدموي (HI) النوعي لـ EDS أو PCR',
    ],
    actionPlan: [
      'تحصين القطعان البديلة قبل الإنتاج بلقاح EDS الزيتي الميت.',
      'رفع مستوى الكالسيوم وفيتامين D3 مؤقتاً لتحسين القشرة ومنع تلوث البيض.',
    ],
    warnings: ['يجب تمييزه عن IB ونقص الكالسيوم/D3 والمايكوبلازما (التي تترافق غالباً بأعراض تنفسية أو زلال مائي أشد).'],
    disinfection: {
      label: 'تطهير أطباق البيض والعنابر',
      protocol: 'تطهير أطباق البيض ومعدات الجمع ومنع الاختلاط بالبط والطيور المائية.',
    },
    links: [
      { chapterSlug: 'egg-quality-disorders', label: 'اضطرابات جودة البيض' },
      { chapterSlug: 'reproductive-viral-diseases', label: 'الأمراض الفيروسية التناسلية' },
      { archiveDocId: 'avian-adenovirus', archivePage: 2, label: 'تصنيف EDS' },
    ],
  },
  {
    id: 'marek',
    name: 'مرض الماريك (Marek’s Disease)',
    nameEn: 'Marek’s Disease (Herpesvirus)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Herpesviridae — Gallid alphaherpesvirus 2',
    incubation: '3–4 أسابيع وقد تمتد لأشهر',
    flockTypes: ['layer', 'breeder', 'broiler'],
    ages: ['w5_8', 'adult'],
    mortality: ['low', 'moderate'],
    summary: 'مرض أورامي يسبب شلل الأرجل المميز (رجل للأمام والأخرى للخلف)، تضخم الأعصاب الطرفية كالعصب الوركي، وأوراماً ليمفاوية بالأعضاء الداخلية.',
    signs: {
      neuro_leg_split: 4,
      pm_sciatic_nerve: 4,
      pm_bursa_lesion: 2,
      gen_pale_anemia: 2,
    },
    contradicts: {
      resp_blood_cough: 3,
      drop_green_oily: 2,
    },
    matrix: {
      respiratory: 'لا توجد أعراض تنفسية أولية',
      droppings: 'طبيعي أو هزال مزمن',
      keyLesions: 'تضخم وفقدان تخطيط العصب الوركي + أورام بالأعضاء الداخلية (الكبد/الطحال/المبيض)',
      synovialOrEgg: 'وقفة «الفتح» الشهيرة: رجل للأمام وأخرى للخلف',
    },
    labTests: [
      'الفحص الهستوباثولوجي للأعصاب والأعضاء المصابة',
      'PCR لتمييز العترة الضارية عن اللقاحية',
    ],
    actionPlan: [
      'لا يوجد علاج للطيور المصابة؛ يتم استبعادها فوراً.',
      'الوقاية بالتحصين بعمر يوم بالفقاسة أو Inside-egg (In-Ovo) مع أمن حيوي صارم ضد الغبار والريش.',
    ],
    warnings: ['يجب التمييز بينه وبين شلل الريو/النيوكاسل والليوكوزس ونقص B2.'],
    disinfection: {
      label: 'تطهير غبار وريش العنبر',
      protocol: 'تنظيف رطب شامل لإزالة الريش والغبار المتطاير ثم تبخير الفورمالين أو Virkon-S.',
    },
    links: [
      { chapterSlug: 'mareks-disease', label: 'فصل الماريك' },
      { archiveDocId: 'poultry-intro-diagnostics', archivePage: 7, label: 'فترة الحضانة' },
    ],
  },
  {
    id: 'ae',
    name: 'التهاب الدماغ والنخاع الطيري (AE)',
    nameEn: 'Avian Encephalomyelitis (Epidemic Tremor)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Picornaviridae — Tremovirus',
    incubation: '1–2 أسبوع (كتاكيت عمر 1–3 أسابيع)',
    flockTypes: ['broiler', 'layer', 'breeder'],
    ages: ['day_7', 'w2_4'],
    mortality: ['moderate'],
    summary: 'يصيب الكتاكيت بعمر صغير جداً برعشة واهتزاز مميز في الرأس والرقبة (Epidemic Tremor) وترنح وعدم قدرة على الوصول للعلف والماء.',
    signs: {
      neuro_tremor: 4,
      neuro_ataxia_fall: 3,
      prod_egg_drop_severe: 1,
    },
    contradicts: {
      resp_blood_cough: 3,
      pm_trachea_caseous_plug: 2,
    },
    matrix: {
      respiratory: 'غير موجود',
      droppings: 'طبيعي',
      keyLesions: 'غالباً لا توجد آفات تشريحية عيانية واضحة؛ الآفة مجهرية بالمخ',
      synovialOrEgg: 'انخفاض مؤقت بإنتاج البيض بالأمهات المصابة',
    },
    labTests: ['الفحص النسيجي للدماغ (تجمع خلايا ليمفاوية) أو PCR/ELISA'],
    actionPlan: [
      'فرز الكتاكيت المصابة وتوفير دعم غذائي، وتحصين الأمهات لمنع الانتقال الرأسي في الدفعات القادمة.',
    ],
    warnings: ['ميّزه عن تلين الدماغ الغذائي (نقص فيتامين E) الذي يصيب أعماراً أكبر قليلاً ويظهر تغيراً بالمخيخ.'],
    disinfection: {
      label: 'تطهير قياسي بالفقاسة والعنبر',
      protocol: 'تطهير باليود أو الفورمالين أو Virkon-S في الفقاسة ومخازن البيض.',
    },
    links: [{ chapterSlug: 'avian-encephalomyelitis', label: 'فصل AE' }],
  },
  {
    id: 'trt_shs',
    name: 'متلازمة الرأس المتورم (TRT / SHS)',
    nameEn: 'Turkey Rhinotracheitis / Swollen Head Syndrome',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Avian Metapneumovirus (aMPV) + تداخل E. coli غالباً',
    incubation: '3–7 أيام',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8', 'adult'],
    mortality: ['low', 'moderate'],
    summary: 'عدوى الميتابنيموفيروس الطيري قد تسبب التهاباً تنفسياً وتورماً حول العين والجيوب في الدجاج أو متلازمة الرأس المتورم، وغالباً تتفاقم الصورة عند وجود عدوى بكتيرية ثانوية مثل E. coli. تورم الوجه علامة مهمة لكنه غير نوعي ولا يثبت العامل الفيروسي وحده.',
    signs: {
      resp_facial_edema: 3,
      resp_conjunctivitis: 2,
      resp_rattling: 2,
      prod_egg_drop_severe: 1,
      pm_airsac_thick: 1,
    },
    matrix: {
      respiratory: 'تورم الوجه والجيوب تحت الجلد مع عطاس وإفرازات أنفية',
      droppings: 'طبيعي',
      keyLesions: 'سائل جيلاتيني أو متجبن تحت جلد الوجه والرأس',
      synovialOrEgg: 'تراجع إنتاج وجودة قشرة البيض',
    },
    labTests: ['ELISA لـ aMPV وRT-PCR مع عزل E. coli المصاحب'],
    actionPlan: ['حسّن التهوية وقلل الأمونيا والغبار؛ أكد العامل الفيروسي بـ PCR عند الحاجة، ولا تستخدم مضاداً حيوياً إلا لعدوى بكتيرية ثانوية مرجحة/مثبتة وبقرار بيطري.'],
    warnings: ['يجب تمييزه عن الكوريزا وإنفلونزا الطيور ونقص فيتامين A.'],
    disinfection: {
      label: 'تطهير فيروسي وبكتيري قياسي',
      protocol: 'TH4 (1:200) أو Virkon-S (1:100) مع تحسين التهوية وتقليل الغبار.',
    },
    links: [{ chapterSlug: 'turkey-rhinotracheitis', label: 'فصل TRT/SHS' }],
  },
  {
    id: 'ecoli',
    name: 'عدوى العصيات القولونية (E. coli / APEC)',
    nameEn: 'Colibacillosis / Avian Pathogenic E. coli',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Escherichia coli (APEC)',
    incubation: '1–3 أيام (فرصية أو ثانوية)',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['day_7', 'w2_4', 'w5_8', 'adult'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'قد تكون عدوى E. coli أولية أو ثانوية بعد عدوى فيروسية أو إجهاد بيئي؛ من صورها تسمم الدم والتهاب الأغشية المصلية الفبريني (التامور والغلاف الكبدي) والتهاب الأكياس الهوائية، وقد تصيب المفاصل وقناة البيض وكيس المح.',
    signs: {
      pm_pericarditis_perihep: 4,
      pm_liver_fibrinous_coating: 4,
      pm_omphalitis: 4,
      joint_synovial_creamy: 3,
      pm_airsac_thick: 4,
      gen_egg_peritonitis: 3,
      joint_swelling: 2,
      resp_facial_edema: 2,
      resp_rattling: 1,
    },
    matrix: {
      respiratory: 'تضبب وتجبن سميك بالأكياس الهوائية مع غلاف فيبريني على الكبد والقلب',
      droppings: 'طبيعي أو إسهال خفيف مائي/مخضر عند التهاب الأمعاء',
      keyLesions: 'التهاب التامور + الغلاف الكبدي الفيبريني + التهاب السرة وكيس المح',
      synovialOrEgg: 'سائل مفصلي كريمي سميك — والتهاب الصفاق البيضي في البياض',
    },
    labTests: [
      'عزل E. coli في مزرعة نقية من القلب أو الكبد أو نخاع العظم أو آفة نموذجية من طائر حديث النفوق، مع اختبار الحساسية (AST)',
      'عند الحاجة: فحوص عوامل الضراوة الجينية؛ وجود E. coli في الأمعاء وحده لا يثبت المرض',
    ],
    actionPlan: [
      'صرف المضاد الحيوي الأنسب بناءً على اختبار الحساسية (AST) وليس عشوائياً.',
      'معالجة جودة مياه الشرب (كلور 2–5 ppm / بيروكسيد هيدروجين / إزالة البيوفيلم بـ Quatovet) وضبط التهوية.',
    ],
    warnings: ['كثيراً ما تتداخل E. coli ثانوياً مع IB وMG وND وH9N2؛ ابحث دائماً عن المسبب الفيروسي/الإداري الأصلي!'],
    disinfection: {
      label: 'غسيل خطوط المياه وتطهير بكتيري',
      protocol: 'Quatovet (0.5–1% لمدة 24 ساعة بالخطوط) ثم الشطف، ورش العنبر بـ TH4 (1:200) أو Bio Sentry 904.',
    },
    links: [
      { chapterSlug: 'colibacillosis-respiratory', label: 'الإيكولاي التنفسي' },
      { chapterSlug: 'ecoli-digestive', label: 'الإيكولاي الهضمي' },
      { archiveDocId: 'ecoli-mycoplasma', archivePage: 1, label: 'أرشيف PDF الإيكولاي' },
    ],
  },
  {
    id: 'mg',
    name: 'المايكوبلازما جاليسبتيكم (MG / CRD)',
    nameEn: 'Mycoplasma gallisepticum (CRD / CCRD)',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Mycoplasma gallisepticum (بكتيريا بلا جدار خلوي)',
    incubation: '1–3 أسابيع (متوسطة إلى طويلة)',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8', 'adult'],
    mortality: ['low', 'moderate'],
    summary: 'مرض تنفسي مزمن يتميز برغوة في العين وإفرازات أنفية، ويتحول لـ CCRD عنيف عند تداخله مع E. coli أو فيروسات التنفس، مع تراجع معامل التحويل وإنتاج البيض.',
    signs: {
      resp_foam_eye: 3,
      pm_airsac_thick: 2,
      resp_rattling: 3,
      resp_conjunctivitis: 2,
      resp_facial_edema: 1,
      prod_egg_drop_severe: 2,
    },
    contradicts: {
      pm_trachea_blood_cast: 3,
      neuro_torticollis: 3,
    },
    matrix: {
      respiratory: 'إفرازات أنفية مزمنة مع رغوة في العين وخرخرة ليلية',
      droppings: 'طبيعي غالباً',
      keyLesions: 'تضبب وعتمة وتجبن بالأكياس الهوائية (أخف بدون E. coli)',
      synovialOrEgg: 'انتقال رأسي من الأمهات وهبوط بطيء في إنتاج البيض',
    },
    labTests: [
      'Real-time PCR أو العزل والتعريف من مسحات المواقع المصابة؛ PCR هو الاختبار التأكيدي الشائع',
      'SAT وELISA للمسح/المتابعة وقد تحدث تفاعلات غير نوعية؛ تُفسر النتائج وتُؤكد بالاختبار المناسب',
    ],
    actionPlan: [
      'قد تخفف بعض المضادات العلامات لكنها لا تستأصل MG من القطيع؛ لا تختَر دواءً أو جرعةً إلا بواسطة الطبيب وفق التشخيص واللوائح وفترة السحب.',
      'ضبط الأمونيا والغبار وتطبيق مبدأ الكل-دخول والكل-خروج وتحصين الأمهات.',
    ],
    warnings: [
      'تحذير دوائي خطير: يُمنع تماماً إعطاء التيامولين (Tiamulin) بالتزامن مع الأيونوفورات (مضادات كوكسيديا مثل مونينسين/سالينومايسين/ناراسين) لتجنب التسمم القاتل! وكذلك لا جدوى من البنسلين لغياب الجدار الخلوي.',
    ],
    disinfection: {
      label: 'تطهير شامل ومنع الانتقال الرأسي',
      protocol: 'TH4 (1:200) أو Iodol 157 (1:200) مع تفريغ لا يقل عن 14 يوماً.',
    },
    links: [
      { chapterSlug: 'mycoplasma-respiratory', label: 'فصل المايكوبلازما' },
      { archiveDocId: 'ecoli-mycoplasma', archivePage: 46, label: 'أرشيف PDF المايكوبلازما' },
    ],
  },
  {
    id: 'ms',
    name: 'المايكوبلازما ساينوفي (MS / التهاب المفاصل)',
    nameEn: 'Mycoplasma synoviae (Infectious Synovitis)',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Mycoplasma synoviae',
    incubation: '1–3 أسابيع',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8', 'adult'],
    mortality: ['low', 'moderate'],
    summary: 'التهاب المفاصل والأغشية الزلالية المعدي؛ يتميز بعرج وتورم وسادة القدم ومفصل العرقوب مع سائل مفصلي رمادي لزج، وقد يسبب تشوهاً بقمّة قشرة البيض (Glass eggshell).',
    signs: {
      joint_synovial_grey: 3,
      joint_swelling: 3,
      resp_foam_eye: 1,
      prod_egg_drop_severe: 1,
    },
    matrix: {
      respiratory: 'غالباً صامت أو تنفسي خفيف',
      droppings: 'طبيعي أو مخضر نتيجة قلة الأكل',
      keyLesions: 'تورم أغلفة الأوتار والمفاصل مع إفراز رمادي لزج',
      synovialOrEgg: 'سائل مفصلي رمادي لزج مميز — وعيوب قمة قشرة البيض',
    },
    labTests: ['Real-time PCR من مسحات المواقع المصابة أو السائل/الأنسجة المفصلية؛ SAT وELISA للمسح مع احتمال التفاعلات المتصالبة، ويُستخدم HI أو العزل للتأكيد عند الحاجة'],
    actionPlan: ['تأكيد العامل المسبب أولاً؛ قد لا تفيد المضادات في التهاب المفاصل المستقر بالفعل، ويُحدد الطبيب أي تدخل دوائي مع مراجعة التداخلات وفترة السحب. حسّن الفرشة وقلل إجهاد الأرجل.'],
    warnings: ['نفس التحذير الخطير: تجنّب الجمع بين Tiamulin والأيونوفورات!'],
    disinfection: {
      label: 'تطهير قياسي للعنبر',
      protocol: 'TH4 (1:200) أو Virkon-S (1:100) وتطهير مغاطس الأقدام.',
    },
    links: [
      { chapterSlug: 'mycoplasma-respiratory', label: 'فصل المايكوبلازما' },
      { archiveDocId: 'ecoli-mycoplasma', archivePage: 43, label: 'مقارنة E. coli vs Mycoplasma' },
    ],
  },
  {
    id: 'coryza',
    name: 'الكوريزا المعدية (Coryza)',
    nameEn: 'Infectious Coryza (Avibacterium paragallinarum)',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Avibacterium paragallinarum',
    incubation: '1–3 أيام',
    flockTypes: ['layer', 'breeder', 'broiler'],
    ages: ['w5_8', 'adult'],
    mortality: ['low', 'moderate'],
    summary: 'التهاب حاد بالمسالك التنفسية العلوية يتميز بتورم شديد في الوجه والجيوب الأنفية وإفرازات مخاطية كريهة الرائحة والتصاق الجفون.',
    signs: {
      resp_facial_edema: 3,
      resp_conjunctivitis: 2,
      resp_foam_eye: 2,
      prod_egg_drop_severe: 2,
      resp_rattling: 1,
    },
    matrix: {
      respiratory: 'تورم شديد بالوجه والجيوب الأنفية وإفرازات أنفية كريهة الرائحة',
      droppings: 'طبيعي',
      keyLesions: 'التهاب الجيوب تحت الحجاج بإفراز رمادي شبه سائل في الحالات الحادة قد يتكثف مع المزمنة؛ وقد توجد عدوى مصاحبة',
      synovialOrEgg: 'تراجع إنتاج البيض بنسبة 10–40%',
    },
    labTests: ['العزل البكتيري على آجار الشوكولاتة (مع Staphylococcus feeder) وPCR'],
    actionPlan: ['التأكيد بـ PCR من الجيب تحت الحجاج أو الزرع البكتيري؛ تُختار المعالجة بواسطة الطبيب وفق الحساسية واللوائح، مع الانتباه إلى استمرار الطيور الحاملة واحتمال الانتكاس.'],
    warnings: ['البكتيريا ضعيفة خارج الجسم لكنها تبقى حاملة بالقطيع، لذا لا تخلط أعماراً مختلفة!'],
    disinfection: {
      label: 'تطهير قياسي وإفراغ الأعمار',
      protocol: 'إخلاء كامل للعنبر (All-In / All-Out) ثم Iodol 157 أو TH4 أو Bio Sentry 904.',
    },
    links: [{ chapterSlug: 'infectious-coryza', label: 'فصل الكوريزا' }],
  },
  {
    id: 'cholera',
    name: 'كوليرا الطيور (Fowl Cholera)',
    nameEn: 'Fowl Cholera (Pasteurella multocida)',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Pasteurella multocida',
    incubation: '2–9 أيام',
    flockTypes: ['layer', 'breeder', 'turkey_duck', 'broiler'],
    ages: ['w5_8', 'adult'],
    mortality: ['high_gradual', 'sudden_spike'],
    summary: 'قد تظهر كوليرا الطيور كتسمم دموي حاد مع نفوق مفاجئ ونزوف واحتقان، أو كعدوى مزمنة موضعية تصيب الداليات والمفاصل والأغشية المصلية؛ تختلف الآفات باختلاف المسار.',
    signs: {
      gen_swollen_wattles: 3,
      joint_synovial_caseous: 3,
      pm_liver_focal_necrosis: 3,
      pm_heart_hem: 3,
      drop_green_oily: 2,
      joint_swelling: 2,
      gen_cyanosis_comb: 2,
    },
    matrix: {
      respiratory: 'إفرازات أنفية ومخاطية مع احتقان الرئة',
      droppings: 'إسهال مائي أخضر/مصفر',
      keyLesions: 'نقاط متنكرزة بيضاء بالكبد + أنزفة دهن القلب + تورم وتجبن الداليات',
      synovialOrEgg: 'مواد متجبنة داخل المفصل في الحالات المزمنة',
    },
    labTests: ['مسحة دم/كبد مصبوغة (Bipolar staining) وعزل بكتيري مع اختبار حساسية'],
    actionPlan: ['مضاد حيوي حسب اختبار الحساسية ومكافحة القوارض الصارمة (خازن رئيسي للبكتيريا).'],
    warnings: ['يجب تمييزها عن النيوكاسل وإنفلونزا الطيور في الحالات الحادة، وعن E. coli/MS في حالات المفاصل.'],
    disinfection: {
      label: 'تطهير ضد الكوليرا ومكافحة القوارض',
      protocol: 'Biocid-30 بتركيز 1 لتر/100 لتر ماء (مخصص في المرجع لعنابر الكوليرا والنيوكاسل) مع إبادة القوارض.',
    },
    links: [{ chapterSlug: 'fowl-cholera', label: 'فصل كوليرا الطيور' }],
  },
  {
    id: 'salmonella_pullorum',
    name: 'الإسهال الأبيض العصوي (Pullorum)',
    nameEn: 'Salmonella Pullorum Disease',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Salmonella enterica serovar Pullorum',
    incubation: '3–7 أيام (انتقال رأسي أساساً)',
    flockTypes: ['broiler', 'layer', 'breeder'],
    ages: ['day_7', 'w2_4'],
    mortality: ['high_gradual', 'sudden_spike'],
    summary: 'يصيب الكتاكيت حديثة الفقس بانتقال رأسي من الأمهات؛ يتميز بإسهال أبيض ملتصق بالمخرج، عقيدات بيضاء بالرئة والقلب، ونفوق مرتفع بالأسبوعين الأولين.',
    signs: {
      drop_pasty_vent: 4,
      pm_liver_focal_necrosis: 3,
      pm_lung_nodules: 2,
      pm_omphalitis: 2,
      joint_synovial_yellow: 2,
      joint_swelling: 1,
    },
    matrix: {
      respiratory: 'صعوبة تنفس وعقيدات بيضاء بالرئة أحياناً',
      droppings: 'إسهال أبيض طباشيري ملتصق بريش المخرج (Pasty vent)',
      keyLesions: 'نقاط نخرية بالكبد والطحال + عقيدات بيضاء بالقلب والرئة + عدم امتصاص كيس المح',
      synovialOrEgg: 'سائل مفصلي أصفر شاحب أحياناً',
    },
    labTests: [
      'اختبار التجميع السريع بالدم الكامل على الشريحة (SAT) لاستئصال الأمهات الحاملة',
      'العزل البكتيري (Boot swabs / Hatchery fluff) واختبار الحساسية (AST)',
    ],
    actionPlan: [
      'الهدف هو استئصال العامل من قطعان الأمهات والفقاسات؛ العلاج بالمضادات غير موصى به كوسيلة للسيطرة لأنه لا يزيل حالة الحمل.',
      'أكد الحالات بعزل Salmonella وتحديدها؛ اختبارات التراص وسيلة مسح وليست تشخيصاً نهائياً.',
    ],
    warnings: ['مرض استئصال في قطعان الأمهات والجدود؛ أي نتيجة SAT إيجابية تحتاج تأكيداً مخبرياً.'],
    disinfection: {
      label: 'تطهير الفقاسة والعنابر',
      protocol: 'الفورمالين/البارافورمالدهيد أو Halamid (10 جم/لتر) أو TH4 مع مكافحة القوارض وخنفساء الظلام.',
    },
    links: [
      { chapterSlug: 'salmonella-pullorum', label: 'فصل الإسهال الأبيض' },
      { archiveDocId: 'avian-influenza-salmonella', archivePage: 42, label: 'أرشيف PDF السالمونيلا' },
    ],
  },
  {
    id: 'fowl_typhoid',
    name: 'تايفويد الطيور (Fowl Typhoid)',
    nameEn: 'Salmonella Gallinarum (Fowl Typhoid)',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Salmonella enterica serovar Gallinarum',
    incubation: '4–6 أيام',
    flockTypes: ['layer', 'breeder', 'broiler'],
    ages: ['w5_8', 'adult'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'يصيب الطيور النامية والبالغة مسبباً أنيميا وشحوباً، إسهالاً أخضر مائياً/مصفر، وتضخماً مميزاً للكبد وتحوله إلى اللون الأخضر البرونزي عند تعرضه للهواء.',
    signs: {
      pm_liver_bronze: 4,
      gen_pale_anemia: 3,
      pm_liver_focal_necrosis: 2,
      drop_green_oily: 2,
      joint_synovial_yellow: 3,
      gen_egg_peritonitis: 2,
      prod_egg_drop_severe: 2,
    },
    matrix: {
      respiratory: 'لهاث خفيف ناتج عن الأنيميا والحمى',
      droppings: 'إسهال أخضر مصفر مائي',
      keyLesions: 'تضخم الكبد وتحوله للون الأخضر البرونزي المميز + تضخم الطحال + التهاب المبيض',
      synovialOrEgg: 'سائل مفصلي أصفر شاحب أحياناً',
    },
    labTests: ['اختبار SAT والعزل البكتيري من الكبد والطحال والمبيض واختبار الحساسية'],
    actionPlan: ['أكد Salmonella Gallinarum بالعزل والتحديد؛ تُبنى السيطرة على استبعاد/إدارة القطعان الحاملة والأمن الحيوي وفق اللوائح، ولا تُعد المضادات وسيلة لاستئصال الحمل.'],
    warnings: ['السالمونيلا تعيش طويلاً بالبيئة والمزارع التي تعاني من القوارض والحشرات الأرضية.'],
    disinfection: {
      label: 'تطهير ضد السالمونيلا',
      protocol: 'Aldecol V.A (1%) أو TH4 (1:200) أو الصودا الكاوية للأرضيات + مكافحة خنفساء الظلام والقوارض.',
    },
    links: [
      { chapterSlug: 'fowl-typhoid', label: 'فصل تايفويد الطيور' },
      { archiveDocId: 'avian-influenza-salmonella', archivePage: 48, label: 'الكبد البرونزي في المرجع' },
    ],
  },
  {
    id: 'necrotic_enteritis',
    name: 'التهاب الأمعاء النخري (Clostridium)',
    nameEn: 'Necrotic Enteritis (Clostridium perfringens)',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Clostridium perfringens (بكتيريا لا هوائية)',
    incubation: '1–3 أيام (غالباً مهيّأ بالكوكسيديا)',
    flockTypes: ['broiler', 'layer', 'breeder'],
    ages: ['w2_4', 'w5_8'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'غالباً يأتي بعد أو مع الكوكسيديا؛ يتميز بتضخم وهشاشة الأمعاء الدقيقة وتكوّن غشاء نخري كاذب يشبه «الفوطة التركية» مع رائحة كريهة جداً.',
    signs: {
      pm_intestine_necrotic: 4,
      drop_brown_mucoid: 3,
      drop_bloody: 2,
      pm_liver_focal_necrosis: 2,
      drop_orange_undigested: 2,
      pm_intestine_pale_undigested: 2,
    },
    matrix: {
      respiratory: 'غير موجود',
      droppings: 'إسهال بني داكن/برتقالي كريه الرائحة',
      keyLesions: 'غشاء نخري كاذب أصفر/بني («الفوطة التركية») يبطن الأمعاء الدقيقة',
      synovialOrEgg: 'تدهور شديد في معامل التحويل الغذائي',
    },
    labTests: ['الفحص المجهري لكشطات الأمعاء (مسحات جرام لعصيات موجبة كبيرة) والعزل اللاهوائي'],
    actionPlan: ['مضاد كلوستريديا فعّال (أموكسيسيلين/باسيتراسين/إنراميسين) + السيطرة المتزامنة على الكوكسيديا وتحسين الفرشة.'],
    warnings: ['علاج الكلوستريديا دون علاج الكوكسيديا المرافقة يؤدي لانتكاس سريع.'],
    disinfection: {
      label: 'تطهير ضد الأبواغ البكتيرية',
      protocol: 'إزالة الفرشة وتطهير بـ GPC-8 (1:200) أو Halamid (10 جم/لتر) أو الصودا الكاوية للأرضيات.',
    },
    links: [{ chapterSlug: 'necrotic-enteritis', label: 'فصل التهاب الأمعاء النخري' }],
  },
  {
    id: 'coccidiosis',
    name: 'الكوكسيديا (Coccidiosis)',
    nameEn: 'Avian Coccidiosis (Eimeria spp)',
    type: 'parasitic',
    typeLabel: 'طفيلي',
    agent: 'Eimeria tenella, E. necatrix, E. acervulina, E. maxima',
    incubation: '4–7 أيام',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'من أهم طفيليات الدواجن؛ تنشط في الفرشة الرطبة وتسبب إسهالاً مدمماً صريحاً، امتلاء الأعورين بدم أو تجبنات، وتدهور الوزن وتحويل العلف.',
    signs: {
      drop_bloody: 4,
      pm_ceca_blood_cores: 4,
      drop_orange_undigested: 2,
      gen_pale_anemia: 2,
      pm_intestine_pale_undigested: 1,
    },
    matrix: {
      respiratory: 'غير موجود',
      droppings: 'إسهال مدمم صريح أو بني مائي مع مخاط وأنسجة',
      keyLesions: 'انتفاخ الأعورين وامتلاؤهما بدم أو لبّ دموي (E. tenella) أو نزف منتصف الأمعاء (E. necatrix)',
      synovialOrEgg: 'ضعف الأوزان وشحوب (تلف الزغابات المعوية)',
    },
    labTests: ['الفحص المجهري لكشطات الغشاء المخاطي للأمعاء والأعورين (Intestinal Scrapings) لكشف حويصلات الأيميريا'],
    actionPlan: [
      'اختر مضاد الكوكسيديا المعتمد وفق نوع القطيع والعمر وبرنامج التحصين وفترة السحب، مع مراجعة الطبيب؛ لا تُستخدم السلفا أو أي دواء دون تقييم الحالة.',
      'قيّم عدة طيور حديثة النفوق ودرجة الآفات وموقعها، مع فحص البراز/الكشط؛ عدد الأكياس البيضية وحده لا يحدد شدة المرض. حافظ على جفاف الفرشة وإدارة الرطوبة.',
    ],
    warnings: ['المطهرات العادية (اليود/الكلور/الفورمالين/الأمونيوم الرباعي) لا تقضي بكفاءة على حويصلات الكوكسيديا!'],
    disinfection: {
      label: 'تطهير أرضيات مخصص للكوكسيديا',
      protocol: 'Aldecoc بتركيز 3% (3 لتر + 75 لتر ماء/500 م²) + ارتفاع 0.5 م من الحائط مرة سنوياً، أو الجير الحي المطفي / الصودا الكاوية 1–2%.',
    },
    links: [
      { chapterSlug: 'coccidiosis', label: 'فصل الكوكسيديا' },
      { archiveDocId: 'disinfection-program', archivePage: 13, label: 'مطهرات الكوكسيديا (Aldecoc)' },
    ],
  },
  {
    id: 'histomoniasis',
    name: 'مرض الرأس الأسود (Histomoniasis)',
    nameEn: 'Blackhead Disease (Histomonas meleagridis)',
    type: 'parasitic',
    typeLabel: 'طفيلي',
    agent: 'Histomonas meleagridis (تُحمل عبر دودة Heterakis)',
    incubation: '7–14 يوماً',
    flockTypes: ['turkey_duck', 'broiler', 'layer', 'breeder'],
    ages: ['w5_8', 'adult'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'خطير جداً خاصة في الرومي؛ يتميز بإسهال أصفر كبريتي وبقع دائرية متنكرزة منخفضة في الكبد مع تضخم وتجبن الأعورين.',
    signs: {
      pm_liver_blackhead: 3,
      pm_ceca_wall_thick_necrotic: 4,
      drop_sulfur_yellow: 2,
      gen_cyanosis_comb: 1,
    },
    matrix: {
      respiratory: 'غير موجود',
      droppings: 'إسهال أصفر كبريتي مميز',
      keyLesions: 'بقع دائرية متنكرزة منخفضة المركز في الكبد + لب متجبن بالأعورين',
      synovialOrEgg: 'خطير جداً بالرومي مع عدم تربية الرومي مع الدجاج',
    },
    labTests: ['الفحص المجهري للكشطات الأعورية والآفة الكبدية المميزة'],
    actionPlan: ['عزل المصاب، مكافحة ديدان الأعورين (Heterakis)، وفصل تربية الرومي عن الدجاج.'],
    warnings: ['عدم خلط الرومي بالدجاج لأن الدجاج يحمل الطفيل دون نفوق كبير لكنه يفتك بالرومي.'],
    disinfection: {
      label: 'تطهير أرضيات ضد بيض الديدان',
      protocol: 'Aldecoc 3% أو الجير الحي للتخلص من بيض الديدان الحاملة للطفيل.',
    },
    links: [{ chapterSlug: 'blackhead-histomoniasis', label: 'فصل الرأس الأسود' }],
  },
  {
    id: 'aspergillosis',
    name: 'الأسبرجيلوزس / الالتهاب الرئوي الفطري',
    nameEn: 'Aspergillosis (Brooder Pneumonia)',
    type: 'fungal',
    typeLabel: 'فطري',
    agent: 'Aspergillus fumigatus',
    incubation: '2–7 أيام (فقاسة أو فرشة ملوثة)',
    flockTypes: ['broiler', 'turkey_duck', 'layer', 'breeder'],
    ages: ['day_7', 'w2_4'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'التهاب رئوي حاد بالكتاكيت الصغيرة ناتج عن تلوث الفقاسة أو الفرشة الرطبة؛ يظهر بلهاث سريع دون صوت حشرجة خشن وعقيدات بيضاء/صفراء بالرئة والأكياس الهوائية.',
    signs: {
      pm_lung_nodules: 4,
      resp_silent_gasp: 4,
      gen_bad_feed_mold: 2,
      resp_eye_close: 1,
    },
    matrix: {
      respiratory: 'لهاث صامت وسريع بدون صوت خشن (عكس IB/ND)',
      droppings: 'طبيعي غالباً',
      keyLesions: 'عقيدات بيضاء أو صفراء متجبنة منتشرة بالرئة والأكياس الهوائية',
      synovialOrEgg: 'قد تظهر عكارة/نمو فطري بالعين أو المخ أحياناً',
    },
    labTests: ['مسحة مباشرة بـ KOH من العقيدات أو الزرع الفطري على Sabouraud agar'],
    actionPlan: ['لا يوجد علاج دوائي فعّال موثوق للطيور المصابة؛ أزل مصدر الأبواغ والمواد الملوثة، وانقل الطيور بعيداً عن التعرض إن أمكن، وحسّن تبادل الهواء دون نشر الغبار.'],
    warnings: ['المضادات الحيوية البكتيرية لا تعالج الأسبرجيلوزس وقد تزيد نمو الفطر.'],
    disinfection: {
      label: 'مبيد فطري مخصص للأسبورز والأسبرجيلوزس',
      protocol: 'قد تُستخدم مواد معتمدة لمكافحة الفطريات على الأسطح/البيئة فقط ووفق ملصق المنتج؛ لا تستخدم Enilconazole بوجود الطيور أو البيض ولا تضفه لماء الشرب.',
    },
    links: [
      { chapterSlug: 'aspergillosis', label: 'فصل الأسبرجيلوزس' },
      { archiveDocId: 'disinfection-program', archivePage: 14, label: 'بروتوكول Imaverol' },
    ],
  },
  {
    id: 'fatty_liver_hemorrhagic',
    name: 'متلازمة الكبد الدهني النزفي (FLHS)',
    nameEn: 'Fatty Liver Hemorrhagic Syndrome',
    type: 'nutritional',
    typeLabel: 'اضطراب أيضي/تغذوي',
    agent: 'اضطراب أيضي غير معدٍ يرتبط بتراكم الدهون بالكبد واختلال توازن الطاقة والعوامل الغذائية والإدارية',
    incubation: 'تدريجي؛ وقد تظهر الحالة بنفوق مفاجئ',
    flockTypes: ['layer', 'breeder'],
    ages: ['adult'],
    mortality: ['sudden_spike'],
    summary: 'متلازمة غير معدية تُشاهد غالباً في الدجاج البياض البالغ، خاصة مع زيادة الوزن؛ يكون الكبد متضخماً وشاحباً أو مصفراً وهشاً ودهنيّاً، وقد يحدث نزف أو تمزق بالكبد مع وجود كتلة دموية متجلطة كبيرة فوقه أو دم متجلط بالتجويف البطني.',
    signs: {
      pm_liver_surface_blood_clots: 4,
      pm_liver_fatty_pale: 4,
      gen_pale_anemia: 2,
      prod_egg_drop_severe: 2,
    },
    matrix: {
      respiratory: 'لا توجد أعراض تنفسية نوعية عادةً',
      droppings: 'لا يوجد نمط زرق مميز',
      keyLesions: 'كبد متضخم شاحب/مصفر، دهني وهش مع نزف؛ وقد تغطيه كتلة دموية متجلطة أو يوجد دم متجلط حوله بالتجويف البطني',
      synovialOrEgg: 'تظهر غالباً في البياض البالغ أو الطيور زائدة الوزن وقد يصاحبها انخفاض إنتاج البيض',
    },
    labTests: [
      'التشريح وفحص الكبد والدهون داخل التجويف البطني؛ ويمكن دعم التشخيص بقياس نسبة الدهون بالكبد والفحص النسيجي عند الحاجة',
      'استبعاد الأسباب المعدية أو السمية الأخرى بحسب التاريخ المرضي ونتائج الفحص',
    ],
    actionPlan: [
      'مراجعة وزن القطيع وحالة الجسم ومنع زيادة الوزن المفرطة، خصوصاً في مرحلة ما قبل الإنتاج وبداية الإنتاج.',
      'مراجعة كثافة الطاقة وتوازن البروتين والأحماض الأمينية والدهون في العليقة بالتعاون مع أخصائي تغذية دواجن.',
      'مراجعة جودة الدهون والعلف والتخزين، وتوفير برنامج تغذية وإدارة مناسب للبياض.',
      'فحص الطيور النافقة حديثاً لتحديد مصدر النزف واستبعاد الأمراض الأخرى قبل تعديل البرنامج الغذائي.',
    ],
    warnings: [
      'المتلازمة غير معدية ولا تُعالج بالمضادات الحيوية.',
      'وجود كتلة دموية فوق الكبد مع كبد دهني هش يدعم الاشتباه بقوة، لكنه لا يغني عن التشريح والتقييم البيطري واستبعاد أسباب النزف الأخرى.',
    ],
    disinfection: {
      label: 'التطهير',
      protocol: 'لا يوجد مطهر يعالج المتلازمة لأنها اضطراب أيضي غير معدٍ؛ تُطبق إجراءات النظافة المعتادة مع التركيز على تصحيح التغذية والإدارة.',
    },
    links: [],
  },
  {
    id: 'mycotoxins',
    name: 'السموم الفطرية (Mycotoxicosis)',
    nameEn: 'Mycotoxins (Aflatoxin, Ochratoxin, T-2)',
    type: 'toxic',
    typeLabel: 'سموم فطرية',
    agent: 'أفلاتوكسين، أوكراتوكسين، زيارالينون، T-2 (تخزين علف سيئ)',
    incubation: 'تراكمي (أيام إلى أسابيع)',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8', 'adult'],
    mortality: ['low', 'moderate'],
    summary: 'نواتج أيضية لفطريات العلف المخزّن برطوبة؛ تسبب كبداً شاحباً دهنياً هشاً، تقرحات القانصة، تضخم الكلى، كبتاً مناعياً شديداً، وتراجعاً في النمو والإنتاج.',
    signs: {
      pm_liver_fatty_pale: 4,
      gen_bad_feed_mold: 4,
      pm_gizzard_erosion: 3,
      pm_kidney_urates: 2,
      pm_bursa_lesion: 2,
      pm_thigh_muscle_hem: 2,
      prod_egg_drop_severe: 2,
    },
    matrix: {
      respiratory: 'غير موجود',
      droppings: 'علف غير مهضوم أو إسهال خفيف مائي',
      keyLesions: 'كبد شاحب/دهني متضخم هش + تقرحات القانصة + أنزفة وتثبيط مناعي',
      synovialOrEgg: 'استجابة ضعيفة للتحصينات وسهولة الكدمات',
    },
    labTests: ['تحليل عينات العلف (ELISA / HPLC) للكشف عن مستويات الأفلاتوكسين والأوكراتوكسين'],
    actionPlan: [
      'استبدال شحنة العلف المتضررة فوراً وتنظيف صوامع العلف وتجفيفها.',
      'لا يُختار رابط السموم إلا بعد تحديد نوع السم ونتيجة التحليل والتحقق من اعتماد المنتج؛ لا توجد مادة رابطة واحدة فعالة لكل السموم.',
    ],
    warnings: ['احذر استخدام مضادات السموم أثناء تفشي فيروس الأدينو الحاد دون تأكيد التشخيص بـ PCR.'],
    disinfection: {
      label: 'تطهير صوامع التغذية ومخازن العلف',
      protocol: 'إفراغ وتجفيف الصوامع ورشها بـ Imaverol (0.7%) قبل إدخال علف جديد.',
    },
    links: [
      { chapterSlug: 'mycotoxicosis', label: 'فصل السموم الفطرية الكامل (بالصور التشريحية)' },
      { chapterSlug: 'digestive-fungal-summary', label: 'الفطريات والسموم الفطرية' },
      { archiveDocId: 'disinfection-program', archivePage: 14, label: 'تطهير صوامع العلف' },
    ],
  },
  {
    id: 'nutritional_def',
    name: 'أمراض النقص الغذائي (فيتامين E / B2 / D3)',
    nameEn: 'Nutritional Deficiencies (Encephalomalacia, Curled Toe, Rickets)',
    type: 'nutritional',
    typeLabel: 'نقص غذائي',
    agent: 'نقص فيتامين E/سلينيوم، B2 (ريبوفلافين)، أو D3/كالسيوم/فوسفور',
    incubation: 'تدريجي حسب مخزون الكتكوت والعليقة',
    flockTypes: ['broiler', 'layer', 'breeder'],
    ages: ['day_7', 'w2_4', 'w5_8'],
    mortality: ['low', 'moderate'],
    summary: 'تشمل شلل الأصابع الملتفة للداخل (نقص B2)، تلين الدماغ/الكتكوت المجنون والسقوط للخلف (نقص E)، والكساح وليونة وهشاشة العظام والمنقار (نقص D3/Ca/P).',
    signs: {
      neuro_curled_toe: 4,
      bone_brittle_rickets: 4,
      neuro_ataxia_fall: 3,
      prod_egg_eds_clean: 1,
    },
    contradicts: {
      resp_blood_cough: 3,
      pm_provent_hem: 2,
      pm_trachea_blood_cast: 2,
    },
    matrix: {
      respiratory: 'غير موجود',
      droppings: 'طبيعي',
      keyLesions: 'التفاف الأصابع (B2) / احتقان ونزف المخيخ (E) / ليونة عظام ومنقار (D3)',
      synovialOrEgg: 'ضعف قشرة البيض عند نقص Ca/D3',
    },
    labTests: ['مراجعة تحليل العليقة واختبار استجابة سريعة للفيتامينات (B-complex / E+Se / AD3E)'],
    actionPlan: ['تصحيح تركيبة العليقة وتقديم الفيتامين الناقص بماء الشرب فوراً لمدة 3–5 أيام.'],
    warnings: ['ميّز شلل الأصابع (B2) عن شلل الماريك والنيوكاسل والريو.'],
    disinfection: {
      label: 'مراجعة التخزين ومضادات الأكسدة',
      protocol: 'فحص تخزين العلف والدهون لمنع التزنخ المؤكسد لفيتامين E.',
    },
    links: [
      { chapterSlug: 'nutritional-encephalomalacia', label: 'تلين الدماغ الغذائي' },
      { chapterSlug: 'curled-toe-paralysis', label: 'شلل الأصابع (B2)' },
    ],
  },
  {
    id: 'botulism',
    name: 'التسمم الوشيقي (البوتيوليزم)',
    nameEn: 'Botulism (Limberneck — Clostridium botulinum)',
    type: 'toxic',
    typeLabel: 'سموم بكتيرية',
    agent: 'سموم Clostridium botulinum (جثث متحللة أو مياه راكدة)',
    incubation: 'ساعات إلى يومين',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8', 'adult'],
    mortality: ['moderate', 'high_gradual'],
    summary: 'شلل رخو تصاعدي مميز يؤدي لارتخاء الرقبة ووضعها على الأرض (Limberneck) وارتخاء الأجنحة والأرجل، غالباً مع وجود جثث نافقة غير مجمّعة أو مياه ملوثة.',
    signs: {
      neuro_limberneck: 4,
      neuro_ataxia_fall: 2,
    },
    contradicts: {
      resp_blood_cough: 3,
      pm_trachea_caseous_plug: 2,
    },
    matrix: {
      respiratory: 'غير موجود (يختنق لاحقاً من شلل عضلات التنفس)',
      droppings: 'طبيعي',
      keyLesions: 'غالباً لا توجد آفات تشريحية عيانية مميزة',
      synovialOrEgg: 'علامة فارقة: ارتخاء كامل للرقبة وسهولة نزع الريش أحياناً',
    },
    labTests: ['استبعاد الأمراض العصبية الأخرى وربط الحالة بوجود مصدر تحلل/مياه راكدة'],
    actionPlan: ['أزل مصدر السم المحتمل والجثث والمواد المتحللة فوراً، واطلب فحص السم في مصل الطيور أو محتويات الجهاز الهضمي/العلف؛ الرعاية الداعمة يحددها الطبيب.'],
    warnings: ['الوقاية هي جمع النافق فوراً والتخلص منه بحرق أو تخمير لا أكسجيني آمن.'],
    disinfection: {
      label: 'تنظيف خطوط المياه والتخلص الآمن من النافق',
      protocol: 'تصريف وتنظيف الخزانات بـ Quatovet أو الكلور ثم شطف تام وإزالة أي مواد متحللة.',
    },
    links: [{ chapterSlug: 'botulism', label: 'فصل البوتيوليزم' }],
  },
  {
    id: 'fowl_pox',
    name: 'جدري الطيور (Fowl Pox)',
    nameEn: 'Fowl Pox (Avipoxvirus — Dry & Wet/Diphtheritic Forms)',
    type: 'viral',
    typeLabel: 'فيروسي',
    agent: 'Fowlpox virus (Avipoxvirus)',
    incubation: '4 إلى 10 أيام',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8', 'adult'],
    mortality: ['low', 'moderate'],
    summary: 'مرض فيروسي بطيء الانتشار يظهر بصورة جلدية جافة (عقد وقشور داكنة على العرف والدلايات والجفون) وصورة دفتيرية رطبة (لويحات جبنية بالفم والحنجرة والقصبة الهوائية) وقد تجتمع الصورتان معاً.',
    signs: {
      pox_cutaneous_scabs: 4,
      pox_diphtheritic_mouth: 4,
      resp_conjunctivitis: 2,
      resp_facial_edema: 1,
      resp_rattling: 1,
      pm_trachea_caseous_plug: 2,
      prod_egg_drop_severe: 1,
    },
    contradicts: {
      pm_trachea_blood_cast: 2,
    },
    matrix: {
      respiratory: 'صعوبة تنفس ولهاث في الشكل الدفتيري عند إصابة الحنجرة والقصبة',
      droppings: 'طبيعي غالباً',
      keyLesions: 'قشور وعقد جلدية داكنة على العرف والدلايات أو لويحات جبنية صفراء بالفم والقصبة',
      synovialOrEgg: 'انخفاض إنتاج البيض والخصوبة خلال التفشي',
    },
    labTests: ['الفحص النسيجي للكشف عن أجسام بولينجر (Bollinger bodies)', 'اختبار PCR لجين fpv167 للتفريق عن ILT'],
    actionPlan: [
      'عزل الطيور المصابة شديداً ومكافحة البعوض والحشرات الماصة للدم.',
      'التحصين الوقائي بلقاح جدري الطيور بوخز غشاء الجناح (Wing-web) والتحقق من أخذ اللقاح بعد 7–10 أيام.',
      'دعم القطيع بفيتامين A وتقليل العدوى البكتيرية الثانوية تحت إشراف الطبيب البيطري.',
    ],
    warnings: ['يجب التفريق بدقة بين الشكل الدفتيري للجدري وبين ILT والكانديدا ونقص فيتامين A.'],
    disinfection: {
      label: 'تطهير العنابر وإزالة القشور الجافة',
      protocol: 'إزالة الفرشة والقشور الملوثة وغسل العنبر جيداً ومكافحة البعوض قبل التسكين الجديد.',
    },
    links: [{ chapterSlug: 'fowl-pox', label: 'فصل مرض الجدري الكامل (بالصور التشريحية)' }],
  },
  {
    id: 'biosecurity_stress',
    name: 'إجهاد بيئي وإداري (أمونيا / حرارة / سوء تهوية)',
    nameEn: 'Environmental Stress (Ammonia / Heat Stress)',
    type: 'management',
    typeLabel: 'إداري / بيئي',
    agent: 'ارتفاع الأمونيا (>20 ppm)، إجهاد حراري، رطوبة فرشة عالية',
    incubation: 'فوري مع الخلل البيئي',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['day_7', 'w2_4', 'w5_8', 'adult'],
    mortality: ['low', 'moderate', 'sudden_spike'],
    summary: 'ارتفاع الأمونيا يدمّر أهداب الجهاز التنفسي ويهيّئ لـ E. coli وMG، كما يسبب الإجهاد الحراري لهثاً جماعياً وشلل مركز التنفس ونفوقاً مفاجئاً بالطيور الأثقل وزناً.',
    signs: {
      gen_ammonia_heat: 4,
      resp_conjunctivitis: 2,
      resp_silent_gasp: 2,
      gen_cyanosis_comb: 1,
    },
    contradicts: {
      pm_trachea_blood_cast: 3,
      pm_bursa_lesion: 3,
    },
    matrix: {
      respiratory: 'لهاث سريع والتهاب عيون من الأمونيا دون تجبنات قصبة أولية',
      droppings: 'إسهال مائي من زيادة شرب المياه أثناء الحر',
      keyLesions: 'احتقان رئوي عام وسرعة تعفن الجثث عند النفوق الحراري',
      synovialOrEgg: 'ضعف قشرة البيض بسبب خلل حموضة الدم (Alkalosis)',
    },
    labTests: ['قياس الأمونيا (ppm)، الحرارة، الرطوبة، وسرعة الهواء داخل العنبر'],
    actionPlan: [
      'زيادة التهوية والتبريد التبخيري وضبط الكثافة العددية.',
      'تقديم فيتامين C وإلكتروليتات ورفع كفاءة المياه الباردة وتجفيف الفرشة.',
    ],
    warnings: ['الفورمالين يفقد فاعليته عند وجود بقايا أمونيا — احرص على الغسيل الجيد قبل التطهير!'],
    disinfection: {
      label: 'صيانة التهوية والتبريد بين الدورات',
      protocol: 'فحص المراوح والمبردات وسد الشقوق ثم غسيل وتطهير العنبر بالمنظفات قبل الرش الكيميائي.',
    },
    links: [
      { archiveDocId: 'poultry-intro-diagnostics', archivePage: 8, label: 'جودة الهواء والأمونيا' },
      { archiveDocId: 'disinfection-program', archivePage: 5, label: 'الصيانة قبل التطهير' },
    ],
  },
  {
    id: 'salmonella_paratyphoid',
    name: 'السالمونيلا غير التيفية (Paratyphoid Salmonellosis)',
    nameEn: 'Paratyphoid Salmonellosis (motile Salmonella spp.)',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'أنماط مصلية متحركة من Salmonella enterica وغيرها',
    incubation: 'متغير حسب النمط المصلي والجرعة والعائل',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['day_7', 'w2_4', 'w5_8', 'adult'],
    mortality: ['low', 'moderate', 'high_gradual', 'sudden_spike'],
    summary: 'قد تسبب السالمونيلا غير التيفية التهاب أمعاء أو تسمماً دموياً أو حملًا دون أعراض واضحة؛ تختلف الصورة حسب النمط المصلي والعمر والظروف. لها أهمية للصحة العامة وسلامة الغذاء، ولا تكفي العلامات أو عزلها من الأمعاء وحده لإثبات أنها سبب المرض السريري.',
    signs: {
      drop_brown_mucoid: 2,
      pm_liver_focal_necrosis: 2,
      pm_pericarditis_perihep: 1,
      prod_egg_drop_severe: 1,
      pm_omphalitis: 1,
    },
    matrix: {
      respiratory: 'لا توجد صورة تنفسية نوعية؛ قد تظهر أعراض عامة في حالات التسمم الدموي.',
      droppings: 'إسهال متغير أو قد لا تظهر علامات واضحة في الطيور الحاملة.',
      keyLesions: 'التهاب أمعاء أو تضخم كبد وطحال وآفات جهازية غير نوعية؛ يلزم العزل والتحديد المصلي.',
      synovialOrEgg: 'قد يحدث تلوث للبيض أو المنتجات وحمل معوي؛ الأهمية الأساسية للصحة العامة وسلامة الغذاء.',
    },
    labTests: [
      'عزل Salmonella من عينات مناسبة (الأعور/محتوياته، الكبد، الطحال، المبيض أو البيض بحسب الحالة) ثم تحديد النمط المصلي.',
      'PCR أو التسلسل الجيني كاختبار مساعد للتحديد الوبائي؛ اختبار الحساسية عند التفكير في علاج فردي.',
    ],
    actionPlan: [
      'أكد النمط المصلي ومصدر العدوى قبل اتخاذ قرار علاجي؛ عزل Salmonella من الأمعاء وحده لا يثبت أنها سبب المرض.',
      'شدد الأمن الحيوي ومكافحة القوارض والحشرات ومنع تلوث العلف والمياه والبيض، واتبع متطلبات سلامة الغذاء.',
      'لا تستخدم المضادات الحيوية عشوائياً ولا تعتبرها وسيلة لاستئصال الطيور الحاملة؛ تُحدد الخطة بواسطة الطبيب والجهات المختصة.',
    ],
    warnings: [
      'بعض أنماط Salmonella لها أهمية zoonotic؛ يجب منع تلوث البيض واللحوم ومراعاة اشتراطات الصحة العامة وسلامة الغذاء.',
    ],
    disinfection: {
      label: 'تطهير بعد إزالة المواد العضوية',
      protocol: 'نظف وجفف أولاً، ثم استخدم مطهراً مرخصاً فعالاً ضد السالمونيلا وفق ملصق المنتج ووقت التلامس؛ لا تخلط المواد الكيميائية.',
    },
    links: [
      { chapterSlug: 'salmonella-paratyphoid', label: 'فصل السالمونيلا غير التيفية' },
    ],
  },
  {
    id: 'ulcerative_enteritis',
    name: 'التهاب الأمعاء التقرحي',
    nameEn: 'Ulcerative Enteritis (Clostridium colinum)',
    type: 'bacterial',
    typeLabel: 'بكتيري',
    agent: 'Clostridium colinum',
    incubation: 'حاد ومتغير بحسب التعرض وحالة القطيع',
    flockTypes: ['broiler', 'layer', 'breeder', 'turkey_duck'],
    ages: ['w2_4', 'w5_8', 'adult'],
    mortality: ['moderate', 'high_gradual', 'sudden_spike'],
    summary: 'مرض بكتيري قد يكون حاداً، يُشاهد بصورة أوضح في السمان ويمكن أن يصيب الدجاج والرومي. يتميز بقرحات معوية وبؤر نخرية بالكبد والطحال؛ وقد يلتبس مع الكوكسيديا والتهاب الأمعاء النخري والهستوموناس.',
    signs: {
      pm_liver_focal_necrosis: 3,
      drop_bloody: 2,
      pm_intestine_necrotic: 2,
      pm_ceca_wall_thick_necrotic: 2,
      pm_ceca_blood_cores: 1,
    },
    matrix: {
      respiratory: 'لا توجد أعراض تنفسية أولية مميزة.',
      droppings: 'قد يظهر إسهال أو دم بالأمعاء؛ لا يكفي لون الزرق للتشخيص.',
      keyLesions: 'قرحات معوية عميقة وبؤر نخرية صفراء/رمادية بالكبد؛ تُفحص الأمعاء والكبد معاً.',
      synovialOrEgg: 'قد يحدث خمول ونفوق سريع؛ ليست له علامة مفصلية أو تناسلية نوعية.',
    },
    labTests: [
      'فحص تشريحي ونسيجي للقرحات المعوية والبؤر الكبدية مع صبغة جرام.',
      'عزل Clostridium colinum من آفات الكبد/الأمعاء في ظروف لاهوائية أو PCR للتأكيد.',
    ],
    actionPlan: [
      'اطلب تشريح عدة طيور حديثة النفوق وأكد العامل المسبب؛ ميّزه عن الكوكسيديا والتهاب الأمعاء النخري والهستوموناس.',
      'تُحدد المعالجة بواسطة الطبيب بعد التأكيد ومراجعة اللوائح وفترة السحب، مع تصحيح العوامل المهيئة.',
    ],
    warnings: [
      'قد تتزامن الإصابة مع الكوكسيديا؛ وجود أكياس Eimeria أو إسهال مدمم وحده لا يستبعد التهاب الأمعاء التقرحي.',
    ],
    disinfection: {
      label: 'تنظيف وتطهير العنبر',
      protocol: 'إزالة الفرشة والمواد العضوية ثم الغسيل والتطهير بمطهر معتمد وفق الملصق؛ لا تعتمد على المطهر وحده دون التنظيف.',
    },
    links: [
      { chapterSlug: 'ulcerative-enteritis', label: 'فصل التهاب الأمعاء التقرحي' },
    ],
  },
];

export interface QuickReferenceMatrix {
  id: string;
  title: string;
  subtitle: string;
  sourceRef: string;
  headers: string[];
  rows: string[][];
}

export const QUICK_REFERENCE_MATRICES: QuickReferenceMatrix[] = [
  {
    id: 'trachea-compare',
    title: 'مقارنة استرشادية لآفات القصبة الهوائية والتنفس: IB وILT وND',
    subtitle: 'علامات قد تساعد في بناء التفريق، لكنها لا تستبدل الفحص المعملي ولا تستبعد العدوى المختلطة.',
    sourceRef: 'مرجع التهاب الشعب الهوائية المعدي (IB) ص 13–15',
    headers: ['وجه المقارنة', 'ILT (التهاب الحنجرة)', 'IB (التهاب الشعب)', 'ND (النيوكاسل الضاري)'],
    rows: [
      ['طبيعة الصوت والتنفس', 'شهيق حاد مع مد الرقبة لأعلى (Pump-handle)', 'عطاس وسعال ومخاط؛ تختلف الشدة والانتشار حسب العترة والعمر والعدوى المصاحبة', 'شهيق بفرقعة وحشرجة تنفسية حادة'],
      ['دم أو إفرازات دموية', 'قد تدعم ILT عند توافق آفات القصبة ونتائج PCR', 'لا يُتوقع عادةً في IB غير المعقد؛ ابحث عن عدوى مصاحبة أو تشخيص آخر', 'قد تظهر نزوف في بعض عترات ND؛ غياب الدم لا يستبعده'],
      ['التشريح بالقصبة الهوائية', 'قوالب دموية/التهاب نزفي قد يظهر في ILT الشديد', 'مخاط زائد؛ السدادة التجبنية تستدعي البحث عن عدوى ثانوية', 'قد تظهر نزوف حلقية في بعض الحالات؛ ليست علامة تشخيصية منفردة'],
      ['الأعراض العصبية', 'ليست من النمط المعتاد', 'ليست من النمط المعتاد', 'قد تظهر علامات عصبية في بعض العترات الضارية؛ لا تكفي وحدها للتشخيص'],
      ['طبيعة الزرق', 'لا يوجد نمط نوعي ثابت', 'قد يظهر بلل الفرشة أو زيادة اليورات مع بعض العترات الكلوية', 'قد يظهر زرق أخضر مع المرض الجهازي لكنه غير نوعي'],
    ],
  },
  {
    id: 'diarrhea-compare',
    title: 'قراءة استرشادية لألوان الإسهال والزرق',
    subtitle: 'لون الزرق وقوامه قرائن غير نوعية يجب تفسيرها مع العمر والحالة العامة والتشريح والفحوص.',
    sourceRef: 'مرجع IB ص 15–16 ومرجع المقدمة ص 9 ومرجع الريو ص 32',
    headers: ['لون ومظهر الزرق', 'المرض الأبرز', 'المصدر الفسيولوجي', 'الأثر على الفرشة'],
    rows: [
      ['زرق أخضر مائي', 'قد يظهر مع ND أو السالمونيلا أو كوليرا الطيور أو قلة الأكل', 'لون الزرق وحده لا يحدد سبباً فسيولوجياً واحداً', 'يُفسر مع الحالة العامة وآفات التشريح ونتائج الفحوص'],
      ['أبيض طباشيري/يورات', 'قد يظهر في IBD أو مع قلة الأكل والجفاف وأسباب كلوية', 'قد يحتوي الزرق على يورات بيضاء؛ ليس علامة خاصة بالجمبورو', 'يُربط بآفات البرسا والعمر ونتائج PCR'],
      ['أبيض مائي/زيادة يورات', 'قد يظهر في IB الكلوي وأمراض أو اضطرابات كلوية أخرى', 'افحص الكلى واستهلاك الماء والعليقة؛ لا تفترض آلية واحدة', 'بلل الفرشة عرض غير نوعي'],
      ['زرق أبيض ملتصق بالمخرج', 'قد يظهر في Pullorum وأسباب أخرى في الكتاكيت', 'التأكيد بعزل Salmonella وتحديدها؛ التراص اختبار مسح لا تأكيد', 'افحص كيس المح والكبد والطحال والأعضاء الأخرى'],
      ['زرق مدمم', 'الكوكسيديا ضمن أهم الاحتمالات، خاصة مع آفات موقعية نموذجية', 'حدد موضع الآفات وشدتها؛ توجد تفريقات معوية أخرى وعدوى مختلطة', 'افحص عدة طيور حديثة النفوق ولا تعتمد على اللون وحده'],
      ['زرق برتقالي/علف غير مهضوم', 'قد يظهر مع سوء الهضم أو اضطرابات معوية؛ الريو ضمن التفريق', 'ليس علامة نوعية للريو أو لضمور البنكرياس', 'قيّم النمو والآفات المعوية والبنكرياس'],
      ['زرق أصفر/كبريتي', 'قد يدعم الاشتباه بالهستوموناس خاصة في الرومي', 'الآفات المتزامنة في الأعورين والكبد هي الأهم للتفريق', 'لون الزرق وحده لا يؤكد المرض'],
    ],
  },
  {
    id: 'joint-fluid-compare',
    title: 'مقارنة استرشادية لمظهر الإفراز داخل المفصل (ليس اختباراً تشخيصياً)',
    subtitle: 'قد يوجّه المظهر الوصف التشريحي، لكن الألوان والقوام تتداخل بين المسببات؛ يلزم PCR أو الزرع/الفحص المناسب.',
    sourceRef: 'مرجع فيروس الريو (ص 32–35)',
    headers: ['مظهر السائل داخل المفصل', 'المسبب الأرجح', 'ملاحظات تشخيصية مرافقة'],
    rows: [
      ['إفراز كريمي/فبريني', 'قد يظهر مع E. coli أو مسببات بكتيرية أخرى', 'اربطه بآفات الأغشية المصلية والزرع البكتيري'],
      ['إفراز أصفر أو أصفر رمادي', 'قد يظهر مع MS أو عدوى بكتيرية أخرى', 'لا يحدد المسبب دون PCR/زرع وتقييم الأنسجة'],
      ['إفراز لزج أصفر رمادي إلى كريمي', 'قد يتوافق مع MS', 'يُؤكد بـ real-time PCR؛ واستبعد الإصابات والعدوى البكتيرية الأخرى'],
      ['إفراز فبريني أو متجبن', 'قد يظهر في كوليرا مزمنة أو عدوى بكتيرية أخرى', 'يلزم العزل/ PCR لتحديد Pasteurella multocida'],
      ['تغيرات الأوتار مع تلون أخضر بالأنسجة', 'قد تتوافق مع Reovirus', 'اربطها بالتقزم وآفات الأوتار والبنكرياس وأكد مخبرياً'],
    ],
  },
  {
    id: 'liver-bursa-kidney',
    title: 'مقارنة استرشادية لآفات الكبد والبرسا والكلى',
    subtitle: 'تجميع سريع لأهم الفروق التشريحية في الأعضاء الداخلية.',
    sourceRef: 'الموسوعة وملفات IB وIBD وCAV وFAdV والسالمونيلا',
    headers: ['العضو', 'الآفة التشريحية', 'التشخيص التفريقي الأهم'],
    rows: [
      ['الكبد', 'متضخم هش مع أجسام احتوائية داخل نوى الخلايا عند IBH', 'فيروس الأدينو؛ يلزم الفحص النسيجي أو PCR لتأكيده وتوصيفه'],
      ['الكبد', 'تضخم وتحول للون الأخضر البرونزي', 'تايفويد الطيور (Salmonella Gallinarum)'],
      ['الكبد', 'بقع دائرية متنكرزة منخفضة + تجبن الأعورين', 'مرض الرأس الأسود (Histomoniasis)'],
      ['الكبد/الأغشية المصلية', 'ترسب فبريني على الكبد والتامور', 'قد يحدث مع E. coli أو مسببات تسمم دموي أخرى؛ الزرع من آفة مناسبة مهم'],
      ['غدة فابريشيوس (البرسا)', 'تورم جيلاتيني/نزفي (يوم 2–5) ثم ضمور حاد', 'الجمبورو (IBD)'],
      ['القلب (التامور)', 'سائل أصفر صافي وفير يملأ غشاء التامور', 'استسقاء غشاء التامور (FAdV-4C / HPS)'],
      ['نخاع العظم/الأنزفة', 'نخاع شاحب ناقص التنسج مع أنيميا وأنزفة قد يدعم CAV', 'يلزم ربطه بضمور التيموس وPCR؛ توجد أسباب أخرى لفقر الدم والنزف'],
      ['الكلى والحالبان', 'تضخم/شحوب وترسب يورات', 'IB الكلوي ضمن التفريق مع الجفاف وأمراض الكلى وأسباب أخرى'],
    ],
  },
  {
    id: 'disinfection-guide',
    title: 'معلومات مرجعية لاختيار المطهر حسب المسبب والهدف',
    subtitle: 'قيم مرجعية من ملف التطهير؛ يجب مراجعة ملصق المنتج المعتمد قبل الاستخدام وعدم نقل التركيز بين المنتجات.',
    sourceRef: 'برنامج التطهير الشامل (ص 32–47)',
    headers: ['الغرض / المسبب المستهدف', 'المطهر أو المركب الموصى به', 'التركيز الحقلي المرجعي'],
    rows: [
      ['إزالة المواد العضوية (أول خطوة)', 'Poly Car / Universal Barn Cleaner / Shift', 'Poly Car: 0.5–1 لتر/100 لتر • Shift: 1 لتر/250–500 لتر'],
      ['فيروسات وبكتيريا (نيوكاسل / كوليرا)', 'Biocid-30 (يودوفور)', '1 لتر / 250 لتر (وللعنبر الموبوء: 1 لتر / 100 لتر)'],
      ['مطهّر شامل للأسطح وفق الملصق', 'Virkon-S', 'استخدم التركيز ووقت التلامس حسب ملصق المنتج والسطح؛ لا يُرش على الطيور إلا إذا أجاز الملصق ذلك صراحةً'],
      ['تآزر أمونيوم رباعي + جلوتارالدهيد', 'TH4 / Aldecol V.A / GPC-8', 'TH4 وGPC-8: 1 لتر/200 لتر • Aldecol V.A: 1%'],
      ['غسيل خزانات ومواسير المياه', 'Quatovet (Benzalkonium Chloride)', '0.5 – 1 لتر / 100 لتر ويُترك 24 ساعة ثم يُشطف'],
      ['أرضيات وكوكسيديا وبيض ديدان', 'Aldecoc / الصودا الكاوية / الجير الحي', 'Aldecoc 3%: 3 لتر + 75 لتر/500 م² • الصودا الكاوية: 1–2%'],
      ['مكافحة الفطريات على الأسطح الفارغة', 'Enilconazole أو منتج بيئي معتمد', 'وفق ملصق المنتج فقط؛ لا يُستخدم بوجود الطيور أو البيض ولا يضاف لماء الشرب'],
      ['مكافحة الحشرات الخارجية', 'مبيد حشري بيطري/زراعي مرخص للاستخدام المحدد', 'الجرعة ومكان الاستخدام وفترة إعادة الدخول وفق الملصق والجهة المختصة؛ لا تستخدم جرعات منقولة بين المنتجات'],
      ['مغاطس البوابة والأقدام', 'Virkon-S / Aldekol V A / الفينيك', 'Virkon-S 1% • Aldekol 1:20 (يُجدد كل 2–3 أيام) • الفينيك للمداخل فقط'],
    ],
  },
];
