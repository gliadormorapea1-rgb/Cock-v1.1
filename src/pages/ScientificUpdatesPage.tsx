import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpenCheck, Clock3, Database, ExternalLink, FileClock, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSupabaseClient } from '../lib/supabase';
import { REFERENCE_INGREDIENTS } from '../data/feedFormulationData';

type Source = {
  id: string; name: string; category: string; source_type: string; url: string;
  region: string; cadence_hours: number; trust_level: string; enabled: boolean;
  last_checked_at: string | null; last_changed_at: string | null; last_http_status: number | null; last_error: string | null;
};
type Run = { id: string; source_id: string | null; started_at: string; status: string; message: string | null };
type Staged = { id: string; source_id: string; entity_type: string; entity_key: string | null; field_key: string | null; old_value: unknown; proposed_value: { value?: number; relative_delta_pct?: number | null; comparison_status?: string } | null; unit: string | null; publication_date: string | null; source_url: string; detected_at: string; review_status: string; review_note: string | null };
type ManualFeedTarget={source_id:'feedipedia'|'inrae_feed_tables';ingredient_key:string;source_page_url:string;region:string;feed_name:string};
const MANUAL_FEED_TARGETS:ManualFeedTarget[]=[
 {source_id:'feedipedia',ingredient_key:'alfalfa-hay-market',source_page_url:'https://feedipedia.fao.org/feeds/alfalfa-medicago-sativa?tab=nutritional-tables',region:'Alfalfa hay',feed_name:'دريس برسيم حجازي'},
 {source_id:'feedipedia',ingredient_key:'alfalfa-silage-market',source_page_url:'https://feedipedia.fao.org/feeds/alfalfa-medicago-sativa?tab=nutritional-tables',region:'Alfalfa, silage',feed_name:'سيلاج برسيم حجازي'},
 {source_id:'feedipedia',ingredient_key:'buffel-grass-hay-market',source_page_url:'https://feedipedia.fao.org/feeds/buffel-grass-cenchrus-ciliaris?tab=nutritional-tables',region:'Buffel grass (Cenchrus ciliaris), hay',feed_name:'دريس بافل'},
 {source_id:'feedipedia',ingredient_key:'corn-gluten-feed-market',source_page_url:'https://feedipedia.fao.org/feeds/corn-gluten-feed?tab=nutritional-tables',region:'Corn gluten feed',feed_name:'جلوتوفيد'},
 {source_id:'feedipedia',ingredient_key:'corn-gluten-meal-60-market',source_page_url:'https://feedipedia.fao.org/feeds/corn-gluten-meal?tab=nutritional-tables',region:'Maize gluten meal',feed_name:'جلوتين ذرة 60%'},
 {source_id:'feedipedia',ingredient_key:'ddgs-market',source_page_url:'https://feedipedia.fao.org/feeds/corn-distillers-grain?tab=nutritional-tables',region:'Maize distillers dried grains and solubles',feed_name:'DDGS ذرة'},
 {source_id:'feedipedia',ingredient_key:'maize-silage-25-30-market',source_page_url:'https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables',region:'Maize silage, dry matter 25-30%',feed_name:'سيلاج ذرة DM 25–30%'},
 {source_id:'feedipedia',ingredient_key:'maize-silage-30-35-market',source_page_url:'https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables',region:'Maize silage, dry matter 30-35%',feed_name:'سيلاج ذرة DM 30–35%'},
 {source_id:'feedipedia',ingredient_key:'maize-silage-35-40-market',source_page_url:'https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables',region:'Maize silage, dry matter 35-40%',feed_name:'سيلاج ذرة DM 35–40%'},
 {source_id:'feedipedia',ingredient_key:'maize-silage-under25-market',source_page_url:'https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables',region:'Maize silage, dry matter < 25%',feed_name:'سيلاج ذرة DM أقل من 25%'},
 {source_id:'feedipedia',ingredient_key:'sorghum-hay-market',source_page_url:'https://feedipedia.fao.org/feeds/sorghum-forage?tab=nutritional-tables',region:'Sorghum hay',feed_name:'دريس سورجم'},
 {source_id:'feedipedia',ingredient_key:'sorghum-silage-market',source_page_url:'https://feedipedia.fao.org/feeds/sorghum-forage?tab=nutritional-tables',region:'Sorghum, aerial part, silage',feed_name:'سيلاج سورجم'},
 {source_id:'feedipedia',ingredient_key:'soybean-meal-44-46',source_page_url:'https://feedipedia.fao.org/feeds/soybean-meal?tab=nutritional-tables',region:'Soybean meal, low protein, type 44-46 and similar',feed_name:'كسب صويا 44–46%'},
 {source_id:'feedipedia',ingredient_key:'sunflower-meal-36-market',source_page_url:'https://feedipedia.fao.org/feeds/sunflower-meal?tab=nutritional-tables',region:'Sunflower meal, solvent-extracted, dehulled and partially dehulled',feed_name:'كسب عباد الشمس منزوع القشر'},
 {source_id:'feedipedia',ingredient_key:'timothy-hay-market',source_page_url:'https://feedipedia.fao.org/feeds/timothy-grass-phleum-pratense?tab=nutritional-tables',region:'Timothy (Phleum pratense), hay',feed_name:'دريس تيموثي'},
 {source_id:'feedipedia',ingredient_key:'timothy-silage-market',source_page_url:'https://feedipedia.fao.org/feeds/timothy-grass-phleum-pratense?tab=nutritional-tables',region:'Timothy grass (Phleum pratense) silage',feed_name:'سيلاج تيموثي'},
 {source_id:'feedipedia',ingredient_key:'wheat-bran-market',source_page_url:'https://feedipedia.fao.org/feeds/wheat-bran?tab=nutritional-tables',region:'Wheat bran',feed_name:'ردة القمح'},
 {source_id:'feedipedia',ingredient_key:'yellow-maize',source_page_url:'https://feedipedia.fao.org/feeds/maize-grain?tab=nutritional-tables',region:'Maize grain, yellow',feed_name:'ذرة صفراء'},
 {source_id:'inrae_feed_tables',ingredient_key:'corn-gluten-feed-market',source_page_url:'https://www.feedtables.com/content/corn-gluten-feed',region:'global',feed_name:'جلوتوفيد – Feed Tables'},
 {source_id:'inrae_feed_tables',ingredient_key:'corn-gluten-meal-60-market',source_page_url:'https://www.feedtables.com/content/corn-gluten-meal',region:'global',feed_name:'جلوتين ذرة 60% – Feed Tables'},
 {source_id:'inrae_feed_tables',ingredient_key:'ddgs-market',source_page_url:'https://www.feedtables.com/content/maize-distillers-grains-solubles-ethanol-production-dried',region:'global',feed_name:'DDGS – Feed Tables'},
 {source_id:'inrae_feed_tables',ingredient_key:'soybean-meal-46-protein-plus-oil-market',source_page_url:'https://www.feedtables.com/content/soybean-meal-oil-5-46-protein-oil',region:'global',feed_name:'كسب صويا 46% بروتين + زيت – Feed Tables'},
 {source_id:'inrae_feed_tables',ingredient_key:'sunflower-meal-36-market',source_page_url:'https://www.feedtables.com/content/sunflower-meal-oil-5-dehulled',region:'global',feed_name:'كسب عباد الشمس – Feed Tables'},
 {source_id:'inrae_feed_tables',ingredient_key:'wheat-bran-market',source_page_url:'https://www.feedtables.com/content/wheat-bran',region:'global',feed_name:'ردة القمح – Feed Tables'},
 {source_id:'inrae_feed_tables',ingredient_key:'yellow-maize',source_page_url:'https://www.feedtables.com/content/maize',region:'global',feed_name:'ذرة صفراء – Feed Tables'}
];


