-- Replace exposed SECURITY DEFINER views with SECURITY INVOKER views and move reviewer helper into a private schema.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.is_vet_reviewer()
returns boolean
language sql stable security definer
set search_path = public, auth
as $$
  select exists(
    select 1 from public.vet_reviewers r
    where r.auth_user_id=auth.uid() and r.active=true
  )
$$;
grant execute on function private.is_vet_reviewer() to anon, authenticated;

-- Rebind reviewer policies to the non-exposed helper.
do $$
declare t text;
begin
  foreach t in array array[
    'vet_species','vet_breeds','vet_diseases','vet_organs','vet_lesions','vet_pathogens',
    'vet_sources','vet_licenses','vet_reviewers','vet_image_cases','vet_images',
    'vet_diagnoses','vet_annotations','vet_duplicate_groups','vet_dataset_versions',
    'vet_training_eligibility','vet_audit_logs'
  ] loop
    execute format('drop policy if exists %I on public.%I',t||'_reviewer_all',t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (private.is_vet_reviewer()) with check (private.is_vet_reviewer())',
      t||'_reviewer_all',t
    );
  end loop;
end $$;

-- Public access is column-limited and row-limited to explicitly approved display rights.
drop policy if exists vet_images_public_read on public.vet_images;
create policy vet_images_public_read on public.vet_images for select to anon, authenticated
using (
  confidence_level in ('Verified','Supported')
  and tampering_suspected=false
  and ai_generated_risk in ('none','low')
  and exists(select 1 from public.vet_licenses l where l.id=license_id and l.rights_status='verified' and l.allow_public_display=true)
  and exists(select 1 from public.vet_sources s where s.id=source_id and s.source_status='verified')
);
drop policy if exists vet_licenses_public_read on public.vet_licenses;
create policy vet_licenses_public_read on public.vet_licenses for select to anon, authenticated
using (rights_status='verified' and allow_public_display=true);
drop policy if exists vet_sources_public_read on public.vet_sources;
create policy vet_sources_public_read on public.vet_sources for select to anon, authenticated
using (source_status='verified');

grant select (id,image_key,domain,case_id,species_id,source_url,creator,external_image_url,storage_path,image_type,organ_id,lesion_description,lesion_tags,confidence_level,quality_score,sha256,dhash,license_id,source_id,tampering_suspected,ai_generated_risk)
on public.vet_images to anon, authenticated;
grant select (id,license_name,license_url,attribution_text,rights_status,allow_public_display)
on public.vet_licenses to anon, authenticated;
grant select (id,source_status) on public.vet_sources to anon, authenticated;

create or replace view public.vet_images_public_reference with (security_invoker=true) as
select i.id, i.image_key, i.domain, i.case_id, i.species_id, i.source_url, i.creator,
       i.external_image_url, i.storage_path, i.image_type, i.organ_id, i.lesion_description,
       i.lesion_tags, i.confidence_level, i.quality_score, i.sha256, i.dhash,
       l.license_name, l.license_url, l.attribution_text
  from public.vet_images i
  join public.vet_licenses l on l.id=i.license_id
  join public.vet_sources s on s.id=i.source_id
 where i.confidence_level in ('Verified','Supported')
   and l.rights_status='verified' and l.allow_public_display=true
   and s.source_status='verified' and i.tampering_suspected=false
   and i.ai_generated_risk in ('none','low');
grant select on public.vet_images_public_reference to anon, authenticated;

-- Reviewer-only training view now executes with the caller's RLS context.
grant select on public.vet_species,public.vet_breeds,public.vet_diseases,public.vet_organs,
 public.vet_lesions,public.vet_pathogens,public.vet_sources,public.vet_licenses,
 public.vet_reviewers,public.vet_image_cases,public.vet_images,public.vet_diagnoses,
 public.vet_annotations,public.vet_duplicate_groups,public.vet_dataset_versions,
 public.vet_training_eligibility,public.vet_audit_logs to authenticated;

