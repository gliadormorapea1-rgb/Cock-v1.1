# Smart Suite cloud setup

1. Create a Supabase project.
2. In SQL Editor, run `migrations/0001_smart_workspaces.sql`, then `migrations/20261224004104_add_atomic_smart_workspace_save.sql`.
3. In Authentication settings, enable Email auth and configure email confirmation / SMTP before inviting real users.
4. Copy the project URL and public anon/publishable key into deployment environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Redeploy the frontend. Do not use the `service_role` key in a browser or any `VITE_*` variable.
6. Create a user account from the Smart Suite cloud panel. If email confirmation is enabled, confirm the message before signing in.

## Security model

- Each account can read and write only the row whose `user_id` equals `auth.uid()`.
- Anonymous users have no table privileges.
- Cloud sync is explicit: download an existing cloud workspace before uploading local changes. Uploads use an authenticated, security-invoker RPC with an atomic revision check; stale copies are rejected instead of silently overwriting a newer cloud revision.
- The browser keeps its local copy; sign-out does not delete local records.
- This is per-account backup, not collaborative multi-user flock sharing. Team roles/audit trails require a separate schema and explicit authorization design.

## Vision model deployment

The browser must not hold a model-provider secret. Host an inference API separately and configure its HTTPS URL in the image connector. Keep provider credentials server-side, enforce upload size/type limits, authenticate requests, rate-limit users, and return the documented `{ model, findings }` response. The frontend connector is optional and does not upload images until the user presses Analyze.

## Deploy the secured image inference proxy

1. Implement a provider adapter that accepts multipart fields `images`, `task`, and `constraints`, then returns JSON with a `findings` array. Each finding should include a short `label`, optional `organ`, `kind` (gross or histopathology), `confidence` from 0 to 1, and a cautious `note`.
2. Configure the provider URL and secret on Supabase, never in frontend build variables:
   ```sh
   supabase secrets set VISION_API_URL="https://your-private-vision-service.example/analyze"
   supabase secrets set VISION_API_KEY="your-provider-secret"
   supabase secrets set APP_ORIGIN="https://your-domain.example"
   supabase functions deploy poultry-image-triage
   ```
3. The Edge Function requires a valid Supabase user JWT, allows at most four JPEG/PNG/WebP images, caps each at 8 MiB, and limits the returned findings.
4. The provider must be configured to inspect gross poultry lesions only. Histopathology may be labeled separately but must never be represented as a gross lesion. Image suggestions are not disease diagnoses.

The repository does not include provider credentials or a hosted model. The Edge Function is deployable infrastructure; image inference becomes live only after you configure and deploy a compatible provider endpoint and secrets.
