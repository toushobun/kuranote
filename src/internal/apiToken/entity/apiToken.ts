/** 令牌有效期选项；never = 永久有效。 */
export const apiTokenLifetimes = ["never", "30d", "1y"] as const;
export type ApiTokenLifetime = (typeof apiTokenLifetimes)[number];

/** 令牌列表的一项（不含令牌原文）。 */
export type ApiTokenSummary = {
  canWrite: boolean;
  createdAt: string;
  expiresAt: string | null;
  id: string;
  lastUsedAt: string | null;
  ledgerId: string;
  name: string;
  revokedAt: string | null;
  tokenPrefix: string;
};

/** 刚生成的令牌：原文只在这一次返回。 */
export type CreatedApiToken = ApiTokenSummary & { token: string };

/** 令牌认证结果。 */
export type AuthenticatedApiToken = {
  canWrite: boolean;
  ledgerId: string;
  tokenId: string;
  userId: string;
};
