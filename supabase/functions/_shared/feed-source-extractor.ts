export type FeedSource = "feedipedia" | "inrae_feed_tables";
export type ExtractedFeedValue = {
  fieldKey: string; label: string; value: number; unit: string; sourceUnit: string;
  basis: "as_fed" | "dry_matter" | "standardized_ileal_digestible" | "unknown";
  sourceValue: number; sourceBasis: string; sampleCount: number | null;
};
export type FeedExtraction = {
  source: FeedSource; feedName: string; pageTitle: string; sourceUrl: string;
  publicationDate: string | null; publishedDateKind: "published" | "modified" | "not_found";
  extractedAt: string; values: ExtractedFeedValue[]; warnings: string[];
};
const FIELD_MAP: Array<{key:string; label:string; patterns:RegExp[]; expected:"pct"|"mgkg"|"kcal"}> = [
 {key:"dm_pct",label:"المادة الجافة",patterns:[/^dry matter$/i],expected:"pct"},
 {key:"cp_pct",label:"البروتين الخام",patterns:[/^crude protein$/i],expected:"pct"},
 {key:"cf_pct",label:"الألياف الخام",patterns:[/^crude fibre$|^crude fiber$/i],expected:"pct"},
 {key:"adf_pct",label:"ADF",patterns:[/^ADF$|^acid detergent fibre$|^acid detergent fiber$/i],expected:"pct"},
 {key:"ndf_pct",label:"NDF",patterns:[/^NDF$|^neutral detergent fibre$|^neutral detergent fiber$/i],expected:"pct"},
 {key:"ee_pct",label:"الدهن الخام",patterns:[/^ether extract$|^crude fat$/i],expected:"pct"},
 {key:"ash_pct",label:"الرماد",patterns:[/^ash$/i],expected:"pct"},
 {key:"ca_pct",label:"الكالسيوم",patterns:[/^calcium$/i],expected:"pct"},
 {key:"p_total_pct",label:"الفوسفور الكلي",patterns:[/^phosphorus$|^total phosphorus$/i],expected:"pct"},
 {key:"na_pct",label:"الصوديوم",patterns:[/^sodium$/i],expected:"pct"},
 {key:"k_pct",label:"البوتاسيوم",patterns:[/^potassium$/i],expected:"pct"},
 {key:"magnesium_pct",label:"الماغنسيوم",patterns:[/^magnesium$/i],expected:"pct"},
 {key:"sid_lysine_pct",label:"لايسين SID",patterns:[/standardi[sz]ed ileal digestible lysine/i,/^lysine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_methionine_pct",label:"ميثيونين SID",patterns:[/standardi[sz]ed ileal digestible methionine(?!\s*\+\s*cystine)/i,/^methionine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_methionine_cystine_pct",label:"ميثيونين + سيستين SID",patterns:[/standardi[sz]ed ileal digestible methionine\s*\+\s*cystine/i,/^methionine \+ cystine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_threonine_pct",label:"ثريونين SID",patterns:[/standardi[sz]ed ileal digestible threonine/i,/^Threonine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_valine_pct",label:"فالين SID",patterns:[/standardi[sz]ed ileal digestible valine/i,/^Valine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_isoleucine_pct",label:"أيزوليوسين SID",patterns:[/standardi[sz]ed ileal digestible isoleucine/i,/^Isoleucine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_arginine_pct",label:"أرجينين SID",patterns:[/standardi[sz]ed ileal digestible arginine/i,/^Arginine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_tryptophan_pct",label:"تريبتوفان SID",patterns:[/standardi[sz]ed ileal digestible tryptophan/i,/^Tryptophan, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_leucine_pct",label:"ليوسين SID",patterns:[/standardi[sz]ed ileal digestible leucine/i,/^Leucine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_histidine_pct",label:"هيستيدين SID",patterns:[/standardi[sz]ed ileal digestible histidine/i,/^histidine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"sid_phenylalanine_pct",label:"فينيل ألانين SID",patterns:[/standardi[sz]ed ileal digestible phenylalanine/i,/^phenylalanine, ileal standardized, poultry$/i],expected:"pct"},
 {key:"total_lysine_pct",label:"لايسين كلي",patterns:[/^lysine$/i],expected:"pct"},
 {key:"total_methionine_pct",label:"ميثيونين كلي",patterns:[/^methionine$/i],expected:"pct"},
 {key:"total_threonine_pct",label:"ثريونين كلي",patterns:[/^threonine$/i],expected:"pct"},
 {key:"total_valine_pct",label:"فالين كلي",patterns:[/^valine$/i],expected:"pct"},
 {key:"total_isoleucine_pct",label:"أيزوليوسين كلي",patterns:[/^isoleucine$/i],expected:"pct"},
 {key:"total_arginine_pct",label:"أرجينين كلي",patterns:[/^arginine$/i],expected:"pct"},
 {key:"total_tryptophan_pct",label:"تريبتوفان كلي",patterns:[/^tryptophan$/i],expected:"pct"},
 {key:"total_cystine_pct",label:"سيستين كلي",patterns:[/^cystine$/i],expected:"pct"},
 {key:"total_methionine_cystine_pct",label:"ميثيونين + سيستين كلي",patterns:[/^methionine \+ cystine$/i],expected:"pct"},
 {key:"total_leucine_pct",label:"ليوسين كلي",patterns:[/^leucine$/i],expected:"pct"},
 {key:"total_histidine_pct",label:"هيستيدين كلي",patterns:[/^histidine$/i],expected:"pct"},
 {key:"total_phenylalanine_pct",label:"فينيل ألانين كلي",patterns:[/^phenylalanine$/i],expected:"pct"},
 {key:"amen_kcal_kg",label:"طاقة AMEn",patterns:[/AMEn.*broiler|AMEn.*poultry|poultry.*AMEn|apparent metabolizable energy.*nitrogen/i],expected:"kcal"},
 {key:"p_available_pct",label:"الفوسفور المتاح للدجاج",patterns:[/^available P broiler$/i],expected:"pct"},
];
function decode(s:string):string{return s.replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();}
function numeric(s:string):number|null{const v=s.replace(/,/g,"").match(/-?\d+(?:\.\d+)?/);return v?Number(v[0]):null;}
function dateFromHtml(html:string,headers?:Headers):{date:string|null;kind:"published"|"modified"|"not_found"}{
 const patterns=[
  {re:/<meta[^>]+(?:property|name)=["']article:published_time["'][^>]+content=["']([^"']+)/i,kind:"published" as const},
  {re:/<meta[^>]+(?:property|name)=["']datePublished["'][^>]+content=["']([^"']+)/i,kind:"published" as const},
  {re:/["']datePublished["']\s*:\s*["']([^"']+)/i,kind:"published" as const},
  {re:/<time[^>]+datetime=["']([^"']+)/i,kind:"modified" as const},
  {re:/<meta[^>]+(?:property|name)=["']article:modified_time["'][^>]+content=["']([^"']+)/i,kind:"modified" as const},
 ];
 for(const p of patterns){const m=html.match(p.re);if(m){const d=new Date(m[1]);if(!Number.isNaN(d.getTime()))return {date:d.toISOString().slice(0,10),kind:p.kind};}}
 const visibleUpdate=html.match(/last\s+updated\s+on\s+([A-Za-z]+\s+\d{1,2},\s+\d{4}(?:,\s+\d{1,2}:\d{2})?)/i);
 if(visibleUpdate){const d=new Date(visibleUpdate[1]);if(!Number.isNaN(d.getTime()))return {date:d.toISOString().slice(0,10),kind:"modified"};}
 const lm=headers?.get("last-modified");if(lm){const d=new Date(lm);if(!Number.isNaN(d.getTime()))return {date:d.toISOString().slice(0,10),kind:"modified"};}
 return {date:null,kind:"not_found"};
}
function extractRows(html:string):string[][]{
 const rows:string[][]=[];const re=/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;let m:RegExpExecArray|null;
 while((m=re.exec(html))!==null){const cells:string[]=[];const cr=/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi;let c:RegExpExecArray|null;while((c=cr.exec(m[1]))!==null)cells.push(decode(c[1]));if(cells.length>=3)rows.push(cells);}
 return rows;
}
function parseRow(cells:string[],source:FeedSource,dmFraction:number|null):ExtractedFeedValue|null{
 const label=cells[0].replace(/\s*\([^)]*\)\s*$/,"").trim();
 const mapping=FIELD_MAP.find(x=>x.patterns.some(p=>p.test(label)));if(!mapping)return null;
 let raw:number|null=null,unit="",basis:"as_fed"|"dry_matter"|"standardized_ileal_digestible"|"unknown"="unknown",sampleCount:number|null=null;
 if(source==="feedipedia"){
  unit=cells[1]??"";raw=numeric(cells[2]??"");sampleCount=numeric(cells[6]??"");
  basis=/as fed/i.test(unit)?"as_fed":/\bDM\b|dry matter/i.test(unit)?"dry_matter":"unknown";
 }else{
  raw=numeric(cells[1]??"");unit=cells[3]??"";sampleCount=numeric(cells[8]??"");
  basis=/^%$|g\/kg|mg\/kg|kcal\/kg|MJ\/kg/i.test(unit)?"as_fed":"unknown";
  if(/standardi[sz]ed ileal digestible|ileal standardized, poultry/i.test(label))basis="standardized_ileal_digestible";
 }
 if(raw===null||!Number.isFinite(raw))return null;
 if(basis==="unknown")return null;
 let value=raw;
 if(mapping.expected==="pct"){
  if(/^g\/kg(?:\s+DM)?$/i.test(unit))value=raw/10;
  else if(/^mg\/kg$/i.test(unit))value=raw/10000;
  else if(/%/i.test(unit))value=raw;
  else return null;
  if(basis==="dry_matter"){
   if(dmFraction===null)return null;
   value*=dmFraction;
  }
 }else if(mapping.expected==="kcal"){
  if(/^MJ\/kg/i.test(unit))value=raw*239.005736;
  else if(!/^kcal\/kg/i.test(unit))return null;
 }
 return {fieldKey:mapping.key,label:mapping.label,value,unit:mapping.expected==="pct"?"%":mapping.expected==="kcal"?"kcal/kg":unit,sourceUnit:unit,basis,sourceValue:raw,sourceBasis:basis==="dry_matter"?"DM":basis==="as_fed"?"as-fed":basis,sampleCount};
}
export function extractFeedComposition(input:{source:FeedSource;html:string;sourceUrl:string;headers?:Headers;feedName?:string;extractedAt?:string;region?:string}):FeedExtraction{
 const {source,sourceUrl}=input;const originalHtml=input.html;let html=originalHtml;const warnings:string[]=[];
 if(source==="feedipedia"){
  const headings=[...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)];
  const wanted=(input.region??"North Africa and Middle-east").toLowerCase();
  const selected=headings.find((h)=>decode(h[1]).toLowerCase().includes(wanted));
  if(headings.length){
   if(!selected){warnings.push("لم يتم العثور على القسم الإقليمي المطلوب: "+(input.region??"North Africa and Middle-east")+".");html="";}
   else {const start=(selected.index??0)+selected[0].length;const next=headings.find((h)=>(h.index??0)>=(selected.index??0)+selected[0].length);html=html.slice(start,next?.index??html.length);}
  }
 }
 const rows=extractRows(html);
 if(source==="feedipedia"&&!rows.length){
  const flat=decode(html);
  const re=/(\d+(?:\.\d+)?)\s+(Dry matter|Crude protein|Crude fibre|Crude fiber|Crude fat|Ether extract|ADF|NDF|Ash|Calcium|Phosphorus|Sodium|Potassium|Magnesium)\s+(% as fed|% DM|g\/kg DM|g\/kg|mg\/kg)/gi;
  let m:RegExpExecArray|null;while((m=re.exec(flat))!==null)rows.push([m[2],m[3],m[1],"","","",""]);
 }
 const title=decode(originalHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]??"");
 const h1=decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]??"");
 const feedName=input.feedName||h1||title;
 let dmFraction:number|null=null;
 for(const row of rows){if(/^dry matter$/i.test(row[0])){const n=numeric(row[2]??row[1]??"");const u=row[1]??row[3]??"";if(n!==null&&/%/.test(u))dmFraction=n/100;break;}}
 if(dmFraction===null)warnings.push("لم يتم العثور على المادة الجافة؛ القيم المنشورة على أساس DM لن تتحول إلى as-fed.");
 const found=new Map<string,ExtractedFeedValue>();
 for(const row of rows){const parsed=parseRow(row,source,dmFraction);if(parsed&&!found.has(parsed.fieldKey))found.set(parsed.fieldKey,parsed);}
 if(!found.size)warnings.push("لم يتم العثور على صفوف غذائية مطابقة؛ قد تكون الصفحة ديناميكية أو تغير هيكلها. لم يتم إنشاء قيم تخمينية.");
 const publication=dateFromHtml(originalHtml,input.headers);
 return {source,feedName,pageTitle:title,sourceUrl,publicationDate:publication.date,publishedDateKind:publication.kind,extractedAt:input.extractedAt??new Date().toISOString(),values:[...found.values()],warnings};
}
