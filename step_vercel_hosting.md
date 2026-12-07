# Host BoutiqueFlow on Vercel

> For the current single-business login setup, include the `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `AUTH_SECRET` environment variables described in [setup_tenent.md](./setup_tenent.md).

This guide deploys the current BoutiqueFlow Next.js app to Vercel and connects it to DynamoDB and S3. Complete the AWS setup before deploying; Vercel does not create, migrate, or seed AWS resources.

For detailed AWS Console instructions, see [step_dynomodb.md](./step_dynomodb.md) and [setup_s3.md](./setup_s3.md).

## 1. Check the AWS resources before deploying

Create the tables in the same AWS region and account used by the app:

| Environment variable | Table name in the AWS setup guide | Required partition key |
|---|---|---|
| `DYNAMODB_ORDERS_TABLE` | `boutique-orders` | `id` (Number) |
| `DYNAMODB_CUSTOMERS_TABLE` | `boutique-customers` | `id` (Number) |
| `DYNAMODB_SETTINGS_TABLE` | `boutique-settings` | `key` (String), with no sort key |

The settings table key must be named exactly `key`. The app uses that key for settings and the `counter#orders` / `counter#customers` ID records.

**Resolve the settings-table schema before deploying:** the table was previously reported as `boutique-settings` with partition key `id` (String), which is incompatible. DynamoDB does not allow changing a table's key schema in place. Create a replacement table with partition key `key` (String) and no sort key, migrate any data that must be retained, and use the replacement table's exact name for `DYNAMODB_SETTINGS_TABLE`. Keep the old table until the replacement is verified.

The S3 setup guide documents a private bucket named `boquite-shop`. Use the actual bucket name in `S3_BUCKET`; bucket names must match exactly. Keep the bucket in the same AWS region as the DynamoDB tables and keep S3 Block Public Access enabled.

## 2. Prepare and verify the Git repository

Vercel deploys from a connected Git repository.

1. Make sure the project is pushed to GitHub, GitLab, or Bitbucket.
2. Confirm `package.json` and `package-lock.json` are in the repository root.
3. On your computer, open a terminal in the project directory and run:

   ```bash
   npm ci
   npm run lint
   npm run build
   ```

4. Fix any errors before deploying. Do not commit `.env.local`, AWS keys, Gemini keys, or other credentials.

## 3. Import the project into Vercel

