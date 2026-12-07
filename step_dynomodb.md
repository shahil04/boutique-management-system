# DynamoDB Setup Guide for Beginners

> For the current single-business login and AWS configuration, see [setup_tenent.md](./setup_tenent.md). This guide covers the existing single-business DynamoDB table setup.

This guide explains how to create the DynamoDB database used by BoutiqueFlow. It starts at AWS account setup and ends with a working Vercel deployment.

BoutiqueFlow needs three DynamoDB tables:

| Table | Partition key | Data type | Purpose |
|---|---|---|---|
| Orders | `id` | Number | Stores tailoring orders |
| Customers | `id` | Number | Stores customer records |
| Settings | `key` | String | Stores shop settings and ID counters |

Do not create the tables inside the application. BoutiqueFlow expects them to exist first.

## 1. Prepare an AWS account

1. Open https://aws.amazon.com/.
2. Select **Create an AWS Account**.
3. Enter an email address and choose a strong account password.
4. Complete identity and billing verification.
5. Add a payment method.
6. Sign in at https://console.aws.amazon.com/.

AWS may ask for an identity verification call or payment authorization. The account owner must complete this before AWS services can be used.

### Protect the AWS account

Before creating database resources:

1. Open **IAM**.
2. Enable MFA for the root AWS account.
3. Do not use the root account for normal application work.
4. Create a separate IAM administrator account for AWS management.

Use the root account only for account-level tasks such as billing or closing the account.

## 2. Choose an AWS region

The DynamoDB tables and S3 bucket must be in the same region.

For India, `ap-south-1` (Asia Pacific, Mumbai) is a common choice.

Choose a region close to the people using the application. Record the region because it must also be added to the application:

```dotenv
AWS_REGION=ap-south-1
```

Region and table names are permanent configuration values. Changing the region later does not move existing data.

## 3. Open DynamoDB

1. Sign in to the AWS Console.
2. Select the region from the top-right region menu.
3. In the search bar at the top, enter **DynamoDB**.
4. Open **DynamoDB**.
5. In the left menu, select **Tables**.

Only create tables in the region selected at the top-right of the AWS Console.

## 4. Create the orders table

1. Select **Create table**.
2. Enter a table name, for example:

   ```text
   boutique-orders
   ```

3. For **Partition key**, enter:

   ```text
   id
   ```

4. Set the partition key type to **Number**.
5. Leave **Sort key** unchecked.
6. Under **Table settings**, select **Customize settings**.
7. Select **On-demand** capacity.
8. Leave encryption set to the AWS owned key unless the organization requires AWS KMS.
9. Enable the following production safeguards if available:
   - **Deletion protection**
   - **Point-in-time recovery**
10. Review the settings and select **Create table**.
11. Wait until the table status becomes **Active**.

The orders table partition key must be exactly:

```text
id
```

It must use the **Number** data type.

## 5. Create the customers table

1. Return to **Tables**.
2. Select **Create table**.
3. Enter a table name, for example:

   ```text
   boutique-customers
   ```

4. Enter partition key:

   ```text
   id
   ```

5. Set the partition key type to **Number**.
6. Leave **Sort key** unchecked.
7. Select **Customize settings**.
8. Select **On-demand** capacity.
9. Enable **Deletion protection**.
10. Enable **Point-in-time recovery**.
11. Select **Create table**.
12. Wait until the status is **Active**.

The customers table partition key must use **Number**, not **String**.

## 6. Create the settings table

1. Return to **Tables**.
2. Select **Create table**.
3. Enter a table name, for example:

   ```text
   boutique-settings
   ```

4. Enter partition key:

   ```text
   key
   ```

5. Set the partition key type to **String**.
6. Leave **Sort key** unchecked.
7. Select **Customize settings**.
8. Select **On-demand** capacity.
9. Enable **Deletion protection**.
10. Enable **Point-in-time recovery**.
11. Select **Create table**.
12. Wait until the status is **Active**.

