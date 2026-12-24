# Smart Suite cloud setup

1. Create a Supabase project.
2. In SQL Editor, run `migrations/0001_smart_workspaces.sql`.
3. In Authentication settings, enable Email auth and configure email confirmation / SMTP before inviting real users.
4. Copy the project URL and public anon/publishable key into deployment environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Redeploy the frontend. Do not use the `service_role` key in a browser or any `VITE_*` variable.
6. Create a user account from the Smart Suite cloud panel. If email confirmation is enabled, confirm the message before signing in.

## Security model

- Each account can read and write only the row whose `user_id` equals `auth.uid()`.
- Anonymous users have no table privileges.
- Cloud sync is explicit: upload local workspace or download cloud backup. It does not silently overwrite either copy.
- The browser keeps its local copy; sign-out does not delete local records.
- This is per-account backup, not collaborative multi-user flock sharing. Team roles/audit trails require a separate schema and explicit authorization design.

## Vision model deployment

The browser must not hold a model-provider secret. Host an inference API separately and configure its HTTPS URL in the image connector. Keep provider credentials server-side, enforce upload size/type limits, authenticate requests, rate-limit users, and return the documented `{ model, findings }` response. The frontend connector is optional and does not upload images until the user presses Analyze.
