# Host BoutiqueFlow on Vercel

These steps deploy the Next.js application to Vercel and connect it to AWS DynamoDB and S3.

## 1. Prepare AWS resources

1. Sign in to the AWS Console and select the region you want to use.
2. Create three DynamoDB tables:

   | Table | Partition key | Partition key type |
   |---|---|---|
   | Orders table | `id` | Number |
   | Customers table | `id` | Number |
   | Settings table | `key` | String |

3. Create a private S3 bucket in the same AWS region.
4. Keep the bucket private. The application serves uploaded images through `/api/files/`, so the bucket does not need public access or browser CORS rules.
5. Create an AWS IAM identity for the deployed application. It needs:
   - `GetItem`, `PutItem`, `UpdateItem`, `DeleteItem`, and `Scan` for the three DynamoDB tables.
   - `GetObject` and `PutObject` for the S3 bucket.

Do not create or seed the DynamoDB tables through the application. BoutiqueFlow expects the tables to already exist.

## 2. Prepare the repository

1. Push the project to GitHub, GitLab, or Bitbucket.
2. Confirm that the project contains a package lock file, such as `package-lock.json`.
3. From a local terminal, run:

   ```bash
   npm install
   npm run build
   ```

4. Fix any build errors before creating the Vercel deployment.

## 3. Import the project in Vercel

1. Open https://vercel.com and sign in.
2. Select **Add New**, then **Project**.
3. Import the repository containing BoutiqueFlow.
4. Verify the project settings:
   - Framework Preset: **Next.js**
   - Root Directory: repository root
   - Build Command: `npm run build`
   - Install Command: `npm install`
   - Node.js Version: **22** or newer
5. Do not deploy yet if environment variables have not been configured.

## 4. Add required environment variables

In the Vercel project, open **Settings**, **Environment Variables**, and add the following values.

| Variable | Required | Description |
|---|---:|---|
| `AWS_REGION` | Yes | AWS region containing the DynamoDB tables and S3 bucket |
| `DYNAMODB_ORDERS_TABLE` | Yes | Name of the orders DynamoDB table |
| `DYNAMODB_CUSTOMERS_TABLE` | Yes | Name of the customers DynamoDB table |
| `DYNAMODB_SETTINGS_TABLE` | Yes | Name of the settings DynamoDB table |
| `S3_BUCKET` | Yes | Name of the private S3 bucket |
| `AWS_ACCESS_KEY_ID` | Optional | Static AWS access key ID |
| `AWS_SECRET_ACCESS_KEY` | Optional | Static AWS secret access key |
| `GEMINI_API_KEY` | Optional | API key for Gemini Vision OCR |
| `GEMINI_MODEL` | Optional | Gemini model override |
| `WHATSAPP_ACCESS_TOKEN` | Optional | WhatsApp Business Cloud API access token |
| `WHATSAPP_PHONE_NUMBER_ID` | Optional | WhatsApp phone number ID |
| `WHATSAPP_GRAPH_API_VERSION` | Optional | Graph API version; defaults to `v27.0` |
| `WHATSAPP_RECEIPT_TEMPLATE_NAME` | Optional | Approved WhatsApp document template name |
| `WHATSAPP_RECEIPT_TEMPLATE_LANGUAGE` | Optional | Template language; defaults to `en` |

For every variable, choose the deployment environments that need it: Production, Preview, and/or Development.

### AWS credentials

Prefer an AWS IAM role or workload-based credentials supported by the deployment environment.

If Vercel cannot use an IAM role, create a restricted IAM user and add `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` as encrypted Vercel environment variables. Do not put credentials in source files or commit them to Git.

### Secrets and OCR

For Gemini OCR, add `GEMINI_API_KEY` to Vercel. You can also override the OCR model with `GEMINI_MODEL`; otherwise the application uses its default model.

For WhatsApp receipt PDF sending, configure `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`. Add the template variables when the approved WhatsApp utility template is needed outside the 24-hour messaging window.

## 5. Deploy

1. Return to the Vercel project overview.
2. Select **Deploy** or trigger the deployment from a Git push.
3. Open **Deployments** and wait for the build and deployment to finish.
4. Open the assigned `*.vercel.app` URL.

After changing environment variables, redeploy the project. Environment variables added after a deployment do not change the existing deployment.

## 6. Verify the hosted application

Check the following after deployment:

1. The home page opens without a configuration error.
2. An order can be created and saved.
3. A customer can be opened and updated.
4. A slip or design image can be uploaded.
5. The uploaded image can be viewed through the application.
6. OCR works if `GEMINI_API_KEY` is configured.
7. WhatsApp receipt sending works if the WhatsApp variables are configured.

If an API route reports missing AWS configuration, verify all required DynamoDB and S3 environment variables and redeploy.

## 7. Add a custom domain

1. In the Vercel project, open **Settings**, then **Domains**.
2. Add the domain or subdomain.
3. Add the DNS records displayed by Vercel at the domain provider.
4. Wait for DNS verification and TLS provisioning.

## 8. Ongoing deployments

Git pushes to the production branch create production deployments when the project's Git settings are configured for it. Pull requests and other branches create preview deployments.

Existing DynamoDB records and local uploaded images are not migrated automatically. Production data and images must be moved from the old environment to DynamoDB and S3 separately before switching traffic.
