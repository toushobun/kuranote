import { readAllPages } from "internal/shared/supabase/readAllPages";
import type {
  MerchantEntryOptions,
  MerchantSummary,
} from "internal/merchant/entity/merchantSummary";
import {
  getMerchantErrorMessage,
  merchantErrorCodes,
  merchantLoadErrorMessages,
  merchantWriteErrorMessages,
  type MerchantErrorCode,
} from "internal/merchant/errors";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";
import {
  findRpcBusinessError,
  type RpcErrorLike,
} from "internal/shared/supabase/rpcError";
import {
  getMerchantSearchTexts,
  resolveMerchantDisplayName,
} from "utils/merchants";

type MerchantRow = {
  created_at: string;
  icon_url: string | null;
  id: string;
  name: string;
  note: string | null;
  sort_order: number;
  website_url: string | null;
};

type MerchantAliasRow = {
  alias: string;
  created_at: string;
  id: string;
  is_preferred: boolean;
  merchant_id: string;
  sort_order: number;
};

type MerchantSummaryRow = {
  icon_url: string | null;
  id: string;
  name: string;
};

type MerchantEntrySummaryRow = MerchantSummaryRow & {
  active_records: { id: string }[];
  note: string | null;
};
type MerchantEntrySummary = Omit<
  MerchantEntryOptions["merchants"][number],
  "tags"
>;

type MerchantTagRow = {
  icon: string;
  id: string;
  name: string;
  sort_order: number;
};

type MerchantRecordCountRow = { merchant_id: string; record_count: number };

type MerchantTagLinkRow = { merchant_id: string; tag_id: string };

type RpcBusinessError = {
  code: MerchantErrorCode;
  message: string;
  type:
    | "authentication"
    | "authorization"
    | "conflict"
    | "not_found"
    | "validation";
};

const merchantRpcBusinessErrors: Partial<
  Record<MerchantErrorCode, RpcBusinessError>
> = {
  [merchantErrorCodes.authRequired]: {
    code: merchantErrorCodes.authRequired,
    message: getMerchantErrorMessage(merchantErrorCodes.authRequired),
    type: "authentication",
  },
  [merchantErrorCodes.ledgerInvalid]: {
    code: merchantErrorCodes.ledgerInvalid,
    message: getMerchantErrorMessage(merchantErrorCodes.ledgerInvalid),
    type: "not_found",
  },
  [merchantErrorCodes.aliasInvalid]: {
    code: merchantErrorCodes.aliasInvalid,
    message: getMerchantErrorMessage(merchantErrorCodes.aliasInvalid),
    type: "validation",
  },
  [merchantErrorCodes.aliasDuplicate]: {
    code: merchantErrorCodes.aliasDuplicate,
    message: getMerchantErrorMessage(merchantErrorCodes.aliasDuplicate),
    type: "conflict",
  },
  [merchantErrorCodes.merchantTagInvalid]: {
    code: merchantErrorCodes.merchantTagInvalid,
    message: getMerchantErrorMessage(merchantErrorCodes.merchantTagInvalid),
    type: "validation",
  },
  [merchantErrorCodes.merchantOrderInvalid]: {
    code: merchantErrorCodes.merchantOrderInvalid,
    message: getMerchantErrorMessage(merchantErrorCodes.merchantOrderInvalid),
    type: "validation",
  },
  [merchantErrorCodes.merchantReorderFailed]: {
    code: merchantErrorCodes.merchantReorderFailed,
    message: getMerchantErrorMessage(merchantErrorCodes.merchantReorderFailed),
    type: "conflict",
  },
  [merchantErrorCodes.merchantSetInvalid]: {
    code: merchantErrorCodes.merchantSetInvalid,
    message: getMerchantErrorMessage(merchantErrorCodes.merchantSetInvalid),
    type: "conflict",
  },
  [merchantErrorCodes.merchantTagOrderInvalid]: {
    code: merchantErrorCodes.merchantTagOrderInvalid,
    message: getMerchantErrorMessage(
      merchantErrorCodes.merchantTagOrderInvalid,
    ),
    type: "validation",
  },
  [merchantErrorCodes.merchantTagReorderFailed]: {
    code: merchantErrorCodes.merchantTagReorderFailed,
    message: getMerchantErrorMessage(
      merchantErrorCodes.merchantTagReorderFailed,
    ),
    type: "conflict",
  },
  [merchantErrorCodes.merchantTagSetInvalid]: {
    code: merchantErrorCodes.merchantTagSetInvalid,
    message: getMerchantErrorMessage(merchantErrorCodes.merchantTagSetInvalid),
    type: "conflict",
  },
  [merchantErrorCodes.merchantMergeInvalid]: {
    code: merchantErrorCodes.merchantMergeInvalid,
    message: getMerchantErrorMessage(merchantErrorCodes.merchantMergeInvalid),
    type: "validation",
  },
  [merchantErrorCodes.merchantMergeNameInvalid]: {
    code: merchantErrorCodes.merchantMergeNameInvalid,
    message: getMerchantErrorMessage(
      merchantErrorCodes.merchantMergeNameInvalid,
    ),
    type: "validation",
  },
  [merchantErrorCodes.merchantMergeNoteTooLong]: {
    code: merchantErrorCodes.merchantMergeNoteTooLong,
    message: getMerchantErrorMessage(
      merchantErrorCodes.merchantMergeNoteTooLong,
    ),
    type: "validation",
  },
  [merchantErrorCodes.permissionDenied]: {
    code: merchantErrorCodes.permissionDenied,
    message: getMerchantErrorMessage(merchantErrorCodes.permissionDenied),
    type: "authorization",
  },
};

