import {
  AppError,
  AuthenticationError,
  RateLimitError,
  RepositoryError,
} from "internal/shared/errors/appError";

/**
 * 后台导入（#1242）、记账后台上传（#1270）共用：网络、数据库、登录状态等临时问题
 * 重新执行可能成功；校验不通过、找不到分类等数据本身的问题需要用户先修改，不自动重试。
 */
export function isRetryableError(error: unknown) {
  return (
    !(error instanceof AppError) ||
    error instanceof RepositoryError ||
    error instanceof AuthenticationError ||
    error instanceof RateLimitError
  );
}
