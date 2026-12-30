
-- Cock-v1.1 veterinary image repository: metadata, provenance, review and training gate.
-- Safe additive migration. No existing application tables or data are modified.
create extension if not exists pg_trgm with schema extensions;

create table if not exists public.vet_species (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_ar text not null,
  name_en text,
  domain text not null check (domain in ('poultry','livestock')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint vet_species_scope check (
    (domain = 'poultry' and code in ('chicken','turkey','duck','quail','other_poultry')) or
    (domain = 'livestock' and code in ('cattle','buffalo'))
  )
);

create table if not exists public.vet_breeds (
  id uuid primary key default gen_random_uuid(),
  species_id uuid not null references public.vet_species(id) on delete restrict,
  name_ar text not null,
  name_en text,
  source_note text,
  created_at timestamptz not null default now(),
  unique(species_id, name_ar)
);

create table if not exists public.vet_diseases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text,
  domain text not null check (domain in ('poultry','livestock')),
  pathogen_id uuid,
  description text,
  source_refs jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.vet_organs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text,
  system_ar text,
  domain_scope text not null default 'both' check (domain_scope in ('poultry','livestock','both'))
);

create table if not exists public.vet_lesions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text,
  lesion_category text,
  description text
);

create table if not exists public.vet_pathogens (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pathogen_type text not null check (pathogen_type in ('virus','bacterium','fungus','parasite','toxin','other')),
  taxonomy_ref text,
  unique(name, pathogen_type)
);

alter table public.vet_diseases
  drop constraint if exists vet_diseases_pathogen_id_fkey;
alter table public.vet_diseases
  add constraint vet_diseases_pathogen_id_fkey
  foreign key (pathogen_id) references public.vet_pathogens(id) on delete set null;