const merchantAccessBusinessErrorCodes = {
  auth_required: merchantErrorCodes.authRequired,
  permission_denied: merchantErrorCodes.permissionDenied,
} as const;

const merchantAliasWriteBusinessErrorCodes = {
  merchant_alias_invalid: merchantErrorCodes.aliasInvalid,
  merchant_alias_duplicate: merchantErrorCodes.aliasDuplicate,
  merchant_preferred_invalid: merchantErrorCodes.aliasInvalid,
  merchant_tag_link_invalid: merchantErrorCodes.merchantTagInvalid,
  merchant_tags_invalid: merchantErrorCodes.merchantTagInvalid,
} as const;

const merchantTagWriteBusinessErrorCodes = {
  merchant_tag_link_invalid: merchantErrorCodes.merchantTagInvalid,
  merchant_tags_invalid: merchantErrorCodes.merchantTagInvalid,
} as const;

const merchantReorderBusinessErrorCodes = {
  ledger_not_found: merchantErrorCodes.ledgerInvalid,
  merchant_order_invalid: merchantErrorCodes.merchantOrderInvalid,
  merchant_set_invalid: merchantErrorCodes.merchantSetInvalid,
  merchant_write_failed: merchantErrorCodes.merchantReorderFailed,
} as const;

const merchantMergeBusinessErrorCodes = {
  merchant_merge_invalid: merchantErrorCodes.merchantMergeInvalid,
  merchant_merge_name_invalid: merchantErrorCodes.merchantMergeNameInvalid,
  merchant_merge_note_too_long: merchantErrorCodes.merchantMergeNoteTooLong,
} as const;

const merchantTagReorderBusinessErrorCodes = {
  ledger_not_found: merchantErrorCodes.ledgerInvalid,
  merchant_tag_order_invalid: merchantErrorCodes.merchantTagOrderInvalid,
  merchant_tag_set_invalid: merchantErrorCodes.merchantTagSetInvalid,
  merchant_tag_write_failed: merchantErrorCodes.merchantTagReorderFailed,
} as const;

export type MerchantAliasData = {
  alias: string;
  created_at: string;
  id: string;
  is_preferred: boolean;
  merchant_id: string;
  sort_order: number;
};

export type MerchantData = {
  aliases: MerchantAliasData[];
  created_at: string;
  display_name: string;
  icon_url: string | null;
  id: string;
  name: string;
  note: string | null;
  sort_order: number;
  tags: MerchantTagData[];
  website_url: string | null;
};

export type MerchantTagData = {
  icon: string;
  id: string;
  merchant_count: number;
  name: string;
  sort_order: number;
};

export type ActiveMerchantListData = {
  merchants: MerchantData[];
  tags: MerchantTagData[];
};

export type CreateMerchantInput = {
  iconUrl: string | null;
  ledgerId: string;
  name: string;
  note: string | null;
  siteUrl: string | null;
  tagIds?: string[];
  userId: string;
};

export type UpdateMerchantInput = CreateMerchantInput & {
  merchantId: string;
  addedAliases: string[];
  archivedAliasIds: string[];
  preferredAlias: string | null;
};
export type ArchiveMerchantInput = {
  ledgerId: string;
  merchantId: string;
  userId: string;
};
export type MergeMerchantsInput = {
  ledgerId: string;
  name: string;
  sourceMerchantId: string;
  targetMerchantId: string;
};
export type SetPreferredMerchantAliasInput = {
  aliasId: string | null;
  ledgerId: string;
  merchantId: string;
};
export type CreateMerchantTagInput = {
  icon: string;
  ledgerId: string;
  name: string;
};
export type UpdateMerchantTagInput = {
  icon: string;
  ledgerId: string;
  name: string;
  tagId: string;
};

