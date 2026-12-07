# S3 Setup Guide for BoutiqueFlow

> For the current single-business login and AWS configuration, see [setup_tenent.md](./setup_tenent.md). This guide covers creating the private image bucket.

This guide creates the private AWS S3 bucket used to store uploaded slip, design, and customer images.

The BoutiqueFlow S3 bucket name is:

```text
boquite-shop
```

BoutiqueFlow does not expose the S3 bucket directly. The application uploads images to S3 and serves them through `/api/files/[filename]`.

The application needs these S3 actions:

- `s3:PutObject` to upload images
- `s3:GetObject` to load and display uploaded images

## 1. Prepare AWS

1. Sign in to the AWS Console at https://console.aws.amazon.com/.
2. In the top-right region menu, select the region used by DynamoDB.
3. For the recommended Mumbai setup, use `ap-south-1`.
4. Record the region. It will be used in `AWS_REGION`.

The S3 bucket should be in the same region as the AWS DynamoDB tables and application deployment configuration.

## 2. Open Amazon S3

1. Enter **S3** in the AWS Console search box.
2. Open **Amazon S3**.
3. Select **Buckets**.

## 3. Create a private bucket

1. Select **Create bucket**.
2. Enter a globally unique bucket name.

Bucket names must:

- Be unique across all AWS accounts.
- Use lowercase letters.
- Use numbers and hyphens.
- Not use uppercase letters or spaces.

Example formats:

```text
boquite-shop
```
If this exact bucket already exists and belongs to the AWS account, use it instead of creating another bucket.

## 4. Configure bucket region

1. For **AWS Region**, select the same region used by DynamoDB.
2. For the India example, select `ap-south-1`.

Do not create the bucket in a different region and then configure the application with `ap-south-1`.

## 5. Block public access

Keep every public-access block option enabled:

- **Block all public access**
- **Block public ACLs**
- **Block public bucket policies**
- **Ignore public ACLs**

Select **Create bucket**.

The bucket does not need public access. BoutiqueFlow retrieves images from the server and serves them through the application's file route.

Do not make the bucket public to solve an upload or download error.

## 6. Record the bucket name

Open the created bucket and copy its exact name.

Set the same name in:

```dotenv
S3_BUCKET=boquite-shop
```

Bucket names are case-sensitive in configurations and must match exactly.

## 7. Confirm the application IAM identity

BoutiqueFlow uses the AWS credential provider chain. The AWS identity can be:

- An IAM user with access keys
- An IAM role attached to the deployed environment
- Temporary AWS credentials from a workload identity

For a beginner, a restricted IAM user with static access keys is currently the simplest option.

The application identity must be the identity specified in Vercel or AWS credentials.

Do not grant administrator permissions to the application.

## 8. Create an S3 IAM policy

1. Open **IAM** in the AWS Console.
2. Select **Policies**.
3. Select **Create policy**.
4. Open the **JSON** tab.
5. Replace the example bucket name and AWS account ID if required.

