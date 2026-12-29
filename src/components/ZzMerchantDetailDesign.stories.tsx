// 设计图用临时 Story（不提交）：商家消费详情页。
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { PageBackButton } from "atoms/ui/PageBackButton/PageBackButton";
import { SectionCard } from "molecules/ui/SectionCard";
import { TransactionMonthList } from "organisms/transactions/TransactionMonthList/TransactionMonthList";
import { TransactionActiveFilterBar } from "templates/transactions/TransactionActiveFilterBar/TransactionActiveFilterBar";
import { TransactionSearchTemplate } from "templates/transactions/TransactionSearch";
import { TransactionsPageHeader } from "templates/transactions/TransactionsPageHeader/TransactionsPageHeader";
import { TransactionsStickyHeader } from "templates/transactions/TransactionsStickyHeader";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "templates/transactions/transactionsPageLayout";
import { designTokens } from "theme/theme";
import { transactionFlowColors } from "theme/transactionColors";
import type {
  TransactionGroupSummaryItem,
  TransactionListItem,
  TransactionTimeGroupViewData,
} from "types/transactions";
import { formatAmount } from "utils/accounts";
import { groupTransactionItemsByDate } from "utils/transactions";

const merchant = { id: "seven-eleven", name: "7-Eleven", tag: "便利店" };
const monthly = [9820, 11240, 8650, 12980, 10310, 9470, 14820, 13260, 9940, 11780, 10620, 7880];

function item(i: number, day: number, month: number, amount: number, cat: string, parent: string, note: string | null, account = "Suica"): TransactionListItem {
  const at = new Date(Date.UTC(2026, month - 1, day, 1 + (i % 10), 10 + i, 0)).toISOString();
  return {
    account_currency: "JPY",
    account_name: account,
    amount: String(amount),
    converted_amount: String(amount),
    categoryItems: [{ amount: String(amount), categoryName: cat, categoryType: "expense", parentCategoryName: parent }],
    created_at: at,
    id: `00000000-0000-4000-8000-${String(990000 + i).padStart(12, "0")}`,
    merchant_icon_url: null,
    merchant_name: merchant.name,
    merchant_id: merchant.id,
    note,
    recorder_name: null,
    transaction_at: at,
    type: "expense",
  } as TransactionListItem;
}

const decItems = [
  item(1, 28, 12, 698, "午餐", "饮食", "饭团和茶"),
  item(2, 27, 12, 1280, "日用品", "生活", null, "三井住友卡"),
  item(3, 27, 12, 248, "咖啡", "饮食", null),
  item(4, 25, 12, 1560, "零食", "饮食", "圣诞蛋糕"),
  item(5, 24, 12, 532, "午餐", "饮食", null),
];

function monthGroup(month: number, amount: number, count: number, year = 2026): TransactionGroupSummaryItem {
  const key = `${year}-${String(month).padStart(2, "0")}`;
  return {
    id: `month:${key}`,
    key,
    label: `${year}年${month}月`,
    summary: { balance: String(-amount), currency: "JPY", expense: String(amount), income: "0" },
    transactionCount: count,
  };
}

function buildView(expandedMonth: number | null): TransactionTimeGroupViewData {
  const groups = [12, 11, 10, 9, 8, 7].map((m) => monthGroup(m, monthly[m - 1], 6 + (m % 5)));
  const expanded = expandedMonth ? groups.find((g) => g.key.endsWith(String(expandedMonth).padStart(2, "0")))! : null;
  return {
    groupBy: "month",
    groups,
    initialDateGroupsByGroupId: expanded
      ? { [expanded.id]: groupTransactionItemsByDate(expandedMonth === 12 ? decItems : decItems.map((it, i) => item(10 + i, 20 - i * 3, expandedMonth!, Number(it.amount) + 120 * i, it.categoryItems[0].categoryName, it.categoryItems[0].parentCategoryName ?? "", null)), "JPY") }
      : {},
    initialExpandedGroupId: expanded?.id ?? null,
    initialNextItemOffsetByGroupId: expanded ? { [expanded.id]: null } : {},
    nextOffset: null,
  };
}

async function loadGroupItemsAction() {
  return { groups: [], nextOffset: null };
}
async function loadMoreGroupsAction() {
  return { groupBy: "month" as const, groups: [], nextOffset: null };
}

const expenseColor = transactionFlowColors.expense.text;
const barColor = "color-mix(in srgb, var(--user-theme-action-text) 42%, var(--user-theme-card-bg))";
const strongBar = "var(--user-theme-action-text)";

/** 页顶：返回 + 右上角编辑。 */
function DetailTopBar() {
  return (
    <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
      <PageBackButton aria-label="返回" href="/merchants" />
    </Stack>
  );
}