export interface MerchantRepository {
  listExportTagNames(
    ledgerId: string,
    merchantIds: string[],
  ): Promise<{ merchantId: string; name: string }[]>;
  archiveMerchant(input: ArchiveMerchantInput): Promise<boolean>;
  archiveTag(ledgerId: string, tagId: string): Promise<boolean>;
  createMerchant(input: CreateMerchantInput): Promise<string>;
  createTag(input: CreateMerchantTagInput): Promise<string>;
  findActiveAlias(aliasId: string): Promise<{ merchantId: string } | null>;
  findActiveMerchant(ledgerId: string, merchantId: string): Promise<boolean>;
  findActiveMerchantData(
    ledgerId: string,
    merchantId: string,
  ): Promise<MerchantData | null>;
  findActiveTag(
    ledgerId: string,
    tagId: string,
  ): Promise<MerchantTagData | null>;
  findSummariesByIds(
    ledgerId: string,
    merchantIds: string[],
  ): Promise<MerchantSummary[]>;
  listActive(ledgerId: string): Promise<ActiveMerchantListData>;
  listActiveSummaries(ledgerId: string): Promise<MerchantSummary[]>;
  listActiveSummariesWithTags(ledgerId: string): Promise<MerchantEntryOptions>;
  listActiveTagIds(ledgerId: string): Promise<string[]>;
  listActiveTags(ledgerId: string): Promise<MerchantTagData[]>;
  /** 各商家的有效记录笔数（没有记录的商家不在结果中）。 */
  listRecordCounts(ledgerId: string): Promise<Map<string, number>>;
  mergeMerchants(input: MergeMerchantsInput): Promise<boolean>;
  reorder(ledgerId: string, merchantIds: string[]): Promise<void>;
  reorderTags(ledgerId: string, tagIds: string[]): Promise<void>;
  setPreferredAlias(input: SetPreferredMerchantAliasInput): Promise<boolean>;
  updateMerchant(input: UpdateMerchantInput): Promise<boolean>;
  updateTag(input: UpdateMerchantTagInput): Promise<boolean>;
}

const merchantColumns =
  "id, name, website_url, icon_url, note, sort_order, created_at";
const merchantSummaryColumns = "id, name, icon_url";

function toMerchantData(row: MerchantRow): MerchantData {
  return {
    aliases: [],
    created_at: row.created_at,
    display_name: row.name,
    icon_url: row.icon_url,
    id: row.id,
    name: row.name,
    note: row.note,
    sort_order: row.sort_order,
    tags: [],
    website_url: row.website_url,
  };
}

function toMerchantTagData(row: MerchantTagRow): MerchantTagData {
  return { ...row, merchant_count: 0 };
}

function attachMerchantCounts(
  tags: MerchantTagData[],
  links: MerchantTagLinkRow[],
): MerchantTagData[] {
  const counts = new Map<string, number>();
  for (const link of links) {
    counts.set(link.tag_id, (counts.get(link.tag_id) ?? 0) + 1);
  }
  return tags.map((tag) => ({
    ...tag,
    merchant_count: counts.get(tag.id) ?? 0,
  }));
}

function attachMerchantTags<T extends { id: string }>(
  merchants: T[],
  tags: MerchantTagData[],
  links: MerchantTagLinkRow[],
): (T & { tags: MerchantTagData[] })[] {
  const tagIdsByMerchantId = new Map<string, Set<string>>();
  for (const link of links) {
    const tagIds = tagIdsByMerchantId.get(link.merchant_id) ?? new Set();
    tagIds.add(link.tag_id);
    tagIdsByMerchantId.set(link.merchant_id, tagIds);
  }
  return merchants.map((merchant) => ({
    ...merchant,
    tags: tags.filter((tag) =>
      tagIdsByMerchantId.get(merchant.id)?.has(tag.id),
    ),
  }));
}

function toMerchantAliasData(row: MerchantAliasRow): MerchantAliasData {
  return {
    alias: row.alias,
    created_at: row.created_at,
    id: row.id,
    is_preferred: row.is_preferred,
    merchant_id: row.merchant_id,
    sort_order: row.sort_order,
  };
}

function toMerchantSummary(row: MerchantSummaryRow): MerchantSummary {
  return {
    icon_url: row.icon_url,
    id: row.id,
    name: row.name,
  };
}