const categories = [
  { id: 'ingredients', title: 'الخامات العلفية', cadence: 'يدوي عند الطلب', detail: 'Feedipedia وINRAE-CIRAD-AFZ؛ القيم الغذائية وAMEn وSID والمعادن ومخاطر الخامات.' },
  { id: 'requirements', title: 'احتياجات السلالات', cadence: 'يدوي عند الطلب', detail: 'أدلة Ross وCobb وأي إصدار رسمي جديد حسب السلالة والعمر.' },
  { id: 'prices', title: 'أسعار السوق المصري', cadence: 'يدوي عند الطلب', detail: 'نشرات حكومية وعروض سوقية منفصلة مع تاريخ السعر والمصدر والمنشأ.' },
  { id: 'premix_medicines', title: 'البريمكس والإضافات والأدوية', cadence: 'يدوي عند الطلب', detail: 'نشرات الشركات وTDS وCOA ومعدلات الاستخدام وفترات السحب.' },
  { id: 'diseases', title: 'الأمراض والتشخيص', cadence: 'يدوي عند الطلب', detail: 'WOAH وFAO والجهات الرسمية والأبحاث؛ أي تغيير علاجي أو تشخيصي يحتاج مراجعة.' },
  { id: 'performance', title: 'النمو والأداء الإنتاجي', cadence: 'يدوي عند الطلب', detail: 'أوزان العمر واستهلاك العلف وFCR والنفوق وأدلة البياض الرسمية.' },
];
const categoryLabel = (id: string) => categories.find((x) => x.id === id)?.title ?? id;
const dateLabel = (value: string | null) => value ? new Date(value).toLocaleString('ar-EG') : 'لم يتم الفحص بعد';

