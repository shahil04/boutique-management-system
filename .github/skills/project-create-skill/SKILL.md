---
name: project-create-skill
description: "Project context and safe change workflow for BoutiqueFlow / boutique_shop_management. Use when adding, changing, debugging, or explaining features in this boutique tailoring order-management app."
---

# project_create_skill — BoutiqueFlow

## Purpose

Use this file as the shared project-context entry point for AI agents working in this repository. It describes the architecture, conventions, and likely change locations so agents can avoid broad repository scans. It is a guide, not a substitute for checking the specific code and contracts being changed.

## Project at a glance

- **Product:** BoutiqueFlow, a boutique/tailoring order and customer manager.
- **Account model:** One boutique uses one administrator login. Credentials are configured through server-only environment variables; there is no public registration, staff-role system, or multi-tenant account management.
- **Main workflow:** Capture or upload a tailoring slip, optionally extract its contents with Gemini Vision OCR, verify the extracted data against the image, then save an order with measurements, billing, delivery status, and design references.
- **Other workflows:** Search and filter orders, track due dates and order stages, manage returning customers and measurement history, print slips, and prepare WhatsApp messages.
- **Stack:** Next.js App Router 16.4.6, React 19.3, TypeScript (strict mode), Tailwind CSS 4, Lucide icons, AWS SDK for DynamoDB and S3, and optional `@google/genai`.
- **Persistence:** Orders, customers, and settings use configured DynamoDB tables; uploaded images are stored in a private S3 bucket and served through the app's file API.
- **Runtime note:** Database and filesystem work belongs on the server; do not move it into Edge/client code.

## Repository map

| Location | Responsibility |
|---|---|
| `src/app/page.tsx` | Server-rendered home entry; loads orders, customers, shop settings, and the next serial number before rendering the app. |
| `src/app/login/page.tsx` | Single administrator login form; delegates credential verification to Auth.js. |
| `src/auth.ts` | Auth.js credentials provider, environment-based administrator credential check, and session settings. |
| `src/lib/authorization.ts` | Server-only page/API session guards and same-origin mutation check. |
| `src/app/api/auth/[...nextauth]/route.ts` | Auth.js session and sign-in endpoints. |
| `src/app/layout.tsx` | Root metadata, fonts, and global layout. |
| `src/app/globals.css` | Tailwind import, theme variables, and print-specific styles. |
| `src/components/BoutiqueApp.tsx` | Main client workspace: tabs, order list/board, filters, metrics, customer directory, settings, and drawer/modal coordination. |
| `src/components/OrderFormModal.tsx` | Create/edit form, slip OCR workflow, measurements, customer linking, billing, and design-photo handling. |
| `src/components/SlipCaptureViewer.tsx` | Slip image upload/camera capture, image viewing, and OCR request/verification UI. |
| `src/components/OrderDetailDrawer.tsx` | Order history/details, stage changes, delete/edit, print, and WhatsApp actions. |
| `src/components/CustomerDetailDrawer.tsx` | Customer profile/history, edits, and append-order actions. |
| `src/components/PrintReceiptModal.tsx` | Printable tailoring slip and browser print/PDF view. |
| `src/components/NecklineSketchModal.tsx` | Canvas-based neckline/design sketch creation and upload. |
| `src/lib/types.ts` | Shared domain types, order stages, measurements, INR/phone/WhatsApp helpers, and delivery urgency logic. |
| `src/lib/db.ts` | DynamoDB persistence facade for order/customer/settings queries and mutations. |
| `src/lib/db-dynamodb.ts` | DynamoDB tables, IDs, order/customer persistence, and shop settings. |
| `src/lib/uploads.ts` | S3 upload storage, allowed image MIME/extension mapping, file resolution, and OCR image loading. |
| `src/app/api/**/route.ts` | App Router HTTP endpoints; keep request/response behavior aligned with their client callers. |

`public/` contains static Next.js starter SVG assets. `data/` contains runtime database and user-uploaded data; it is not source code.

## Domain and behavior

