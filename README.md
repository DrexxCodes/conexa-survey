# Conexa questionnaire

Files: `index.html` (public form), `admin.html` (private dashboard), `js/` (logic), `firestore.rules`.

## Setup
1. Firebase console: create a project, add a Web app, paste its config into `js/firebase-config.js`.
2. Build > Firestore Database > create a database.
3. Build > Authentication > enable Email/Password. Add your admin user under Users.
4. Authentication > Settings > User actions: turn OFF "Enable create (sign-up)". Otherwise anyone with your public API key could create an account.
5. In `firestore.rules` replace `admin@example.com` with your admin email, then publish the rules in the Firestore Rules tab.
6. Authentication > Settings > Authorized domains: add the domain you host on.
7. Serve over http(s), not by double-clicking (ES modules need a server): `npx serve .` locally, or `firebase deploy` with Hosting.

Admin dashboard lives at `/admin.html`. Only the account whose email is in the rules can read data.
