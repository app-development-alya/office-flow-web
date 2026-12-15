# Deployment checklist

## Overview

Each firm gets its own installation: its own Google Cloud project, database, Firebase project, API and admin panel. Work through this list top to bottom for every new installation. Tick items as you go: your ticks are saved in this browser.

| Part | Repo | Runs on |
| --- | --- | --- |
| Admin panel (Angular 18) | OfficeFlowWeb | Any static host. It uses hash routing (`/#/...`), so no server rewrites are needed |
| API (Node/Express) | OfficeFlowApi | Google App Engine (`app.yaml`) |
| Database (MySQL) | | Cloud SQL, reached through a Unix socket |
| Files, push notifications | | Firebase Storage and Firebase Cloud Messaging |
| Secrets | | Google Secret Manager. The API refuses to start if one is missing |
| Scheduled jobs | | Cloud Scheduler, calling `/cron/*` on the API |

The `npm run deploy` scripts in both repos are switched off on purpose. They print a message and exit until you point them at your own Google Cloud project.

## Before you start

- [ ] Create a Google Cloud project for the firm and turn on billing
- [ ] Turn on App Engine, Cloud SQL, Secret Manager and Cloud Scheduler in that project
- [ ] Create or link a Firebase project to the same Google Cloud project. Turn on Storage and Cloud Messaging
- [ ] Download a Firebase service account key and save it as `firebase-service-account.json` in the API folder. It is git-ignored; never commit it
- [ ] Pick two addresses: one for the admin panel (for example `https://admin.firm.com`) and one for the API (for example `https://api.firm.com`)
- [ ] Install Node.js, the Angular CLI and the `gcloud` CLI on the machine you deploy from
- [ ] Replace the placeholders in the API's `app.yaml` and `.firebaserc` with the new project and Cloud SQL instance
- [ ] Replace the disabled `deploy` scripts in both `package.json` files with your own

## Database

The API repo holds the whole database structure in two files: `sql/schema.sql` (86 tables, no data) and `sql/branding.sql` (the four settings tables). Both only create missing tables, so running them again never drops or changes anything.

- [ ] Create a MySQL instance in Cloud SQL, then the database
- [ ] Create the app's database user (`SQL_USER`) and a separate read-only user for the AI assistant (`SQL_AI_READONLY_USER`)
- [ ] Load the main schema: run `sql/schema.sql` on the empty database
- [ ] Run `sql/branding.sql`. It adds the branding, signatures, `mail_accounts` and `ai_settings` tables. It is safe to run again after an update
- [ ] Create the first super admin: from the API folder, with `.env` pointing at the new database, run `npm run create-super-admin` and answer the questions
- [ ] Turn on automated backups for the instance

On an existing installation that is being upgraded, only re-run `sql/branding.sql`. The old `passkey`, `qrCode` and `stripeLedger` columns can stay; nothing reads them now.

The `roles` table stays empty. Each user's role is stored on the user record itself.

## Secrets and settings

In production the API loads its secrets from Secret Manager when it starts, and stops if any secret below is missing. Create each one with exactly this name, even for a feature the firm won't use (a placeholder value is fine then).

| Secret | What it is |
| --- | --- |
| `SQL_USER`, `SQL_PASSWORD`, `SQL_DATABASE` | Database login |
| `SQL_AI_READONLY_USER`, `SQL_AI_READONLY_PASS` | Read-only login for the AI assistant. Required to start, but not used yet (see Security notes) |
| `JWT_SECRET` | Signs login tokens. A long random value |
| `SETTINGS_ENCRYPTION_KEY` | Encrypts the email passwords and AI key saved in the portal. Generate with `openssl rand -base64 32`, back it up, never change it |
| `CRON_SECRET` | Protects the scheduled jobs. A long random value |
| `GMAIL_USER`, `GMAIL_PASS`, `GMAIL_MARKETING_USER`, `GMAIL_MARKETING_PASS` | Fallback email accounts, used until accounts are added on the Branding page |
| `DOCMAN_URL`, `DOCMAN_USERNAME`, `DOCMAN_PASSWORD` | Docman integration. Switched off for now: placeholder values are fine |
| `TALLY_URL`, `TALLY_PROXY_KEY` | Tally integration. Switched off for now: placeholder values are fine |
| `FTA_SECRET_NAME` | Name of the secret that encrypts FTA portal passwords |
| `GOOGLE_PLACES_API_KEY` | Leads discovery |

The settings below are not secret. They go under `env_variables` in `app.yaml`, because the API reads some of them before it loads the secrets.

| Setting | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `ADMIN_PANEL_URL` | The admin panel's address. Used in email links and allowed by CORS |
| `PUBLIC_API_URL` | The API's own address. Used for the logo in emails |
| `PORTAL_PUBLIC_URL` | Address used in questionnaire links sent to leads |
| `SQL_SOCKETPATH` | `/cloudsql/<project>:<region>:<instance>` |
| `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_PROFILE_STORAGE_BUCKET`, `FIREBASE_DATABASE_URL` | The firm's Firebase project |
| `TALLY_ALLOW_POST`, `TALLY_RECEIPT_PUSH_FROM` | Only with Tally. Posting to Tally stays off unless `TALLY_ALLOW_POST` is `true` |
| `DOCMAN_ENABLED` | Leave unset while Docman is off. Set to `true` to turn Docman on, together with `FEATURES.docman` in the admin panel's `src/app/common/features.ts` |

- [ ] Every secret in the first table exists in Secret Manager
- [ ] The App Engine service account can read secrets (Secret Manager Secret Accessor role)
- [ ] `app.yaml` has the settings from the second table
- [ ] `SETTINGS_ENCRYPTION_KEY` is backed up in a password manager

