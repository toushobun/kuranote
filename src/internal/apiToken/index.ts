// 只导出浏览器端也能用的类型与常量；令牌认证中间件由 Master Router 直接引入。
export {
  apiTokenLifetimes,
  type ApiTokenLifetime,
  type ApiTokenSummary,
  type CreatedApiToken,
} from "internal/apiToken/entity/apiToken";
export {
  apiTokenActiveLimit,
  apiTokenErrorCodes,
  apiTokenErrorMessages,
  apiTokenNameMaxLength,
} from "internal/apiToken/errors";
