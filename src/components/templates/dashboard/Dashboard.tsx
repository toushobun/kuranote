"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CameraAltRoundedIcon from "@mui/icons-material/CameraAltRounded";
import EventRepeatRoundedIcon from "@mui/icons-material/EventRepeatRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import WbSunnyRoundedIcon from "@mui/icons-material/WbSunnyRounded";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

import { IconBadge } from "atoms/ui/IconBadge";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { routePaths, transactionsNewEntryHref } from "config/paths";
import { ReceiptPhotoFileInput } from "atoms/ui/ReceiptPhotoFileInput";
import { setPendingReceiptPhoto } from "utils/pendingReceiptPhoto";
import { translate } from "i18n/translate";
import { SectionCard } from "molecules/ui/SectionCard";
import { MissingExchangeRateNote } from "molecules/transactions/MissingExchangeRateNote/MissingExchangeRateNote";
import { DashboardMonthSummaryCard } from "organisms/dashboard/DashboardMonthSummaryCard/DashboardMonthSummaryCard";
import { DashboardRecurringReminders } from "organisms/dashboard/DashboardRecurringReminders/DashboardRecurringReminders";
import { useQueuedRecurringOccurrenceKeys } from "organisms/recurring/useQueuedRecurringOccurrences";
import { DashboardRecentTransactions } from "organisms/dashboard/DashboardRecentTransactions/DashboardRecentTransactions";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListBatchDeleteScope } from "organisms/listSelection/ListBatchDeleteScope";
import { LedgerSetupContinueCard } from "organisms/ledgers/LedgerSetupContinueCard/LedgerSetupContinueCard";
import { LedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/LedgerSetupWizardLauncher";
import { useLedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/useLedgerSetupWizardLauncher";
import { rowPressColors } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";
import { greetingFontFaceStyles } from "theme/greetingFontFace";
import {
  typographyFontFamilies,
  typographyStyles,
} from "theme/typographyTokens";
import type { DashboardViewData } from "types/dashboard";
import type { TransactionBatchVoidAction } from "types/transactions";
import type { HomeGreetingContext } from "lib/homeGreeting/resolveHomeGreeting";
import type {
  LedgerSetupAbandonAction,
  LedgerSetupInProgressSummary,
  LedgerSetupWizardLauncherActions,
} from "types/ledgers";
import { formatAmount } from "utils/accounts";
import {
  recurringOccurrenceKey,
  type RecurringReminder,
} from "utils/recurring/recurringPending";

import {
  dashboardContentFrameSx,
  dashboardHeroLayout as heroLayout,
} from "./dashboardLayout";
import { useTransactionBatchDelete } from "templates/transactions/useTransactionBatchDelete";

import { DashboardWordmark } from "./DashboardWordmark";
import { useHomeGreeting } from "./useHomeGreeting";

const incomeColor = "var(--user-theme-income-amount)";
const expenseColor = "var(--user-theme-negative-amount)";
const balanceColor = "var(--user-theme-stat-value-1)";
const primaryText = "var(--user-theme-balance-text)";
const secondaryText = "var(--user-theme-secondary-text)";
const actionText = "var(--user-theme-action-text)";
const inactiveActionText = "var(--user-theme-bottom-nav-inactive)";
const activeIconBackground = "var(--user-theme-bottom-nav-active-bg)";
const inactiveIconBackground = "var(--user-theme-segment-bg)";

type QuickAction = {
  /** 右上角的数字（定期记账的待记笔数）。 */
  badge?: number;
  href?: string;
  /** 拍照记账（#1420）。 */
  onPhotoSelect?: (file: File) => void;
  icon: ReactNode;
  id: string;
  label: string;
  requiresLedger?: boolean;
};

type DashboardTemplateProps = {
  data: DashboardViewData;
  /** 近期记录的删除（#1387）。 */
  deleteTransactionsAction?: TransactionBatchVoidAction;
  /** 有账本时首页大标题下方的问候语；没有账本时不读取。 */
  greeting?: HomeGreetingContext | null;
  /** 没有已完成账本时的创建中账本；有已完成账本时不读取，为 null。 */
  setupInProgress?: LedgerSetupInProgressSummary | null;
  setupWizardActions: LedgerSetupWizardLauncherActions;
  /** 到期待记的定期记账；没有账本或没有记账权限时为空。 */
  recurringReminders?: readonly RecurringReminder[];
};

export function DashboardTemplate({
  data,
  deleteTransactionsAction,
  greeting = null,
  setupInProgress = null,
  setupWizardActions,
  recurringReminders = [],
}: DashboardTemplateProps) {
  const { accountSummaries, monthLabel, monthSummary, recentTransactions } =
    data;
  const hasLedger = data.hasLedger ?? true;
  // 只有在没有已完成账本时才提示继续创建。
  const continueSetup = hasLedger ? null : setupInProgress;
  const setupWizard = useLedgerSetupWizardLauncher(setupWizardActions);
  const router = useRouter();
  // 本机还在上传的那笔先不算待记账。
  const queuedKeys = useQueuedRecurringOccurrenceKeys();
  const reminders = recurringReminders.filter(
    (item) =>
      !queuedKeys.has(recurringOccurrenceKey(item.entryId, item.dueDate)),
  );
  // 删除后重新读取首页。
  const batchDelete = useTransactionBatchDelete({
    deleteAction: deleteTransactionsAction,
    onDeleted: () => router.refresh(),
  });

  return (
    <DashboardContentFrame>
      <DashboardHeroPanel
        abandonAction={setupWizardActions.wizard.abandonSetup}
        onAbandoned={setupWizard.closeWizard}
        balance={monthSummary.balance}
        continueSetup={continueSetup}
        expense={monthSummary.expense}
        greeting={hasLedger ? greeting : null}
        missingRateCount={monthSummary.missingRateCount}
        currency={monthSummary.currency}
        hasLedger={hasLedger}
        income={monthSummary.income}
        onOpenSetupWizard={(event) => setupWizard.openWizard("resume", event)}
        continuePending={
          setupWizard.state.status === "loading" &&
          setupWizard.state.intent === "resume"
        }
      />

      <DashboardRecurringReminders reminders={reminders} />

      <DashboardMonthSummaryCard
        accounts={accountSummaries}
        hasLedger={hasLedger}
        monthLabel={monthLabel}
        onCreateLedger={(event) => setupWizard.openWizard("create", event)}
      />

      <DashboardQuickActions
        hasLedger={hasLedger}
        recurringPendingCount={reminders.length}
      />

      {/* 首页没有多选入口（#1387）。 */}
      <ListBatchDeleteScope batchDelete={batchDelete} selectable={false}>
        <DashboardRecentTransactions
          hasLedger={hasLedger}
          transactions={recentTransactions}
        />
      </ListBatchDeleteScope>
      <ListBatchDeleteControls
        batchDelete={batchDelete}
        unit={translate("transaction.batchDelete.unit")}
      />

      <LedgerSetupWizardLauncher launcher={setupWizard} />
    </DashboardContentFrame>
  );
}

function DashboardContentFrame({ children }: { children: ReactNode }) {
  return (
    <SectionCard
      component="section"
      data-testid="dashboard-fullscreen-frame"
      sx={dashboardContentFrameSx}
    >
      <DashboardHeroBackground />
      <Stack spacing={1.8} sx={{ position: "relative", zIndex: 2 }}>
        {children}
      </Stack>
    </SectionCard>
  );
}

function DashboardHeroPanel({
  abandonAction,
  onAbandoned,
  balance,
  continueSetup,
  expense,
  greeting,
  missingRateCount,
  currency,
  hasLedger,
  income,
  onOpenSetupWizard,
  continuePending,
}: {
  abandonAction: LedgerSetupAbandonAction;
  onAbandoned: () => void;
  balance: string;
  continueSetup: LedgerSetupInProgressSummary | null;
  expense: string;
  greeting: HomeGreetingContext | null;
  missingRateCount?: number;
  currency: string;
  hasLedger: boolean;
  income: string;
  onOpenSetupWizard: (event: MouseEvent) => void;
  continuePending: boolean;
}) {
  return (
    <Stack spacing={0}>
      <DashboardWelcomeHero
        greeting={greeting}
        hasLedger={hasLedger}
        hasSetupInProgress={continueSetup !== null}
      />

      {continueSetup ? (
        <LedgerSetupContinueCard
          abandonAction={abandonAction}
          onAbandoned={onAbandoned}
          onContinue={onOpenSetupWizard}
          pending={continuePending}
          setup={continueSetup}
        />
      ) : null}

      <DashboardIncomeExpenseSummary
        balance={balance}
        expense={expense}
        missingRateCount={missingRateCount}
        currency={currency}
        hasLedger={hasLedger}
        income={income}
      />
    </Stack>
  );
}

function DashboardHeroBackground() {
  return (
    <Box
      aria-hidden="true"
      sx={{
        height: heroLayout.backgroundHeight,
        left: 0,
        maskImage: "linear-gradient(to bottom, black 68%, transparent 100%)",
        overflow: "hidden",
        pointerEvents: "none",
        position: "absolute",
        right: 0,
        top: 0,
        WebkitMaskImage:
          "linear-gradient(to bottom, black 68%, transparent 100%)",
        zIndex: 0,
      }}
    >
      <Box
        data-testid="dashboard-hero-illustration"
        sx={{
          backgroundImage: "var(--user-theme-dashboard-hero-image)",
          backgroundPosition: { xs: "center top", sm: "center center" },
          backgroundRepeat: "no-repeat",
          backgroundSize: "cover",
          bottom: 0,
          left: 0,
          pointerEvents: "none",
          position: "absolute",
          right: 0,
          top: 0,
        }}
      />
      <Box
        sx={{
          background:
            "linear-gradient(to right, var(--user-theme-card-bg), transparent)",
          bottom: 0,
          left: 0,
          opacity: heroLayout.overlayOpacity,
          pointerEvents: "none",
          position: "absolute",
          top: 0,
          width: heroLayout.overlayWidth,
        }}
      />
    </Box>
  );
}

function DashboardWelcomeHero({
  greeting,
  hasLedger,
  hasSetupInProgress,
}: {
  greeting: HomeGreetingContext | null;
  hasLedger: boolean;
  hasSetupInProgress: boolean;
}) {
  const homeGreeting = useHomeGreeting(greeting);
  // 有账本时问候语在浏览器里按手机时间决定，决定前先用默认语占住位置。
  const text = hasLedger
    ? (homeGreeting ?? {
        emoji: translate("homeGreeting.default.emoji"),
        subtitle: translate("homeGreeting.default.subtitle"),
        title: translate("homeGreeting.default.title"),
      })
    : getNoLedgerWelcomeText(hasSetupInProgress);
  const isPendingGreeting = greeting !== null && homeGreeting === null;

  return (
    <Stack
      sx={{
        height: heroLayout.welcomeHeight,
        maxWidth: heroLayout.welcomeMaxWidth,
        pl: heroLayout.welcomePaddingLeft,
        pr: heroLayout.welcomePaddingRight,
        pt: heroLayout.welcomePaddingTop,
      }}
    >
      <GlobalStyles styles={greetingFontFaceStyles} />
      <DashboardWordmark />
      <Stack
        aria-hidden={isPendingGreeting || undefined}
        spacing={heroLayout.greetingSpacing}
        sx={{
          flex: 1,
          justifyContent: "center",
          pl: heroLayout.greetingPaddingLeft,
          visibility: isPendingGreeting ? "hidden" : "visible",
        }}
      >
        <Box sx={{ alignItems: "center", display: "flex", gap: 0.5 }}>
          <Typography
            sx={{
              ...typographyStyles.cardTitle,
              color: primaryText,
              fontFamily: typographyFontFamilies.greeting,
              fontSize: heroLayout.greetingFontSize,
            }}
          >
            {text.title}
          </Typography>
          {text.emoji ? (
            <Typography
              component="span"
              sx={{ fontSize: heroLayout.greetingFontSize, lineHeight: 1 }}
            >
              {text.emoji}
            </Typography>
          ) : (
            <WbSunnyRoundedIcon
              sx={{
                color: "warning.main",
                fontSize: heroLayout.greetingFontSize,
              }}
            />
          )}
        </Box>
        <Typography
          sx={{
            ...typographyStyles.body,
            color: secondaryText,
            fontFamily: typographyFontFamilies.greeting,
            fontSize: heroLayout.subtitleFontSize,
          }}
        >
          {text.subtitle}
        </Typography>
      </Stack>
    </Stack>
  );
}

function getNoLedgerWelcomeText(hasSetupInProgress: boolean) {
  if (hasSetupInProgress) {
    return {
      emoji: null,
      subtitle: translate("ledgerSetup.entry.dashboardSubtitle"),
      title: translate("ledgerSetup.entry.dashboardTitle"),
    };
  }

  return {
    emoji: null,
    subtitle: translate("homeGreeting.noLedger.subtitle"),
    title: translate("homeGreeting.noLedger.title"),
  };
}

function DashboardIncomeExpenseSummary({
  balance,
  expense,
  missingRateCount,
  currency,
  hasLedger,
  income,
}: {
  balance: string;
  expense: string;
  missingRateCount?: number;
  currency: string;
  hasLedger: boolean;
  income: string;
}) {
  return (
    <>
      <Box
        sx={{
          display: "grid",
          gap: 0.7,
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          mt: { xs: 1.8, sm: 2 },
        }}
      >
        <DashboardSummaryPill
          color={incomeColor}
          isPlaceholder={!hasLedger}
          label={translate("dashboardUi.Dashboard.monthIncome")}
          currency={currency}
          value={income}
        />
        <DashboardSummaryPill
          color={expenseColor}
          isPlaceholder={!hasLedger}
          label={translate("dashboardUi.Dashboard.monthExpense")}
          currency={currency}
          value={expense}
        />
        <DashboardSummaryPill
          color={balanceColor}
          isPlaceholder={!hasLedger}
          label={translate("dashboardUi.Dashboard.monthBalance")}
          currency={currency}
          value={balance}
        />
      </Box>
      <MissingExchangeRateNote
        missingRateCount={missingRateCount}
        marginTop={0.5}
      />
    </>
  );
}

function DashboardSummaryPill({
  color,
  currency,
  isPlaceholder = false,
  label,
  value,
}: {
  color: string;
  currency: string;
  isPlaceholder?: boolean;
  label: string;
  value: string;
}) {
  return (
    <SectionCard
      sx={{
        borderRadius: `${designTokens.radius.lg}px`,
        minWidth: 0,
        px: { xs: 0.8, sm: 1.2 },
        py: 1.05,
        textAlign: "center",
      }}
    >
      <Typography
        sx={{ ...typographyStyles.chipBadge, color, fontSize: 11, mb: 0.3 }}
      >
        {label}
      </Typography>
      <Typography
        noWrap
        sx={{
          ...typographyStyles.amount,
          color,
          fontSize: { xs: 14, sm: 18 },
        }}
      >
        {isPlaceholder ? "—" : formatAmount(value, currency)}
      </Typography>
    </SectionCard>
  );
}

/** 首页的快捷入口（定期记账、拍照记账…）；加载画面里也直接显示。 */
export function DashboardQuickActions({
  hasLedger,
  recurringPendingCount = 0,
}: {
  hasLedger: boolean;
  recurringPendingCount?: number;
}) {
  const router = useRouter();
  const actions: QuickAction[] = [
    {
      badge: recurringPendingCount,
      href: routePaths.recurring,
      icon: <EventRepeatRoundedIcon fontSize="small" />,
      id: "recurring-entry",
      label: translate("dashboardUi.Dashboard.recurring"),
      requiresLedger: true,
    },
    {
      icon: <CameraAltRoundedIcon fontSize="small" />,
      id: "photo-entry",
      label: translate("dashboardUi.Dashboard.photoEntry"),
      onPhotoSelect: hasLedger
        ? (file) => {
            setPendingReceiptPhoto(file);
            router.push(
              transactionsNewEntryHref({
                method: "merchant",
                returnTo: routePaths.dashboard,
              }),
            );
          }
        : undefined,
      requiresLedger: true,
    },
    {
      href: routePaths.repeatEntry,
      icon: <ReplayRoundedIcon fontSize="small" />,
      id: "repeat-entry",
      label: translate("repeatEntry.title"),
      requiresLedger: true,
    },
    {
      icon: <AddRoundedIcon fontSize="small" />,
      id: "coming-soon-2",
      label: translate("dashboardUi.Dashboard.comingSoon"),
    },
  ];

  return (
    <Box
      sx={{
        display: "grid",
        gap: 0.75,
        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
      }}
    >
      {actions.map((action) => {
        const isActive = Boolean(action.href || action.onPhotoSelect);
        const shouldShowLedgerCaption = !hasLedger && action.requiresLedger;
        const content = (
          <SectionCard
            sx={{
              borderRadius: `${designTokens.radius.lg}px`,
              color: isActive ? actionText : inactiveActionText,
              minHeight: shouldShowLedgerCaption ? 74 : 68,
              px: 0.7,
              py: 1,
              textAlign: "center",
            }}
          >
            <Stack spacing={0.5} sx={{ alignItems: "center" }}>
              <Badge
                badgeContent={action.badge}
                color="error"
                sx={quickActionBadgeSx}
              >
                <IconBadge
                  size="sm"
                  sx={{
                    backgroundColor: isActive
                      ? activeIconBackground
                      : inactiveIconBackground,
                    color: isActive ? actionText : secondaryText,
                    height: 28,
                    width: 28,
                  }}
                >
                  {action.icon}
                </IconBadge>
              </Badge>
              <Typography sx={{ ...typographyStyles.button, fontSize: 11 }}>
                {action.label}
              </Typography>
              {shouldShowLedgerCaption ? (
                <Typography sx={{ color: secondaryText, fontSize: 10 }}>
                  {translate("dashboardUi.Dashboard.needsLedger")}
                </Typography>
              ) : null}
            </Stack>
          </SectionCard>
        );

        return action.href ? (
          <NavigationFeedbackLink
            direction="expand"
            href={action.href}
            key={action.id}
            sx={quickActionLinkSx}
          >
            {content}
          </NavigationFeedbackLink>
        ) : action.onPhotoSelect ? (
          <Box component="label" key={action.id} sx={photoActionSx}>
            {content}
            <ReceiptPhotoFileInput onSelect={action.onPhotoSelect} />
          </Box>
        ) : (
          <Box key={action.id}>{content}</Box>
        );
      })}
    </Box>
  );
}

// 按下颜色叠在卡片上（NavigationFeedbackLink 对纸面子元素的处理），圆角跟卡片一致。
const quickActionLinkSx = {
  borderRadius: `${designTokens.radius.lg}px`,
  color: "inherit",
  display: "block",
  textAlign: "center",
} as const;

// 拍照记账是选照片的 label：按下时同样在卡片上叠按下颜色。
const photoActionSx = {
  cursor: "pointer",
  display: "block",
  WebkitTapHighlightColor: "transparent",
  "&:active > .MuiPaper-root": {
    backgroundImage: `linear-gradient(${rowPressColors.pressed}, ${rowPressColors.pressed})`,
  },
};

const quickActionBadgeSx = {
  "& .MuiBadge-badge": {
    border: "2px solid var(--user-theme-card-bg)",
    fontSize: 10,
    fontWeight: 800,
    height: 18,
    minWidth: 18,
    px: 0.5,
  },
} as const;
