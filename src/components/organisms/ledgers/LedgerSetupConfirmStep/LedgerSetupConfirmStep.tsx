"use client";

import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { translate } from "i18n/translate";
import { WizardActionBar } from "molecules/ui/WizardActionBar/WizardActionBar";
import { WizardStepLayout } from "molecules/ui/WizardDialog/WizardStepLayout";
import type { LedgerSetupWizardStepProps } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStepTypes";
import { designTokens } from "theme/theme";
import { themeColorTokens } from "theme/themeColorTokens";
import { typographyStyles } from "theme/typographyTokens";

import { LedgerSetupSummaryCard } from "./LedgerSetupSummaryCard";
import { useLedgerSetupConfirmStep } from "./useLedgerSetupConfirmStep";
import { KuraItemIcon, KuraItemLabel } from "atoms/icons";
import type { LedgerDefaultRootCategory } from "types/ledgers";

/** 「修改」跳转的目标步骤。 */
const editSteps = {
  accounts: 2,
  basicInfo: 1,
  features: 4,
  merchants: 3,
} as const;

/** 分类卡片收起时显示的大分类数量。 */
const collapsedCategoryCount = 6;

/**
 * 向导第 5 步「确认一览」：汇总将创建的内容，「完成创建」时写入默认数据并切换为当前账本。
 */
export function LedgerSetupConfirmStep({
  defaultRootCategories,
  onGoToStep,
  onPrevious,
  ...props
}: LedgerSetupWizardStepProps) {
  const step = useLedgerSetupConfirmStep(props);
  const {
    accounts,
    basicInfo,
    merchants,
    multiAccountPaymentEnabled,
    specialStatusEnabled,
  } = step.summary;
  const colorToken = themeColorTokens[basicInfo.displayColor];

  return (
    <WizardStepLayout
      actions={
        <WizardActionBar
          next={{
            label: translate("ledgerSetup.confirm.complete"),
            loading: step.isCompleting,
            loadingLabel: translate("actionPending.createLedger"),
            onClick: step.complete,
          }}
          previous={{
            disabled: step.isCompleting,
            label: translate("ledgerSetup.wizard.previous"),
            onClick: onPrevious,
          }}
        />
      }
    >
      <Stack spacing={2}>
        <Stack spacing={0.75}>
          <Typography component="h3" sx={titleSx}>
            {translate("ledgerSetup.confirm.title")}
          </Typography>
          <Typography color="textSecondary" variant="body2">
            {translate("ledgerSetup.confirm.description", {
              ledgerName: basicInfo.ledgerName,
            })}
          </Typography>
        </Stack>

        <LedgerSetupSummaryCard
          editDisabled={step.isCompleting}
          icon={<MenuBookRoundedIcon />}
          onEdit={() => onGoToStep(editSteps.basicInfo)}
          title={translate("ledgerSetup.confirm.basicInfo.title")}
        >
          <Stack direction="row" spacing={1} sx={basicInfoRowSx}>
            <Typography sx={bodyTextSx}>
              {[
                basicInfo.ledgerName,
                basicInfo.currencyLabel,
                basicInfo.displayName,
              ].join(" · ")}
            </Typography>
            <Box
              aria-label={translate(
                "ledgerSetup.confirm.basicInfo.colorLabel",
                { colorLabel: colorToken.label },
              )}
              role="img"
              sx={colorDotSx(colorToken.accent)}
            />
          </Stack>
        </LedgerSetupSummaryCard>

        <LedgerSetupSummaryCard
          description={
            accounts.skipped
              ? translate("ledgerSetup.confirm.accounts.skippedDescription")
              : undefined
          }
          editDisabled={step.isCompleting}
          icon={<AccountBalanceWalletRoundedIcon />}
          onEdit={() => onGoToStep(editSteps.accounts)}
          skipped={accounts.skipped}
          title={
            accounts.skipped
              ? translate("ledgerSetup.confirm.accounts.title")
              : translate("ledgerSetup.confirm.accounts.titleWithCount", {
                  count: String(accounts.names.length),
                })
          }
        >
          {accounts.skipped ? null : (
            <ChipList>
              {accounts.names.map((name, index) => (
                <Chip
                  key={`${name}-${index}`}
                  label={name}
                  size="small"
                  sx={chipSx}
                  variant="outlined"
                />
              ))}
            </ChipList>
          )}
        </LedgerSetupSummaryCard>

        <LedgerSetupSummaryCard
          description={
            merchants.skipped
              ? translate("ledgerSetup.confirm.merchants.skippedDescription")
              : undefined
          }
          editDisabled={step.isCompleting}
          icon={<StorefrontRoundedIcon />}
          onEdit={() => onGoToStep(editSteps.merchants)}
          skipped={merchants.skipped}
          title={
            merchants.skipped
              ? translate("ledgerSetup.confirm.merchants.title")
              : translate("ledgerSetup.confirm.merchants.titleWithCount", {
                  count: String(merchants.count),
                })
          }
        >
          {merchants.skipped ? null : (
            <ChipList>
              {merchants.tags.map((tag) => (
                <Chip
                  aria-label={translate(
                    "ledgerSetup.confirm.merchants.tagCountLabel",
                    { tagName: tag.name, count: String(tag.count) },
                  )}
                  key={tag.key}
                  label={
                    <>
                      <KuraItemIcon fallback="tag-default" name={tag.icon} />{" "}
                      {tag.count}
                    </>
                  }
                  size="small"
                  sx={chipSx}
                  variant="outlined"
                />
              ))}
            </ChipList>
          )}
        </LedgerSetupSummaryCard>

        <LedgerSetupSummaryCard
          icon={<CategoryRoundedIcon />}
          title={translate("ledgerSetup.confirm.categories.title")}
        >
          <CategorySummary categories={defaultRootCategories} />
        </LedgerSetupSummaryCard>

        <LedgerSetupSummaryCard
          editDisabled={step.isCompleting}
          icon={<TuneRoundedIcon />}
          onEdit={() => onGoToStep(editSteps.features)}
          title={translate("ledgerSetup.confirm.features.title")}
        >
          <Stack spacing={0.5}>
            <Typography sx={bodyTextSx}>
              {formatFeatureLine(
                translate("ledgerSetup.confirm.features.specialStatus"),
                specialStatusEnabled,
              )}
            </Typography>
            <Typography sx={bodyTextSx}>
              {formatFeatureLine(
                translate("ledgerSetup.confirm.features.multiAccountPayment"),
                multiAccountPaymentEnabled,
              )}
            </Typography>
          </Stack>
        </LedgerSetupSummaryCard>
      </Stack>
    </WizardStepLayout>
  );
}

