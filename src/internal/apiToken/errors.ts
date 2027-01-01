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
