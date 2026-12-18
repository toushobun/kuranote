import { isLedgerCurrency } from "internal/ledger/entity/ledgerCurrency";
import type { LedgerSetup } from "internal/ledger/entity/ledgerSetup";
import type { LedgerCreateErrorCode } from "internal/ledger/errors/ledgerCreate";
import {
  ledgerSetupErrorCodes,
  ledgerSetupLoadErrorMessages,
  ledgerSetupWriteErrorMessages,
  type LedgerSetupErrorCode,
} from "internal/ledger/errors/ledgerSetup";
import { createLedgerRpcErrorMap } from "internal/ledger/repository/ledgerRepository";
import {
  parseStoredLedgerSetupDraft,
  type LedgerSetupDraft,
  type StoredLedgerSetupDraft,
} from "internal/ledger/schema/ledgerSetupDraft";
import type { LedgerSetupCompletionPayload } from "internal/ledger/util/ledgerSetupCompletionPayload";
import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";
import { findRpcBusinessError } from "internal/shared/supabase/rpcError";
import { isThemeColorKey } from "theme/themeColorTokens";
import {
  isLedgerSetupRegion,
  type LedgerSetupRegion,
} from "internal/ledger/entity/ledgerSetupTemplate/ledgerSetupTemplate";
import type { LedgerDefaultRootCategory } from "internal/ledger/entity/ledgerCreateDefaults";

export type LedgerSetupRpcErrorCode =
  | LedgerCreateErrorCode
  | LedgerSetupErrorCode;

export type LedgerSetupWriteResult =
  | { ok: true }
  | { ok: false; code: LedgerSetupRpcErrorCode };

export type PersistLedgerSetupResult =
  | { ok: true; updatedAt: string }
  | { ok: false; code: LedgerSetupRpcErrorCode };

export type PersistLedgerSetupCommand = {
  ledgerId: string;
  expectedUpdatedAt: string | null;
  name: string;
  baseCurrency: string;
  displayName: string;
  displayColor: string;
  livingRegion: LedgerSetupRegion;
  step: number;
  draft: LedgerSetupDraft;
  complete: boolean;
  payload: LedgerSetupCompletionPayload | null;
};

/** 数据库中的创建中账本。草稿为保存时的原样（各部分可能缺失），由 Service 补全。 */
export type LedgerSetupRecord = Omit<LedgerSetup, "draft"> & {
  storedDraft: StoredLedgerSetupDraft;
};

type LedgerDefaultRootCategoryRow = {
  icon_name: string;
  name: string;
  sort_order: number;
};

type LedgerSetupRow = {
  base_currency: string;
  ledger_id: string;
  ledger_name: string;
  setup_draft: unknown;
  setup_step: number;
  living_region: unknown;
};

const ledgerSetupRpcErrorMap = {
  ...createLedgerRpcErrorMap,
  ledger_setup_region_mismatch: ledgerSetupErrorCodes.regionMismatch,
  ledger_setup_region_required: ledgerSetupErrorCodes.regionRequired,
  ledger_setup_draft_invalid: ledgerSetupErrorCodes.draftInvalid,
  ledger_setup_draft_too_large: ledgerSetupErrorCodes.draftTooLarge,
  ledger_setup_has_members: ledgerSetupErrorCodes.hasMembers,
  ledger_setup_has_transactions: ledgerSetupErrorCodes.hasTransactions,
  ledger_setup_in_progress_exists: ledgerSetupErrorCodes.inProgressExists,
  ledger_setup_not_found: ledgerSetupErrorCodes.notFound,
  ledger_setup_not_in_progress: ledgerSetupErrorCodes.notInProgress,
  ledger_setup_payload_invalid: ledgerSetupErrorCodes.payloadInvalid,
  ledger_setup_step_invalid: ledgerSetupErrorCodes.stepInvalid,
  ledger_setup_conflict: ledgerSetupErrorCodes.conflict,
} as const satisfies Readonly<Record<string, LedgerSetupRpcErrorCode>>;

/**
 * 创建中账本的读写。向导写入经由 SECURITY DEFINER RPC，
 * owner 与创建中状态由数据库按 auth.uid() 校验。
 */
export interface LedgerSetupRepository {
  abandon(ledgerId: string): Promise<LedgerSetupWriteResult>;
  persist(input: PersistLedgerSetupCommand): Promise<PersistLedgerSetupResult>;
  /** userId 为当前登录用户，用于读取其在该账本中的显示名与个性色。 */
  findCurrentUserSetupLedger(userId: string): Promise<LedgerSetupRecord | null>;
  listDefaultRootCategories(): Promise<LedgerDefaultRootCategory[]>;
}

export function createSupabaseLedgerSetupRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): LedgerSetupRepository {
  return {
    async abandon(ledgerId) {
      const { error } = await supabase.rpc("abandon_ledger_setup", {
        p_ledger_id: ledgerId,
      });
      if (error) {
        const code = findRpcBusinessError(error, ledgerSetupRpcErrorMap);
        if (code) return { code, ok: false };

        logger.error("[ledger] failed to abandon ledger setup", {
          databaseCode: error.code,
          ledgerId,
        });
        throw toRepositoryError(
          "ledger_setup_abandon_failed",
          ledgerSetupWriteErrorMessages.abandonFailed,
        );
      }

      return { ok: true };
    },
    async persist(input) {
      const { data, error } = await supabase.rpc("commit_ledger_setup", {
        p_ledger_id: input.ledgerId,
        p_expected_updated_at: input.expectedUpdatedAt,
        p_name: input.name,
        p_base_currency: input.baseCurrency,
        p_display_name: input.displayName,
        p_display_color: input.displayColor,
        p_living_region: input.livingRegion,
        p_step: input.step,
        p_draft: input.draft,
        p_complete: input.complete,
        p_payload: input.payload,
      });
      if (error) {
        const code = findRpcBusinessError(error, ledgerSetupRpcErrorMap);
        if (code) return { ok: false, code };
        logger.error("[ledger] failed to commit ledger setup", {
          databaseCode: error.code,
          ledgerId: input.ledgerId,
        });
        throw toRepositoryError(
          "ledger_setup_commit_failed",
          input.complete
            ? ledgerSetupWriteErrorMessages.completeFailed
            : ledgerSetupWriteErrorMessages.draftSaveFailed,
        );
      }
      if (typeof data !== "string" || Number.isNaN(Date.parse(data))) {
        logger.error("[ledger] ledger setup commit returned invalid timestamp");
        throw toRepositoryError(
          "ledger_setup_commit_failed",
          ledgerSetupWriteErrorMessages.draftSaveFailed,
        );
      }
      return { ok: true, updatedAt: data };
    },

    async findCurrentUserSetupLedger(userId) {
      const { data, error } = await supabase.rpc(
        "get_current_user_setup_ledger",
      );

      if (error) {
        logger.error("[ledger] failed to load ledger setup", {
          databaseCode: error.code,
        });
        throw toRepositoryError(
          "ledger_setup_load_failed",
          ledgerSetupLoadErrorMessages.loadFailed,
        );
      }

      const rows: LedgerSetupRow[] = Array.isArray(data) ? data : [];
      const row = rows[0];
      if (!row) return null;

      // 草稿与乐观锁时间戳必须取自同一个行快照，避免并发写入夹在两次读取之间。
      const snapshotResult = await supabase
        .from("ledger")
        .select(
          "name, base_currency, living_region, setup_step, setup_draft, updated_at",
        )
        .eq("id", row.ledger_id)
        .eq("owner_user_id", userId)
        .eq("setup_status", "in_progress")
        .eq("is_archived", false)
        .maybeSingle();
      const snapshot = snapshotResult.data;
      if (snapshotResult.error || !snapshot?.updated_at) {
        logger.error("[ledger] failed to read setup snapshot", {
          databaseCode: snapshotResult.error?.code,
          ledgerId: row.ledger_id,
        });
        throw toRepositoryError(
          "ledger_setup_load_failed",
          ledgerSetupLoadErrorMessages.loadFailed,
        );
      }

      const storedDraft = parseStoredLedgerSetupDraft(snapshot.setup_draft);
      if (!storedDraft || !isLedgerCurrency(snapshot.base_currency)) {
        logger.error("[ledger] invalid ledger setup row", {
          ledgerId: row.ledger_id,
        });
        throw toRepositoryError(
          "ledger_setup_load_failed",
          ledgerSetupLoadErrorMessages.loadFailed,
        );
      }

      // owner 是创建中账本的 active 成员，可按 RLS 读取自己的显示设置。
      const displaySettingResult = await supabase
        .from("ledger_member_display_setting")
        .select("display_name, display_color")
        .eq("ledger_id", row.ledger_id)
        .eq("user_id", userId)
        .maybeSingle();

      if (displaySettingResult.error) {
        logger.error("[ledger] failed to load ledger setup display setting", {
          databaseCode: displaySettingResult.error.code,
          ledgerId: row.ledger_id,
        });
        throw toRepositoryError(
          "ledger_setup_load_failed",
          ledgerSetupLoadErrorMessages.loadFailed,
        );
      }

      // 创建中账本在创建时必定写入 owner 的显示设置；缺失或个性色不合法时视为数据异常。
      const displaySetting = displaySettingResult.data;
      if (!displaySetting || !isThemeColorKey(displaySetting.display_color)) {
        logger.error("[ledger] invalid ledger setup display setting", {
          ledgerId: row.ledger_id,
        });
        throw toRepositoryError(
          "ledger_setup_load_failed",
          ledgerSetupLoadErrorMessages.loadFailed,
        );
      }

      return {
        updatedAt: snapshot.updated_at,
        baseCurrency: snapshot.base_currency,
        livingRegion: isLedgerSetupRegion(snapshot.living_region)
          ? snapshot.living_region
          : null,
        displayColor: displaySetting.display_color,
        displayName: displaySetting.display_name,
        id: row.ledger_id,
        name: snapshot.name,
        step: snapshot.setup_step,
        storedDraft,
      };
    },

    async listDefaultRootCategories() {
      const { data, error } = await supabase.rpc(
        "get_ledger_default_root_categories",
      );

      if (error) {
        logger.error("[ledger] failed to load default root categories", {
          databaseCode: error.code,
        });
        throw toRepositoryError(
          "ledger_default_categories_load_failed",
          ledgerSetupLoadErrorMessages.defaultCategoriesLoadFailed,
        );
      }

      const rows: LedgerDefaultRootCategoryRow[] = Array.isArray(data)
        ? data
        : [];

      return [...rows]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(({ icon_name, name }) => ({ iconName: icon_name, name }));
    },
  };
}
