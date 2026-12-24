import type { ApiTokenLifetime } from "internal/apiToken/entity/apiToken";

const dayMs = 24 * 60 * 60 * 1000;

/** 有效期选项换算成到期时间；永久有效返回 null。 */
export function resolveApiTokenExpiresAt(
  lifetime: ApiTokenLifetime,
  now: Date,
): string | null {
  if (lifetime === "never") return null;
  if (lifetime === "30d")
    return new Date(now.getTime() + 30 * dayMs).toISOString();
  const expiresAt = new Date(now);
  expiresAt.setUTCFullYear(expiresAt.getUTCFullYear() + 1);
  return expiresAt.toISOString();
}