function Hero() {
  const metrics = [
    { label: "笔数", value: "312 笔" },
    { label: "月均", value: "¥10,898" },
    { label: "最近一次", value: "12/28" },
  ];
  return (
    <SectionCard sx={{ borderRadius: `${designTokens.radius.xl}px`, position: "relative" }}>
      <IconButton aria-label="编辑商家" sx={{ color: "var(--user-theme-secondary-text)", position: "absolute", right: 12, top: 12 }}>
        <EditOutlinedIcon />
      </IconButton>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <EntityAvatar kind="merchant" name={merchant.name} size={56} toneKey={merchant.id} />
        <Stack spacing={0.5} sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 22, fontWeight: 900, lineHeight: 1.2 }}>{merchant.name}</Typography>
          <Box component="span" sx={chipSx}>{merchant.tag}</Box>
        </Stack>
      </Stack>
      <Typography sx={{ color: "var(--user-theme-balance-text)", fontSize: 15, fontWeight: 800, mt: 2.5 }}>累计支出</Typography>
      <Typography sx={{ color: expenseColor, fontSize: 34, fontWeight: 900, letterSpacing: "-0.01em", lineHeight: 1.2, mt: 0.25 }}>
        ¥340,028
      </Typography>
      <Divider sx={{ borderColor: "var(--user-theme-card-border)", my: 2 }} />
      <Stack direction="row" divider={<Divider flexItem orientation="vertical" sx={{ borderColor: "var(--user-theme-card-border)" }} />}>
        {metrics.map((m) => (
          <Stack key={m.label} spacing={0.5} sx={{ alignItems: "center", flex: 1 }}>
            <Typography sx={{ color: "var(--user-theme-secondary-text)", fontSize: 13, fontWeight: 700 }}>{m.label}</Typography>
            <Typography sx={{ fontSize: 16, fontWeight: 900 }}>{m.value}</Typography>
          </Stack>
        ))}
      </Stack>
    </SectionCard>
  );
}

