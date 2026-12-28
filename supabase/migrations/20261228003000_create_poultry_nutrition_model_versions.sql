create table if not exists public.poultry_nutrition_model_versions (
  model_key text primary key,
  version text not null,
  model_family text not null,
  species text not null default 'poultry',
  source_title text not null,
  source_url text,
  source_date text,
  formula_manifest jsonb not null default '{}'::jsonb,
  applicability jsonb not null default '{}'::jsonb,
  limitations text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.poultry_nutrition_model_versions enable row level security;
revoke all on public.poultry_nutrition_model_versions from anon, authenticated;
grant select on public.poultry_nutrition_model_versions to anon, authenticated;
grant all on public.poultry_nutrition_model_versions to service_role;
drop policy if exists "Public can read poultry nutrition model versions" on public.poultry_nutrition_model_versions;
create policy "Public can read poultry nutrition model versions"
  on public.poultry_nutrition_model_versions for select to anon, authenticated using (active = true);

insert into public.poultry_nutrition_model_versions
(model_key,version,model_family,source_title,source_url,source_date,formula_manifest,applicability,limitations)
values
('educational-lecture-energy-protein','1.0','educational',
 'حساب احتياجات الطيور من الطاقة والبروتين – د. إبراهيم عبد التواب، ص 1–7',null,null,
 '{"kleiber_bmr":"70 * W_kg^0.75 kcal/day","scott_net_energy":"83 * W_kg^0.75 kcal/day","scott_me":"NE / 0.82","scott_floor_me":"83 * W_kg^0.75 * 1.5 * (100/82)","scott_cage_me":"83 * W_kg^0.75 * 1.37 * (100/82)","growth_energy":"((G * P * 4) + (G * F * 9)) / 0.60","maintenance_cp":"3.216 * W_kg^0.75 g/day","growth_cp":"G * P / K","protein_balance":"CP_intake = feed_g * CP_fraction; retained_growth = G * growth_protein_fraction; N_intake = CP_intake / 6.25"}'::jsonb,
 '{"use":"teaching estimates only","body_weight_unit":"kg for metabolic equations; g/day for gain and deposition","growth_scope_required":true,"feather_data_required_when_non_feather_growth":true,"day_old_chick":"Kleiber and Scott not applied automatically; chick equation disabled until primary source and validity are verified"}'::jsonb,
 'These historical lecture equations are not Ross/Cobb commercial requirements. Activity multipliers and body-composition fractions are editable teaching assumptions. Never mix ME with AMEn; never infer fecal protein or excreted nitrogen from intake minus growth deposition.'),
('aviagen-ross-broiler-nutrition','2022','commercial-strain-specification',
 'Aviagen Ross Broiler Nutrition Specifications 2022',
 'https://en.aviagen.com/assets/Tech_Center/Ross_Broiler/Ross-BroilerNutritionSpecifications2022-EN.pdf','2022',
 '{"basis":"AMEn and SID amino-acid phase concentrations; CP is guidance, not a stand-alone amino-acid balance target","phases":["Starter","Grower","Finisher"]}'::jsonb,
 '{"breed":"Ross 308","edition":"2022","market_weight_classes":["<=2.0 kg","2.0-3.5 kg",">3.5 kg"]}'::jsonb,
 'Use the age- and target-market-weight-specific official phase table. Do not substitute teaching BMR/ME estimates for AMEn or mix editions.')
on conflict (model_key) do update set
 version=excluded.version, model_family=excluded.model_family, source_title=excluded.source_title,
 source_url=excluded.source_url, source_date=excluded.source_date, formula_manifest=excluded.formula_manifest,
 applicability=excluded.applicability, limitations=excluded.limitations, active=true, updated_at=now();