function attachMerchantAliases<T extends { id: string; name: string }>(
  merchants: T[],
  aliases: MerchantAliasData[],
): (T & { aliases: MerchantAliasData[]; display_name: string })[] {
  const aliasesByMerchantId = new Map<string, MerchantAliasData[]>();

  for (const alias of aliases) {
    const currentAliases = aliasesByMerchantId.get(alias.merchant_id) ?? [];
    currentAliases.push(alias);
    aliasesByMerchantId.set(alias.merchant_id, currentAliases);
  }

  return merchants.map((merchant) => {
    const merchantAliases = aliasesByMerchantId.get(merchant.id) ?? [];
    const preferredAlias = merchantAliases.find(
      (alias) => alias.is_preferred,
    )?.alias;

    return {
      ...merchant,
      aliases: merchantAliases,
      display_name: resolveMerchantDisplayName(merchant.name, preferredAlias),
    };
  });
}

function applyPreferredNames<T extends MerchantSummary>(
  merchants: T[],
  aliases: Array<{ alias: string; merchant_id: string }>,
): T[] {
  const preferredNameByMerchantId = new Map(
    aliases.map((alias) => [alias.merchant_id, alias.alias]),
  );

  return merchants.map((merchant) => ({
    ...merchant,
    name: resolveMerchantDisplayName(
      merchant.name,
      preferredNameByMerchantId.get(merchant.id),
    ),
  }));
}

