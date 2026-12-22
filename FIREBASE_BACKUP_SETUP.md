# OASIS Firebase secondary backup setup

Supabase remains the primary database. Firebase is an optional second copy of the OASIS JSON record collections.

## One-time Firebase setup
1. Create a Firebase project in the Google Firebase console.
2. Add a Web app to the project and copy its apiKey, authDomain, projectId and appId into OASIS → Master Control → Firebase backup.
3. In Authentication → Sign-in method, enable Email/Password.
4. Create only the three approved administrator accounts in Authentication → Users. Disable end-user sign-up; do not expose a registration screen.
5. Create a Cloud Firestore database.
6. In Firestore → Rules, paste the contents of `firestore.rules`. Replace the three example emails with the exact three administrator emails you created. Publish the rules. Until those emails are replaced, real accounts will not be authorized.
7. In OASIS, save the four Firebase web app settings, sign in with one approved Firebase administrator, and tap **Back up OASIS data now** for the first copy.

## How it works
- Supabase remains unchanged and continues as the primary cloud store.
- Firebase holds a second copy of the listed OASIS record collections, including OASIS Mess and opening cash entries.
- After Firebase sign-in, later saves are mirrored to Firebase automatically.
- Use **Restore from Firebase** only when you deliberately want to replace this device's matching collections with the Firebase copy. Make a backup first.
- Firebase backup in this version covers JSON record collections only. It does not copy photo blobs or invoice attachments.
- Firestore documents have a size limit. Very large collections may fail and show an error; split large collections before relying on this backup.

## Security
- Firebase web app config is client-side configuration, not an admin secret. Security depends on Firebase Authentication and the published Firestore rules.
- Replace the example email allowlist before use. Do not use permissive rules such as `allow read, write: if true`.
- Never put Firebase service-account private keys or Supabase service-role keys in the app or GitHub.
- Test with dummy records and verify backup/restore on a second device before entering confidential company information.
