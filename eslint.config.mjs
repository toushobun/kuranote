// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// MUI 9 已移除 Typography 的 system props，点路径 color 不生成任何颜色（#894）。
const typographyDotColorRestriction = {
  selector:
    "JSXOpeningElement[name.name='Typography'] > JSXAttribute[name.name='color'] Literal[value=/\\./]",
  message:
    'Typography 的 color 不支持点路径（如 "text.secondary"），请改用 "textSecondary" / "error" 等，或 sx={{ color: "..." }}。',
};

// 多语言（#1148）：已提取文案的代码里不能再直接写中文，文案放进 src/i18n/messages/ 的字典、用 translate() 取。
// Swagger 文档的 summary / description 不是界面文案，不受限制。
const hanPattern = "/[\\u4e00-\\u9fff]/";
const swaggerDocProperty = "Property[key.name=/^(summary|description)$/]";
const hardcodedChineseMessage =
  "界面文案不要直接写中文：放进 src/i18n/messages/zh-CN/ 的字典，用 translate() 取。";
const hardcodedChineseRestrictions = [
  {
    selector: `Literal[value=${hanPattern}]:not(${swaggerDocProperty} > Literal)`,
    message: hardcodedChineseMessage,
  },
  {
    selector: `TemplateElement[value.raw=${hanPattern}]:not(${swaggerDocProperty} > TemplateLiteral > TemplateElement)`,
    message: hardcodedChineseMessage,
  },
  {
    selector: `JSXText[value=${hanPattern}]`,
    message: hardcodedChineseMessage,
  },
];

