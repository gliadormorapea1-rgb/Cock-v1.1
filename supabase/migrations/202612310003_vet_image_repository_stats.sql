-- Public aggregate status only; no image metadata or private reviewer information is exposed.
create or replace view public.vet_image_repository_stats as
select
  (select count(*)::bigint from public.vet_images) as total_images,
  (select count(*)::bigint from public.vet_image_cases) as total_cases,
  (select count(*)::bigint from public.vet_images_public_reference) as public_reference_images,
  (select count(*)::bigint from public.vet_images_training_approved) as training_approved_images,
  (select count(*)::bigint from public.vet_images where storage_path is not null) as storage_objects_linked,
  (select count(*)::bigint from public.vet_training_eligibility where status='pending') as pending_training_reviews,
  (select count(*)::bigint from public.vet_licenses where rights_status='pending') as pending_license_reviews,
  (select count(*)::bigint from public.vet_sources where source_status='pending') as pending_source_reviews;
grant select on public.vet_image_repository_stats to anon, authenticated;
