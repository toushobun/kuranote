import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { KuraItemIcon } from "atoms/icons";
import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { translate } from "i18n/translate";
import type {
  MerchantRepeatItem,
  MerchantRepeatPattern,
} from "internal/transaction";
import { ItemIconBadge } from "molecules/ui/ExpandableGroupHeader/ExpandableGroupHeader";
import { designTokens } from "theme/theme";
import { formatAmount } from "utils/accounts";
import { formatTransactionMonthDay } from "utils/transactions";

/** 名称优先用明细备注，没有备注用分类名。 */
function itemLabel(item: MerchantRepeatItem) {
  return item.note ?? item.categoryName;
}

/** 一个明细：名称是备注时写分类，名称是分类时写大分类；多个明细写项数。 */
function patternDetail(items: readonly MerchantRepeatItem[]) {
  if (items.length > 1)
    return translate("repeatEntry.itemCount", { count: String(items.length) });
  const [item] = items;
  return item.note ? item.categoryName : (item.parentCategoryName ?? "");
}

export function RepeatPatternRow({
  href,
  pattern,
}: {
  href: string;
  pattern: MerchantRepeatPattern;
}) {
  const detail = [
    patternDetail(pattern.items),
    translate("repeatEntry.lastAmount", {
      amount: formatAmount(pattern.amount, pattern.currency),
    }),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <DataItemCard disablePadding>
      <NavigationFeedbackLink href={href} sx={rowSx}>
        <PatternIcon items={pattern.items} />
        <Stack sx={{ flex: 1, minWidth: 0, textAlign: "left" }}>
          <Typography noWrap sx={titleSx}>
            {pattern.items.map(itemLabel).join("、")}
          </Typography>
          <Typography noWrap sx={secondarySx}>
            {detail}
          </Typography>
        </Stack>
        <Stack sx={{ alignItems: "flex-end", flexShrink: 0 }}>
          <Typography sx={titleSx}>
            {translate("repeatEntry.count", { count: String(pattern.count) })}
          </Typography>
          <Typography sx={secondarySx}>
            {formatTransactionMonthDay(pattern.latestTransactionAt)}
          </Typography>
        </Stack>
      </NavigationFeedbackLink>
    </DataItemCard>
  );
}

/** 一个明细用分类图标；多个明细把前两个图标错开叠放。 */
function PatternIcon({ items }: { items: readonly MerchantRepeatItem[] }) {
  if (items.length === 1) {
    return <ItemIconBadge icon={items[0].categoryIconName} />;
  }
  return (
    <Box aria-hidden="true" sx={stackSx}>
      {items.slice(0, 2).map((item, index) => (
        <Box
          key={index}
          sx={{ ...stackedIconSx, left: index * 10, top: index * 10 }}
        >
          <KuraItemIcon name={item.categoryIconName} />
        </Box>
      ))}
    </Box>
  );
}

const rowSx = {
  alignItems: "center",
  display: "flex",
  gap: 1.3,
  justifyContent: "flex-start",
  p: dataItemCardPadding,
  width: "100%",
} as const;
const titleSx = { fontSize: 15, fontWeight: 800 } as const;
const secondarySx = { color: "text.secondary", fontSize: 12.5 } as const;
const stackSx = {
  flexShrink: 0,
  height: 38,
  position: "relative",
  width: 38,
} as const;
const stackedIconSx = {
  alignItems: "center",
  bgcolor: "var(--user-theme-icon-badge-bg)",
  border: "2px solid var(--user-theme-card-bg)",
  borderRadius: `${designTokens.radius.sm}px`,
  display: "flex",
  fontSize: "1rem",
  height: 28,
  justifyContent: "center",
  position: "absolute",
  width: 28,
} as const;