This table stores shop settings and ID counters. The application creates counter records automatically.

## 7. Confirm the table configuration

Open each table and check:

| Table name | Partition key | Type |
|---|---|---|
| `boutique-orders` | `id` | Number |
| `boutique-customers` | `id` | Number |
| `boutique-settings` | `key` | String |

Replace the names above with the names you created.

On the table overview:

1. Open **Exports and streams** if needed and confirm the table exists.
2. Open **Additional settings**.
3. Confirm **Deletion protection** is enabled for production tables.
4. Confirm **Point-in-time recovery** is enabled.

Do not change the partition key after records have been added. DynamoDB cannot change a table partition key in place.

## 8. Create an application IAM user

The application needs AWS credentials to access DynamoDB.

For Vercel, a restricted static IAM credential pair is the simplest option for a beginner. AWS IAM role federation is also possible but requires additional setup.

1. Open **IAM** in the AWS Console.
2. In the left menu, select **Users**.
3. Select **Create user**.
4. Enter a name such as:

   ```text
   boutique-vercel-app
   ```

5. Do not enable AWS Management Console access.
6. Continue to **Next**.
7. Select **Attach policies directly**.
8. Select **Create policy**.

The policy should grant DynamoDB access only to the three tables.

## 9. Create a restricted DynamoDB policy

In the new policy editor:

1. Select the **JSON** tab.
2. Copy the policy below.
3. Replace the example table names and AWS account ID.

Get the AWS account ID from the top-right AWS account menu.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "BoutiqueDynamoDBTables",
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Scan"
      ],
      "Resource": [
        "arn:aws:dynamodb:ap-south-1:ACCOUNT_ID:table/boutique-orders",
        "arn:aws:dynamodb:ap-south-1:ACCOUNT_ID:table/boutique-customers",
        "arn:aws:dynamodb:ap-south-1:ACCOUNT_ID:table/boutique-settings"
      ]
    }
  ]
}
```

Replace:

- `ap-south-1` with the selected AWS region
- `ACCOUNT_ID` with the 12-digit AWS account ID
- Table names with the exact DynamoDB table names

Then:

1. Select **Next**.
2. Enter a policy name such as `BoutiqueDynamoDBAccess`.
3. Select **Create policy**.
4. Return to the IAM user creation page.
5. Refresh the policy list.
6. Select `BoutiqueDynamoDBAccess`.
7. Select **Next**.
8. Review and select **Create user**.

## 10. Create access keys

1. Open the new IAM user.
2. Open **Security credentials**.
3. Under **Access keys**, select **Create access key**.
4. Choose **Application running outside AWS**.
5. Select **Next**.
6. Add a description such as `BoutiqueFlow Vercel production`.
7. Select **Create access key**.

AWS shows:

- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`

Copy both values immediately and store them in a password manager.

Never place credentials in:

- Source code
- Git commits
- Screenshots
- Markdown files
- Public chat messages

AWS does not show the secret access key again. If it is lost, delete the old key and create a replacement.

## 11. Configure the project locally

In the BoutiqueFlow project directory:

1. Copy `.env.example` to `.env.local`.
2. Set the DynamoDB values:

```dotenv
AWS_REGION=ap-south-1
DYNAMODB_ORDERS_TABLE=boutique-orders
DYNAMODB_CUSTOMERS_TABLE=boutique-customers
DYNAMODB_SETTINGS_TABLE=boutique-settings
AWS_ACCESS_KEY_ID=replace-with-the-created-access-key
AWS_SECRET_ACCESS_KEY=replace-with-the-created-secret-key
```

Do not commit `.env.local`.

Then start the app:

```bash
npm install
npm run dev
```

Open the local application in a browser.

## 12. Test DynamoDB locally

Create a test order or customer in the application.

Then:

1. Open the AWS Console.
2. Open **DynamoDB**.
3. Open **Tables**.
4. Open the orders or customers table.
5. Select **Explore table items**.
6. Confirm the test record appears.

Open the settings table and confirm it contains counter records after a new order or customer is created:

```text
counter#orders
counter#customers
```

The application creates these counter records automatically. They do not need to be created manually.

The first counter value should be `1`. Each new order or customer increases the matching counter.

## 13. Add the values to Vercel

1. Open the Vercel project.
2. Open **Settings**.
3. Open **Environment Variables**.
4. Add these variables:

| Variable | Example |
|---|---|
| `AWS_REGION` | `ap-south-1` |
| `DYNAMODB_ORDERS_TABLE` | `boutique-orders` |
| `DYNAMODB_CUSTOMERS_TABLE` | `boutique-customers` |
| `DYNAMODB_SETTINGS_TABLE` | `boutique-settings` |
| `AWS_ACCESS_KEY_ID` | The IAM access key ID |
| `AWS_SECRET_ACCESS_KEY` | The IAM secret access key |

5. For each variable, select **Production**.
6. Select **Preview** too if preview deployments must access DynamoDB.
7. Save every variable.
8. Redeploy the project.

Changing environment variables does not change an already running deployment. A redeployment is required.

## 14. Verify the production deployment

1. Open the Vercel production URL.
2. Confirm that the home page loads.
3. Create a test order.
4. Refresh the page.
5. Confirm that the order remains visible.
6. Open DynamoDB **Explore table items**.
7. Confirm the production record is present.

Do not use test customer details in production. Use the application's real data policy and isolated test resources whenever possible.

## 15. Recommended production operations

### Backups

Enable point-in-time recovery on all three DynamoDB tables. It helps restore a table to a point in time after accidental data changes or deletions.

### Access rotation

Rotate static AWS access keys regularly.

To rotate credentials:

1. Create a replacement access key.
2. Update Vercel with the replacement key.
3. Redeploy.
4. Confirm the deployment works.
5. Deactivate and then delete the old key.

### Least privilege

Only grant the DynamoDB actions used by the application:

- `GetItem`
- `PutItem`
- `UpdateItem`
- `DeleteItem`
- `Scan`

Do not attach broad AWS administrator or DynamoDB full-access policies to the application identity.

### Monitoring

Enable AWS CloudWatch alarms for:

- DynamoDB throttled requests
- DynamoDB system errors
- Unexpected read or write spikes

Review Vercel function logs if API requests return server errors.

### Deleting resources

Do not delete a production DynamoDB table unless the data has been backed up and the retention requirements allow deletion.

To delete a table:

1. Disable deletion protection.
2. Create or verify a backup.
3. Open the table.
4. Select **Delete**.
5. Enter the table name to confirm.

## 16. Troubleshooting

### The app says AWS settings are missing

Confirm these variables are present:

```text
AWS_REGION
DYNAMODB_ORDERS_TABLE
DYNAMODB_CUSTOMERS_TABLE
DYNAMODB_SETTINGS_TABLE
```

Redeploy after adding or changing Vercel variables.

### Access denied

Check:

- The IAM policy contains the correct table ARNs.
- The AWS region in the policy is correct.
- The table names in the policy match the actual tables.
- The application is using the intended access keys.
- The access key was not deleted or deactivated.

### Resource not found

Check:

- Table names do not contain spelling or capitalization differences.
- All tables are in the AWS region configured in `AWS_REGION`.
- The table status is **Active**.

### Validation exception

Check the partition key settings:

- Orders: `id` must be Number.
- Customers: `id` must be Number.
- Settings: `key` must be String.

Do not change an existing table key schema. Create a replacement table and migrate data instead.

### Records do not appear

Check:

- The application is connected to the correct AWS account.
- The application region and table names match the AWS Console.
- The table is in the **Active** state.
- The Vercel deployment was redeployed after environment variables changed.
- AWS and Vercel logs show no credential or permission error.
