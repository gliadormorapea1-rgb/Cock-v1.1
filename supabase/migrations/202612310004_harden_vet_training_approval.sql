-- Tighten the training gate: diagnosis and rights reviews must be performed by the corresponding reviewer roles.
create or replace function public.vet_training_gate_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_confidence text;
  v_ai_risk text;
  v_tampered boolean;
  v_license_ok boolean;
  v_source_ok boolean;
  v_diagnosis_ok boolean;
  v_final_approver_ok boolean;
begin
  if new.status <> 'approved' then
    new.diagnosis_verified := false;
    new.license_verified := false;
    new.approved_at := null;
    return new;
  end if;

  select i.confidence_level, i.ai_generated_risk, i.tampering_suspected
    into v_confidence, v_ai_risk, v_tampered
    from public.vet_images i where i.id=new.image_id;

  select exists(
    select 1 from public.vet_images i
    join public.vet_licenses l on l.id=i.license_id
    join public.vet_reviewers r on r.id=l.verified_by and r.active=true
    where i.id=new.image_id
      and l.rights_status='verified'
      and l.allow_ai_training=true
      and l.allow_storage=true
      and r.role in ('admin','rights_reviewer')
  ) into v_license_ok;

  select exists(
    select 1 from public.vet_images i
    join public.vet_sources s on s.id=i.source_id
    join public.vet_reviewers r on r.id=s.verified_by and r.active=true
    where i.id=new.image_id
      and s.source_status='verified'
      and r.role in ('admin','rights_reviewer')
  ) into v_source_ok;

  select exists(
    select 1 from public.vet_diagnoses d
    join public.vet_reviewers r on r.id=d.reviewer_id and r.active=true
    where d.image_id=new.image_id
      and d.diagnosis_status='confirmed'
      and r.role in ('admin','veterinary_expert')
  ) into v_diagnosis_ok;

  select exists(
    select 1 from public.vet_reviewers r
    where r.id=new.approved_by and r.active=true and r.role='admin'
  ) into v_final_approver_ok;

  if v_confidence is distinct from 'Verified'
     or not coalesce(v_diagnosis_ok,false)
     or not coalesce(v_license_ok,false)
     or not coalesce(v_source_ok,false)
     or v_ai_risk is distinct from 'none'
     or coalesce(v_tampered,true)
     or not coalesce(v_final_approver_ok,false) then
    raise exception 'Training approval denied: requires veterinary-confirmed diagnosis, rights-reviewer verified training license and source, Verified image, no AI/tampering risk, and final admin approval';
  end if;

  new.diagnosis_verified := true;
  new.license_verified := true;
  new.approved_at := coalesce(new.approved_at,now());
  return new;
end $$;

create or replace view public.vet_images_training_approved as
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
   and public.is_vet_reviewer()
   and final_reviewer.active=true and final_reviewer.role='admin';
grant select on public.vet_images_training_approved to authenticated;
