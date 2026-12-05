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