/** 每月柱状图：选中的月加深并标金额；点柱子 = 下方列表跳到那个月。 */
function MonthlyChart({ selected }: { selected: number }) {
  const max = 15000;
  const ticks = [0, 5000, 10000, 15000];
  return (
    <SectionCard sx={{ borderRadius: `${designTokens.radius.xl}px` }}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
        <Typography component="h2" sx={{ color: "var(--user-theme-balance-text)", fontSize: 17, fontWeight: 900 }}>
          每月支出
        </Typography>
        <Stack direction="row" sx={{ alignItems: "center" }}>
          <IconButton size="small"><ChevronLeftRoundedIcon /></IconButton>
          <Typography sx={{ fontSize: 15, fontWeight: 800 }}>2026年</Typography>
          <IconButton disabled size="small"><ChevronRightRoundedIcon /></IconButton>
        </Stack>
      </Stack>
      <Box sx={{ display: "flex", height: 150, mt: 4 }}>
        <Box sx={{ flexShrink: 0, position: "relative", width: 36 }}>
          {ticks.map((t) => (
            <Typography key={t} sx={{ bottom: `${(t / max) * 100}%`, color: "var(--user-theme-secondary-text)", fontSize: 11, lineHeight: 1, position: "absolute", right: 6, transform: "translateY(50%)" }}>
              {t === 0 ? "0" : `${t / 10000}万`.replace("0.5万", "5千").replace("1.5万", "1.5万")}
            </Typography>
          ))}
        </Box>
        <Box sx={{ borderLeft: "1px solid var(--user-theme-card-border)", flex: 1, position: "relative" }}>
          {ticks.map((t) => (
            <Box key={t} sx={{ borderTop: "1px solid var(--user-theme-card-border)", bottom: `${(t / max) * 100}%`, left: 0, position: "absolute", right: 0 }} />
          ))}
          <Box sx={{ alignItems: "flex-end", display: "flex", gap: "6px", height: "100%", position: "relative", px: 0.75 }}>
            {monthly.map((amount, i) => {
              const isSel = i + 1 === selected;
              const h = (amount / max) * 100;
              return (
                <Box key={i} sx={{ alignItems: "flex-end", display: "flex", flex: 1, height: "100%", justifyContent: "center", position: "relative" }}>
                  {isSel ? (
                    <Box component="span" sx={{ backgroundColor: strongBar, borderRadius: 99, bottom: `calc(${h}% + 6px)`, color: "var(--user-theme-card-bg)", fontSize: 12, fontWeight: 800, left: "50%", position: "absolute", px: 1, py: 0.25, transform: `translateX(${i > 8 ? "-85%" : i < 2 ? "-15%" : "-50%"})`, whiteSpace: "nowrap", zIndex: 1 }}>
                      {formatAmount(amount, "JPY")}
                    </Box>
                  ) : null}
                  <Box sx={{ backgroundColor: isSel ? strongBar : barColor, borderRadius: "6px 6px 0 0", height: `${h}%`, maxWidth: 16, width: "100%" }} />
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>
      <Box sx={{ display: "flex", gap: "6px", mt: 0.75, pl: "41px", pr: 0.75 }}>
        {monthly.map((_, i) => (
          <Box key={i} sx={{ color: i + 1 === selected ? "text.primary" : "var(--user-theme-secondary-text)", flex: 1, fontSize: 11, fontWeight: i + 1 === selected ? 900 : 400, textAlign: "center", whiteSpace: "nowrap" }}>
            {i + 1}
          </Box>
        ))}
      </Box>
    </SectionCard>
  );
}

function DetailPage({ selected }: { selected: number }) {
  return (
    <Box data-page-background="transactions" sx={transactionPageFrameSx}>
      <Stack spacing={2.2} sx={transactionPageContentSx}>
        <TransactionsStickyHeader>
          <DetailTopBar />
        </TransactionsStickyHeader>
        {selected === 12 ? <Hero /> : null}
        <MonthlyChart selected={selected} />
        <TransactionMonthList
          loadGroupItemsAction={loadGroupItemsAction}
          loadMoreGroupsAction={loadMoreGroupsAction}
          timeGroupView={buildView(selected)}
        />
      </Stack>
    </Box>
  );
}

/** 明细筛选 / 搜索里出现的商家汇总行：点进商家详情。 */
function MerchantSummaryLink({ amount, count }: { amount: string; count: number }) {
  return (
    <DataItemCard disablePadding sx={{ borderRadius: `${designTokens.radius.xl}px`, overflow: "hidden" }}>
      <NavigationFeedbackLink href="/merchants/seven-eleven" sx={{ alignItems: "center", color: "inherit", display: "flex", gap: 1.5, px: 2, py: 1.5, textDecoration: "none" }}>
        <EntityAvatar kind="merchant" name={merchant.name} size={44} toneKey={merchant.id} />
        <Stack sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 16, fontWeight: 800 }}>{merchant.name}</Typography>
          <Typography sx={{ color: "var(--user-theme-secondary-text)", fontSize: 13 }}>{count} 笔</Typography>
        </Stack>
        <Typography sx={{ color: expenseColor, fontSize: 18, fontWeight: 900 }}>{amount}</Typography>
        <ChevronRightRoundedIcon sx={{ color: "var(--user-theme-secondary-text)" }} />
      </NavigationFeedbackLink>
    </DataItemCard>
  );
}

function FilteredTransactions() {
  return (
    <Box data-page-background="transactions" sx={transactionPageFrameSx}>
      <Stack spacing={2.2} sx={transactionPageContentSx}>
        <TransactionsStickyHeader>
          <TransactionsPageHeader hasActiveDisplaySettings onFilter={() => {}} onSearch={() => {}} />
        </TransactionsStickyHeader>
        <Stack spacing={1.3}>
          <TransactionActiveFilterBar
            chips={[{ avatar: { iconUrl: null, id: merchant.id, kind: "merchant" }, key: "merchantId", label: merchant.name }]}
            onClear={() => {}}
            onRemove={() => {}}
          />
          <MerchantSummaryLink amount="¥340,028" count={312} />
          <TransactionMonthList loadGroupItemsAction={loadGroupItemsAction} loadMoreGroupsAction={loadMoreGroupsAction} timeGroupView={buildView(12)} />
        </Stack>
      </Stack>
    </Box>
  );
}

const meta = {
  title: "Zz/MerchantDetailDesign",
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <Box sx={{ px: 2, py: 4 }}><Story /></Box>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Detail: Story = { render: () => <DetailPage selected={12} /> };
export const DetailMonthTapped: Story = { render: () => <DetailPage selected={8} /> };
export const Filtered: Story = { render: () => <FilteredTransactions /> };
export const Search: Story = {
  render: () => {
    const view = buildView(12);
    return (
      <TransactionSearchTemplate
        beforeResults={<MerchantSummaryLink amount="¥340,028" count={312} />}
        errorMessage={null}
        initialQuery="7-Eleven"
        searchView={{ groupView: view, totalCount: 312 }}
      />
    );
  },
};

const chipSx = {
  alignSelf: "flex-start",
  backgroundColor: "var(--user-theme-tx-summary-bg)",
  borderRadius: 99,
  color: "var(--user-theme-balance-text)",
  fontSize: 12,
  fontWeight: 800,
  px: 1.25,
  py: 0.25,
};
