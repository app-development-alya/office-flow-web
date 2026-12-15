# Office Flow Web

## Branding an installation

A super admin sets the firm's branding in the app under **Settings → Branding**: name, theme colour, logos, stamp, contact and bank details, proposal wording, and each person's signature. Changes apply as soon as they are saved, with no rebuild.

Branding is layered. Each layer overrides the one before:

1. Built-in defaults (`DEFAULT_BRANDING` in `src/app/model/branding.ts`): the neutral "Office Flow" name and logos.
2. `src/assets/branding/branding.json`, optional. Use it to set defaults for an installation before anyone has saved branding in the app. It is publicly readable, so don't put secrets in it.
3. What the super admin saved in the app.

| Field | Used for |
|---|---|
| `appName` | Browser tab title |
| `legalName` | Footers, logo alt text, and `{firm}` in proposal wording |
| `primaryColor` | Theme colour as `#rrggbb`. Leave blank for the default navy |
| `logoFull`, `logoIcon`, `favicon` | Sidebar (open / collapsed), public questionnaire, PDFs, browser tab. Blank means the default logo |
| `addressLines`, `taxNumber`, `email` | Block under the logo on invoices, credit notes, proformas and reports |
| `shortAddress`, `phone`, `mobile`, `website` | Receipts and proposal footers. `shortAddress` is one line, e.g. `P.O. Box 123, Dubai, UAE` |
| `bank` | Payment details on invoices, credit notes and proformas |
| `stampImage` | Stamp image next to "Authorized Signature". Leave blank to stamp by hand |
| `signatoryName`, `signatoryTitle` | Name under the stamp. The title is used on proposals only |
| `proposal` | Firm-specific proposal wording |
| `emails` | General sender name, and for each kind of email (`routes.account`, `billing`, `proposals`, `services`, `hr`) the account it is sent from, its sender name and who is copied. Used by the backend only, and returned only to super admins |

Anything left blank is left off the PDF. In `proposal`, the fields `registrations`, `qualityStatement`, `credentials` and `indemnityInsurance` are factual claims. They are blank by default, so fill them in only if they are true for the firm. Each firm should also have the remaining proposal terms reviewed before using them.

A receipt carries the signature of the person who issued it, if a super admin has uploaded one. Otherwise the signature line stays blank. It never falls back to someone else's.

### Backend endpoints

The backend (OfficeFlowApi) provides these endpoints; see its README for setup. Images (logos, stamp, signatures) are sent and returned as data URLs (`data:image/png;base64,...`), up to 500 KB each, inside the JSON. Raise Express's JSON body limit to allow for them, e.g. `express.json({ limit: "5mb" })`.

| Endpoint | Who | Request / response |
|---|---|---|
| `GET public/branding` | Anyone, no token | `{ branding }` with only `appName`, `legalName`, `primaryColor`, `logoFull`, `logoIcon`, `favicon`. Read before login. Return 404 or `{ branding: null }` when nothing is saved |
| `GET branding` | Any logged-in user | `{ branding }`: the full `Branding` object (without `emails` unless a super admin asks), or `null` when nothing is saved |
| `PUT branding` | Super admin | Body `{ branding }` (the full object). Store it and return `{ branding }` |
| `GET branding/signatures` | Super admin | `{ signatures: [{ email, image }] }` |
| `GET branding/signatures/:email` | Staff (not client or consultant logins) | `{ image }`, or 404 when there is none |
| `PUT branding/signatures/:email` | Super admin | Body `{ image }` |
| `DELETE branding/signatures/:email` | Super admin | |
| `GET branding/mail-accounts` | Super admin | `{ accounts: [{ id, label, email, host, port, secure, username, isDefault }] }`. Passwords are never returned |
| `POST branding/mail-accounts`, `PUT branding/mail-accounts/:id` | Super admin | Body: the account plus `password` (blank on `PUT` keeps the saved one) and optional `isDefault`. Returns the full list |
| `DELETE branding/mail-accounts/:id` | Super admin | Returns the full list |
| `POST branding/mail-accounts/:id/test` | Super admin | Sends a test email to the super admin; `{ message }` |
| `GET branding/ai/status` | Any logged-in user | `{ features: { chat, invoiceDraft, companyDraft, leadDraft, statementPdf, leadDiscovery } }`: true only when a key is saved and the feature is on. `AiFeaturesService` hides everything else |
| `GET branding/ai`, `PUT branding/ai` | Super admin | `{ settings: { hasApiKey, keyHint, model, features } }`. `PUT` body: `{ apiKey?, removeApiKey?, model, features }`; a blank `apiKey` keeps the saved one. The key is never returned |
| `POST branding/ai/test` | Super admin | Checks the saved key; `{ message }` |

`:email` is URL-encoded and sent in lower case. Check the role on the server for every super admin endpoint. Hiding the menu item is not enough.

`public/branding` is fetched without the auth interceptor, so it must allow cross-origin requests like the other endpoints.

## Optional integrations

Docman and Tally are switched off in `src/app/common/features.ts`: their menu entries, pages and form fields are hidden. Set `docman` or `tally` to `true` and rebuild to show them again. Docman also needs `DOCMAN_ENABLED=true` on the API.

## User guide

The **User Guide** page (`/help/user-guide`, in every staff menu) is written in Markdown in `src/assets/help/user-guide.md`. Each person sees only the parts their role can use: wrap a part in

```
<!-- for: superadmin, admin -->
...
<!-- end -->
```

with the lowercase role names that should see it. Untagged text is shown to everyone, and `{{role}}` is replaced by the reader's role. Edit the file to change the page; no code change is needed. It is served as a public asset, so keep secrets out of it.

Deploying an installation is covered in `DEPLOYMENT.md` in the OfficeFlowApi repo.

## Push notifications

Notifications are off until `firebaseConfig` is filled in: in `assets/config.json` on a deployed installation, or in `src/app/environments/environment*.ts` for local development. The service worker receives the same config from the app, so there is only one place to change.

## Deployment settings

- One production build serves every firm. At startup, before the rest of the app loads, `src/main.ts` reads `assets/config.json` (`apiUrl`, `encryptionKey`, `firebaseConfig`) and uses its values over the built-in ones from `src/app/environments/`. The deploy script in the OfficeFlowApi repo writes that file into the build for each firm. The repo's copy is empty (`{}`), so local development uses the built-in values; put an `apiUrl` in it to point your local app at another API, but don't commit that.
- The admin panel is hosted on Firebase Hosting (`firebase.json`); `index.html` and `assets/config.json` are served uncached so a new deploy shows straight away.
- `src/cors-config.json` lists the origins allowed to read files from a storage bucket. The deploy script sets this on the buckets itself; the file is only for setting it by hand (replace `https://your-app.example.com` with your app's address).