export function createSupabaseMerchantRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): MerchantRepository {
  function fail(
    logMessage: string,
    code: string,
    publicMessage: string,
    fields: Record<string, unknown>,
    error: RpcErrorLike,
    conflictCode?: string,
    businessErrorCodes: Readonly<Record<string, MerchantErrorCode>> = {},
  ): never {
    logger.error(logMessage, {
      ...fields,
      databaseCode: error.code,
      databaseDetails: error.details,
      databaseMessage: error.message,
    });
    const businessErrorCode =
      findRpcBusinessError(error, merchantAccessBusinessErrorCodes) ??
      findRpcBusinessError(error, businessErrorCodes);
    const businessError = businessErrorCode
      ? merchantRpcBusinessErrors[businessErrorCode]
      : undefined;
    if (businessError?.type === "authentication") {
      throw new AuthenticationError(businessError.code, businessError.message);
    }
    if (businessError?.type === "authorization") {
      throw new AuthorizationError(businessError.code, businessError.message);
    }
    if (businessError?.type === "validation") {
      throw new ValidationError(businessError.code, businessError.message);
    }
    if (businessError?.type === "not_found") {
      throw new NotFoundError(businessError.code, businessError.message);
    }
    if (businessError) {
      throw new ConflictError(businessError.code, businessError.message);
    }
    if (error.code === "42501") {
      throw new AuthorizationError(
        merchantErrorCodes.permissionDenied,
        getMerchantErrorMessage(merchantErrorCodes.permissionDenied),
      );
    }
    if (error.code === "23505" && conflictCode) {
      throw new ConflictError(conflictCode, publicMessage);
    }
    throw toRepositoryError(code, publicMessage);
  }

  async function loadActiveAliases(ledgerId: string, merchantIds: string[]) {
    if (merchantIds.length === 0) return [];
    const { data, error } = await supabase
      .from("merchant_alias")
      .select("id, merchant_id, alias, is_preferred, sort_order, created_at")
      .in("merchant_id", merchantIds)
      .eq("is_archived", false)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      fail(
        "[merchant] failed to load merchant aliases",
        merchantErrorCodes.merchantAliasListFailed,
        getMerchantErrorMessage(merchantErrorCodes.merchantAliasReadFailed),
        { ledgerId, merchantCount: merchantIds.length },
        error,
      );
    }
    return ((data ?? []) as MerchantAliasRow[]).map(toMerchantAliasData);
  }

  async function loadPreferredAliases(merchantIds: string[]) {
    if (merchantIds.length === 0) return [];

    const { data, error } = await supabase
      .from("merchant_alias")
      .select("merchant_id, alias")
      .in("merchant_id", merchantIds)
      .eq("is_archived", false)
      .eq("is_preferred", true);

    if (error) {
      fail(
        "[merchant] failed to load preferred merchant aliases",
        merchantErrorCodes.merchantAliasListFailed,
        getMerchantErrorMessage(merchantErrorCodes.merchantAliasReadFailed),
        { merchantCount: merchantIds.length },
        error,
      );
    }
    return (data ?? []) as Array<{ alias: string; merchant_id: string }>;
  }

  async function loadActiveSummaries(
    ledgerId: string,
  ): Promise<MerchantSummary[]>;
  async function loadActiveSummaries(
    ledgerId: string,
    includeHistory: true,
  ): Promise<MerchantEntrySummary[]>;
  async function loadActiveSummaries(
    ledgerId: string,
    includeHistory = false,
  ): Promise<MerchantSummary[] | MerchantEntrySummary[]> {
    // 关联明细仅为每家取一条有效记录，已有部分索引支持存在性查询。
    const query = (
      includeHistory
        ? supabase
            .from("merchant")
            .select(
              "id, name, icon_url, note, active_records:transaction_record!transaction_record_merchant_same_ledger_fk(id)",
            )
            .eq("active_records.status", "active")
            .limit(1, { referencedTable: "active_records" })
        : supabase.from("merchant").select(merchantSummaryColumns)
    )
      .eq("ledger_id", ledgerId)
      .eq("is_archived", false)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    const { data, error } = await query;
    if (error) {
      fail(
        "[merchant] failed to load active merchant summaries",
        merchantErrorCodes.merchantListFailed,
        merchantLoadErrorMessages.listLoadFailed,
        { ledgerId },
        error,
      );
    }
    if (includeHistory) {
      const rows = (data ?? []) as MerchantEntrySummaryRow[];
      const aliases = await loadActiveAliases(
        ledgerId,
        rows.map((row) => row.id),
      );
      return attachMerchantAliases(rows, aliases).map((merchant) => ({
        ...toMerchantSummary(merchant),
        name: merchant.display_name,
        hasTransactions: merchant.active_records.length > 0,
        searchTexts: getMerchantSearchTexts(merchant),
      }));
    }
    const merchants = ((data ?? []) as MerchantSummaryRow[]).map(
      toMerchantSummary,
    );
    return applyPreferredNames(
      merchants,
      await loadPreferredAliases(merchants.map((merchant) => merchant.id)),
    );
  }

  async function loadActiveTags(ledgerId: string): Promise<MerchantTagData[]> {
    const { data, error } = await supabase
      .from("merchant_tags")
      .select("id, name, icon, sort_order")
      .eq("ledger_id", ledgerId)
      .eq("is_archived", false)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) {
      fail(
        "[merchant] failed to load merchant tags",
        merchantErrorCodes.merchantTagListFailed,
        getMerchantErrorMessage(merchantErrorCodes.merchantTagListFailed),
        { ledgerId },
        error,
      );
    }
    return ((data ?? []) as MerchantTagRow[]).map(toMerchantTagData);
  }

  async function loadActiveMerchantIds(ledgerId: string): Promise<string[]> {
    const { data, error } = await supabase
      .from("merchant")
      .select("id")
      .eq("ledger_id", ledgerId)
      .eq("is_archived", false);
    if (error) {
      fail(
        "[merchant] failed to load merchants for merchant tag counts",
        merchantErrorCodes.merchantTagListFailed,
        getMerchantErrorMessage(merchantErrorCodes.merchantTagListFailed),
        { ledgerId },
        error,
      );
    }
    return ((data ?? []) as Array<{ id: string }>).map(
      (merchant) => merchant.id,
    );
  }

  async function loadTagLinks(merchantIds: string[]) {
    if (merchantIds.length === 0) return [];
    const { data, error } = await supabase
      .from("merchant_tag_links")
      .select("merchant_id, tag_id")
      .in("merchant_id", merchantIds);
    if (error) {
      fail(
        "[merchant] failed to load merchant tag links",
        merchantErrorCodes.merchantTagListFailed,
        getMerchantErrorMessage(merchantErrorCodes.merchantTagListFailed),
        { merchantCount: merchantIds.length },
        error,
      );
    }
    return (data ?? []) as MerchantTagLinkRow[];
  }

  return {
    async listExportTagNames(ledgerId, merchantIds) {
      if (merchantIds.length === 0) return [];
      return readAllPages(async (offset, limit) => {
        const { data, error } = await supabase
          .from("merchant_tag_links")
          .select("merchant_id, merchant_tags!inner(name, ledger_id)")
          .in("merchant_id", merchantIds)
          .eq("merchant_tags.ledger_id", ledgerId)
          .order("merchant_id", { ascending: true })
          .order("tag_id", { ascending: true })
          .range(offset, offset + limit - 1);
        if (error) {
          fail(
            "[merchant] failed to load export tag names",
            merchantErrorCodes.merchantTagListFailed,
            getMerchantErrorMessage(merchantErrorCodes.merchantTagListFailed),
            { ledgerId },
            error,
          );
        }
        const rows = (data ?? []) as unknown as {
          merchant_id: string;
          merchant_tags: { name: string };
        }[];
        return rows.map((row) => ({
          merchantId: row.merchant_id,
          name: row.merchant_tags.name,
        }));
      });
    },

    async archiveMerchant(input) {
      const { error, count } = await supabase
        .from("merchant")
        .update(
          {
            archived_at: new Date().toISOString(),
            archived_by: input.userId,
            is_archived: true,
            updated_by: input.userId,
          },
          { count: "exact" },
        )
        .eq("id", input.merchantId)
        .eq("ledger_id", input.ledgerId)
        .eq("is_archived", false);

      if (error) {
        fail(
          "[merchant] failed to archive merchant",
          merchantErrorCodes.archiveFailed,
          getMerchantErrorMessage(merchantErrorCodes.archiveFailed),
          { ledgerId: input.ledgerId, merchantId: input.merchantId },
          error,
        );
      }
      return count === 1;
    },

    async archiveTag(ledgerId, tagId) {
      const { data, error } = await supabase.rpc("archive_merchant_tag", {
        p_ledger_id: ledgerId,
        p_tag_id: tagId,
      });
      if (error) {
        fail(
          "[merchant] failed to archive merchant tag",
          merchantErrorCodes.merchantTagArchiveFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantTagArchiveFailed),
          { ledgerId, tagId },
          error,
        );
      }
      return data === true;
    },

    async createMerchant(input) {
      const { data, error } = await supabase.rpc("create_merchant_with_tags", {
        p_icon_url: input.iconUrl,
        p_ledger_id: input.ledgerId,
        p_name: input.name,
        p_note: input.note,
        p_tag_ids: input.tagIds ?? [],
        p_website_url: input.siteUrl,
      });

      if (error) {
        fail(
          "[merchant] failed to create merchant",
          merchantErrorCodes.createFailed,
          merchantWriteErrorMessages.createFailed,
          { ledgerId: input.ledgerId },
          error,
          merchantErrorCodes.createFailed,
          merchantTagWriteBusinessErrorCodes,
        );
      }

      if (typeof data !== "string") {
        throw toRepositoryError(
          merchantErrorCodes.createFailed,
          merchantWriteErrorMessages.createFailed,
        );
      }
      return data;
    },

    async createTag(input) {
      const { data, error } = await supabase.rpc("create_merchant_tag", {
        p_icon: input.icon,
        p_ledger_id: input.ledgerId,
        p_name: input.name,
      });
      if (error) {
        fail(
          "[merchant] failed to create merchant tag",
          merchantErrorCodes.merchantTagCreateFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantTagCreateFailed),
          { ledgerId: input.ledgerId },
          error,
          merchantErrorCodes.merchantTagCreateFailed,
        );
      }

      if (typeof data !== "string") {
        throw toRepositoryError(
          merchantErrorCodes.merchantTagCreateFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantTagCreateFailed),
        );
      }
      return data;
    },

    async findActiveAlias(aliasId) {
      const { data, error } = await supabase
        .from("merchant_alias")
        .select("merchant_id")
        .eq("id", aliasId)
        .eq("is_archived", false)
        .maybeSingle();

      if (error) {
        fail(
          "[merchant] failed to load merchant alias",
          merchantErrorCodes.merchantAliasReadFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantAliasReadFailed),
          { aliasId },
          error,
        );
      }
      return data ? { merchantId: data.merchant_id } : null;
    },

    async findActiveMerchant(ledgerId, merchantId) {
      const { data, error } = await supabase
        .from("merchant")
        .select("id")
        .eq("id", merchantId)
        .eq("ledger_id", ledgerId)
        .eq("is_archived", false)
        .maybeSingle();

      if (error) {
        fail(
          "[merchant] failed to load merchant",
          merchantErrorCodes.merchantReadFailed,
          merchantLoadErrorMessages.loadFailed,
          { ledgerId, merchantId },
          error,
        );
      }
      return Boolean(data);
    },

    async findActiveMerchantData(ledgerId, merchantId) {
      const { data: merchantData, error: merchantError } = await supabase
        .from("merchant")
        .select(merchantColumns)
        .eq("id", merchantId)
        .eq("ledger_id", ledgerId)
        .eq("is_archived", false)
        .maybeSingle();

      if (merchantError) {
        fail(
          "[merchant] failed to load merchant details",
          merchantErrorCodes.merchantReadFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantReadFailed),
          { ledgerId, merchantId },
          merchantError,
        );
      }
      if (!merchantData) return null;

      const [{ data: aliasData, error: aliasError }, links] = await Promise.all(
        [
          supabase
            .from("merchant_alias")
            .select(
              "id, merchant_id, alias, is_preferred, sort_order, created_at",
            )
            .eq("merchant_id", merchantId)
            .eq("is_archived", false)
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false }),
          loadTagLinks([merchantId]),
        ],
      );

      if (aliasError) {
        fail(
          "[merchant] failed to load merchant detail aliases",
          merchantErrorCodes.merchantAliasListFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantAliasReadFailed),
          { ledgerId, merchantId },
          aliasError,
        );
      }

      const merchant = attachMerchantAliases(
        [toMerchantData(merchantData as MerchantRow)],
        ((aliasData ?? []) as MerchantAliasRow[]).map(toMerchantAliasData),
      );
      if (links.length === 0) return merchant[0]!;

      const { data: tagData, error: tagError } = await supabase
        .from("merchant_tags")
        .select("id, name, icon, sort_order")
        .eq("ledger_id", ledgerId)
        .eq("is_archived", false)
        .in(
          "id",
          links.map((link) => link.tag_id),
        )
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (tagError) {
        fail(
          "[merchant] failed to load merchant detail tags",
          merchantErrorCodes.merchantTagListFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantTagListFailed),
          { ledgerId, merchantId },
          tagError,
        );
      }
      const tags = ((tagData ?? []) as MerchantTagRow[]).map(toMerchantTagData);
      return attachMerchantTags(merchant, tags, links)[0]!;
    },

    async findActiveTag(ledgerId, tagId) {
      const { data, error } = await supabase
        .from("merchant_tags")
        .select("id, name, icon, sort_order")
        .eq("id", tagId)
        .eq("ledger_id", ledgerId)
        .eq("is_archived", false)
        .maybeSingle();
      if (error) {
        fail(
          "[merchant] failed to load merchant tag",
          merchantErrorCodes.merchantTagListFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantTagListFailed),
          { ledgerId, tagId },
          error,
        );
      }
      return data ? toMerchantTagData(data as MerchantTagRow) : null;
    },

    async findSummariesByIds(ledgerId, merchantIds) {
      if (merchantIds.length === 0) return [];

      const { data, error } = await supabase
        .from("merchant")
        .select(merchantSummaryColumns)
        .eq("ledger_id", ledgerId)
        .in("id", merchantIds);

      if (error) {
        fail(
          "[merchant] failed to load merchant summaries",
          merchantErrorCodes.merchantListFailed,
          merchantLoadErrorMessages.listLoadFailed,
          { ledgerId, merchantCount: merchantIds.length },
          error,
        );
      }
      const merchants = ((data ?? []) as MerchantSummaryRow[]).map(
        toMerchantSummary,
      );
      return applyPreferredNames(
        merchants,
        await loadPreferredAliases(merchants.map((merchant) => merchant.id)),
      );
    },

    async listActive(ledgerId) {
      const { data: merchantData, error: merchantError } = await supabase
        .from("merchant")
        .select(merchantColumns)
        .eq("ledger_id", ledgerId)
        .eq("is_archived", false)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (merchantError) {
        fail(
          "[merchant] failed to load merchants",
          merchantErrorCodes.merchantListFailed,
          merchantLoadErrorMessages.listLoadFailed,
          { ledgerId },
          merchantError,
        );
      }

      const merchants = ((merchantData ?? []) as MerchantRow[]).map(
        toMerchantData,
      );
      const merchantIds = merchants.map((merchant) => merchant.id);
      if (merchantIds.length === 0) {
        return { merchants, tags: await loadActiveTags(ledgerId) };
      }

      const [aliases, baseTags, tagLinks] = await Promise.all([
        loadActiveAliases(ledgerId, merchantIds),
        loadActiveTags(ledgerId),
        loadTagLinks(merchantIds),
      ]);

      const withAliases = attachMerchantAliases(merchants, aliases);
      const tags = attachMerchantCounts(baseTags, tagLinks);
      return {
        merchants: attachMerchantTags(withAliases, tags, tagLinks),
        tags,
      };
    },

    async listActiveSummaries(ledgerId) {
      return loadActiveSummaries(ledgerId);
    },

    async listActiveSummariesWithTags(ledgerId) {
      const [merchants, baseTags] = await Promise.all([
        loadActiveSummaries(ledgerId, true),
        loadActiveTags(ledgerId),
      ]);
      const links =
        baseTags.length === 0
          ? []
          : await loadTagLinks(merchants.map((merchant) => merchant.id));
      const tags = attachMerchantCounts(baseTags, links);
      return { merchants: attachMerchantTags(merchants, tags, links), tags };
    },

    async listActiveTagIds(ledgerId) {
      const { data, error } = await supabase
        .from("merchant_tags")
        .select("id")
        .eq("ledger_id", ledgerId)
        .eq("is_archived", false);
      if (error) {
        fail(
          "[merchant] failed to load active merchant tag ids",
          merchantErrorCodes.merchantTagListFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantTagListFailed),
          { ledgerId },
          error,
        );
      }
      return ((data ?? []) as Array<{ id: string }>).map((tag) => tag.id);
    },

    async listActiveTags(ledgerId) {
      const [tags, merchantIds] = await Promise.all([
        loadActiveTags(ledgerId),
        loadActiveMerchantIds(ledgerId),
      ]);
      if (tags.length === 0) return tags;
      return attachMerchantCounts(tags, await loadTagLinks(merchantIds));
    },

    async listRecordCounts(ledgerId) {
      const { data, error } = await supabase.rpc(
        "list_merchant_record_counts",
        { p_ledger_id: ledgerId },
      );
      if (error) {
        fail(
          "[merchant] failed to load merchant record counts",
          merchantErrorCodes.merchantMergeOptionsLoadFailed,
          getMerchantErrorMessage(
            merchantErrorCodes.merchantMergeOptionsLoadFailed,
          ),
          { ledgerId },
          error,
        );
      }
      const rows = (data ?? []) as MerchantRecordCountRow[];
      return new Map(rows.map((row) => [row.merchant_id, row.record_count]));
    },

    async mergeMerchants(input) {
      const { data, error } = await supabase.rpc("merge_merchants", {
        p_ledger_id: input.ledgerId,
        p_name: input.name,
        p_source_merchant_id: input.sourceMerchantId,
        p_target_merchant_id: input.targetMerchantId,
      });
      if (error) {
        fail(
          "[merchant] failed to merge merchants",
          merchantErrorCodes.merchantMergeFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantMergeFailed),
          {
            ledgerId: input.ledgerId,
            sourceMerchantId: input.sourceMerchantId,
            targetMerchantId: input.targetMerchantId,
          },
          error,
          merchantErrorCodes.merchantMergeFailed,
          merchantMergeBusinessErrorCodes,
        );
      }
      return data === true;
    },

    async reorder(ledgerId, merchantIds) {
      const { error } = await supabase.rpc("reorder_merchants", {
        p_ledger_id: ledgerId,
        p_merchant_ids: merchantIds,
      });
      if (error) {
        fail(
          "[merchant] failed to reorder merchants",
          merchantErrorCodes.merchantReorderFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantReorderFailed),
          { ledgerId },
          error,
          undefined,
          merchantReorderBusinessErrorCodes,
        );
      }
    },

    async reorderTags(ledgerId, tagIds) {
      const { error } = await supabase.rpc("reorder_merchant_tags", {
        p_ledger_id: ledgerId,
        p_tag_ids: tagIds,
      });
      if (error) {
        fail(
          "[merchant] failed to reorder merchant tags",
          merchantErrorCodes.merchantTagReorderFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantTagReorderFailed),
          { ledgerId },
          error,
          undefined,
          merchantTagReorderBusinessErrorCodes,
        );
      }
    },

    async setPreferredAlias(input) {
      const { data, error } = await supabase.rpc(
        "set_merchant_preferred_alias",
        {
          p_alias_id: input.aliasId,
          p_ledger_id: input.ledgerId,
          p_merchant_id: input.merchantId,
        },
      );

      if (error) {
        fail(
          "[merchant] failed to update preferred alias",
          merchantErrorCodes.aliasPreferredUpdateFailed,
          getMerchantErrorMessage(
            merchantErrorCodes.aliasPreferredUpdateFailed,
          ),
          {
            aliasId: input.aliasId,
            ledgerId: input.ledgerId,
            merchantId: input.merchantId,
          },
          error,
          merchantErrorCodes.aliasPreferredUpdateFailed,
        );
      }
      return data === true;
    },

    async updateMerchant(input) {
      const { data, error } = await supabase.rpc("update_merchant_with_tags", {
        p_added_aliases: input.addedAliases,
        p_archived_alias_ids: input.archivedAliasIds,
        p_preferred_alias: input.preferredAlias,
        p_icon_url: input.iconUrl,
        p_ledger_id: input.ledgerId,
        p_merchant_id: input.merchantId,
        p_name: input.name,
        p_note: input.note,
        p_tag_ids: input.tagIds ?? [],
        p_website_url: input.siteUrl,
      });

      if (error) {
        fail(
          "[merchant] failed to update merchant",
          merchantErrorCodes.updateFailed,
          merchantWriteErrorMessages.updateFailed,
          { ledgerId: input.ledgerId, merchantId: input.merchantId },
          error,
          merchantErrorCodes.updateFailed,
          merchantAliasWriteBusinessErrorCodes,
        );
      }
      return data === true;
    },

    async updateTag(input) {
      const { error, count } = await supabase
        .from("merchant_tags")
        .update({ icon: input.icon, name: input.name }, { count: "exact" })
        .eq("id", input.tagId)
        .eq("ledger_id", input.ledgerId)
        .eq("is_archived", false);
      if (error) {
        fail(
          "[merchant] failed to update merchant tag",
          merchantErrorCodes.merchantTagUpdateFailed,
          getMerchantErrorMessage(merchantErrorCodes.merchantTagUpdateFailed),
          { ledgerId: input.ledgerId, tagId: input.tagId },
          error,
          merchantErrorCodes.merchantTagUpdateFailed,
        );
      }
      return count === 1;
    },
  };
}
