-- ============================================================================
-- Cock-v1.1 Veterinary Pathology Image Database (Scalable to 1,000,000+ rows)
-- Scope: Poultry (broiler, layer, breeder, chick, turkey, other poultry)
--        Livestock (cattle, buffalo ONLY — no camels, sheep, or goats)
-- Separation: Metadata DB | Original Storage | Training-Approved |
--             Restricted / View-only | Expert Annotations | Eval Holdout
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------- Domain Enums ----------
do $$ begin
  create type vet_domain_enum as enum ('poultry', 'livestock');
exception when duplicate_object then null; end $$;

do $$ begin
  create type vet_image_type_enum as enum (
    'clinical_signs',          -- 1. الأعراض والعلامات السريرية
    'gross_pathology',         -- 2. التشريح المرضي Gross Pathology
    'normal_organ_ref',        -- 3. الأعضاء الطبيعية للمقارنة
    'affected_organ',          -- 4. الأعضاء المصابة
    'focal_diffuse_lesion',    -- 5. الآفات الموضعية والمنتشرة
    'histopathology',          -- 6. الهستوباثولوجي Histopathology
    'microscopy',              -- 7. صور الميكروسكوب
    'parasite_stages',         -- 8. الطفيليات ومراحلها
    'microbial_fungal',        -- 9. البكتيريا والفطريات والآفات المرتبطة بها
    'radiology_imaging',       -- 10. الأشعة والتصوير التشخيصي
    'lab_specimen',            -- 11. العينات المعملية ذات الصلة
    'mixed_case',              -- 12. الحالات المختلطة متعددة الأمراض/الآفات
    'normal_negative_control', -- 13. الحالات السلبية والسليمة
    'progression_post_tx'      -- 14. تطور المرض أو بعد العلاج
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type vet_confidence_enum as enum ('Verified', 'Supported', 'Unverified', 'Rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type vet_storage_tier_enum as enum (
    'original_storage',
    'training_approved',
    'restricted_view_only',
    'quarantine_unverified'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type vet_split_enum as enum ('train', 'val', 'test', 'unassigned');
exception when duplicate_object then null; end $$;

-- ---------- 1. species ----------
create table if not exists public.vet_species (
  id text primary key,
  domain vet_domain_enum not null,
  name_ar text not null,
  name_en text not null,
  subclass text, -- broiler | layer | breeder | chick | turkey | other_poultry | dairy | beef | water_buffalo
  is_allowed_scope boolean not null default true,
  constraint vet_species_scope_check check (
    id not in ('camel', 'sheep', 'goat', 'ovine', 'caprine', 'camelid')
  )
);

-- ---------- 2. breeds ----------
create table if not exists public.vet_breeds (
  id text primary key,
  species_id text not null references public.vet_species(id) on delete restrict,
  name_ar text not null,
  name_en text not null,
  notes text
);

-- ---------- 3. organs ----------
create table if not exists public.vet_organs (
  id text primary key,
  domain vet_domain_enum not null,
  system_ar text not null,
  name_ar text not null,
  name_en text not null
);

-- ---------- 4. pathogens ----------
create table if not exists public.vet_pathogens (
  id text primary key,
  kind text not null check (kind in ('virus','bacteria','fungus','parasite','toxin','metabolic','nutritional','unknown')),
  scientific_name text not null,
  common_name_ar text,
  zoonotic_risk boolean not null default false
);

-- ---------- 5. diseases ----------
create table if not exists public.vet_diseases (
  id text primary key,
  domain vet_domain_enum not null,
  atlas_slug text,
  name_ar text not null,
  name_en text not null,
  category text not null,
  primary_system_ar text not null,
  pathogen_id text references public.vet_pathogens(id) on delete set null,
  notifiable boolean not null default false,
  zoonotic boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- 6. lesions ----------
create table if not exists public.vet_lesions (
  id text primary key,
  domain vet_domain_enum not null,
  organ_id text references public.vet_organs(id) on delete set null,
  name_ar text not null,
  name_en text not null,
  distribution_type text check (distribution_type in ('focal','multifocal','diffuse','segmental','systemic','unknown')),
  description_ar text
);

-- ---------- 7. sources ----------
create table if not exists public.vet_sources (
  id text primary key,
  name text not null,
  organization text not null,
  category text not null check (category in (
    'veterinary_archive','university','research_center','government',
    'huggingface','zenodo','mendeley','wikimedia','scientific_journal','protected_reference'
  )),
  base_url text not null,
  api_endpoint text,
  access_mode text not null check (access_mode in ('official_api','open_download','manual_permission','view_only_reference')),
  terms_url text,
  rate_limit_rpm integer,
  requires_auth boolean not null default false,
  allows_automated_discovery boolean not null default false,
  notes text,
  last_verified_at timestamptz
);

-- ---------- 8. licenses ----------
create table if not exists public.vet_licenses (
  id text primary key,
  code text not null unique, -- e.g. PD, CC0, CC-BY-2.0, CC-BY-4.0, CC-BY-SA-4.0, CC-BY-NC-4.0, CC-BY-ND-4.0, ALL-RIGHTS-RESERVED
  name_ar text not null,
  version text,
  url text,
  allow_local_storage boolean not null default false,
  allow_redistribution boolean not null default false,
  allow_ai_training boolean not null default false, -- NEVER auto-true for NC/ND/restricted
  allow_commercial boolean not null default false,
  requires_attribution boolean not null default true,
  share_alike boolean not null default false,
  review_required boolean not null default true,
  notes text
);

-- ---------- 9. reviewers ----------
create table if not exists public.vet_reviewers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique, -- maps to auth.users(id) when Supabase Auth is active
  full_name text not null,
  role text not null check (role in ('veterinary_pathologist','domain_vet','data_curator','admin')),
  institution text,
  credentials text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- 10. image_cases (Case-level split prevents train/test leakage!) ----------
create table if not exists public.vet_image_cases (
  id text primary key,
  domain vet_domain_enum not null,
  species_id text not null references public.vet_species(id) on delete restrict,
  breed_id text references public.vet_breeds(id) on delete set null,
  source_id text references public.vet_sources(id) on delete set null,
  external_case_ref text,
  age_or_stage text,
  title_ar text not null,
  clinical_history text,
  is_mixed_case boolean not null default false,
  is_normal_control boolean not null default false,
  dataset_split vet_split_enum not null default 'unassigned',
  split_locked boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- 11. duplicate_groups (SHA-256 + Perceptual Hash clusters) ----------
create table if not exists public.vet_duplicate_groups (
  id uuid primary key default gen_random_uuid(),
  match_type text not null check (match_type in ('exact_sha256','perceptual_phash','same_case_multi_angle','near_duplicate_review')),
  representative_hash text not null,
  hamming_distance integer,
  preserve_all_angles boolean not null default true,
  status text not null default 'open' check (status in ('open','merged_keep_primary','confirmed_distinct_angles','resolved_rejected')),
  notes text,
  created_at timestamptz not null default now()
);

-- ---------- 12. images (Primary metadata table — partitioned/indexed for 1M+ rows) ----------
create table if not exists public.vet_images (
  id text primary key,
  case_id text not null references public.vet_image_cases(id) on delete restrict,
  domain vet_domain_enum not null,
  species_id text not null references public.vet_species(id) on delete restrict,
  breed_id text references public.vet_breeds(id) on delete set null,
  primary_organ_id text references public.vet_organs(id) on delete set null,
  source_id text not null references public.vet_sources(id) on delete restrict,
  license_id text not null references public.vet_licenses(id) on delete restrict,
  duplicate_group_id uuid references public.vet_duplicate_groups(id) on delete set null,

  original_filename text not null,
  storage_bucket text not null default 'vet-atlas-originals',
  storage_key text,               -- Object Storage key (NOT stored inside GitHub for 1M scale)
  thumbnail_key text,
  source_url text not null,
  creator text,
  published_or_captured_at text,
  discovered_at timestamptz not null default now(),
  source_verified_at timestamptz,

  image_type vet_image_type_enum not null,
  storage_tier vet_storage_tier_enum not null default 'quarantine_unverified',
  lesion_location text,
  lesion_description_ar text,
  title_ar text not null,
  title_en text,

  -- Scientific verification
  confidence_level vet_confidence_enum not null default 'Unverified',
  confirmation_method text,       -- e.g. PCR | histology | culture | gross_necropsy | authoritative_source | unknown
  reviewed_by_id uuid references public.vet_reviewers(id) on delete set null,
  reviewed_at timestamptz,
  ambiguity_notes text,

  -- Integrity & Quality
  sha256 text not null,
  perceptual_hash text,
  width_px integer,
  height_px integer,
  file_size_bytes bigint,
  mime_type text,
  quality_score numeric(4,2) check (quality_score >= 0 and quality_score <= 100),
  ai_generated_risk text not null default 'low' check (ai_generated_risk in ('none','low','medium','high','confirmed_ai')),
  is_tampered_suspect boolean not null default false,

  search_tsv tsvector generated always as (
    to_tsvector('simple',
      coalesce(title_ar,'') || ' ' ||
      coalesce(title_en,'') || ' ' ||
      coalesce(lesion_location,'') || ' ' ||
      coalesce(lesion_description_ar,'') || ' ' ||
      coalesce(creator,'') || ' ' ||
      coalesce(confirmation_method,'')
    )
  ) stored,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Junction: multiple lesions per image
create table if not exists public.vet_image_lesions (
  image_id text not null references public.vet_images(id) on delete cascade,
  lesion_id text not null references public.vet_lesions(id) on delete restrict,
  primary key (image_id, lesion_id)
);

-- ---------- 13. diagnoses (Supports multi-disease / mixed cases per image & case) ----------
create table if not exists public.vet_diagnoses (
  id uuid primary key default gen_random_uuid(),
  image_id text not null references public.vet_images(id) on delete cascade,
  case_id text not null references public.vet_image_cases(id) on delete cascade,
  disease_id text not null references public.vet_diseases(id) on delete restrict,
  pathogen_id text references public.vet_pathogens(id) on delete set null,
  is_primary boolean not null default true,
  is_differential boolean not null default false,
  confidence_level vet_confidence_enum not null default 'Unverified',
  confirmation_method text,
  reference_evidence text,
  reviewed_by_id uuid references public.vet_reviewers(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- 14. annotations (Versioned expert annotations: bbox, masks, text) ----------
create table if not exists public.vet_annotations (
  id uuid primary key default gen_random_uuid(),
  image_id text not null references public.vet_images(id) on delete cascade,
  reviewer_id uuid references public.vet_reviewers(id) on delete set null,
  supersedes_id uuid references public.vet_annotations(id) on delete set null,
  version_num integer not null default 1,
  annotation_kind text not null check (annotation_kind in (
    'classification','bounding_box','segmentation_mask','organ_label',
    'gross_description','microscopic_description','normal_vs_affected','differential'
  )),
  label text not null,
  disease_id text references public.vet_diseases(id) on delete set null,
  organ_id text references public.vet_organs(id) on delete set null,
  is_normal_region boolean not null default false,
  cannot_diagnose_alone boolean not null default false,
  bbox_json jsonb,          -- { x, y, width, height } normalized [0..1] or pixels
  segmentation_json jsonb,  -- { format: 'polygon'|'rle', points: ... }
  gross_changes text,
  microscopic_changes text,
  differential_notes text,
  created_at timestamptz not null default now()
);

-- ---------- 15. dataset_versions ----------
create table if not exists public.vet_dataset_versions (
  id text primary key,
  name text not null,
  description text,
  purpose text not null check (purpose in ('training','evaluation_holdout','atlas_release')),
  target_stage integer not null check (target_stage in (1000,10000,100000,500000,1000000)),
  export_format text, -- coco | yolo | classification_csv | segmentation | huggingface
  split_strategy text not null default 'case_level',
  train_ratio numeric(3,2) not null default 0.70,
  val_ratio numeric(3,2) not null default 0.15,
  test_ratio numeric(3,2) not null default 0.15,
  checksum_sha256 text,
  total_images integer not null default 0,
  created_by_id uuid references public.vet_reviewers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.vet_dataset_version_items (
  dataset_version_id text not null references public.vet_dataset_versions(id) on delete cascade,
  image_id text not null references public.vet_images(id) on delete restrict,
  case_id text not null references public.vet_image_cases(id) on delete restrict,
  split vet_split_enum not null,
  primary key (dataset_version_id, image_id)
);

-- ---------- 16. training_eligibility (Strict separation gate) ----------
create table if not exists public.vet_training_eligibility (
  image_id text primary key references public.vet_images(id) on delete cascade,
  eligible_for_storage boolean not null default false,
  eligible_for_display boolean not null default false,
  eligible_for_training boolean not null default false,
  eligible_for_redistribution boolean not null default false,
  reserved_eval_holdout boolean not null default false,
  block_reason text, -- e.g. 'unverified_diagnosis', 'license_nc_nd_review', 'ai_suspect', 'low_quality', 'duplicate_rejected'
  evaluated_at timestamptz not null default now(),
  evaluated_by_id uuid references public.vet_reviewers(id) on delete set null
);

-- ---------- 17. audit_logs (Immutable operational & review trail) ----------
create table if not exists public.vet_audit_logs (
  id bigserial primary key,
  actor_id uuid references public.vet_reviewers(id) on delete set null,
  actor_label text not null,
  action text not null, -- discover | import | verify | support | reject | annotate | dedupe | license_change | export
  entity_table text not null,
  entity_id text not null,
  previous_state jsonb,
  new_state jsonb,
  reason text,
  created_at timestamptz not null default now()
);

-- ---------- Scale Indexes (Designed for 1M+ Records) ----------
create index if not exists idx_vet_images_domain_type on public.vet_images(domain, image_type);
create index if not exists idx_vet_images_confidence on public.vet_images(confidence_level, storage_tier);
create index if not exists idx_vet_images_case on public.vet_images(case_id);
create index if not exists idx_vet_images_species on public.vet_images(species_id);
create index if not exists idx_vet_images_organ on public.vet_images(primary_organ_id);
create index if not exists idx_vet_images_source on public.vet_images(source_id);
create index if not exists idx_vet_images_license on public.vet_images(license_id);
create index if not exists idx_vet_images_sha256 on public.vet_images(sha256);
create index if not exists idx_vet_images_phash on public.vet_images(perceptual_hash) where perceptual_hash is not null;
create index if not exists idx_vet_images_tsv on public.vet_images using gin(search_tsv);
create index if not exists idx_vet_images_title_trgm on public.vet_images using gin(title_ar gin_trgm_ops);
create index if not exists idx_vet_diagnoses_disease on public.vet_diagnoses(disease_id, is_primary);
create index if not exists idx_vet_diagnoses_case on public.vet_diagnoses(case_id);
create index if not exists idx_vet_annotations_image on public.vet_annotations(image_id, annotation_kind);
create index if not exists idx_vet_cases_split on public.vet_image_cases(domain, dataset_split);
create index if not exists idx_vet_audit_entity on public.vet_audit_logs(entity_table, entity_id, created_at desc);

-- ---------- Strict Safe View for Public Atlas Display ----------
-- Excludes Unverified / Rejected / Restricted images from diagnostic reference display
create or replace view public.vet_images_public_reference as
select i.*, c.dataset_split, c.is_mixed_case, c.is_normal_control,
       l.code as license_code, l.requires_attribution, l.url as license_url,
       s.name as source_name, e.eligible_for_training
from public.vet_images i
join public.vet_image_cases c on c.id = i.case_id
join public.vet_licenses l on l.id = i.license_id
join public.vet_sources s on s.id = i.source_id
join public.vet_training_eligibility e on e.image_id = i.id
where i.confidence_level in ('Verified', 'Supported')
  and e.eligible_for_display = true
  and i.storage_tier <> 'quarantine_unverified';

-- ---------- Training-Approved View (Leakage-free Case-Level Split) ----------
create or replace view public.vet_images_training_approved as
select i.*, c.dataset_split, l.code as license_code
from public.vet_images i
join public.vet_image_cases c on c.id = i.case_id
join public.vet_licenses l on l.id = i.license_id
join public.vet_training_eligibility e on e.image_id = i.id
where i.confidence_level in ('Verified', 'Supported')
  and e.eligible_for_training = true
  and e.reserved_eval_holdout = false
  and l.allow_ai_training = true
  and i.ai_generated_risk in ('none', 'low')
  and i.is_tampered_suspect = false
  and c.dataset_split in ('train', 'val');

-- ---------- Row Level Security ----------
alter table public.vet_images enable row level security;
alter table public.vet_annotations enable row level security;
alter table public.vet_training_eligibility enable row level security;
alter table public.vet_audit_logs enable row level security;

drop policy if exists vet_images_public_read on public.vet_images;
create policy vet_images_public_read on public.vet_images
  for select using (
    confidence_level in ('Verified', 'Supported')
    and storage_tier <> 'quarantine_unverified'
  );
-- NOTE: Curator/Reviewer/Admin INSERT/UPDATE policies should check JWT role/vet_reviewers membership.