// 已完成文案提取的范围，提取一批就加一批，全部完成后改为整个 src / app。
const i18nExtractedFiles = [
  "app/(protected)/accounts/(index)/loading.tsx",
  "app/(protected)/accounts/[accountId]/edit/loading.tsx",
  "app/(protected)/accounts/new/loading.tsx",
  "app/(protected)/accounts/new/page.tsx",
  "app/(protected)/categories/(index)/loading.tsx",
  "app/(protected)/ledgers/(index)/loading.tsx",
  "app/(protected)/ledgers/[ledgerId]/settings/loading.tsx",
  "app/(protected)/settings/api-tokens/**",
  "app/(protected)/settings/preferences/loading.tsx",
  "app/(protected)/settings/profile/loading.tsx",
  "src/components/atoms/ui/InlineLoading/InlineLoading.tsx",
  "src/components/molecules/accounts/AccountHolderAvatarPicker/AccountHolderAvatarPicker.tsx",
  "src/components/molecules/accounts/AccountTypePicker/AccountTypePicker.tsx",
  "src/components/molecules/ledgers/LedgerInviteIdentityNotice.tsx",
  "src/components/molecules/ledgers/LedgerPlaceholderNameField.tsx",
  "src/components/molecules/transactions/MissingExchangeRateNote/MissingExchangeRateNote.tsx",
  "src/components/molecules/transactions/TransactionRowLink.tsx",
  "src/components/molecules/ui/EntityAvatarEditor/EntityAvatarEditor.tsx",
  "src/components/molecules/ui/ExpandableGroupHeader/ExpandableGroupHeader.tsx",
  "src/components/molecules/ui/SearchNoResults.tsx",
  "src/components/molecules/ui/SortableList/SortableDragHandle/SortableDragHandle.tsx",
  "src/components/molecules/ui/SortableList/SortableList.tsx",
  "src/components/molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog.tsx",
  "src/components/organisms/accounts/AccountForm/AccountForm.tsx",
  "src/components/organisms/auth/RegisterForm/RegisterForm.tsx",
  "src/components/organisms/categories/CategoryList/CategoryListToolbar.tsx",
  "src/components/organisms/categories/CategoryMergeSection/CategoryMergeConfirm.tsx",
  "src/components/organisms/categories/CategoryMergeSection/CategoryMergePickList.tsx",
  "src/components/organisms/categories/CategoryMergeSection/CategoryMergeSection.tsx",
  "src/components/organisms/categories/CategoryRow/CategoryRow.tsx",
  "src/components/organisms/categories/CategorySpendingHero/CategorySpendingHero.tsx",
  "src/components/organisms/ledgers/LedgerBasicInfoDialog/LedgerBasicInfoDialog.tsx",
  "src/components/organisms/ledgers/LedgerBasicInfoFields/LedgerBasicInfoFields.tsx",
  "src/components/organisms/ledgers/LedgerDeletion/LedgerDeletion.tsx",
  "src/components/organisms/ledgers/LedgerDeletion/useLedgerDeletion.ts",
  "src/components/organisms/ledgers/LedgerFeatureSwitchCard/LedgerFeatureSwitchCard.tsx",
  "src/components/organisms/ledgers/LedgerMultiAccountPaymentSetting/LedgerMultiAccountPaymentSetting.tsx",
  "src/components/organisms/ledgers/LedgerPlaceholderMemberDialog/LedgerPlaceholderMemberDialog.tsx",
  "src/components/organisms/ledgers/LedgerPlaceholderMemberDialog/useLedgerPlaceholderMemberDialog.ts",
  "src/components/organisms/ledgers/LedgerPlaceholderMemberRow/LedgerPlaceholderMemberRow.tsx",
  "src/components/organisms/ledgers/LedgerSetupAbandonButton/LedgerSetupAbandonButton.tsx",
  "src/components/organisms/ledgers/LedgerSetupAbandonButton/useAbandonLedgerSetup.ts",
  "src/components/organisms/ledgers/LedgerSetupAccountsStep/LedgerSetupAccountsStep.tsx",
  "src/components/organisms/ledgers/LedgerSetupBasicInfoStep/LedgerSetupBasicInfoStep.tsx",
  "src/components/organisms/ledgers/LedgerSetupCompleteScreen/LedgerSetupCompleteScreen.tsx",
  "src/components/organisms/ledgers/LedgerSetupConfirmStep/LedgerSetupConfirmStep.tsx",
  "src/components/organisms/ledgers/LedgerSetupConfirmStep/LedgerSetupSummaryCard.tsx",
  "src/components/organisms/ledgers/LedgerSetupContinueCard/LedgerSetupContinueCard.tsx",
  "src/components/organisms/ledgers/LedgerSetupFeaturesStep/LedgerSetupFeaturesStep.tsx",
  "src/components/organisms/ledgers/LedgerSetupInviteStep/LedgerSetupInviteStep.tsx",
  "src/components/organisms/ledgers/LedgerSetupMerchantsStep/LedgerSetupMerchantsStep.tsx",
  "src/components/organisms/ledgers/LedgerSetupWizard/LedgerSetupWizard.tsx",
  "src/components/organisms/ledgers/LedgerSetupWizard/ledgerSetupProgressSummary.ts",
  "src/components/organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardSteps.ts",
  "src/components/organisms/ledgers/LedgerSetupWizardLauncher/LedgerSetupWizardLauncher.tsx",
  "src/components/organisms/ledgers/NoLedgerEmptyState/NoLedgerEmptyState.tsx",
  "src/components/organisms/listSelection/ListSelectionDeleteBar.tsx",
  "src/components/organisms/listSelection/ListSelectionEnterButton.tsx",
  "src/components/organisms/listSelection/ListSelectionHeader.tsx",
  "src/components/organisms/listSelection/useListBatchDelete.ts",
  "src/components/organisms/listSelection/useListRowDelete.ts",
  "src/components/organisms/merchants/MerchantDetailsFields/MerchantDetailsFields.tsx",
  "src/components/organisms/merchants/MerchantEditForm/MerchantEditForm.tsx",
  "src/components/organisms/merchants/MerchantForm/MerchantForm.tsx",
  "src/components/organisms/merchants/MerchantGroupList/MerchantTagEditor.tsx",
  "src/components/organisms/merchants/MerchantMergeSection/MerchantMergeSection.tsx",
  "src/components/organisms/merchants/MerchantPresetDialog/MerchantPresetDialog.tsx",
  "src/components/organisms/merchants/MerchantPresetMatchHint/MerchantPresetMatchHint.tsx",
  "src/components/organisms/settings/ApiTokenCreateDialog/**",
  "src/components/organisms/settings/ApiTokenCreateDialog/ApiTokenCreateDialog.tsx",
  "src/components/organisms/settings/ApiTokenList/**",
  "src/components/organisms/settings/DataImportHolderMapping/DataImportHolderMapping.tsx",
  "src/components/organisms/settings/LedgerNicknameSyncDialog/LedgerNicknameSyncDialog.tsx",
  "src/components/organisms/settings/ProfileAccountLinking/ProfileAccountLinking.tsx",
  "src/components/organisms/settings/ProfileAccountLinking/useProfileAccountLinking.ts",
  "src/components/organisms/settings/ProfileAvatarUploader/ProfileAvatarUploader.tsx",
  "src/components/organisms/settings/ProfileAvatarUploader/useProfileAvatarUploader.ts",
  "src/components/organisms/settings/ProfileNicknameDialog/ProfileNicknameDialog.tsx",
  "src/components/organisms/settings/ProfileNicknameDialog/useProfileNicknameDialog.ts",
  "src/components/organisms/settings/ProfilePasswordDialog/ProfilePasswordDialog.tsx",
  "src/components/organisms/settings/ProfilePasswordDialog/useProfilePasswordDialog.ts",
  "src/components/organisms/settings/ProfileSummaryCard/ProfileSummaryCard.tsx",
  "src/components/organisms/settings/SettingsEntryList/SettingsEntryList.tsx",
  "src/components/organisms/transactions/BalanceAdjustmentEditForm/BalanceAdjustmentEditForm.tsx",
  "src/components/organisms/transactions/ReceiptParts/ReceiptSubmitButton.tsx",
  "src/components/templates/accounts/AccountCreate.tsx",
  "src/components/templates/accounts/AccountEdit.tsx",
  "src/components/templates/accounts/AccountFormPageSkeleton.tsx",
  "src/components/templates/categories/Categories.tsx",
  "src/components/templates/merchants/MerchantEdit.tsx",
  "src/components/templates/settings/ActivityLog/ActivityLogSectionCard.tsx",
  "src/components/templates/settings/DataExport/DataExport.tsx",
  "src/components/templates/settings/SettingsApiTokens.tsx",
  "src/components/templates/settings/SettingsPreferences.tsx",
  "src/components/templates/settings/SettingsProfile.tsx",
  "src/components/templates/transactions/TransactionFilterSheet/TransactionFilterSheet.tsx",
  "src/components/templates/transactions/TransactionsPageHeader/TransactionsPageHeader.tsx",
  "src/internal/apiToken/**",
  "src/internal/category/adapter/next/actions.ts",
  "src/internal/ledger/adapter/next/actions/ledgerSettings.ts",
  "src/internal/shared/adapter/next/actionState.ts",
  "src/utils/apiTokenDisplay.ts",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "out/**",
    "build/**",
    "**/next-env.d.ts",
    // Storybook build output:
    "storybook-static/**",
    // Supabase CLI generated runtime files:
    "supabase/.temp/**",
  ]),
  ...storybook.configs["flat/recommended"],
  {
    rules: {
      "no-restricted-syntax": ["error", typographyDotColorRestriction],
    },
  },
  {
    files: i18nExtractedFiles,
    ignores: ["**/*.test.{ts,tsx}", "**/*.stories.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        typographyDotColorRestriction,
        ...hardcodedChineseRestrictions,
      ],
    },
  },
]);

export default eslintConfig;
