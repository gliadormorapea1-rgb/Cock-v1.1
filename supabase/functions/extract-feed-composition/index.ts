import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { extractFeedComposition, type FeedSource } from "../_shared/feed-source-extractor.ts";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type, x-extraction-token","Access-Control-Allow-Methods":"POST, OPTIONS"};
const MAX_BYTES=12*1024*1024;
const allowedHosts:Record<FeedSource,string[]>={feedipedia:["feedipedia.fao.org","www.feedipedia.org","feedipedia.org"],inrae_feed_tables:["www.feedtables.com","feedtables.com"]};
function validSourceUrl(source:FeedSource,url:string):boolean{try{const parsed=new URL(url);return parsed.protocol==="https:"&&allowedHosts[source].includes(parsed.hostname);}catch{return false;}}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return Response.json({error:"Method not allowed"},{status:405,headers:cors});
 const supabaseUrl=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!supabaseUrl||!serviceKey)return Response.json({error:"Server configuration incomplete"},{status:500,headers:cors});
 const admin=createClient(supabaseUrl,serviceKey,{auth:{persistSession:false}});
 const token=req.headers.get("x-extraction-token");
 const authorization=req.headers.get("Authorization")??"";
 const bearer=authorization.replace(/^Bearer\s+/i,"");
 const {data:authData}=bearer?await admin.auth.getUser(bearer):{data:{user:null}};
 const authenticatedUser=Boolean(authData?.user);
 const {data:guard,error:guardError}=await admin.from("scientific_source_scan_guard").select("scan_token").eq("id",true).maybeSingle();
 if(guardError||!guard)return Response.json({error:"Scientific extraction guard is not configured"},{status:503,headers:cors});
 if(!authenticatedUser&&(!token||token!==guard.scan_token))return Response.json({error:"Sign in or provide the scheduled extraction token."},{status:401,headers:cors});
 let body:{source_id?:string;ingredient_key?:string;feed_name?:string;source_page_url?:string;region?:string;current_values?:Record<string,number|null>}={};
 try{body=await req.json();}catch{return Response.json({error:"Invalid JSON body"},{status:400,headers:cors});}
 const source=body.source_id as FeedSource;
 if(!["feedipedia","inrae_feed_tables"].includes(source)||!body.ingredient_key||!body.source_page_url||!validSourceUrl(source,body.source_page_url))
  return Response.json({error:"Provide a supported source_id, ingredient_key and HTTPS source page on the matching official domain."},{status:400,headers:cors});
 const {data:profile,error:profileError}=await admin.from("scientific_feed_extraction_profiles")
  .select("feed_name,source_page_url,region").eq("source_id",source).eq("ingredient_key",body.ingredient_key)
  .eq("source_page_url",body.source_page_url).eq("enabled",true).maybeSingle();
 if(profileError||!profile)return Response.json({error:"No enabled approved extraction profile matches this source, ingredient and page."},{status:404,headers:cors});
 if(authenticatedUser&&authData?.user){
  const since=new Date(Date.now()-10*60*1000).toISOString();
  const {count, error:rateError}=await admin.from("scientific_update_runs").select("id",{count:"exact",head:true})
   .eq("requested_by",authData.user.id).gte("started_at",since);
  if(rateError)return Response.json({error:rateError.message},{status:500,headers:cors});
  if((count??0)>=30)return Response.json({error:"Manual extraction rate limit reached. Try again in 10 minutes."},{status:429,headers:cors});
 }
 const startedAt=new Date().toISOString();
 const {data:run,error:runError}=await admin.from("scientific_update_runs").insert({source_id:source,requested_by:authData?.user?.id??null,status:"running",started_at:startedAt,message:"Structured feed nutrient extraction"}).select("id").single();
 if(runError)return Response.json({error:runError.message},{status:500,headers:cors});
 try{
  const response=await fetch(body.source_page_url,{headers:{ "User-Agent":"CockScientificFeedExtractor/1.0 (scientific data provenance)","Accept":"text/html,application/xhtml+xml" },redirect:"follow",signal:AbortSignal.timeout(25000)});
  if(!response.ok)throw new Error("Source returned HTTP "+response.status);
  const finalUrl=response.url||body.source_page_url;if(!validSourceUrl(source,finalUrl))throw new Error("Source redirected outside the approved domain.");
  const buffer=await response.arrayBuffer();if(buffer.byteLength>MAX_BYTES)throw new Error("Source page exceeds 12 MB.");
  const html=new TextDecoder().decode(buffer);
  const extraction=extractFeedComposition({source,html,sourceUrl:finalUrl,headers:response.headers,feedName:profile.feed_name,region:profile.region});
  if(!extraction.values.length)throw new Error(extraction.warnings.join(" "));
  const staged=[];
  let unchangedCount=0;
  let duplicateCount=0;
  const {data:existingPending,error:pendingError}=await admin.from("scientific_staged_updates")
   .select("field_key,proposed_value").eq("source_id",source).eq("entity_key",body.ingredient_key).eq("review_status","pending");
  if(pendingError)throw pendingError;
  for(const item of extraction.values){
   const hasCurrent=body.current_values&&Object.prototype.hasOwnProperty.call(body.current_values,item.fieldKey);
   const current=hasCurrent?body.current_values![item.fieldKey]:null;
   const delta=typeof current==="number"?item.value-current:null;
   if(typeof current==="number"&&Math.abs(delta!)<=0.000001){unchangedCount++;continue;}
   const alreadyPending=(existingPending??[]).some((row)=>row.field_key===item.fieldKey&&Number((row.proposed_value as Record<string,unknown>|null)?.value)===item.value);
   if(alreadyPending){duplicateCount++;continue;}
   const relative=typeof current==="number"&&current!==0?Math.abs(delta!/current)*100:null;
   const note=[
    "استخراج آلي من جدول المصدر؛ لا تُعتمد القيمة قبل المراجعة.",
    "الوحدة الأصلية: "+item.sourceUnit+"؛ الأساس: "+item.sourceBasis+".",
    extraction.publicationDate?"تاريخ النشر/التعديل المكتشف: "+extraction.publicationDate+".":"لم يُعثر على تاريخ نشر موثوق داخل الصفحة.",
    typeof current==="number"?"القيمة الحالية: "+current+"؛ الجديدة: "+item.value.toFixed(6)+"؛ الفرق النسبي: "+(relative===null?"غير محسوب":relative.toFixed(2)+"%")+".":"لم تُرسل القيمة الحالية للمقارنة؛ المقارنة غير مكتملة.",
    item.sampleCount!==null?"عدد العينات المنشور: "+item.sampleCount+".":"عدد العينات غير متاح."
   ].join(" ");
   const {data,error}=await admin.from("scientific_staged_updates").insert({
    source_id:source,run_id:run.id,entity_type:"ingredient",entity_key:body.ingredient_key,field_key:item.fieldKey,
    old_value:hasCurrent?current:null,proposed_value:{value:item.value,source_value:item.sourceValue,source_unit:item.sourceUnit,normalized_unit:item.unit,basis:item.basis,feed_name:extraction.feedName,sample_count:item.sampleCount,current_value:typeof current==="number"?current:null,absolute_delta:delta,relative_delta_pct:relative,comparison_status:typeof current==="number"?"changed":"missing_current"},
    unit:item.unit,publication_date:extraction.publicationDate,source_url:finalUrl,confidence:null,review_status:"pending",review_note:note
   }).select("id,field_key,old_value,proposed_value,unit,publication_date,source_url,review_status").single();
   if(error)throw error;staged.push(data);
  }
  const finishedAt=new Date().toISOString();
  await admin.from("scientific_update_runs").update({status:staged.length?"change_detected":"unchanged",finished_at:finishedAt,http_status:response.status,message:staged.length?"Extracted "+staged.length+" changed nutrient candidates for human review; active feed matrix was not modified.":"All extracted nutrient values match the supplied reference matrix; no review candidates were created."}).eq("id",run.id);
  return Response.json({status:staged.length?"staged_for_review":"no_changes",runId:run.id,source:source,ingredientKey:body.ingredient_key,feedName:extraction.feedName,publicationDate:extraction.publicationDate,publishedDateKind:extraction.publishedDateKind,extractedCount:extraction.values.length,stagedCount:staged.length,unchangedCount,duplicateCount,comparisonComplete:extraction.values.every((item)=>body.current_values&&Object.prototype.hasOwnProperty.call(body.current_values,item.fieldKey)),values:staged,warnings:extraction.warnings,activeDataChanged:false},{headers:cors});
 }catch(error){
  const message=error instanceof Error?error.message:"Unknown extraction error";
  await admin.from("scientific_update_runs").update({status:"failed",finished_at:new Date().toISOString(),message}).eq("id",run.id);
  return Response.json({error:message,activeDataChanged:false},{status:502,headers:cors});
 }
});