export const ScientificUpdatesPage: React.FC = () => {
  const client = getSupabaseClient();
  const [sources, setSources] = useState<Source[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [staged, setStaged] = useState<Staged[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [extracting, setExtracting] = useState<string | null>(null);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [extractionNotice, setExtractionNotice] = useState('');

  const load = async () => {
    if (!client) { setError('الاتصال بقاعدة البيانات السحابية غير مضبوط في هذه النسخة.'); setLoading(false); return; }
    setLoading(true); setError('');
    const [sourceResult, runResult, stagedResult, session] = await Promise.all([
      client.from('scientific_data_sources').select('*').order('category').order('name'),
      client.from('scientific_update_runs').select('id,source_id,started_at,status,message').order('started_at', { ascending: false }).limit(12),
      client.from('scientific_staged_updates').select('id,source_id,entity_type,entity_key,field_key,old_value,proposed_value,unit,publication_date,source_url,detected_at,review_status,review_note').order('detected_at', { ascending: false }).limit(30),
      client.auth.getSession(),
    ]);
    setAuthenticated(Boolean(session.data.session));
    if (sourceResult.error) setError(sourceResult.error.message.includes('does not exist') ? 'قاعدة التحديثات لم تُنشأ بعد. يلزم تطبيق ملف Migration الخاص بمركز التحديثات على Supabase.' : sourceResult.error.message);
    else setSources((sourceResult.data ?? []) as Source[]);
    if (!runResult.error) setRuns((runResult.data ?? []) as Run[]);
    if (!stagedResult.error) setStaged((stagedResult.data ?? []) as Staged[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const runManualRefresh = async () => {
    if (!client || !authenticated) { setExtractionNotice('سجّل الدخول أولًا لتحديث البيانات.'); return; }
    setManualRefreshing(true); setExtractionNotice('بدأ التحديث اليدوي للمصادر وأسعار السوق. لن يعمل أي تحديث في الخلفية.');
    try {
      const [scan, prices] = await Promise.all([
        client.functions.invoke('scan-scientific-sources', { body: { manual: true } }),
        client.functions.invoke('refresh-feed-market-prices', { body: { manual: true, force: true } }),
      ]);
      const messages: string[] = [];
      if (scan.error) messages.push('فحص المصادر: ' + scan.error.message);
      else if (scan.data?.error) messages.push('فحص المصادر: ' + scan.data.error);
      else messages.push('فحص المصادر: ' + (scan.data?.checked ?? 0) + ' مصدر؛ تغييرات ' + (scan.data?.changed ?? 0) + '؛ دون تغيير ' + (scan.data?.unchanged ?? 0) + '؛ أخطاء ' + (scan.data?.failed ?? 0) + '.');
      if (prices.error) messages.push('أسعار الخامات: ' + prices.error.message);
      else if (prices.data?.error) messages.push('أسعار الخامات: ' + prices.data.error);
      else messages.push(prices.data?.status === 'updated' ? 'تم تحديث ' + (prices.data.updatedCount ?? 0) + ' سعر من نشرة السوق.' : 'حالة الأسعار: ' + (prices.data?.status ?? 'غير معروفة') + '.');

      let extracted = 0, stagedCount = 0, unchanged = 0, duplicateCount = 0, failed = 0, skipped = 0;
      for (let offset = 0; offset < MANUAL_FEED_TARGETS.length; offset += 3) {
        const batch = MANUAL_FEED_TARGETS.slice(offset, offset + 3);
        const outcomes = await Promise.all(batch.map(async (target) => {
          const ingredient = REFERENCE_INGREDIENTS.find((item) => item.id === target.ingredient_key);
          if (!ingredient) return { skipped: true, extracted: 0, staged: 0, unchanged: 0, duplicates: 0, failed: 0 };
          const currentValues = Object.fromEntries(Object.entries(ingredient.nutrients).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1])));
          const { data, error: invokeError } = await client.functions.invoke('extract-feed-composition', {
            body: { source_id: target.source_id, ingredient_key: target.ingredient_key, feed_name: target.feed_name, region: target.region, source_page_url: target.source_page_url, current_values: currentValues }
          });
          if (invokeError || data?.error) return { skipped: false, extracted: 0, staged: 0, unchanged: 0, duplicates: 0, failed: 1 };
          return { skipped: false, extracted: Number(data?.extractedCount ?? 0), staged: Number(data?.stagedCount ?? 0), unchanged: Number(data?.unchangedCount ?? 0), duplicates: Number(data?.duplicateCount ?? 0), failed: 0 };
        }));
        outcomes.forEach(result => { extracted += result.extracted; stagedCount += result.staged; unchanged += result.unchanged; duplicateCount += Number(result.duplicates ?? 0); failed += result.failed; if (result.skipped) skipped++; });
        setExtractionNotice('جارٍ تحديث الخامات يدويًا: ' + Math.min(offset + batch.length, MANUAL_FEED_TARGETS.length) + ' / ' + MANUAL_FEED_TARGETS.length + ' ملفًا...');
      }
      messages.push('استخراج الخامات: ' + MANUAL_FEED_TARGETS.length + ' ملفًا؛ ' + extracted + ' قيمة مستخرجة؛ ' + stagedCount + ' اقتراحًا للمراجعة؛ ' + unchanged + ' قيمة مطابقة؛ ' + duplicateCount + ' اقتراحًا مكررًا تم تجاهلها؛ ' + failed + ' إخفاقات؛ ' + skipped + ' ملفات غير متاحة في المكتبة.');
      setExtractionNotice(messages.join(' '));
      await load();
    } catch (cause) {
      setExtractionNotice('تعذر إكمال التحديث اليدوي: ' + (cause instanceof Error ? cause.message : 'خطأ غير معروف'));
    } finally { setManualRefreshing(false); }
  };

  const runFeedExtraction = async (sourceId: 'feedipedia' | 'inrae_feed_tables', profile: { ingredientKey: string; url: string; region: string; name: string }) => {
    if (!client || !authenticated) { setExtractionNotice('سجّل الدخول أولًا لتشغيل الاستخراج.'); return; }
    const ingredient = REFERENCE_INGREDIENTS.find((item) => item.id === profile.ingredientKey);
    if (!ingredient) { setExtractionNotice('لم يتم العثور على مصفوفة الذرة الصفراء الحالية للمقارنة.'); return; }
    setExtracting(profile.ingredientKey); setExtractionNotice('');
    const currentValues = Object.fromEntries(Object.entries(ingredient.nutrients).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1])));
    const { data, error: invokeError } = await client.functions.invoke('extract-feed-composition', {
      body: { source_id: sourceId, ingredient_key: ingredient.id, feed_name: profile.name, region: profile.region, source_page_url: profile.url, current_values: currentValues }
    });
    if (invokeError) setExtractionNotice('فشل الاستخراج: ' + invokeError.message);
    else if (data?.error) setExtractionNotice('فشل الاستخراج: ' + data.error);
    else setExtractionNotice('تم فحص ' + (data?.extractedCount ?? 0) + ' قيمة؛ ' + (data?.stagedCount ?? 0) + ' اختلافات تنتظر الاعتماد، و' + (data?.unchangedCount ?? 0) + ' قيمة مطابقة. ' + (data?.comparisonComplete ? 'المقارنة مكتملة مع المصفوفة المرجعية الافتراضية.' : 'بعض القيم لم يتوفر لها مقابل حالي. ') + 'لم تتغير المصفوفة النشطة.');
    setExtracting(null);
    await load();
  };

  const counts = useMemo(() => ({
    enabled: sources.filter((x) => x.enabled).length,
    pending: staged.filter((x) => x.review_status === 'pending').length,
    failed: runs.filter((x) => x.status === 'failed').length,
  }), [sources, staged, runs]);

  return <div className="page-container scientific-updates-page">
    <Link to="/" className="admin-back-link"><ArrowRight size={16}/> العودة للرئيسية</Link>
    <header className="scientific-updates-header">
      <div><span className="admin-eyebrow">إدارة البيانات والمراجع</span><h1>مركز التحديثات العلمية</h1>
        <p>التحديث لا يعمل تلقائيًا. عند الضغط على الزر يفحص المصادر والأسعار ويستخرج ملفات الخامات الـ25 من Feedipedia وFeed Tables؛ تُسجّل الاختلافات للمراجعة فقط قبل اعتماد أي تغيير في قواعد Cock.</p></div>
      <div className="scientific-update-actions"><button className="feed-primary-btn" onClick={() => void runManualRefresh()} disabled={manualRefreshing || loading || !authenticated}><RefreshCw size={16}/>{manualRefreshing ? 'جارٍ التحديث...' : 'تحديث البيانات الآن'}</button><button className="feed-secondary-btn" onClick={() => void load()} disabled={loading}>تحديث حالة العرض</button></div>
    </header>
    <div className="scientific-updates-stats">
      <article><Database/><strong>{counts.enabled}</strong><span>مصدر مفعّل</span></article>
      <article><BookOpenCheck/><strong>{counts.pending}</strong><span>تحديث ينتظر المراجعة</span></article>
      <article><TriangleAlert/><strong>{counts.failed}</strong><span>فحص فاشل ضمن آخر 12 فحصًا</span></article>
    </div>
    {error && <div className="scientific-updates-notice"><TriangleAlert size={18}/><span>{error}</span></div>}
    <section className="scientific-updates-categories"><h2>أنظمة المتابعة الستة</h2><div className="scientific-updates-grid">
      {categories.map((item) => <article key={item.id}><div><h3>{item.title}</h3><span>{item.cadence}</span></div><p>{item.detail}</p><small>{sources.filter((s) => s.category === item.id).length} مصدر مسجل</small></article>)}
    </div></section>
    <section className="scientific-updates-review">
      <h2>استخراج فعلي لقيم الخامات</h2>
      <p>يمكنك استخراج خامة بعينها يدويًا من الأزرار أدناه، أو استخدام زر التحديث العام بالأعلى. لا يوجد فحص مجدول أو تشغيل تلقائي عند فتح الصفحة.</p>
      <p>اختر الخامة ونوع المنتج كما هو موصوف في المصدر. القيم تُقارن بمصفوفة Cock وتُسجل للمراجعة فقط؛ لا يتم تعديل العليقة تلقائيًا. في الدريس والسيلاج، تُعرض القيم بعد تحويل DM إلى as-fed فقط عند وجود نسبة المادة الجافة المنشورة.</p>
      <div className="scientific-updates-grid">
        {[
          { title: 'الخامات المركزة', items: [
            ['soybean-meal-44-46','كسب صويا 44–46%','https://feedipedia.fao.org/feeds/soybean-meal?tab=nutritional-tables','Soybean meal, low protein, type 44-46 and similar'],
            ['soybean-meal-46-protein-plus-oil-market','كسب صويا (46% بروتين + زيت حسب Feed Tables)','','global','https://www.feedtables.com/content/soybean-meal-oil-5-46-protein-oil'],
            ['soybean-meal-46-market','كسب صويا 46% – متوسط Feedipedia','https://feedipedia.fao.org/feeds/soybean-meal?tab=nutritional-tables','Soybean meal, low protein, type 44-46 and similar'],
            ['sunflower-meal-36-market','كسب عباد الشمس منزوع القشر (~36% CP)','https://feedipedia.fao.org/feeds/sunflower-meal?tab=nutritional-tables','Sunflower meal, solvent-extracted, dehulled and partially dehulled','https://www.feedtables.com/content/sunflower-meal-oil-5-dehulled'],
            ['wheat-bran-market','ردة القمح','https://feedipedia.fao.org/feeds/wheat-bran?tab=nutritional-tables','Wheat bran','https://www.feedtables.com/content/wheat-bran'],
            ['corn-gluten-feed-market','جلوتوفيد / Corn Gluten Feed','https://feedipedia.fao.org/feeds/corn-gluten-feed?tab=nutritional-tables','Corn gluten feed','https://www.feedtables.com/content/corn-gluten-feed'],
            ['corn-gluten-meal-60-market','جلوتين ذرة 60%','https://feedipedia.fao.org/feeds/corn-gluten-meal?tab=nutritional-tables','Maize gluten meal','https://www.feedtables.com/content/corn-gluten-meal'],
            ['ddgs-market','DDGS ذرة (متوسط عام)','https://feedipedia.fao.org/feeds/corn-distillers-grain?tab=nutritional-tables','Maize distillers dried grains and solubles','https://www.feedtables.com/content/maize-distillers-grains-solubles-ethanol-production-dried'],
          ] },
          { title: 'الدريس (Hay)', items: [
            ['alfalfa-hay-market','دريس برسيم حجازي','https://feedipedia.fao.org/feeds/alfalfa-medicago-sativa?tab=nutritional-tables','Alfalfa hay'],
            ['timothy-hay-market','دريس تيموثي','https://feedipedia.fao.org/feeds/timothy-grass-phleum-pratense?tab=nutritional-tables','Timothy (Phleum pratense), hay'],
            ['sorghum-hay-market','دريس سورجم','https://feedipedia.fao.org/feeds/sorghum-forage?tab=nutritional-tables','Sorghum hay'],
            ['buffel-grass-hay-market','دريس بافل','https://feedipedia.fao.org/feeds/buffel-grass-cenchrus-ciliaris?tab=nutritional-tables','Buffel grass (Cenchrus ciliaris), hay'],
          ] },
          { title: 'السيلاج (Silage)', items: [
            ['maize-silage-under25-market','سيلاج ذرة – DM أقل من 25%','https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables','Maize silage, dry matter < 25%'],
            ['maize-silage-25-30-market','سيلاج ذرة – DM 25–30%','https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables','Maize silage, dry matter 25-30%'],
            ['maize-silage-30-35-market','سيلاج ذرة – DM 30–35%','https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables','Maize silage, dry matter 30-35%'],
            ['maize-silage-35-40-market','سيلاج ذرة – DM 35–40%','https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables','Maize silage, dry matter 35-40%'],
            ['alfalfa-silage-market','سيلاج برسيم حجازي','https://feedipedia.fao.org/feeds/alfalfa-medicago-sativa?tab=nutritional-tables','Alfalfa, silage'],
            ['sorghum-silage-market','سيلاج سورجم','https://feedipedia.fao.org/feeds/sorghum-forage?tab=nutritional-tables','Sorghum, aerial part, silage'],
            ['timothy-silage-market','سيلاج تيموثي','https://feedipedia.fao.org/feeds/timothy-grass-phleum-pratense?tab=nutritional-tables','Timothy grass (Phleum pratense) silage'],
          ] },
        ].map((group) => <article key={group.title}><h3>{group.title}</h3><div className="scientific-feed-profile-list">{group.items.map(([ingredientKey,label,url,region,feedTablesUrl]) => <div className="scientific-feed-profile-row" key={ingredientKey}><span>{label}</span><div>{url ? <button className="feed-secondary-btn" disabled={!authenticated || extracting !== null || manualRefreshing} onClick={() => void runFeedExtraction('feedipedia',{ingredientKey,url,region,name:label})}>{extracting === ingredientKey ? 'جارٍ...' : 'Feedipedia'}</button> : null}{feedTablesUrl ? <button className="feed-secondary-btn" disabled={!authenticated || extracting !== null} onClick={() => void runFeedExtraction('inrae_feed_tables',{ingredientKey,url:feedTablesUrl,region:'Poultry tables',name:label+' – Feed Tables'})}>{extracting === ingredientKey ? 'جارٍ...' : 'Feed Tables'}</button> : null}</div></div>)}</div></article>)}
        <article><h3>INRAE-CIRAD-AFZ Feed Tables</h3><p>المحولات نفسها تدعم AMEn للّاحم وSID والفوسفور المتاح عندما تكون منشورة صراحةً؛ صفحة الذرة هي ملف Feed Tables المعتمد حاليًا.</p><button className="feed-secondary-btn" disabled={!authenticated || extracting !== null} onClick={() => void runFeedExtraction('inrae_feed_tables',{ingredientKey:'yellow-maize',url:'https://www.feedtables.com/content/maize',region:'Poultry tables',name:'Maize – INRAE Feed Tables'})}>{extracting === 'yellow-maize' ? 'جارٍ الاستخراج...' : 'استخراج الذرة من Feed Tables'}</button></article>
      </div>
      {!authenticated ? <p>يلزم تسجيل الدخول لتشغيل الاستخراج.</p> : null}
      {extractionNotice ? <div className="scientific-updates-notice">{extractionNotice}</div> : null}
    </section>
    <section className="scientific-updates-sources"><h2>سجل المصادر الخارجية</h2>
      {loading ? <p>جارٍ تحميل المصادر...</p> : sources.length === 0 ? <p>لا توجد مصادر متاحة حتى الآن.</p> :
        <div className="scientific-updates-table-wrap"><table><thead><tr><th>المصدر</th><th>النظام</th><th>المنطقة</th><th>الثقة</th><th>دورية الفحص</th><th>آخر فحص</th><th>الحالة</th></tr></thead><tbody>
          {sources.map((source) => <tr key={source.id}><td><a href={source.url} target="_blank" rel="noreferrer">{source.name}<ExternalLink size={12}/></a></td><td>{categoryLabel(source.category)}</td><td>{source.region}</td><td>{source.trust_level === 'high' ? 'موثوق' : source.trust_level === 'medium' ? 'متوسط' : 'استرشادي'}</td><td>يدوي فقط</td><td>{dateLabel(source.last_checked_at)}</td><td>{source.last_error ? <span className="scientific-status-error">{source.last_error}</span> : source.last_http_status ? 'متاح · HTTP ' + source.last_http_status : 'بانتظار أول فحص'}</td></tr>)}
        </tbody></table></div>}
    </section>
    <section className="scientific-updates-review"><h2><FileClock size={20}/> التحديثات المكتشفة</h2>
      {!authenticated ? <p>سجّل الدخول لعرض تفاصيل سجل الفحوصات والتحديثات المقترحة؛ قائمة المصادر العامة تظل ظاهرة.</p> :
        staged.length === 0 ? <p>لا توجد تغييرات مرصودة حتى الآن. أول فحص يبني بصمة مرجعية، وبعدها تُسجل أي تغييرات جديدة للمراجعة.</p> :
        <div className="scientific-updates-table-wrap"><table><thead><tr><th>المصدر</th><th>الخامة</th><th>العنصر الغذائي</th><th>القيمة الحالية</th><th>القيمة المستخرجة</th><th>الفرق النسبي</th><th>الوحدة</th><th>تاريخ النشر</th><th>حالة المراجعة</th><th>ملاحظة</th></tr></thead><tbody>{staged.map((item) => <tr key={item.id}><td><a href={item.source_url} target="_blank" rel="noreferrer">{sources.find((s) => s.id === item.source_id)?.name ?? item.source_id}</a></td><td>{item.entity_key ?? item.entity_type}</td><td>{item.field_key ?? '—'}</td><td>{typeof item.old_value === 'number' ? item.old_value.toFixed(4) : 'غير متاح'}</td><td>{typeof item.proposed_value?.value === 'number' ? item.proposed_value.value.toFixed(4) : '—'}</td><td>{typeof item.proposed_value?.relative_delta_pct === 'number' ? item.proposed_value.relative_delta_pct.toFixed(2) + '%' : '—'}</td><td>{item.unit ?? '—'}</td><td>{item.publication_date ?? 'غير منشور'}</td><td>{item.review_status === 'pending' ? 'بانتظار المراجعة' : item.review_status}</td><td>{item.review_note}</td></tr>)}</tbody></table></div>}
    </section>
    <section className="scientific-updates-runs"><h2><Clock3 size={20}/> آخر عمليات الفحص</h2>{runs.length ? runs.map((run) => <article key={run.id}><strong>{sources.find((s) => s.id === run.source_id)?.name ?? run.source_id ?? 'مصدر غير معروف'}</strong><span>{dateLabel(run.started_at)}</span><span>{run.status}</span><p>{run.message}</p></article>) : <p>لا توجد عمليات فحص مسجلة.</p>}</section>
    <div className="scientific-updates-safety"><ShieldCheck/><p><strong>قاعدة الأمان العلمي:</strong> التحديث اليدوي يفحص المصادر ويستخرج قيم الخامات الـ25، لكنه لا يغيّر أي قيمة غذائية أو سعر أو جرعة أو توصية علاجية في البيانات النشطة تلقائيًا. كل اختلاف يُسجّل كمقترح للمراجعة والاعتماد، مع الاحتفاظ بالمصدر وتاريخ النشر والقيمة السابقة والجديدة.</p></div>
  </div>;
};
