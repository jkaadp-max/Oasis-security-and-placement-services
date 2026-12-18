# OASIS AI — secure three-admin setup

This repository currently contains a localStorage prototype. The SQL in `supabase/schema.sql` creates the secure shared-data foundation; it does **not** by itself connect the current app UI to the cloud. Do not enter real client, candidate, employee, or financial data until the app's cloud integration has been completed and tested.

## Create the private backend
1. Create a new Supabase project in an account controlled by the company.
2. In Authentication → Providers, enable Email sign-in. Turn **off public sign-ups**.
3. In SQL Editor, run the complete contents of `supabase/schema.sql`.
4. In Authentication → Users, invite only the three approved administrator email addresses. Each invited user receives the same administrator role. Do not share passwords; each person should set their own password from their invitation.
5. Keep the Supabase service-role key private. Never put it in this repository, the APK, or a browser app. The app may use only the project URL and public anon/publishable key after client-side integration, with the included row-level security policies enabled.

## Current implementation status
- Database schema: shared records, team chat, administrator profiles and audit log.
- Authorization: authenticated users with an administrator profile can manage shared records and chat; audit log is read-only to admins.
- Not yet connected: current `app.js` still reads and writes browser localStorage. Login, cloud CRUD/synchronization, invitation UI and migration of existing local records still need app integration and testing.
- The schema treats invited accounts as administrators. Invite exactly the three approved people and keep public sign-ups disabled.

## Before production
Test sign-in, invite/revoke, row-level security, simultaneous edits, backup/restore, audit retention and deletion behavior. Use test records only until these checks pass.

## Enable cloud backup in the app

1. Run `supabase/migrations/20261212_add_cloud_app_state.sql` in the same Supabase project's SQL Editor. This creates the shared app-state table with admin-only row-level security.
2. Run `supabase/migrations/20261218_add_office_file_storage.sql` in the same SQL Editor. This creates a private Storage bucket for office scan and worker photos, accessible only to authenticated OASIS admins.
3. In Supabase Project Settings → API, copy the Project URL and the **public anon/publishable key**. Never use or share the service-role/secret key.
4. In OASIS → Master Control → Cloud Backup & Restore, enter the Project URL and public key, save them, then sign in with an invited administrator account.
5. On the first sign-in, if the cloud table is empty, OASIS seeds it from the local device. If cloud records already exist, they are restored to this device. Later saves are queued for cloud backup.
6. Sign in on each of the other two administrator devices using their own invited accounts. Test with dummy records first.

### Current limits and coverage

- Cloud JSON sync covers Day Book, client/payment records, office documents and scan text metadata, posts, worker records, vendor groups, vendor verification/signature records, vendor ledger, vendor bills, cash/bank transactions, opening cash/bank balances, administrator display names, team-chat messages and assistant voice preferences.
- Original scanned-document photos and newly saved worker photos are copied from the app's IndexedDB store to the private Supabase Storage bucket. Run the storage migration above before relying on photo backup.
- Existing worker photos that were only selected by filename in an older app version were never saved as image files and cannot be recovered automatically.
- Invoice attachment upload is not currently a separate feature in the app. Other file types stored outside the app's JSON collections or scan-photo store are not covered.
- Team-chat messages are included in the JSON backup, but this is not a realtime chat service. Updates appear on another device after it signs in/restores or refreshes its cloud state.
- Cloud values currently take precedence for a collection when that collection already exists in the cloud. Avoid simultaneous offline edits to the same collection. Use test records first and keep a separate export until restore and multi-device tests pass.
- This is an initial integration. Test sign-in, row-level security, photo upload/restore, and multi-device edits before entering real company records. The app must be rebuilt and installed after code changes.
- The Supabase project URL and public anon/publishable key are client configuration. Never put a service-role/secret key in the APK or repository.
