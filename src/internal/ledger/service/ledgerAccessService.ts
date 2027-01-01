import type { CurrentLedgerRole } from "internal/ledger/entity/currentLedger";
import { ledgerAccessErrorMessages } from "internal/ledger/errors/ledgerAccess";
import type { LedgerSettingsRepository } from "internal/ledger/repository/ledgerSettingsRepository";
import { NotFoundError } from "internal/shared/errors/appError";

export type GetActiveLedgerMemberRoleInput = {
  ledgerId: string;
  userId: string;
};

export type VerifiedLedgerMember = GetActiveLedgerMemberRoleInput & {
  role: CurrentLedgerRole;
};

/** 供其他业务模块使用的账本访问窄接口。 */
export interface LedgerAccessService {
  getActiveMemberRole(
    input: GetActiveLedgerMemberRoleInput,
  ): Promise<CurrentLedgerRole | null>;
}

export async function requireActiveLedgerMemberRole(
  service: LedgerAccessService,
  input: GetActiveLedgerMemberRoleInput,
): Promise<CurrentLedgerRole> {
  const role = await service.getActiveMemberRole(input);

  if (!role) {
    throw new NotFoundError(
      "ledger_invalid",
      ledgerAccessErrorMessages.ledgerInaccessible,
    );
  }

  return role;
}

/**
 * 服务实例随请求级 Container 创建，因此这里只在单次请求内缓存「有权限」的
 * 判定结果：数据导入一个批次会对同一账本重复调用上百次权限检查，每次都是
 * 两个数据库往返。无权限（null）与查询失败都不缓存，随后仍会重新查询。
 */
export function createLedgerAccessService(
  ledgerSettingsRepository: LedgerSettingsRepository,
  /**
   * 本次请求已经确认过的成员身份（当前账本读取时已核对「有效成员 + 账本有效」），
   * 各业务模块的权限检查直接用它，不再每个模块各查一轮数据库。
   */
  verifiedMember?: VerifiedLedgerMember,
): LedgerAccessService {
  const activeRoleByLedgerAndUser = new Map<string, CurrentLedgerRole>(
    verifiedMember
      ? [
          [
            `${verifiedMember.ledgerId}:${verifiedMember.userId}`,
            verifiedMember.role,
          ],
        ]
      : [],
  );

  return {
    async getActiveMemberRole({ ledgerId, userId }) {
      const cacheKey = `${ledgerId}:${userId}`;
      const cachedRole = activeRoleByLedgerAndUser.get(cacheKey);
      if (cachedRole) return cachedRole;

      const [role, isLedgerActive] = await Promise.all([
        ledgerSettingsRepository.getMemberRole(ledgerId, userId),
        ledgerSettingsRepository.isLedgerActive(ledgerId),
      ]);

      if (!role || !isLedgerActive) return null;
      activeRoleByLedgerAndUser.set(cacheKey, role);
      return role;
    },
  };
}
