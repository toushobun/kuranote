"use client";

import Box from "@mui/material/Box";
import DialogContent from "@mui/material/DialogContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { SoftCard } from "atoms/ui/SoftCard";
import { translate } from "i18n/translate";
import { LedgerSetupCompleteIllustration } from "molecules/ledgers/LedgerSetupCompleteIllustration/LedgerSetupCompleteIllustration";
import { launchCelebration } from "molecules/ui/celebration/launchCelebration";
import { useCountUp } from "molecules/ui/celebration/useCountUp";
import type { LedgerSetupCompletion } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStepTypes";
import { designTokens } from "theme/theme";
import { useUserTheme } from "theme/UserThemeProvider";

type LedgerSetupCompleteScreenProps = {
  completion: LedgerSetupCompletion & { placeholderMemberCount: number };
  /** 指定时关闭向导并导航，否则只关闭向导。 */
  completeHref?: string;
  /** 关闭向导。 */
  onClose: () => void;
  /** 标题的 id，作为向导弹框的无障碍名称。 */
  titleId: string;
};

/**
 * 创建账本向导的完成页（第 6 步之后，不计入进度条）。
 * 统计来自完成写入时保存的数据与第 6 步最新读取的待邀请成员数，为 0 的项目隐藏。
 * 打开时两侧放礼花、插画动起来、数字从 0 跳到最终值（一个账本只看到一次）。
 */
export function LedgerSetupCompleteScreen({
  completion,
  completeHref,
  onClose,
  titleId,
}: LedgerSetupCompleteScreenProps) {
  const stats = [
    {
      count: completion.accountCount,
      label: translate("ledgerSetup.complete.stats.accounts"),
    },
    {
      count: completion.merchantCount,
      label: translate("ledgerSetup.complete.stats.merchants"),
    },
    {
      count: completion.placeholderMemberCount,
      label: translate("ledgerSetup.complete.stats.placeholderMembers"),
    },
  ].filter(({ count }) => count > 0);
  const { themeKey } = useUserTheme();
  // 只在完成页出现时放一次，之后换主题不重放。
  const [celebrationThemeKey] = useState(themeKey);

  useEffect(
    () =>
      launchCelebration({
        delay: designTokens.motion.celebration.confettiDelay,
        pattern: "sideCannons",
        themeKey: celebrationThemeKey,
      }),
    [celebrationThemeKey],
  );

  return (
    <>
      <DialogContent sx={contentSx}>
        <Stack spacing={2.5} sx={bodySx}>
          <LedgerSetupCompleteIllustration
            label={translate("ledgerSetup.complete.illustrationLabel")}
          />
          <Stack spacing={0.75}>
            <Typography component="h2" id={titleId} sx={titleSx}>
              {translate("ledgerSetup.complete.title")}
            </Typography>
            <Typography color="textSecondary" sx={descriptionSx}>
              {translate("ledgerSetup.complete.description", {
                ledgerName: completion.ledgerName,
              })}
            </Typography>
          </Stack>

          {stats.length > 0 ? (
            <SoftCard
              aria-label={translate("ledgerSetup.complete.summaryLabel")}
              component="section"
              sx={summaryCardSx}
            >
              <Box component="dl" sx={statListSx}>
                {stats.map(({ count, label }) => (
                  // 读屏按「标签 → 数字」读出；视觉上数字在上（column-reverse）。
                  <Box key={label} sx={statItemSx}>
                    <Typography component="dt" sx={statLabelSx}>
                      {label}
                    </Typography>
                    <StatCount count={count} />
                  </Box>
                ))}
              </Box>
            </SoftCard>
          ) : null}
        </Stack>
      </DialogContent>

      <Box sx={actionsSx}>
        <PrimaryActionButton
          fullWidth
          {...(completeHref === undefined
            ? { href: undefined }
            : { href: completeHref })}
          onClick={onClose}
        >
          {translate("ledgerSetup.complete.startJourney")}
        </PrimaryActionButton>
      </Box>
    </>
  );
}

function StatCount({ count }: { count: number }) {
  const value = useCountUp(count);
  return (
    <Typography component="dd" sx={statCountSx}>
      {value}
    </Typography>
  );
}

const contentSx = {
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  px: { xs: 2, sm: 3 },
  py: 3,
};

const bodySx = {
  alignItems: "center",
  textAlign: "center",
};

const titleSx = {
  color: "text.primary",
  fontSize: 24,
  fontWeight: 900,
};

const descriptionSx = {
  fontSize: 15,
  fontWeight: 700,
  overflowWrap: "anywhere",
};

const summaryCardSx = {
  borderRadius: `${designTokens.radius.lg}px`,
  px: 1,
  py: 2,
  width: "100%",
};

const statListSx = {
  display: "flex",
  m: 0,
};

const statItemSx = {
  alignItems: "center",
  display: "flex",
  flex: 1,
  flexDirection: "column-reverse",
  gap: 0.25,
  minWidth: 0,
  "& + &": {
    borderLeft: "1px solid",
    borderColor: "divider",
  },
};

const statCountSx = {
  color: "var(--user-theme-action-text)",
  fontSize: 24,
  fontWeight: 900,
  lineHeight: 1.2,
  m: 0,
};

const statLabelSx = {
  color: "text.secondary",
  fontSize: 13,
  fontWeight: 700,
};

const actionsSx = {
  bgcolor: "background.paper",
  pb: 1.5,
  pt: 1.2,
  px: { xs: 2, sm: 3 },
};