Use this policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "BoutiqueImageUpload",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject"
      ],
      "Resource": "arn:aws:s3:::boquite-shop/*"
    },
    {
      "Sid": "BoutiqueImageRead",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject"
      ],
      "Resource": "arn:aws:s3:::boquite-shop/*"
    }
  ]
}
```

This policy uses the configured bucket name `boquite-shop`. If AWS is using a different bucket name, replace both resource values with the exact bucket name.

Do not add a trailing slash to the bucket name.

Then:

1. Select **Next**.
2. Enter a policy name such as `BoutiqueS3ImageAccess`.
3. Select **Create policy**.

## 9. Attach the policy to the application IAM user

If the app uses an IAM user:

1. Open **IAM**.
2. Open **Users**.
3. Open the IAM user used by BoutiqueFlow.
4. Open **Permissions**.
5. Select **Add permissions**.
6. Select **Attach policies directly**.
7. Select `BoutiqueS3ImageAccess`.
8. Select **Add permissions**.

Keep the existing DynamoDB policy attached too.

The user now needs both:

- The DynamoDB policy
- The S3 image policy

If the app uses an IAM role, attach the same S3 policy to that role instead.

## 10. Configure local environment variables

Copy `.env.example` to `.env.local` if it does not already exist:

```powershell
Copy-Item .env.example .env.local
```

Set the S3 and AWS values in `.env.local`:

```dotenv
AWS_REGION=ap-south-1
S3_BUCKET=boquite-shop
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
```

Replace every example value with the real non-secret or secret value.

Do not commit `.env.local` or print credentials in chat, logs, screenshots, or source code.

## 11. Configure Vercel

1. Open the Vercel project.
2. Open **Settings**.
3. Open **Environment Variables**.
4. Add or update:

| Variable | Value |
|---|---|
| `AWS_REGION` | The S3 and DynamoDB region |
| `S3_BUCKET` | The exact private S3 bucket name |
| `AWS_ACCESS_KEY_ID` | The application IAM access key ID |
| `AWS_SECRET_ACCESS_KEY` | The application IAM secret access key |

5. Select the environments that need S3 access:
   - Production
   - Preview
   - Development
6. Save the variables.
7. Redeploy the Vercel project.

Environment variable changes do not update an already running deployment. Redeploy after saving.

## 12. Test the upload locally

1. Start the app:

```powershell
npm run dev
```

2. Open the local app.
3. Open an order form or slip upload screen.
4. Upload a small PNG or JPG.
5. Confirm that the image preview opens.

Then verify in AWS:

1. Open S3.
2. Open the configured bucket.
3. Confirm an image key with the expected customer, order, and image type appears.

Uploaded images use this S3 key format:

```text
customer_name_customer_id_order_id.ext
```

For example:

```text
Asha_Sharma_42_105_slip.jpg
Asha_Sharma_0_105_sketch.jpg
Asha_Sharma_0_105_cloth.jpg
```

- `customer_name` is sanitized for a safe filename.
- `customer_id` is `0` when a customer is not yet saved.
- `order_id` uses the existing numeric order ID for edits and the serial number for a new order.
- The final suffix is `_slip`, `_sketch`, or `_cloth`, depending on the upload.
- `ext` follows the uploaded image type.

Using the same customer, customer ID, and order ID overwrites the same S3 object. This is intentional for the single image key format.

## 13. Test the production upload

1. Open the Vercel production URL.
2. Upload a small test image.
3. Save or preview the associated order.
4. Confirm the image remains visible after a page refresh.
5. Open the S3 bucket and confirm the object exists.

Delete test objects from S3 after testing if they contain no real customer data.

## 14. Rotate static credentials

For static IAM access keys:

1. Create a second access key for the application IAM user.
2. Update `.env.local` or Vercel with the replacement key.
3. Restart or redeploy the app.
4. Test uploads.
5. Deactivate the old key.
6. Test again.
7. Delete the old key.

Never store both current and old credentials in source control.

## 15. Recommended production settings

### Versioning

Enable S3 bucket versioning if the organization may need recovery from accidental overwrites or deletions.

In the bucket:

1. Open **Properties**.
2. Open **Bucket Versioning**.
3. Select **Edit**.
4. Enable versioning.

### Lifecycle rules

Add lifecycle rules after defining retention requirements:

- Delete incomplete multipart uploads after a short period.
- Delete old noncurrent versions only after a retention decision.
- Do not create a lifecycle rule that deletes active customer images automatically.

### Encryption

Keep S3 default encryption enabled. SSE-S3 is suitable for most setups.

### Monitoring

Review CloudWatch or AWS CloudTrail if uploads or downloads fail unexpectedly.

## 16. Troubleshooting

### `AccessDenied` during upload

The IAM identity does not have `s3:PutObject`.

Check:

- The IAM user or role used by the app has `BoutiqueS3ImageAccess`.
- The policy resource ends with `/*`.
- The policy bucket name exactly matches `S3_BUCKET`.
- The access key belongs to the policy's IAM user.
- Vercel was redeployed after credentials or environment variables changed.

### `NoSuchBucket`

The bucket name or AWS region is incorrect.

Check:

- `S3_BUCKET` has no extra spaces.
- The bucket exists in the AWS account.
- `AWS_REGION` matches the bucket region.

### `AccessDenied` during image display

The app has upload access but not read access.

Add `s3:GetObject` to the IAM policy for:

```text
arn:aws:s3:::boquite-shop/*
```

### `ExpiredToken`

The application is using temporary credentials that expired.

Use an IAM role or refresh the configured temporary credentials.

For static IAM access keys, verify that the access key and secret key are paired and active.

### Existing public bucket configuration

There is no need to remove public access only for the app to work.

For the private setup:

1. Keep **Block all public access** enabled.
2. Keep public ACLs and public bucket policies blocked.
3. Use server-side AWS credentials.
4. Verify that the app has `PutObject` and `GetObject`.

### Upload response is 500

Check the application logs for the first AWS error.

The route logs an AWS error such as `AccessDenied`, `NoSuchBucket`, or credential failure. Fix the AWS configuration before changing the upload code.
