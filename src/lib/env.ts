export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return {
    url: url || "",
    anonKey: anonKey || "",
    isConfigured: Boolean(url && anonKey),
  };
}

export function getSupabaseServiceRoleKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not configured. Check your environment variables."
    );
  }
  return key;
}

export function getR2Env() {
  const accountId = process.env.R2_ACCOUNT_ID || "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || "";
  const bucketName = process.env.R2_BUCKET_NAME || "";
  const endpoint =
    process.env.R2_ENDPOINT ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "");

  const b2Match = endpoint.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/i);
  const region = process.env.S3_REGION || (b2Match ? b2Match[1] : "auto");

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    endpoint,
    region,
    isConfigured: Boolean(
      accessKeyId && secretAccessKey && bucketName && endpoint
    ),
  };
}

export function getAppConfig() {
  const retentionDays = Number(process.env.NOMORE_TRASH_RETENTION_DAYS || "30");
  const defaultQuotaBytes = Number(
    process.env.NOMORE_DEFAULT_QUOTA_BYTES || String(5 * 1024 * 1024 * 1024)
  );
  return {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    trashRetentionDays:
      Number.isFinite(retentionDays) && retentionDays > 0 ? retentionDays : 30,
    defaultQuotaBytes:
      Number.isFinite(defaultQuotaBytes) && defaultQuotaBytes > 0
        ? defaultQuotaBytes
        : 5 * 1024 * 1024 * 1024,
  };
}