create or replace view public.vet_images_training_approved with (security_invoker=true) as
select i.id, i.image_key, i.case_id, c.dataset_split, i.domain, i.species_id,
       i.storage_path, i.sha256, i.dhash, i.image_type, i.organ_id,
       d.disease_id, i.confirmation_method, te.approved_at, te.approved_by,
       l.license_key, l.license_url, l.attribution_text
  from public.vet_images i
  join public.vet_image_cases c on c.id=i.case_id
  join public.vet_licenses l on l.id=i.license_id
  join public.vet_sources s on s.id=i.source_id
  join public.vet_training_eligibility te on te.image_id=i.id and te.status='approved'
  join public.vet_diagnoses d on d.image_id=i.id and d.diagnosis_status='confirmed'
  join public.vet_reviewers final_reviewer on final_reviewer.id=te.approved_by
 where i.confidence_level='Verified'
   and l.rights_status='verified' and l.allow_ai_training=true and l.allow_storage=true
   and s.source_status='verified'
   and i.ai_generated_risk='none' and i.tampering_suspected=false
   and private.is_vet_reviewer()
   and final_reviewer.active=true and final_reviewer.role='admin';
grant select on public.vet_images_training_approved to authenticated;

-- Aggregate stats use a private definer function; the exposed view itself is invoker-safe.
create or replace function private.vet_image_repository_stats()
returns table(
  total_images bigint,total_cases bigint,public_reference_images bigint,
  training_approved_images bigint,storage_objects_linked bigint,
  pending_training_reviews bigint,pending_license_reviews bigint,pending_source_reviews bigint
)
language sql stable security definer
set search_path = public, storage
as $$
  select
    (select count(*) from public.vet_images),
    (select count(*) from public.vet_image_cases),
    (select count(*) from public.vet_images_public_reference),
    (select count(*) from public.vet_images_training_approved),
    (select count(*) from public.vet_images where storage_path is not null),
    (select count(*) from public.vet_training_eligibility where status='pending'),
    (select count(*) from public.vet_licenses where rights_status='pending'),
    (select count(*) from public.vet_sources where source_status='pending')
$$;

create or replace function public.get_vet_image_repository_stats()
returns table(
  total_images bigint,total_cases bigint,public_reference_images bigint,
  training_approved_images bigint,storage_objects_linked bigint,
  pending_training_reviews bigint,pending_license_reviews bigint,pending_source_reviews bigint
)
language sql stable security invoker
set search_path = public, private
as $$ select * from private.vet_image_repository_stats() $$;
grant execute on function public.get_vet_image_repository_stats() to anon, authenticated;

create or replace view public.vet_image_repository_stats with (security_invoker=true) as
select * from public.get_vet_image_repository_stats();
grant select on public.vet_image_repository_stats to anon, authenticated;

-- Keep the private storage bucket policy aligned with the invoker-safe public reference view.
drop policy if exists vet_originals_read on storage.objects;
create policy vet_originals_read on storage.objects for select to anon, authenticated
using (
  bucket_id='vet-originals' and (
    private.is_vet_reviewer() or exists(
      select 1 from public.vet_images_public_reference v where v.storage_path=name
    )
  )
);
drop policy if exists vet_originals_insert on storage.objects;
create policy vet_originals_insert on storage.objects for insert to authenticated
with check (bucket_id='vet-originals' and private.is_vet_reviewer());
drop policy if exists vet_originals_update on storage.objects;
create policy vet_originals_update on storage.objects for update to authenticated
using (bucket_id='vet-originals' and private.is_vet_reviewer())
with check (bucket_id='vet-originals' and private.is_vet_reviewer());
drop policy if exists vet_originals_delete on storage.objects;
create policy vet_originals_delete on storage.objects for delete to authenticated
using (bucket_id='vet-originals' and private.is_vet_reviewer());

-- Remove public helper and deny direct RPC execution of trigger-only functions.
revoke all on function public.vet_validate_image_scope() from public, anon, authenticated;
revoke all on function public.vet_training_gate_guard() from public, anon, authenticated;
drop function if exists public.is_vet_reviewer();