- **Order stages** (defined in `src/lib/types.ts`): `Received`, `Cutting`, `Stitching`, `Ready for Delivery`, and `Delivered`. Reuse `ORDER_STAGES` and `OrderStatus` instead of introducing a competing list.
- **Measurements:** String-valued tailoring fields for length, chest, waist, hip, sleeve, front/back neck, border, shoulder, bottom, and extra notes. Preserve measurement units, fractions, and Hindi/English tailoring notes; do not force them into numbers.
- **Billing:** Orders carry itemized descriptions and amounts, total, advance paid, and balance due. `db.ts` derives totals/balance when not supplied; preserve the current calculation behavior when changing billing.
- **Customers:** Orders can link to customer records. Matching uses a normalized phone key, with a name fallback when no phone key is available. Customer edits are also propagated to linked orders.
- **OCR state:** `none`, `ai_extracted`, or `verified`. OCR is optional; extracted data remains editable and uncertain fields should be checked against the original slip rather than treated as authoritative.
- **Dates and currency:** Order dates are ISO `YYYY-MM-DD`; display monetary amounts using shared `formatINR`. WhatsApp links/messages are built by helpers in `types.ts`.
- **Shop settings:** Stored in the DynamoDB settings table (`shop_name`, `shop_phone`, `shop_address`, `default_unit`).
- **Database configuration:** Set `AWS_REGION`, `DYNAMODB_ORDERS_TABLE`, `DYNAMODB_CUSTOMERS_TABLE`, and `DYNAMODB_SETTINGS_TABLE`; the AWS SDK uses the standard credential provider chain. `S3_BUCKET` configures image storage.
- **Authentication:** Set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `AUTH_SECRET` as server environment variables. Auth.js protects the session cookie; all dashboard pages and business-data APIs must verify the session server-side.
- **No automatic migration or seed data:** Existing SQLite/Supabase data and local uploads are not migrated automatically. The application does not create or seed DynamoDB tables.

## Current AWS database and storage setup

Use [setup_tenent.md](../../../setup_tenent.md) for the current single-business authentication and AWS setup. `step_dynomodb.md` and `setup_s3.md` cover the detailed AWS Console steps. No tenant metadata table, per-tenant data tables, or Cognito integration is used.

The documented single-business DynamoDB table names and required schemas are:

| Environment variable | Documented table | Required partition key |
|---|---|---|
| `DYNAMODB_ORDERS_TABLE` | `boutique-orders` | `id` (Number) |
| `DYNAMODB_CUSTOMERS_TABLE` | `boutique-customers` | `id` (Number) |
| `DYNAMODB_SETTINGS_TABLE` | `boutique-settings` | `key` (String), no sort key |

The settings key name is significant: `src/lib/db-dynamodb.ts` updates settings items using `key: "counter#customers"` and `key: "counter#orders"`. A table named `boutique-settings` with a different key (for example `id` String) is incompatible even if the table name matches the guide. DynamoDB does not allow changing a table's key schema in place. Create a correctly keyed replacement, migrate any settings that must be retained, update `DYNAMODB_SETTINGS_TABLE`, and keep the old table until the replacement is verified.

Current setup status reported during troubleshooting: the orders table (`id` Number) and customers table (`id` Number) match the expected schema; the existing `boutique-settings` table was reported with `id` String and must be replaced with a correctly keyed settings table before order creation can succeed. Do not attempt to alter a DynamoDB table's key schema in place.

An order-save failure can happen after its image upload has succeeded: S3 may contain an uploaded image even though no order item was written. Find persisted orders in AWS Console under **DynamoDB > Tables > `DYNAMODB_ORDERS_TABLE` > Explore table items**. A failed `POST /api/orders` does not mean an order was saved.

The S3 walkthrough documents the private bucket name `boquite-shop`; use the actual bucket configured in `S3_BUCKET` and keep it in the same AWS region as DynamoDB. Keep S3 public access blocked. The application needs `s3:PutObject` and `s3:GetObject` on bucket objects. DynamoDB access should be limited to `GetItem`, `PutItem`, `UpdateItem`, `DeleteItem`, and `Scan` on the three application tables.

The setup walkthrough uses `ap-south-1` as its Mumbai example; do not assume that is the user's active region. The actual `AWS_REGION` must match the DynamoDB tables and S3 bucket. After changing environment variables, restart the local dev server or redeploy Vercel as appropriate. Never read or expose `.env.local` values unless the task specifically requires secret configuration.

## HTTP API map

| Method and path | Purpose |
|---|---|
Every business-data API below requires the single administrator session. Mutating requests also require a same-origin `Origin` header. Unauthenticated requests receive `401`; do not rely on the client UI alone to protect data.

