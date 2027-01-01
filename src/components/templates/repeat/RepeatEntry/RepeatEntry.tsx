"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { repeatEntryHref, routePaths, transactionCopyHref } from "config/paths";
import { translate } from "i18n/translate";
import type { FrequentMerchant } from "internal/transaction";
import {
  merchantRepeatPeriods,
  type MerchantRepeatPattern,
  type MerchantRepeatPeriod,
} from "internal/transaction";
import { EmptyState } from "molecules/ui/EmptyState";
import { SegmentTabs } from "molecules/ui/SegmentTabs";
import type { FlowMerchant } from "organisms/transactions/MerchantStep/MerchantStep.types";
import { ReceiptMerchantDrawer } from "organisms/transactions/ReceiptMerchantDrawer/ReceiptMerchantDrawer";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { rowPressSx } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";
import type { MerchantTag } from "types/merchants";

import { RepeatPatternRow } from "./RepeatPatternRow";

type RepeatEntryTemplateProps = {
  frequentMerchants: FrequentMerchant[];
  merchant: FlowMerchant | null;
  merchants: FlowMerchant[];
  merchantTags: MerchantTag[];
  patterns: MerchantRepeatPattern[];
  period: MerchantRepeatPeriod;
};

/**
 * 再记一笔（#1542）：选商家后按订单种类列出自己记过的次数，点一行复制最近一笔打开记一笔。
 * 商家与范围写在网址里，切换时整块列表换成骨架。
 */
export function RepeatEntryTemplate({
  frequentMerchants,
  merchant,
  merchants,
  merchantTags,
  patterns,
  period,
}: RepeatEntryTemplateProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic({ merchant, period });
  const [pickerOpen, setPickerOpen] = useState(merchant === null);

  function show(next: {
    merchant: FlowMerchant;
    period: MerchantRepeatPeriod;
  }) {
    startTransition(() => {
      setShown(next);
      router.replace(
        repeatEntryHref({ merchantId: next.merchant.id, period: next.period }),
        { scroll: false },
      );
    });
  }

  const returnTo = shown.merchant
    ? repeatEntryHref({ merchantId: shown.merchant.id, period: shown.period })
    : routePaths.repeatEntry;

  return (
    <SettingsPageLayout
      stickyHeader
      back={{
        href: routePaths.dashboard,
        label: translate("repeatEntry.backToHome"),
      }}
      title={translate("repeatEntry.title")}
    >
      <Stack spacing={1.5}>
        <RepeatMerchantCard
          merchant={shown.merchant}
          onClick={() => setPickerOpen(true)}
        />
        {shown.merchant ? (
          <>
            <RepeatPeriodTabs
              value={shown.period}
              onChange={(nextPeriod) =>
                shown.merchant &&
                show({ merchant: shown.merchant, period: nextPeriod })
              }
            />
            {pending ? (
              <RepeatPatternListSkeleton />
            ) : patterns.length > 0 ? (
              <DataItemCardList
                aria-label={translate("repeatEntry.patterns")}
                component="section"
              >
                {patterns.map((pattern) => (
                  <RepeatPatternRow
                    href={transactionCopyHref({
                      method: "merchant",
                      recordId: pattern.latestRecordId,
                      returnTo,
                    })}
                    key={pattern.key}
                    pattern={pattern}
                  />
                ))}
              </DataItemCardList>
            ) : (
              <EmptyState
                action={
                  shown.period === "1y" ? null : (
                    <Button
                      sx={emptyActionSx}
                      variant="outlined"
                      onClick={() =>
                        shown.merchant &&
                        show({ merchant: shown.merchant, period: "1y" })
                      }
                    >
                      {translate("repeatEntry.showYear")}
                    </Button>
                  )
                }
                title={translate("repeatEntry.empty", { period: shown.period })}
              />
            )}
          </>
        ) : null}
      </Stack>
      <ReceiptMerchantDrawer
        frequentMerchants={frequentMerchants}
        merchantTags={merchantTags}
        merchants={merchants}
        picker={{
          closePicker: () => setPickerOpen(false),
          onAddMerchant: undefined,
          open: pickerOpen,
          openPicker: () => setPickerOpen(true),
          selectMerchant: (selected) => {
            setPickerOpen(false);
            show({ merchant: selected, period: shown.period });
          },
          suspended: false,
        }}
        selectedMerchantId={shown.merchant?.id}
      />
    </SettingsPageLayout>
  );
}

/** 已选商家（点了换商家）；还没选时显示「选择商家」。 */
export function RepeatMerchantCard({
  merchant,
  onClick,
}: {
  merchant: FlowMerchant | null;
  onClick?: () => void;
}) {
  return (
    <DataItemCard disablePadding>
      <ButtonBase
        disableRipple
        sx={[merchantRowSx, rowPressSx]}
        type="button"
        onClick={onClick}
      >
        {merchant ? (
          <EntityAvatar
            iconUrl={merchant.icon_url}
            kind="merchant"
            name={merchant.name}
            size={40}
            toneKey={merchant.id}
          />
        ) : null}
        <Typography noWrap sx={merchantNameSx}>
          {merchant ? merchant.name : translate("repeatEntry.pickMerchant")}
        </Typography>
        {merchant ? (
          <Typography sx={changeMerchantSx}>
            {translate("repeatEntry.changeMerchant")}
          </Typography>
        ) : null}
        <ChevronRightRoundedIcon sx={{ color: "text.secondary" }} />
      </ButtonBase>
    </DataItemCard>
  );
}

export function RepeatPeriodTabs({
  onChange,
  value,
}: {
  /** 不传时只显示（加载画面）。 */
  onChange?: (period: MerchantRepeatPeriod) => void;
  value: MerchantRepeatPeriod;
}) {
  return (
    <SegmentTabs
      ariaLabel={translate("repeatEntry.periodTabs")}
      items={merchantRepeatPeriods.map((period) => ({
        label: translate(`repeatEntry.periodLabels.${period}`),
        value: period,
      }))}
      value={value}
      onChange={(next) =>
        onChange?.(merchantRepeatPeriods.find((p) => p === next) ?? value)
      }
    />
  );
}

const skeletonRows = ["a", "b", "c", "d"];

export function RepeatPatternListSkeleton() {
  return (
    <DataItemCardList
      aria-label={translate("repeatEntry.loading")}
      role="status"
    >
      {skeletonRows.map((key) => (
        <Skeleton
          height={70}
          key={key}
          sx={{ borderRadius: `${designTokens.radius.md}px` }}
          variant="rounded"
        />
      ))}
    </DataItemCardList>
  );
}

const merchantRowSx = {
  alignItems: "center",
  borderRadius: "inherit",
  display: "flex",
  gap: 1.3,
  justifyContent: "flex-start",
  minHeight: 68,
  p: dataItemCardPadding,
  textAlign: "left",
  width: "100%",
} as const;
const merchantNameSx = {
  flex: 1,
  fontSize: 17,
  fontWeight: 800,
  minWidth: 0,
} as const;
const changeMerchantSx = {
  color: "text.secondary",
  fontSize: 12.5,
  fontWeight: 700,
} as const;
const emptyActionSx = {
  borderRadius: `${designTokens.radius.full}px`,
  fontWeight: 800,
  px: 2.5,
} as const;
