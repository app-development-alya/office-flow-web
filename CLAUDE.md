# CLAUDE.md


This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Working rules
- Make minimal, surgical diffs. Don't rewrite or reformat files.
- Preserve existing TypeScript logic, template bindings, event handlers and styles unless explicitly asked to change them.
- Flag judgment calls and ask before applying them.
- Don't change `api.service.ts`, the auth interceptor, API URLs, or request/response models unless asked. The Node/Express backend defines them.
- Follow the existing UI stack (CoreUI, Angular Material, ng-bootstrap). No new dependencies.
- Verify with `npx tsc --noEmit -p tsconfig.app.json` and report the result after every edit. Don't run `ng build` or `npm test` unless asked.

## Hard safety rules
- NEVER run `npm run deploy`, `deploy-acc`, `gcloud`, or anything that publishes.
- NEVER read, print or edit `.env*` files or real secrets.
- NEVER run `git push`, `git reset --hard` or `git clean`.

## Overview
Angular 18 admin panel (CoreUI 5 + Angular Material + ng-bootstrap) for an accounting/consultancy back office: companies (clients), company services, invoices/receipts/credit notes, proposals, leads/marketing, HR (leaves, payroll, compliance), schedules, Tally integration, knowledge hub. It is a pure frontend. All data comes from a separate REST backend (`environment.apiUrl`; `http://localhost:3000` in dev).

## Commands
- `npm start`: `ng serve -o` (dev environment, expects backend on localhost:3000)
- `npm run build`: production build (swaps in `environment.prod.ts`) to `dist/office-flow-web/browser`
- `npm run build-acc`: staging/acceptance build (`environment.acceptance.ts`)
- `npm test`: Karma/Jasmine. Run a single spec with `ng test --include src/app/views/companies/companies.component.spec.ts`. Most `*.spec.ts` files are CLI-generated stubs.
- `npm run deploy` / `deploy-acc`: disabled. They print a message and exit until this project has its own Google Cloud project.
- No lint script is configured.

## Architecture
- **Standalone components only** (no NgModules). Bootstrapped through `src/app/app.config.ts`: hash-location routing, `AuthInterceptor`, en-GB `dd/MM/yyyy` date adapter (`common/date.format.ts`), Firebase Messaging (FCM push), `CustomReuseStrategy`.
- **Routing & roles**: every route is in the single large `src/app/app.routes.ts`. Routes use `canActivate: [LoginActivate]` and `data.expectedRole: string[]` (lowercase role names such as `superadmin`, `admin`, `employee`, `proadmin`, `accountingadmin`, `restrictedadmin`, `restrictedemployee`, `reviewadmin`, `hr&marketingadmin`, `marketingadmin`, `consultant`, `user`). The sidebar menu is defined per role in `layout/default-layout/_nav.ts` (`navItemsFor<Role>`) and picked in `default-layout.component.ts#updateNavItems`. **A new page usually needs three changes: the route, its `expectedRole` list, and an entry in each relevant role's nav array.** Role lists are also duplicated in `RoleRedirectResolver` (app.routes.ts) and `login.activate.ts`.
- **Route reuse**: `common/route-reuse-strategy.ts` caches list pages when route `data.reuseRoute` is true, so state survives navigating to a detail page and back. Set `reuseRoute: false` to opt out.
- **Data layer**: components → feature "manager"/service classes (e.g. `views/companies/company.manager.ts`, `views/services/service.manager.ts`, `views/marketing/leads/leads.manager.ts`, `views/employees/employee.service.ts`, `common/services/*`) → `common/api.service.ts` (`get/post/put/delete/upload` against `environment.apiUrl`, adds JSON and `locale` timezone headers). Add new endpoints to the relevant manager rather than calling `HttpClient` directly.
- **Auth**: `views/auth/auth.service.ts` stores the user (role, accessToken, refreshToken) in local storage via `local.service.ts`. `common/auth.interceptor.ts` attaches the Bearer token and transparently refreshes on 401 (excluded URLs: `auth/login`, `auth/register`, `auth/refresh-token`, `public/questionnaire`).
- **Models**: `src/app/model/*.ts` holds interfaces plus mapper functions (`toXRequest(...)`) that convert UI models to API request payloads. Response wrapper types (`XResponse`, `Pagination`) live there too.
- **Views**: `src/app/views/<feature>/` holds page components and their nested sub-components/modals. Modals are typically separate standalone components (e.g. `confirm-dialog`, `input-modal`).
- **Client-side documents**: PDFs/Word/Excel are generated in the browser (jspdf + jspdf-autotable, pdf-lib, docx, xlsx/xlsx-js-style). Proposals are plain letters with no images (`generate-proposal-service.ts`; audit and accounting share `letterKit`). Firm details, logos, stamp and signatures come from the branding settings (`common/services/pdf-branding-service.ts`).
- Other integrations: SIP calling via JsSIP (`common/services/sip-service.ts`, `call-overlay.component.ts`), Tally sync (`common/services/tally-service.ts`, `views/tally-*`), AI chat (`views/ai-chat/ai-manager.ts`).

## Environments
`src/app/environments/environment.ts` (dev), `environment.acceptance.ts`, `environment.prod.ts`. These are swapped through `fileReplacements` in `angular.json`. Always import from `environments/environment`.
