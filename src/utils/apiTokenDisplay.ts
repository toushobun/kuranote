import { translate } from "i18n/translate";
import { serverFallbackTimeZone } from "config/dateTime";
import type { ApiTokenSummary } from "internal/apiToken";

export type ApiTokenStatus = "active" | "expired" | "revoked";

export function getApiTokenStatus(
  token: Pick<ApiTokenSummary, "expiresAt" | "revokedAt">,
  now = new Date(),
): ApiTokenStatus {
  if (token.revokedAt !== null) return "revoked";
  if (token.expiresAt !== null && new Date(token.expiresAt) <= now) {
    return "expired";
  }
  return "active";
}

const dateFormat = new Intl.DateTimeFormat("zh-CN", {
  day: "numeric",
  month: "numeric",
  timeZone: serverFallbackTimeZone,
  year: "numeric",
});

const dateTimeFormat = new Intl.DateTimeFormat("zh-CN", {
  day: "numeric",
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
  month: "numeric",
  timeZone: serverFallbackTimeZone,
});

function parts(format: Intl.DateTimeFormat, value: string) {
  return Object.fromEntries(
    format
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value]),
  );
}

/** 例：2027年12月24日。 */
export function formatApiTokenDate(value: string) {
  const p = parts(dateFormat, value);
  return translate("apiToken.date", {
    day: p.day,
    month: p.month,
    year: p.year,
  });
}

/** 例：12月24日 15:30。 */
export function formatApiTokenDateTime(value: string) {
  const p = parts(dateTimeFormat, value);
  return translate("apiToken.dateTime", {
    day: p.day,
    hour: p.hour,
    minute: p.minute,
    month: p.month,
  });
}

/** 列表第二行：账本 · 权限 · 到期日（永久有效不写）。 */
export function describeApiToken(
  token: ApiTokenSummary,
  ledgerName: string | undefined,
) {
  return [
    ledgerName,
    token.canWrite
      ? translate("apiToken.canWrite")
      : translate("apiToken.readOnly"),
    token.expiresAt
      ? translate("apiToken.expiresAt", {
          date: formatApiTokenDate(token.expiresAt),
        })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 列表第三行：令牌开头几位 · 上次使用时间。 */
export function describeApiTokenUsage(token: ApiTokenSummary) {
  return [
    `${token.tokenPrefix}…`,
    token.lastUsedAt
      ? translate("apiToken.lastUsed", {
          time: formatApiTokenDateTime(token.lastUsedAt),
        })
      : translate("apiToken.neverUsed"),
  ].join(" · ");
}