| `GET /api/orders` | List orders; supports `q`, `status`, and `due` query filters and returns the next serial number. |
| `POST /api/orders` | Create an order; requires serial number, customer name, phone, order date, and delivery date. |
| `GET /api/orders/[id]` | Fetch one order. |
| `PATCH /api/orders/[id]` | Partially update an order, including its status. |
| `DELETE /api/orders/[id]` | Delete an order. |
| `GET /api/customers` | List customer summaries and histories. |
| `GET /api/customers/[id]` | Fetch one customer summary. |
| `PATCH /api/customers/[id]` | Update customer details and linked orders. |
| `GET /api/settings` | Read shop settings and whether a server Gemini key is configured. |
| `PATCH /api/settings` | Update persisted shop settings. |
| `POST /api/upload` | Save an image as multipart form data or a base64 data URL; current limit is 12 MiB. |
| `GET /api/files/[...path]` | Serve an uploaded file from private S3 storage. |
| `POST /api/ocr` | Extract slip details using Gemini; accepts a stored slip URL or image data. |
| `POST /api/orders/[id]/receipt` | Send a generated receipt PDF through WhatsApp Cloud API. |
| `GET/POST /api/auth/[...nextauth]` | Auth.js sign-in/session endpoints. |

Route handlers generally return JSON and report server errors with `console.error`. Keep payload shapes and user-visible errors consistent with their callers.

## Environment and sensitive data

- Optional server OCR configuration: `GEMINI_API_KEY`; optional model override: `GEMINI_MODEL`. The OCR route also accepts a temporary `x-gemini-api-key` request header from the in-session settings UI.
- Single administrator authentication: `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `AUTH_SECRET`. Never put these in client-visible variables such as `NEXT_PUBLIC_*`.
- Never copy, print, commit, or include actual environment values in this file, logs, examples, or responses. Refer only to variable names.
- Do not read or modify `.env.local` unless the task specifically requires secret configuration.
- Do not inspect, overwrite, reset, delete, or commit customer data as part of ordinary feature work. Use isolated test resources for database behavior.
- Do not introduce customer names, phone numbers, addresses, or actual slip images into source, docs, or fixtures.

## UI and implementation conventions

- The app has a warm cream background (`#faf7f2`), deep burgundy accent (`#5b1e31`), muted gold (`#b47b2b`), rounded cards/drawers, and bilingual tailoring vocabulary. Follow nearby component patterns and keep mobile layouts usable.
- `BoutiqueApp` and interactive modals/drawers are client components; database reads and filesystem operations belong on the server.
- Keep authentication checks in the root server page and every protected API route. A hidden login UI is not an authorization boundary. Do not add a public registration flow or store the configured password in DynamoDB.
- Keep shared order/customer shapes and pure formatting/business helpers in `src/lib/types.ts`; keep DynamoDB persistence in `src/lib/db-dynamodb.ts`; keep S3 upload helpers in `src/lib/uploads.ts`.
- Use the `@/*` TypeScript alias for imports from `src/`.
- Preserve strict TypeScript typing, existing endpoint contracts, and accessible native controls. Surface failures to the user where the surrounding flow does so; do not silently pretend a failed save succeeded.
- Keep feature changes narrow: edit only the files needed for the behavior and its directly related tests/docs. Do not reformat or refactor unrelated areas.

## Change workflow for AI agents

1. Read this skill first to understand the project and locate likely files.
2. Translate the request into the smallest affected flow. Inspect only the relevant implementation, its direct callers, shared types/helpers, and any directly affected API/database contract. Do not scan every folder or file by default.
3. Before changing Next.js code, follow the repository's `AGENTS.md`: read the relevant guide under `node_modules/next/dist/docs/` for the API or behavior being changed, and heed deprecation notices. Do not assume generic Next.js conventions apply.
4. For database changes, inspect the affected query/mutation in `src/lib/db-dynamodb.ts` and preserve existing item shapes and behavior. Configure tables outside the application; do not create or seed production resources in code.
5. For API/client changes, update the route and the actual caller together when required; preserve JSON fields, status codes, and loading/error behavior.
6. Make the smallest complete change, add or adjust focused tests if a test setup exists, and update this skill only when durable project architecture or conventions change.
7. Verify with the smallest relevant check. Current package scripts are `npm run lint` and `npm run build`; `package.json` does not define a test script. Check the repository's package-manager lockfile before choosing install/run commands.
8. Review the final diff and confirm no secrets, runtime data, generated artifacts, or unrelated files were changed.

## Common validation

```powershell
npm run lint
npm run build
```

Run only checks appropriate to the change; documentation-only edits do not need a build unless a docs validation is added.
