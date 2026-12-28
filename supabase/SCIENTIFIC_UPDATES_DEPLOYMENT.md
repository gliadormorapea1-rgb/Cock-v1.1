# Scientific Data Update Center – deployment notes

The migration `202612280001_create_scientific_update_center.sql` creates the six-category source registry, scan history, staged changes, and approved value-version history.

## Deploy sequence

1. Apply the migration to the Cock Supabase project.
2. Deploy the Edge Function:
   `supabase functions deploy scan-scientific-sources`
3. Set a long random secret in Supabase Edge Function secrets:
   `supabase secrets set SCIENTIFIC_SCAN_TOKEN=<long-random-value>`
4. Add the same value as the GitHub Actions repository secret named `SCIENTIFIC_SCAN_TOKEN`.
5. Enable the GitHub Actions workflow **Monitor scientific data sources**.

The workflow checks the registry daily. Each source has its own `cadence_hours`, so a daily workflow does not fetch every source daily. The first successful check establishes a baseline fingerprint. Later content changes create a pending review record.

## Safety and data quality

- This first monitor detects source-page changes; it does not claim to extract scientific values from PDFs or web pages.
- A detected change never modifies feed matrices, strain requirements, market prices, medicines, vaccines, or disease guidance.
- Human review and source-specific extraction adapters are required before values are approved.
- Market prices remain indicative and separate from scientific nutrient composition.
- Manufacturer products require product-specific TDS/COA and inclusion instructions.
- Lab analysis for the actual delivered ingredient lot should take precedence over generic reference tables.
- Never convert total amino acids into SID, or total phosphorus into available phosphorus, without a valid source-specific method.
