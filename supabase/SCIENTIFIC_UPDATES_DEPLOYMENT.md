# Scientific Data Update Center – deployment notes

The migrations create the six-category source registry, scan history, staged changes, approved value-version history, and a private scan guard. The source monitor is scheduled by Supabase Cron; no GitHub Actions secret is required.

## Deploy sequence

1. Apply all migrations in timestamp order.
2. Deploy the Edge Function:
   `supabase functions deploy scan-scientific-sources`
3. Confirm the function is active and the `monitor-scientific-data-sources` pg_cron job exists.

The database migration creates a cryptographically random scan token in the private schema and schedules the Edge Function daily. Each source has its own `cadence_hours`, so a daily scheduler does not fetch every source daily. The first successful check establishes a baseline fingerprint. Later content changes create a pending review record.

## Safety and data quality

- This first monitor detects source-page changes; it does not claim to extract scientific values from PDFs or web pages.
- A detected change never modifies feed matrices, strain requirements, market prices, medicines, vaccines, or disease guidance.
- Human review and source-specific extraction adapters are required before values are approved.
- Market prices remain indicative and separate from scientific nutrient composition.
- Manufacturer products require product-specific TDS/COA and inclusion instructions.
- Lab analysis for the actual delivered ingredient lot should take precedence over generic reference tables.
- Never convert total amino acids into SID, or total phosphorus into available phosphorus, without a valid source-specific method.
