# Single-Business Login and AWS Setup

This guide configures one administrator login for one BoutiqueFlow business. It does **not** create multiple business accounts or tenant-specific DynamoDB tables. The current orders, customers, settings, and S3 data stay in the existing single-business resources.

## 1. Set up the application login

The login username and password are read only from server environment variables. They are not stored in DynamoDB, sent to the browser, or committed to source control. There is no public registration page.

Add these values to the ignored `.env.local` file in the project root:

```dotenv
ADMIN_USERNAME=choose-a-private-login-name
ADMIN_PASSWORD=choose-a-long-unique-password
AUTH_SECRET=generate-a-random-secret
```

Generate `AUTH_SECRET` in PowerShell with Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Use a unique administrator password with at least 16 characters, and store it in a password manager. Do not reuse your AWS password. Never commit `.env.local` or paste these values into logs, screenshots, or chat messages.

Restart the development server after changing the variables:

```powershell
npm run dev
```

Open `http://localhost:3000/login` and sign in with the configured username and password. Successful login opens the dashboard. Use **Sign out** in the dashboard to clear the application session.

The session is held in an Auth.js-protected, HttpOnly cookie with an eight-hour maximum age. Dashboard page loading and every application data API check the session on the server. State-changing data requests also require a same-origin request. Do not remove those server-side checks or rely only on hiding the login page.

Auth.js trusts the request host for this application because it runs locally and behind Vercel's trusted proxy. Do not expose the app through an untrusted proxy or arbitrary host.

For a public production deployment, enable rate limiting for the login endpoint at your hosting or edge firewall. Do not implement rate limiting with an in-memory counter on serverless instances; it is not shared across instances.

## 2. Keep the existing single-business DynamoDB tables

No new authentication or tenant table is required. Keep using the table names already configured for this single-business app:

| Environment variable | Required key schema | Stores |
|---|---|---|
| `DYNAMODB_ORDERS_TABLE` | Partition key `id` — Number | Orders |
| `DYNAMODB_CUSTOMERS_TABLE` | Partition key `id` — Number | Customers |
| `DYNAMODB_SETTINGS_TABLE` | Partition key `key` — String | Shop settings and ID counters |

Use `step_dynomodb.md` for the AWS Console walkthrough. Check the actual table keys before deploying: DynamoDB table keys cannot be changed in place. In particular, if the existing settings table uses `id` instead of `key`, create a correctly keyed replacement and carefully migrate its settings before changing `DYNAMODB_SETTINGS_TABLE`. Do not point the app at a table with a mismatched schema.

Set `AWS_REGION` to the region containing the tables. The app expects the tables to exist and does not create them automatically.

## 3. Keep the existing private S3 bucket

Continue using the bucket configured in `S3_BUCKET`:

1. Keep **Block all public access** enabled.
2. Keep the bucket in the same AWS region used by `AWS_REGION`.
3. Do not add a public-read policy or expose S3 credentials to the browser.
4. Grant the application `s3:GetObject` and `s3:PutObject` access to the bucket objects.

Image uploads and reads pass through authenticated application APIs. No tenant-specific key prefixes or browser-to-S3 CORS configuration are needed for this single-business version. See [setup_s3.md](./setup_s3.md) for bucket creation and AWS Console steps.

## 4. Configure AWS permissions

The application's AWS identity needs only:

- DynamoDB `GetItem`, `PutItem`, `UpdateItem`, `DeleteItem`, and `Scan` on the three configured application tables.
- S3 `GetObject` and `PutObject` on the configured bucket.

Use a restricted IAM role or IAM user; never use root credentials or administrator-wide access. For local development, use the AWS SDK credential provider chain or a local AWS profile. If using access keys, keep them only in `.env.local` locally and encrypted Vercel environment variables in production.

Authentication uses `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `AUTH_SECRET`; it does not require Cognito or additional AWS IAM permissions.

## 5. Configure Vercel

In Vercel, open **Project → Settings → Environment Variables** and add the following server-only variables for **Production**:

| Variable | Value |
|---|---|
| `ADMIN_USERNAME` | Your chosen login name |
| `ADMIN_PASSWORD` | Your long, unique administrator password |
| `AUTH_SECRET` | The random secret generated for Auth.js |
| `AWS_REGION` | Region of the existing DynamoDB tables and S3 bucket |
| `DYNAMODB_ORDERS_TABLE` | Exact existing orders table name |
| `DYNAMODB_CUSTOMERS_TABLE` | Exact existing customers table name |
| `DYNAMODB_SETTINGS_TABLE` | Exact existing settings table name |
| `S3_BUCKET` | Exact private S3 bucket name |

Also configure AWS credentials or the supported AWS role integration. Add `GEMINI_API_KEY` only if server-configured OCR is needed. WhatsApp environment variables are optional and only needed for sending receipt PDFs.

Do not prefix these values with `NEXT_PUBLIC_`. Do not use production AWS resources for Preview deployments unless you intentionally want them to access live business data. Redeploy after changing environment variables.

## 6. Verify access protection

After deployment:

1. Open the production URL in a private/incognito browser window.
2. Confirm the login page appears before any dashboard data.
3. Try opening the dashboard API directly, for example `/api/orders`, without signing in. It should return `401 Authentication required`.
4. Sign in and verify the orders, customers, settings, uploads, file images, OCR, and receipt workflows still work.
5. Sign out and confirm a protected API request again returns `401`.
6. Confirm in Vercel settings that the username, password, and session secret are encrypted server environment variables and are not present in the Git repository.

## 7. Change or reset the login

To change the username or password, update `ADMIN_USERNAME` or `ADMIN_PASSWORD` in `.env.local` or Vercel's server environment variables, then restart the local server or redeploy. Changing `AUTH_SECRET` invalidates existing sessions and requires users to sign in again.

This is a single shared administrator login. It does not provide user registration, per-employee accounts, roles, or per-business data separation. If you later need multiple businesses or staff accounts, that requires a separate multi-tenant design and data migration.

## Troubleshooting

| Symptom | Check |
|---|---|
| Login reports failure | Confirm `ADMIN_USERNAME` and `ADMIN_PASSWORD` are set in the server environment and restart/redeploy after changes. |
| Auth.js reports a server configuration error | Confirm `AUTH_SECRET` is set and use a current app build with the trusted-host setting. |
| Dashboard still redirects to login | Confirm cookies are enabled and the site is accessed over the correct local or HTTPS production URL. |
| API returns `401` after login | Sign in again; the session may have expired, or `AUTH_SECRET` may have changed. |
| DynamoDB validation error | Check the actual table key names and types against Step 2. |
| S3 access denied | Check the bucket name, region, and restricted IAM `GetObject`/`PutObject` permissions. Keep the bucket private. |
