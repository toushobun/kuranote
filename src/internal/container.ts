import { createDailyExchangeRateRepository } from "internal/exchangeRate/repository/dailyExchangeRateRepository";
import { createDailyExchangeRateService } from "internal/exchangeRate/service/dailyExchangeRateService";
import { createMerchantEntryQueryService } from "internal/transaction/service/merchantEntryQueryService";
import { createMerchantEntryRepository } from "internal/transaction/repository/merchantEntryRepository";
import { createReceiptAiService } from "internal/transaction/service/receiptAiService";
import { createGeminiReceiptClient } from "internal/transaction/util/geminiReceiptClient";
import { receiptAiDefaultModel } from "config/receiptAi";
import { createMerchantPresetRepository } from "internal/merchant/repository/merchantPresetRepository";
import { createMerchantPresetService } from "internal/merchant/service/merchantPresetService";
import { getLedgerSetupTemplate } from "internal/ledger/entity/ledgerSetupTemplate/getLedgerSetupTemplate";
import { createAccountExportQueryService } from "internal/account/service/accountExportQueryService";
import { createMerchantExportQueryService } from "internal/merchant/service/merchantExportQueryService";
import { createTransactionExportQueryService } from "internal/transaction/service/transactionExportQueryService";
import { createDataExportService } from "internal/dataExport/service/dataExportService";
import { createSupabaseAccountRepository } from "internal/account/repository/accountRepository";
import { createAccountImportService } from "internal/account/service/accountImportService";
import { createCategoryImportService } from "internal/category/service/categoryImportService";
import { createSupabaseApiTokenRepository } from "internal/apiToken/repository/apiTokenRepository";
import { createApiTokenService } from "internal/apiToken/service/apiTokenService";
import { createSupabaseActivityLogRepository } from "internal/activityLog/repository/activityLogRepository";
import { createActivityLogService } from "internal/activityLog/service/activityLogService";
import { createSupabaseRecurringEntryRepository } from "internal/recurring/repository/recurringEntryRepository";
import { createRecurringEntryService } from "internal/recurring/service/recurringEntryService";
import { isRestDay } from "lib/holidays/holidayCalendar";
import { createDataImportExecutionService } from "internal/dataImport/service/dataImportExecutionService";
import { createSupabaseImportJobRepository } from "internal/dataImport/repository/importJobRepository";
import { createImportJobService } from "internal/dataImport/service/importJobService";
import type { CurrentLedger } from "internal/ledger";
import { createMerchantImportService } from "internal/merchant/service/merchantImportService";
import { createTransactionImportService } from "internal/transaction/service/transactionImportService";
import {
  createAccountService,
  type AccountQueryService,
} from "internal/account/service/accountService";
import { isGoogleAuthEnabled } from "internal/auth/googleAuthConfig";
import { createSupabaseAuthRepository } from "internal/auth/repository/authRepository";
import { createSupabaseAuthSecurityRepository } from "internal/auth/repository/authSecurityRepository";
import { createCloudflareTurnstileRepository } from "internal/auth/repository/turnstileRepository";
import { createAuthService } from "internal/auth/service/authService";
import { createSupabaseCategoryRepository } from "internal/category/repository/categoryRepository";
import {
  createCategoryService,
  type CategoryQueryService,
} from "internal/category/service/categoryService";
import { createSupabaseCurrentLedgerRepository } from "internal/ledger/repository/currentLedgerRepository";
import { createSupabaseLedgerInviteRepository } from "internal/ledger/repository/ledgerInviteRepository";
import { createSupabaseLedgerInvitePreviewRepository } from "internal/ledger/repository/ledgerInvitePreviewRepository";
import { createSupabaseLedgerPlaceholderMemberRepository } from "internal/ledger/repository/ledgerPlaceholderMemberRepository";
import { createSupabaseLedgerRepository } from "internal/ledger/repository/ledgerRepository";
import { createSupabaseLedgerSettingsRepository } from "internal/ledger/repository/ledgerSettingsRepository";
import { createSupabaseLedgerSetupRepository } from "internal/ledger/repository/ledgerSetupRepository";
import { createCurrentLedgerService } from "internal/ledger/service/currentLedgerService";
import {
  createLedgerAccessService,
  type VerifiedLedgerMember,
} from "internal/ledger/service/ledgerAccessService";
import { createLedgerInvitePreviewService } from "internal/ledger/service/ledgerInvitePreviewService";
import { createLedgerInviteService } from "internal/ledger/service/ledgerInviteService";
import { createLedgerPlaceholderMemberService } from "internal/ledger/service/ledgerPlaceholderMemberService";
import { createLedgerService } from "internal/ledger/service/ledgerService";
import { createLedgerSettingsService } from "internal/ledger/service/ledgerSettingsService";
import { createLedgerSetupService } from "internal/ledger/service/ledgerSetupService";
import { createSupabaseMerchantRepository } from "internal/merchant/repository/merchantRepository";
import {
  createMerchantService,
  type MerchantQueryService,
} from "internal/merchant/service/merchantService";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import { createSupabaseStatisticsRepository } from "internal/statistics/repository/statisticsRepository";
import { createStatisticsService } from "internal/statistics/service/statisticsService";
import { createSupabaseLinkedTransactionItemRepository } from "internal/transaction/repository/linkedTransactionItemRepository";
import { createSupabaseTransactionIncomeLinkRepository } from "internal/transaction/repository/transactionIncomeLinkRepository";
import { createSupabaseTransactionRepository } from "internal/transaction/repository/transactionRepository";
import { createSupabaseAttachmentStorageRepository } from "internal/transaction/repository/attachmentStorageRepository";
import { createTransactionAttachmentService } from "internal/transaction/service/transactionAttachmentService";
import { createLinkedTransactionItemService } from "internal/transaction/service/linkedTransactionItemService";
import { createLinkedTransactionEditService } from "internal/transaction/service/linkedTransactionEditService";
import { createTransactionDashboardQueryService } from "internal/transaction/service/transactionDashboardQueryService";
import { createTransactionService } from "internal/transaction/service/transactionService";
import { createSupabaseClientRequestRepository } from "internal/transaction/repository/clientRequestRepository";
import { createClientRequestService } from "internal/transaction/service/clientRequestService";
import { createSupabaseAvatarStorageRepository } from "internal/user/repository/avatarStorageRepository";
import { createSupabaseTemporaryMemoRepository } from "internal/user/repository/temporaryMemoRepository";
import { createSupabaseUserRepository } from "internal/user/repository/userRepository";
import { createTemporaryMemoService } from "internal/user/service/temporaryMemoService";
import { createUserService } from "internal/user/service/userService";