## Deploying the API

1. In `OfficeFlowApi`, run `npm ci`, then `npx tsc --noEmit`. It must finish with no errors.
2. Run `npm run build`. It compiles to `dist/`, copies the templates and assets, and copies `env/.env` into place.
3. Deploy to App Engine with `gcloud app deploy` (or your own deploy script).
4. Deploy the Firebase rules with `firebase deploy --only storage,firestore`.
5. Apply the storage bucket's CORS settings so the admin panel can read files. Put the admin panel's address in the CORS file first.
6. Create a Cloud Scheduler job for each scheduled task. Each one calls the API with the header `Authorization: Bearer <CRON_SECRET>`:
    - `/cron/kyc-expiry-notifications`
    - `/cron/notify-services-before-deadline`
    - `/cron/notify-upcoming-annual-leaves`
    - the VAT expiry and upcoming-deadline jobs listed in `src/routes/cron.ts`
7. Open the App Engine logs. Startup must not report a missing secret.

## Deploying the admin panel

The admin panel's settings are compiled into the build, so set them before building.

- [ ] In `src/app/environments/environment.prod.ts`, set `apiUrl` to the API's address
- [ ] In the same file, set `firebaseConfig` (including `vapidKey`) from the firm's Firebase project. Push notifications stay off without it
- [ ] Change `encryptionKey` to a new value for each installation. It only scrambles data saved in the browser and ships inside the public bundle, so it is not a real secret
- [ ] Optional: put default branding in `src/assets/branding/branding.json`. Anyone can read this file, so no secrets in it
- [ ] Run `npm ci`, then `npm run build`. Output goes to `dist/office-flow-web/browser`
- [ ] Upload that folder to the static host and point the admin panel's address at it
- [ ] Check that the address matches `ADMIN_PANEL_URL` exactly, otherwise the browser blocks API calls (CORS)

For an acceptance (test) installation, set the same values in `environment.acceptance.ts` and build with `npm run build-acc`.

## First-run setup in the admin panel

Sign in as the super admin and open Settings → Branding. Until branding is saved, PDFs and emails say "Office Flow" and leave out the logo, contact details and bank account.

- [ ] **General:** app name, legal name, theme colour, full logo, icon and favicon. Use PNG, JPEG or WebP for the full logo, because most email programs can't show SVG
- [ ] **Contact and bank:** address, tax number, email, phone, website, and the bank account shown on invoices
- [ ] **Stamp and signatures:** the stamp image, the signatory's name and title, and each person's signature. Missing ones print as a blank line
- [ ] **Proposal wording:** fill in registrations, the quality statement, credentials and indemnity insurance. They are blank by default because they are factual claims
- [ ] **Emails, accounts:** add the firm's sending accounts (Google, Microsoft 365, Zoho or any SMTP server) and press **Test** on each one
- [ ] **Emails, who sends what:** for account, billing, proposals, services and HR emails, pick the account, the sender name and who is copied
- [ ] **AI (optional):** paste the Google Gemini API key, press **Test key**, and tick the features to turn on. With no key, every AI feature stays hidden
- [ ] Under Settings, set up regions, leave types and questionnaire templates. On Settings → Services, add at least one service category first (Add category); the Add button for services stays off until one exists
- [ ] Add employees and internal users, and give each the right role

## Smoke tests after deploying

- [ ] The login page shows the firm's logo and name before you sign in
- [ ] Sign in and out as the super admin, and as an employee
- [ ] Create a test client and a service. Upload a report, download it, and email it to yourself
- [ ] Create an invoice and download its PDF. Check the logo, address, bank details, stamp and signature line
- [ ] Issue a receipt and a credit note, and check their PDFs
- [ ] Generate a proposal PDF and read the wording
- [ ] Check that a billing email arrives from the right account, with the right CC
- [ ] Allow notifications in the browser, then trigger a leave request. A push notification should arrive
- [ ] Run one Cloud Scheduler job by hand. It should return 200, not 401
- [ ] If AI is on: open the assistant chat and ask one question. If it is off: the chat button and Leads Discovery are hidden
- [ ] Delete the test client, services and invoices

## Cleanup and security notes

When upgrading an installation from the old version, delete these secrets from Secret Manager and the env files. Nothing reads them any more.

- [ ] `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_TEST_WEBHOOK_SECRET`, `BACKEND_URL`
- [ ] `ADOBE_CLIENT_ID`, `ADOBE_CLIENT_SECRET`
- [ ] Every `TWILIO_*`, plus `REVIEW_WHATSAPP_NUMBER` and `DEV_WHATSAPP_NUMBER`
- [ ] `GEMINI_API_KEY`, `GROQ_API_KEY` (the AI key is now saved in the portal)
- [ ] `GMAIL_REPORTS_USER`, `GMAIL_REPORTS_PASS`, `GMAIL_USER_ALTER_EGO`
- [ ] `MAIL_ENCRYPTION_KEY`, if it was created under that old name
- [ ] Remove the Stripe webhook from the Stripe dashboard

Things to know:

- **The AI's database login is not really read-only yet.** The AI assistant's queries log in with the main `SQL_USER`, not `SQL_AI_READONLY_USER`. Until that is fixed, consider leaving the assistant chat off.
- **Never change `SETTINGS_ENCRYPTION_KEY`.** If it changes, every saved email password and the AI key must be entered again. Emails keep going out through the `GMAIL_*` fallback meanwhile.
- **Never commit** `.env*`, `env/`, `app.yaml` or `firebase-service-account.json`. They are git-ignored.
- Run `npm audit` in both repos before going live. Removing packages reported audit warnings that have not been looked at.