function formatFeatureLine(label: string, enabled: boolean) {
  return `${label} · ${
    enabled
      ? translate("ledgerSetup.confirm.features.enabled")
      : translate("ledgerSetup.confirm.features.disabled")
  }`;
}

function ChipList({ children }: { children: ReactNode }) {
  return (
    <Stack direction="row" sx={chipListSx}>
      {children}
    </Stack>
  );
}

/** 默认大分类：先显示前几个，「等 N 个」展开全部。 */
function CategorySummary({
  categories,
}: {
  categories: readonly LedgerDefaultRootCategory[];
}) {
  const [expanded, setExpanded] = useState(false);
  const collapsible = categories.length > collapsedCategoryCount;
  const visibleCategories =
    collapsible && !expanded
      ? categories.slice(0, collapsedCategoryCount)
      : categories;

  return (
    <ChipList>
      {visibleCategories.map(({ iconName, name }) => (
        <Chip
          key={name}
          label={<KuraItemLabel icon={iconName}>{name}</KuraItemLabel>}
          size="small"
          sx={chipSx}
          variant="outlined"
        />
      ))}
      {collapsible && !expanded ? (
        <Chip
          aria-label={translate("ledgerSetup.confirm.categories.showAllLabel", {
            count: String(categories.length),
          })}
          clickable
          label={translate("ledgerSetup.confirm.categories.more", {
            count: String(categories.length),
          })}
          onClick={() => setExpanded(true)}
          size="small"
          sx={moreChipSx}
        />
      ) : null}
    </ChipList>
  );
}

const titleSx = {
  ...typographyStyles.cardTitle,
  fontSize: 20,
  fontWeight: 900,
};

const bodyTextSx = {
  fontWeight: 700,
  minWidth: 0,
  overflowWrap: "anywhere",
};

const basicInfoRowSx = {
  alignItems: "center",
};

function colorDotSx(accent: string) {
  return {
    bgcolor: accent,
    borderRadius: "50%",
    flexShrink: 0,
    height: 14,
    width: 14,
  };
}

const chipListSx = {
  flexWrap: "wrap",
  gap: 0.75,
};

const chipSx = {
  borderRadius: `${designTokens.radius.item}px`,
  fontWeight: 700,
  height: 30,
};

const moreChipSx = {
  ...chipSx,
  bgcolor: "var(--user-theme-icon-badge-bg)",
  color: "var(--user-theme-action-text)",
  fontWeight: 800,
};