/**
 * 请求级依赖容器。Hono middleware 和 Server Component 都可以调用
 * createRequestContainer(dependencies) 得到同一形状的 Container，
 * 再直接调用目标模块的 Service——不经过内部 HTTP、不发起自请求。
 *
 * Container 只负责创建 Repository / Service 并完成依赖注入，
 * 不负责 URL、HTTP 状态码、数据库查询本身、业务逻辑、权限规则或缓存失效。
 *
 * 每个模块字段惰性求值：未被访问的模块不会创建对应的 Repository / Service。
 */
export type RequestContainer = {
  readonly exchangeRate: {
    readonly service: ReturnType<typeof createDailyExchangeRateService>;
  };
  readonly account: {
    readonly service: ReturnType<typeof createAccountService>;
  };
  readonly auth: {
    readonly service: ReturnType<typeof createAuthService>;
  };
  readonly ledger: {
    readonly service: ReturnType<typeof createLedgerService>;
    readonly currentLedgerService: ReturnType<
      typeof createCurrentLedgerService
    >;
    readonly settingsService: ReturnType<typeof createLedgerSettingsService>;
    readonly setupService: ReturnType<typeof createLedgerSetupService>;
    readonly inviteService: ReturnType<typeof createLedgerInviteService>;
    readonly placeholderMemberService: ReturnType<
      typeof createLedgerPlaceholderMemberService
    >;
    readonly invitePreviewService: ReturnType<
      typeof createLedgerInvitePreviewService
    >;
  };
  readonly category: {
    readonly service: ReturnType<typeof createCategoryService>;
  };
  readonly dataExport: {
    readonly service: ReturnType<typeof createDataExportService>;
  };
  readonly apiToken: {
    createService(userId: string): ReturnType<typeof createApiTokenService>;
  };
  readonly activityLog: {
    createService(
      ledgerId: string,
    ): ReturnType<typeof createActivityLogService>;
  };
  readonly recurring: {
    createService(
      currentLedger: CurrentLedger,
      userId: string,
    ): ReturnType<typeof createRecurringEntryService>;
  };
  readonly dataImport: {
    createExecutionService(
      currentLedger: CurrentLedger,
    ): ReturnType<typeof createDataImportExecutionService>;
    createImportJobService(
      currentLedger: CurrentLedger,
      userId: string,
    ): ReturnType<typeof createImportJobService>;
  };
  readonly merchant: {
    readonly presetService: ReturnType<typeof createMerchantPresetService>;
    readonly service: ReturnType<typeof createMerchantService>;
  };
  readonly statistics: {
    readonly service: ReturnType<typeof createStatisticsService>;
  };
  readonly transaction: {
    readonly attachmentService: ReturnType<
      typeof createTransactionAttachmentService
    >;
    readonly clientRequestService: ReturnType<
      typeof createClientRequestService
    >;
    readonly merchantEntryQueryService: ReturnType<
      typeof createMerchantEntryQueryService
    >;
    readonly receiptAiService: ReturnType<typeof createReceiptAiService>;
    readonly service: ReturnType<typeof createTransactionService>;
    readonly linkedTransactionEditService: ReturnType<
      typeof createLinkedTransactionEditService
    >;
    readonly linkedTransactionItemService: ReturnType<
      typeof createLinkedTransactionItemService
    >;
  };
  readonly user: {
    readonly service: ReturnType<typeof createUserService>;
    readonly temporaryMemoService: ReturnType<
      typeof createTemporaryMemoService
    >;
  };
};

