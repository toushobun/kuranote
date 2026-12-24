export const apiTokenNameMaxLength = 50;
/** 一个用户同时有效的令牌上限。 */
export const apiTokenActiveLimit = 20;

export const apiTokenErrorCodes = {
  activeLimitReached: "api_token_active_limit_reached",
  createFailed: "api_token_create_failed",
  invalid: "api_token_invalid",
  ledgerForbidden: "api_token_ledger_forbidden",
  loadFailed: "api_token_load_failed",
  nameInvalid: "api_token_name_invalid",
  notConfigured: "api_token_not_configured",
  notFound: "api_token_not_found",
  readOnly: "api_token_read_only",
  revokeFailed: "api_token_revoke_failed",
  routeForbidden: "api_token_route_forbidden",
  tokenRequired: "api_token_required",
} as const;

export const apiTokenErrorMessages = {
  activeLimitReached: `最多同时保留 ${apiTokenActiveLimit} 个令牌，请先作废不用的令牌。`,
  createFailed: "令牌生成失败，请稍后重试。",
  invalid: "API 令牌无效、已作废或已过期。",
  ledgerForbidden: "这个令牌不能操作该账本。",
  loadFailed: "令牌读取失败，请稍后重试。",
  nameInvalid: `请输入 1～${apiTokenNameMaxLength} 个字的名称。`,
  notConfigured: "服务器尚未启用 API 令牌。",
  notFound: "找不到这个令牌，可能已经作废。",
  readOnly: "这个令牌是只读的，不能记账。",
  revokeFailed: "令牌作废失败，请稍后重试。",
  routeForbidden: "API 令牌不能使用这个接口。",
  tokenRequired: "这个接口需要使用 API 令牌访问。",
} as const satisfies Record<keyof typeof apiTokenErrorCodes, string>;
