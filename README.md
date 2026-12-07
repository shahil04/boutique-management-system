# BoutiqueFlow

BoutiqueFlow is a single-business tailoring order and customer manager built with Next.js. The dashboard and its data APIs require one administrator login configured with server environment variables. Orders, customers, and shop settings are stored in AWS DynamoDB. Uploaded slip and design images are stored in a private AWS S3 bucket.

## Local development

Requirements: Node.js 22.13 or newer.

```bash
npm install
```

Copy `.env.example` to `.env.local`, set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and a strong random `AUTH_SECRET`, configure the AWS settings below, and then start the app:

```bash
npm run dev
```

The app requires DynamoDB and S3 configuration in every environment; it does not fall back to local files or another database. Keep `.env.local` private and never commit credentials.

Open `/login` to access the dashboard. There is no public registration or multi-business account management. Login credentials are checked on the server and are not stored in DynamoDB.

## Configure DynamoDB

Create three DynamoDB tables in the AWS region you will use:

| Environment variable | Table partition key | Purpose |
|---|---|---|
| `DYNAMODB_ORDERS_TABLE` | `id` (Number) | Boutique orders |
| `DYNAMODB_CUSTOMERS_TABLE` | `id` (Number) | Customers |
| `DYNAMODB_SETTINGS_TABLE` | `key` (String) | Shop settings and ID counters |

Set `AWS_REGION` to the region containing these tables. The AWS SDK uses the standard credential provider chain, so prefer an IAM role for hosted deployments or a local AWS profile for development. The application's AWS identity needs `GetItem`, `PutItem`, `UpdateItem`, `DeleteItem`, and `Scan` access to these tables.

## Configure S3 image storage

Create a private S3 bucket and set `S3_BUCKET`. Use the same `AWS_REGION` as the bucket. Grant the application's AWS identity `s3:GetObject` and `s3:PutObject` access to the bucket. Image reads are proxied through `/api/files/`, so the bucket does not need public access or browser CORS rules.

## Login and hosting setup

See [setup_tenent.md](./setup_tenent.md) for the single-business login, environment variables, protected API verification, and existing AWS resource setup. See [step_vercel_hosting.md](./step_vercel_hosting.md) for the Vercel deployment walkthrough.

## Deploy to Vercel

Add `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `AUTH_SECRET`, `AWS_REGION`, all three `DYNAMODB_*_TABLE` values, and `S3_BUCKET` to the Vercel environment configuration for Production. Configure AWS credentials through an IAM role or the AWS credential provider supported by the deployment environment. If using Gemini OCR, also set `GEMINI_API_KEY`. Redeploy after saving environment variables.

## Existing data

The app does not automatically migrate existing SQLite or Supabase records, or previously stored local images, into DynamoDB and S3. Back up and migrate any existing data separately before switching production traffic.