export function createRequestContainer(
  dependencies: RequestDependencies,
  /** 调用方已确认的当前账本成员身份；传入后同一请求内的权限检查不再重复查库。 */
  {
    verifiedLedgerMember,
  }: { verifiedLedgerMember?: VerifiedLedgerMember } = {},
): RequestContainer {
  let exchangeRateContainer: RequestContainer["exchangeRate"] | undefined;
  let accountContainer: RequestContainer["account"] | undefined;
  let authContainer: RequestContainer["auth"] | undefined;
  let ledgerContainer: RequestContainer["ledger"] | undefined;
  let categoryContainer: RequestContainer["category"] | undefined;
  let dataExportContainer: RequestContainer["dataExport"] | undefined;
  let dataImportContainer: RequestContainer["dataImport"] | undefined;
  let merchantContainer: RequestContainer["merchant"] | undefined;
  let statisticsContainer: RequestContainer["statistics"] | undefined;
  let transactionContainer: RequestContainer["transaction"] | undefined;
  let userContainer: RequestContainer["user"] | undefined;
  let accountRepository:
    | ReturnType<typeof createSupabaseAccountRepository>
    | undefined;
  let accountQueryService: AccountQueryService | undefined;
  let categoryRepository:
    | ReturnType<typeof createSupabaseCategoryRepository>
    | undefined;
  let categoryQueryService: CategoryQueryService | undefined;
  let merchantRepository:
    | ReturnType<typeof createSupabaseMerchantRepository>
    | undefined;
  let merchantQueryService: MerchantQueryService | undefined;
  let ledgerSettingsRepository:
    | ReturnType<typeof createSupabaseLedgerSettingsRepository>
    | undefined;
  let ledgerAccessService:
    | ReturnType<typeof createLedgerAccessService>
    | undefined;
  let ledgerPlaceholderMemberService:
    | ReturnType<typeof createLedgerPlaceholderMemberService>
    | undefined;

  function getAccountRepository() {
    return (accountRepository ??= createSupabaseAccountRepository(
      dependencies.supabase,
      dependencies.logger,
    ));
  }

  function getAccountQueryService() {
    return (accountQueryService ??= createAccountService({
      accountRepository: getAccountRepository(),
      ledgerAccessService: getLedgerAccessService(),
      ledgerPlaceholderMemberQueryService: getLedgerPlaceholderMemberService(),
    }));
  }

  function getCategoryRepository() {
    return (categoryRepository ??= createSupabaseCategoryRepository(
      dependencies.supabase,
      dependencies.logger,
    ));
  }

  function getCategoryQueryService() {
    return (categoryQueryService ??= createCategoryService({
      categoryRepository: getCategoryRepository(),
      ledgerAccessService: getLedgerAccessService(),
    }));
  }

  function getMerchantRepository() {
    return (merchantRepository ??= createSupabaseMerchantRepository(
      dependencies.supabase,
      dependencies.logger,
    ));
  }

  function getMerchantQueryService() {
    return (merchantQueryService ??= createMerchantService({
      currentUserId: dependencies.auth.isAuthenticated
        ? dependencies.auth.userId
        : null,
      ledgerAccessService: getLedgerAccessService(),
      logger: dependencies.logger,
      merchantRepository: getMerchantRepository(),
    }));
  }

  function getLedgerSettingsRepository() {
    return (ledgerSettingsRepository ??= createSupabaseLedgerSettingsRepository(
      dependencies.supabase,
      dependencies.logger,
    ));
  }

  function getLedgerAccessService() {
    return (ledgerAccessService ??= createLedgerAccessService(
      getLedgerSettingsRepository(),
      verifiedLedgerMember,
    ));
  }

  function getLedgerPlaceholderMemberService() {
    return (ledgerPlaceholderMemberService ??=
      createLedgerPlaceholderMemberService({
        ledgerAccessService: getLedgerAccessService(),
        ledgerPlaceholderMemberRepository:
          createSupabaseLedgerPlaceholderMemberRepository(
            dependencies.supabase,
            dependencies.logger,
          ),
      }));
  }

  return {
    get exchangeRate() {
      if (!exchangeRateContainer) {
        exchangeRateContainer = {
          service: createDailyExchangeRateService({
            currentUserId: dependencies.auth.isAuthenticated
              ? dependencies.auth.userId
              : null,
            repository: createDailyExchangeRateRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
          }),
        };
      }
      return exchangeRateContainer;
    },

    get account() {
      if (!accountContainer) {
        accountContainer = {
          service: createAccountService({
            accountRepository: getAccountRepository(),
            ledgerAccessService: getLedgerAccessService(),
            ledgerPlaceholderMemberQueryService:
              getLedgerPlaceholderMemberService(),
          }),
        };
      }
      return accountContainer;
    },

    get auth() {
      if (!authContainer) {
        const authRepository = createSupabaseAuthRepository(
          dependencies.supabase,
          dependencies.logger,
        );
        const authSecurityRepository = createSupabaseAuthSecurityRepository(
          dependencies.logger,
        );
        const turnstileRepository = createCloudflareTurnstileRepository(
          dependencies.logger,
        );

        authContainer = {
          service: createAuthService({
            authRepository,
            authSecurityRepository,
            createUserDisplayNameSyncService(userId) {
              const userRepository = createSupabaseUserRepository(
                dependencies.supabase,
                dependencies.logger,
              );
              return createUserService({
                avatarStorageRepository: createSupabaseAvatarStorageRepository(
                  dependencies.supabase,
                  dependencies.logger,
                ),
                currentUserId: userId,
                userRepository,
              });
            },
            isGoogleAuthEnabled,
            logger: dependencies.logger,
            turnstileRepository,
          }),
        };
      }

      return authContainer;
    },

    get category() {
      if (!categoryContainer) {
        categoryContainer = {
          service: createCategoryService({
            categoryRepository: getCategoryRepository(),
            ledgerAccessService: getLedgerAccessService(),
          }),
        };
      }

      return categoryContainer;
    },

    get dataExport() {
      if (!dataExportContainer) {
        dataExportContainer = {
          service: createDataExportService({
            accountQueryService: createAccountExportQueryService({
              accountRepository: getAccountRepository(),
              ledgerAccessService: getLedgerAccessService(),
              ledgerPlaceholderMemberQueryService:
                getLedgerPlaceholderMemberService(),
            }),
            categoryQueryService: getCategoryQueryService(),
            merchantQueryService: createMerchantExportQueryService({
              merchantRepository: getMerchantRepository(),
              ledgerAccessService: getLedgerAccessService(),
            }),
            transactionQueryService: createTransactionExportQueryService({
              transactionIncomeLinkRepository:
                createSupabaseTransactionIncomeLinkRepository(
                  dependencies.supabase,
                  dependencies.logger,
                ),
              attachmentStorageRepository:
                createSupabaseAttachmentStorageRepository(
                  dependencies.supabase,
                  dependencies.logger,
                ),
              transactionRepository: createSupabaseTransactionRepository(
                dependencies.supabase,
                dependencies.logger,
              ),
              ledgerAccessService: getLedgerAccessService(),
            }),
          }),
        };
      }
      return dataExportContainer;
    },

    get apiToken() {
      return {
        createService: (userId: string) =>
          createApiTokenService({
            apiTokenRepository: createSupabaseApiTokenRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
            currentLedgerService: this.ledger.currentLedgerService,
            userId,
          }),
      };
    },

    get activityLog() {
      return {
        createService: (ledgerId: string) =>
          createActivityLogService({
            ledgerId,
            repository: createSupabaseActivityLogRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
          }),
      };
    },

    get recurring() {
      return {
        createService: (currentLedger: CurrentLedger, userId: string) =>
          createRecurringEntryService({
            currentLedger,
            isRestDay,
            repository: createSupabaseRecurringEntryRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
            userId,
          }),
      };
    },

    get dataImport() {
      if (!dataImportContainer) {
        dataImportContainer = {
          createExecutionService: (currentLedger) => {
            return createDataImportExecutionService({
              accountImportService: createAccountImportService(
                this.account.service,
              ),
              categoryImportService: createCategoryImportService(
                this.category.service,
              ),
              ledgerPlaceholderImportService:
                getLedgerPlaceholderMemberService(),
              logger: dependencies.logger,
              merchantImportService: createMerchantImportService(
                this.merchant.service,
                this.merchant.presetService,
              ),
              transactionImportService: createTransactionImportService({
                service: this.transaction.service,
                transactionRepository: createSupabaseTransactionRepository(
                  dependencies.supabase,
                  dependencies.logger,
                ),
              }),
            });
          },
          createImportJobService: (currentLedger, userId) => {
            const attachmentService = this.transaction.attachmentService;
            return createImportJobService({
              executionService:
                dataImportContainer!.createExecutionService(currentLedger),
              importJobRepository: createSupabaseImportJobRepository(
                dependencies.supabase,
                dependencies.logger,
              ),
              ledgerId: currentLedger.id,
              logger: dependencies.logger,
              specialStatusEnabled:
                currentLedger.transactionItemSpecialStatusEnabled === true,
              uploadPhoto: (input) => attachmentService.uploadPhoto(input),
              userId,
            });
          },
        };
      }

      return dataImportContainer;
    },

    get ledger() {
      if (!ledgerContainer) {
        const ledgerRepository = createSupabaseLedgerRepository(
          dependencies.supabase,
          dependencies.logger,
        );
        const currentLedgerRepository = createSupabaseCurrentLedgerRepository(
          dependencies.supabase,
          dependencies.logger,
        );
        const ledgerInviteRepository = createSupabaseLedgerInviteRepository(
          dependencies.supabase,
          dependencies.logger,
        );
        const ledgerInvitePreviewRepository =
          createSupabaseLedgerInvitePreviewRepository(
            dependencies.supabase,
            dependencies.logger,
          );

        ledgerContainer = {
          currentLedgerService: createCurrentLedgerService({
            currentLedgerRepository,
          }),
          inviteService: createLedgerInviteService({
            ledgerAccessService: getLedgerAccessService(),
            ledgerInviteRepository,
            ledgerPlaceholderMemberService: getLedgerPlaceholderMemberService(),
            logger: dependencies.logger,
          }),
          invitePreviewService: createLedgerInvitePreviewService(
            ledgerInvitePreviewRepository,
          ),
          placeholderMemberService: getLedgerPlaceholderMemberService(),
          service: createLedgerService({ ledgerRepository }),
          settingsService: createLedgerSettingsService({
            ledgerInviteRepository,
            ledgerSettingsRepository: getLedgerSettingsRepository(),
          }),
          setupService: createLedgerSetupService({
            currentUserId: dependencies.auth.isAuthenticated
              ? dependencies.auth.userId
              : null,
            ledgerSetupRepository: createSupabaseLedgerSetupRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
          }),
        };
      }

      return ledgerContainer;
    },

    get merchant() {
      if (!merchantContainer) {
        const service = createMerchantService({
          currentUserId: dependencies.auth.isAuthenticated
            ? dependencies.auth.userId
            : null,
          ledgerAccessService: getLedgerAccessService(),
          logger: dependencies.logger,
          merchantRepository: getMerchantRepository(),
        });
        merchantContainer = {
          service,
          presetService: createMerchantPresetService({
            templateService: { getTemplate: getLedgerSetupTemplate },
            merchantService: service,
            repository: createMerchantPresetRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
          }),
        };
      }

      return merchantContainer;
    },

    get statistics() {
      if (!statisticsContainer) {
        const statisticsRepository = createSupabaseStatisticsRepository(
          dependencies.supabase,
          dependencies.logger,
        );
        const transactionRepository = createSupabaseTransactionRepository(
          dependencies.supabase,
          dependencies.logger,
        );
        const ledgerAccessService = getLedgerAccessService();
        const currentUserId = dependencies.auth.isAuthenticated
          ? dependencies.auth.userId
          : null;

        statisticsContainer = {
          service: createStatisticsService({
            currentUserId,
            ledgerAccessService,
            merchantQueryService: getMerchantQueryService(),
            statisticsRepository,
            transactionDashboardQueryService:
              createTransactionDashboardQueryService({
                accountQueryService: getAccountQueryService(),
                categoryQueryService: getCategoryQueryService(),
                currentUserId,
                ledgerAccessService,
                merchantQueryService: getMerchantQueryService(),
                transactionRepository,
              }),
          }),
        };
      }

      return statisticsContainer;
    },

    get transaction() {
      if (!transactionContainer) {
        const transactionRepository = createSupabaseTransactionRepository(
          dependencies.supabase,
          dependencies.logger,
        );
        const linkedTransactionItemRepository =
          createSupabaseLinkedTransactionItemRepository(
            dependencies.supabase,
            dependencies.logger,
          );
        const transactionIncomeLinkRepository =
          createSupabaseTransactionIncomeLinkRepository(
            dependencies.supabase,
            dependencies.logger,
          );
        const ledgerAccessService = getLedgerAccessService();
        const currentUserId = dependencies.auth.isAuthenticated
          ? dependencies.auth.userId
          : null;

        const linkedTransactionItemService = createLinkedTransactionItemService(
          {
            currentUserId,
            ledgerAccessService,
            linkedTransactionItemRepository,
            transactionRepository,
          },
        );
        const transactionService = createTransactionService({
          accountQueryService: getAccountQueryService(),
          categoryQueryService: getCategoryQueryService(),
          currentUserId,
          ledgerAccessService,
          merchantQueryService: getMerchantQueryService(),
          transactionIncomeLinkRepository,
          transactionRepository,
        });

        transactionContainer = {
          attachmentService: createTransactionAttachmentService({
            attachmentStorageRepository:
              createSupabaseAttachmentStorageRepository(
                dependencies.supabase,
                dependencies.logger,
              ),
            currentUserId,
            ledgerAccessService,
            transactionRepository,
          }),
          clientRequestService: createClientRequestService({
            clientRequestRepository: createSupabaseClientRequestRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
          }),
          merchantEntryQueryService: createMerchantEntryQueryService({
            currentUserId,
            ledgerAccessService,
            merchantQueryService: getMerchantQueryService(),
            repository: createMerchantEntryRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
          }),
          receiptAiService: createReceiptAiService({
            currentUserId,
            ledgerAccessService,
            client: createGeminiReceiptClient(
              process.env.GEMINI_API_KEY,
              process.env.GEMINI_RECEIPT_MODEL || receiptAiDefaultModel,
            ),
            logger: dependencies.logger,
          }),
          linkedTransactionEditService: createLinkedTransactionEditService({
            linkedTransactionItemService,
            transactionService,
          }),
          linkedTransactionItemService,
          service: transactionService,
        };
      }

      return transactionContainer;
    },

    get user() {
      if (!userContainer) {
        const userRepository = createSupabaseUserRepository(
          dependencies.supabase,
          dependencies.logger,
        );

        const currentUserId = dependencies.auth.isAuthenticated
          ? dependencies.auth.userId
          : null;

        userContainer = {
          service: createUserService({
            avatarStorageRepository: createSupabaseAvatarStorageRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
            currentUserId,
            userRepository,
          }),
          temporaryMemoService: createTemporaryMemoService({
            currentUserId,
            repository: createSupabaseTemporaryMemoRepository(
              dependencies.supabase,
              dependencies.logger,
            ),
          }),
        };
      }

      return userContainer;
    },
  };
}