create table if not exists public.vet_sources (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique,
  name text not null,
  organization text,
  source_url text not null,
  source_type text,
  source_status text not null default 'pending' check (source_status in ('pending','verified','restricted','rejected')),
  terms_url text,
  verified_by uuid,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.vet_licenses (
  id uuid primary key default gen_random_uuid(),
  license_key text not null unique,
  license_name text not null,
  license_url text,
  license_version text,
  rights_status text not null default 'pending' check (rights_status in ('pending','verified','permission_required','restricted','rejected')),
  allow_storage boolean not null default false,
  allow_public_display boolean not null default false,
  allow_redistribution boolean not null default false,
  allow_ai_training boolean not null default false,
  attribution_required boolean not null default true,
  attribution_text text,
  evidence_url text,
  permission_evidence text,
  verified_by uuid,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  constraint vet_license_training_requires_verified_rights check (
    not allow_ai_training or (rights_status = 'verified' and allow_storage = true)
  )
);

create table if not exists public.vet_reviewers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null check (role in ('admin','veterinary_expert','rights_reviewer','reviewer')),
  credentials text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.vet_image_cases (
  id uuid primary key default gen_random_uuid(),
  case_key text not null unique,
  domain text not null check (domain in ('poultry','livestock')),
  species_id uuid not null references public.vet_species(id) on delete restrict,
  breed_id uuid references public.vet_breeds(id) on delete set null,
  age_stage text,
  case_description text,
  dataset_split text not null default 'unassigned' check (dataset_split in ('train','val','test','unassigned')),
  case_status text not null default 'pending' check (case_status in ('pending','reviewed','confirmed','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vet_images (
  id uuid primary key default gen_random_uuid(),
  image_key text not null unique,
  case_id uuid not null references public.vet_image_cases(id) on delete restrict,
  domain text not null check (domain in ('poultry','livestock')),
  species_id uuid not null references public.vet_species(id) on delete restrict,
  breed_id uuid references public.vet_breeds(id) on delete set null,
  source_id uuid not null references public.vet_sources(id) on delete restrict,
  license_id uuid not null references public.vet_licenses(id) on delete restrict,
  source_url text not null,
  creator text,
  original_filename text,
  storage_path text,
  external_image_url text,
  mime_type text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes > 0),
  width_px integer check (width_px is null or width_px > 0),
  height_px integer check (height_px is null or height_px > 0),
  sha256 text,
  dhash text,
  image_type text not null check (image_type in (
    'clinical_signs','gross_pathology','normal_organ_ref','affected_organ',
    'focal_diffuse_lesion','histopathology','microscopy','parasite_stages',
    'microbial_fungal','radiology_imaging','lab_specimen','mixed_case',
    'normal_negative_control','progression_post_tx'
  )),
  organ_id uuid references public.vet_organs(id) on delete set null,
  lesion_description text,
  lesion_tags text[] not null default '{}',
  confidence_level text not null default 'Unverified' check (confidence_level in ('Verified','Supported','Unverified','Rejected')),
  diagnosis_summary text,
  confirmation_method text,
  reviewed_by uuid references public.vet_reviewers(id) on delete set null,
  reviewed_at timestamptz,
  ai_generated_risk text not null default 'unknown' check (ai_generated_risk in ('none','low','medium','high','confirmed_ai','unknown')),
  tampering_suspected boolean not null default false,
  quality_score integer check (quality_score is null or quality_score between 0 and 100),
  ambiguity_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vet_images_hash_format check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  constraint vet_images_dhash_format check (dhash is null or dhash ~ '^[0-9a-fA-F]{16}$')
);

create unique index if not exists vet_images_sha256_unique on public.vet_images(sha256) where sha256 is not null;
create index if not exists vet_images_case_idx on public.vet_images(case_id);
create index if not exists vet_images_domain_species_idx on public.vet_images(domain,species_id);
create index if not exists vet_images_confidence_idx on public.vet_images(confidence_level);
create index if not exists vet_images_type_idx on public.vet_images(image_type);
create index if not exists vet_images_lesion_tags_gin on public.vet_images using gin(lesion_tags);
create index if not exists vet_images_dhash_idx on public.vet_images(dhash);
create index if not exists vet_images_search_trgm on public.vet_images using gin((coalesce(diagnosis_summary,'') || ' ' || coalesce(lesion_description,'') || ' ' || coalesce(original_filename,'')) extensions.gin_trgm_ops);

create table if not exists public.vet_diagnoses (
  id uuid primary key default gen_random_uuid(),
  image_id uuid not null references public.vet_images(id) on delete cascade,
  disease_id uuid not null references public.vet_diseases(id) on delete restrict,
  diagnosis_status text not null default 'pending' check (diagnosis_status in ('pending','confirmed','rejected','differential')),
  confirmation_method text,
  evidence_description text,
  evidence_url text,
  reviewer_id uuid references public.vet_reviewers(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(image_id,disease_id)
);

create table if not exists public.vet_annotations (
  id uuid primary key default gen_random_uuid(),
  image_id uuid not null references public.vet_images(id) on delete cascade,
  reviewer_id uuid references public.vet_reviewers(id) on delete set null,
  annotation_type text not null check (annotation_type in ('classification','organ_label','gross_description','microscopic_description','bounding_box','segmentation_mask','normal_vs_affected','differential')),
  label text not null,
  annotation_data jsonb not null default '{}'::jsonb,
  cannot_diagnose_alone boolean not null default true,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.vet_duplicate_groups (
  id uuid primary key default gen_random_uuid(),
  group_key text not null unique,
  match_type text not null check (match_type in ('exact_sha256','perceptual_dhash','same_case_multi_angle','near_duplicate_review')),
  representative_hash text,
  hamming_distance integer check (hamming_distance is null or hamming_distance between 0 and 64),
  image_ids uuid[] not null default '{}',
  preserve_all_angles boolean not null default true,
  review_status text not null default 'pending' check (review_status in ('pending','confirmed_duplicate','distinct_angles','rejected_match')),
  created_at timestamptz not null default now()
);
create index if not exists vet_duplicate_groups_image_ids_gin on public.vet_duplicate_groups using gin(image_ids);

create table if not exists public.vet_dataset_versions (
  id uuid primary key default gen_random_uuid(),
  version_key text not null unique,
  description text,
  manifest jsonb not null default '{}'::jsonb,
  image_count bigint not null default 0 check (image_count >= 0),
  case_count bigint not null default 0 check (case_count >= 0),
  status text not null default 'draft' check (status in ('draft','validated','released','revoked')),
  created_by uuid references public.vet_reviewers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.vet_training_eligibility (
  id uuid primary key default gen_random_uuid(),
  image_id uuid not null unique references public.vet_images(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','revoked')),
  diagnosis_verified boolean not null default false,
  license_verified boolean not null default false,
  approved_by uuid references public.vet_reviewers(id) on delete set null,
  approved_at timestamptz,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vet_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.vet_reviewers(id) on delete set null,
  action text not null,
  entity_table text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists vet_audit_logs_entity_idx on public.vet_audit_logs(entity_table,entity_id,created_at desc);

-- Validate species/domain and keep the dataset split at case level.
create or replace function public.vet_validate_image_scope()
returns trigger language plpgsql security definer set search_path = public as $$
declare s_domain text; c_domain text; c_species uuid;
begin
  select domain into s_domain from public.vet_species where id = new.species_id and active = true;
  select domain, species_id into c_domain, c_species from public.vet_image_cases where id = new.case_id;
  if s_domain is null or s_domain <> new.domain or c_domain is null or c_domain <> new.domain or c_species <> new.species_id then
    raise exception 'Image species/domain must match its case and allowed species registry';
  end if;
  if new.breed_id is not null and not exists(select 1 from public.vet_breeds b where b.id=new.breed_id and b.species_id=new.species_id) then
    raise exception 'Breed must belong to selected species';
  end if;
  return new;
end $$;
drop trigger if exists vet_images_scope_guard on public.vet_images;
create trigger vet_images_scope_guard before insert or update of domain,species_id,breed_id,case_id on public.vet_images
for each row execute function public.vet_validate_image_scope();

create or replace function public.vet_training_gate_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_confidence text; v_ai_risk text; v_tampered boolean;
  v_license_verified boolean; v_license_training boolean; v_license_storage boolean;
  v_source_verified boolean; v_confirmed boolean; v_reviewer_active boolean;
begin
  if new.status <> 'approved' then
    new.diagnosis_verified := false;
    new.license_verified := false;
    new.approved_at := null;
    return new;
  end if;

  select i.confidence_level, i.ai_generated_risk, i.tampering_suspected,
         l.rights_status = 'verified', l.allow_ai_training, l.allow_storage,
         s.source_status = 'verified'
    into v_confidence, v_ai_risk, v_tampered, v_license_verified, v_license_training, v_license_storage, v_source_verified
    from public.vet_images i
    join public.vet_licenses l on l.id=i.license_id
    join public.vet_sources s on s.id=i.source_id
   where i.id=new.image_id;

  select exists(select 1 from public.vet_diagnoses d where d.image_id=new.image_id and d.diagnosis_status='confirmed') into v_confirmed;
  select exists(select 1 from public.vet_reviewers r where r.id=new.approved_by and r.active=true and r.role in ('admin','veterinary_expert','rights_reviewer')) into v_reviewer_active;

  if v_confidence is distinct from 'Verified'
     or not coalesce(v_confirmed,false)
     or not coalesce(v_license_verified,false)
     or not coalesce(v_license_training,false)
     or not coalesce(v_license_storage,false)
     or not coalesce(v_source_verified,false)
     or v_ai_risk not in ('none','low')
     or coalesce(v_tampered,true)
     or not coalesce(v_reviewer_active,false) then
    raise exception 'Training approval denied: requires Verified image, confirmed diagnosis, verified training/storage license, verified source, low AI/tampering risk, and authorized reviewer';
  end if;

  new.diagnosis_verified := true;
  new.license_verified := true;
  new.approved_at := coalesce(new.approved_at,now());
  return new;
end $$;
drop trigger if exists vet_training_gate_before_write on public.vet_training_eligibility;
create trigger vet_training_gate_before_write before insert or update on public.vet_training_eligibility
for each row execute function public.vet_training_gate_guard();

-- Only authenticated, active reviewers may access underlying records.
create or replace function public.is_vet_reviewer()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.vet_reviewers r where r.auth_user_id=auth.uid() and r.active=true)
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'vet_species','vet_breeds','vet_diseases','vet_organs','vet_lesions','vet_pathogens',
    'vet_sources','vet_licenses','vet_reviewers','vet_image_cases','vet_images',
    'vet_diagnoses','vet_annotations','vet_duplicate_groups','vet_dataset_versions',
    'vet_training_eligibility','vet_audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('drop policy if exists %I on public.%I',t||'_reviewer_all',t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_vet_reviewer()) with check (public.is_vet_reviewer())',t||'_reviewer_all',t);
  end loop;
end $$;

-- Public views expose only safe, explicitly displayable records.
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
 where i.confidence_level='Verified'
   and l.rights_status='verified' and l.allow_ai_training=true and l.allow_storage=true
   and s.source_status='verified'
   and i.ai_generated_risk in ('none','low') and i.tampering_suspected=false;

grant select on public.vet_images_public_reference to anon, authenticated;
grant select on public.vet_images_training_approved to authenticated;

-- Private original-image bucket. Read access is limited to public-reference assets or reviewers.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('vet-originals','vet-originals',false,26214400,array['image/jpeg','image/png','image/webp','image/tiff'])
on conflict (id) do nothing;

drop policy if exists vet_originals_read on storage.objects;
create policy vet_originals_read on storage.objects for select to anon, authenticated
using (
  bucket_id='vet-originals' and (
    public.is_vet_reviewer() or exists(
      select 1 from public.vet_images_public_reference v where v.storage_path=name
    )
  )
);
drop policy if exists vet_originals_insert on storage.objects;
create policy vet_originals_insert on storage.objects for insert to authenticated
with check (bucket_id='vet-originals' and public.is_vet_reviewer());
drop policy if exists vet_originals_update on storage.objects;
create policy vet_originals_update on storage.objects for update to authenticated
using (bucket_id='vet-originals' and public.is_vet_reviewer())
with check (bucket_id='vet-originals' and public.is_vet_reviewer());
drop policy if exists vet_originals_delete on storage.objects;
create policy vet_originals_delete on storage.objects for delete to authenticated
using (bucket_id='vet-originals' and public.is_vet_reviewer());

grant usage on schema public to anon, authenticated;
grant select on public.vet_images_public_reference to anon, authenticated;