1. Sign in at [vercel.com](https://vercel.com/).
2. Select **Add New → Project**.
3. Connect the Git provider that contains the repository.
4. Find and select `boutique-management-system`, then select **Import**.
5. In project settings, confirm:
   - **Framework Preset:** Next.js
   - **Root Directory:** repository root
   - **Install Command:** `npm install` (or leave the lockfile-detected default)
   - **Build Command:** `npm run build`
   - **Node.js Version:** 22.x or newer; the project README requires Node.js 22.13 or newer
6. Do not deploy until the required environment variables are set.

Vercel supports Git-based deployments and creates new deployments for pushes to the production branch and preview branches. See [Vercel Git deployments](https://vercel.com/docs/git).

## 4. Add the environment variables

In the Vercel project, open **Settings → Environment Variables**. Add the variables below and select **Production** for the first live deployment.

| Variable | Required | Value |
|---|---|---|
| `ADMIN_USERNAME` | Yes | The single administrator login name |
| `ADMIN_PASSWORD` | Yes | A long, unique administrator password |
| `AUTH_SECRET` | Yes | A random secret used to sign/encrypt the application session |
| `AWS_REGION` | Yes | Region containing the DynamoDB tables and S3 bucket |
| `DYNAMODB_ORDERS_TABLE` | Yes | Exact orders table name, usually `boutique-orders` |
| `DYNAMODB_CUSTOMERS_TABLE` | Yes | Exact customers table name, usually `boutique-customers` |
| `DYNAMODB_SETTINGS_TABLE` | Yes | Exact settings table name; its partition key must be `key` (String) |
| `S3_BUCKET` | Yes | Exact private S3 bucket name |
| `AWS_ACCESS_KEY_ID` | For the IAM-user setup below | Access key ID for the app's restricted AWS identity |
| `AWS_SECRET_ACCESS_KEY` | For the IAM-user setup below | Secret key for that identity |

For this beginner setup, use a dedicated AWS IAM user for the app and add its access keys as Vercel sensitive/secret environment variables. Do not use root credentials or grant administrator access. If using an AWS role or another credential integration instead, configure the AWS SDK credential provider for that method and omit static keys.

The app's AWS identity needs:

- DynamoDB: `GetItem`, `PutItem`, `UpdateItem`, `DeleteItem`, and `Scan` on the three application tables.
- S3: `s3:GetObject` and `s3:PutObject` on objects in the configured bucket.

Do not make the S3 bucket public. The app serves images through its own file API.

### Optional integrations

Add these only if you use the corresponding feature:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Enables server-configured slip OCR |
| `GEMINI_MODEL` | Optional Gemini model override |
| `WHATSAPP_ACCESS_TOKEN` | WhatsApp Cloud API access token for sending receipt PDFs |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp Business phone number ID |
| `WHATSAPP_GRAPH_API_VERSION` | Optional Graph API version; defaults to `v27.0` |
| `WHATSAPP_RECEIPT_TEMPLATE_NAME` | Approved receipt template name, if required |
| `WHATSAPP_RECEIPT_TEMPLATE_LANGUAGE` | Template language; defaults to `en` |

Store API keys and tokens as sensitive/secret variables. Never prefix these server-only variables with `NEXT_PUBLIC_`.

For **Preview** or **Development** deployments, add variables only if those deployments need AWS access. Prefer separate AWS tables and a separate S3 bucket for previews; do not point test deployments at production customer data unless that is intentional and authorized.

Vercel applies environment variable changes only to new deployments. See [Vercel environment variables](https://vercel.com/docs/environment-variables).

### OCR execution time

The OCR route sets a 60-second Vercel function maximum. The Gemini request has its own 20-second timeout and can fall back once to a lightweight model for retryable errors. Supported large images are resized and recompressed in the browser for OCR; the original uploaded image remains unchanged in S3.

These settings reduce avoidable timeouts but cannot prevent Gemini from returning its own `504 DEADLINE_EXCEEDED`. A Vercel function limit controls how long Vercel waits for the route; it does not extend Gemini's service-side deadline. If OCR still fails, inspect the Vercel function log to identify whether the error came from Gemini or Vercel. See [Vercel function duration configuration](https://vercel.com/docs/functions/configuring-functions/duration).

## 5. Deploy

1. Save the project settings and environment variables.
2. Start the deployment from the Vercel project, or push a commit to the configured production branch.
3. Open **Deployments** and wait for the build to complete.
4. Open the production deployment URL ending in `.vercel.app`.

If you change an environment variable later, trigger a new deployment for the change to take effect.

## 6. Verify the production site

Use the production URL to check:

1. The login page appears before the dashboard.
2. Sign in with the configured environment username and password.
3. The orders, customers, and settings views load.
4. A permitted test order can be created and then found in DynamoDB:
   **AWS Console → DynamoDB → Tables → orders table → Explore table items**.
5. An uploaded slip or design image can be displayed. In S3, confirm the object appears in the configured private bucket.
6. OCR works if `GEMINI_API_KEY` is configured.
7. WhatsApp receipt sending works if all required WhatsApp settings are configured.
8. Sign out and confirm a direct `/api/orders` request returns `401`.

An image upload can succeed before order creation fails. If `POST /api/orders` fails, the order may not be stored even though its image object exists in S3.

## 7. Troubleshooting

| Error or symptom | What to check |
|---|---|
| Build fails | Open the deployment's **Build Logs**, confirm Node.js 22.x or newer, and run `npm run build` locally. |
| AWS settings missing | Check the exact required environment variable names above and confirm they are enabled for the deployment environment. Redeploy after changes. |
| DynamoDB `ValidationException` about the key | Check the actual table schema. Settings must use `key` (String), orders/customers must use `id` (Number); settings must have no sort key. A matching table name alone is not enough. |
| DynamoDB `ResourceNotFoundException` | Check table names, AWS account, region, and that each table is Active. |
| DynamoDB `AccessDenied` | Check the IAM identity and least-privilege table permissions. |
| S3 `NoSuchBucket` | Check `S3_BUCKET` and confirm the bucket is in `AWS_REGION`. |
| S3 `AccessDenied` | Check `s3:GetObject` and `s3:PutObject` permissions for the configured bucket. Keep the bucket private. |
| OCR unavailable | Configure `GEMINI_API_KEY` in the right Vercel environment and redeploy. |

Check the relevant function logs in Vercel for the first server-side AWS error. Do not paste credentials, access keys, customer data, or full production records into logs or support messages.

## 8. Add a custom domain (optional)

1. In Vercel, open the project and go to **Settings → Domains**.
2. Add your domain.
3. Copy the DNS records Vercel provides into your domain registrar's DNS settings.
4. Wait for Vercel to verify DNS and provision HTTPS.

## Production data reminder

BoutiqueFlow does not automatically migrate existing database records or locally stored uploads to DynamoDB and S3. Back up and migrate any data that must be retained before switching users to the production site. Enable DynamoDB point-in-time recovery for production tables and keep AWS credentials out of Git.
