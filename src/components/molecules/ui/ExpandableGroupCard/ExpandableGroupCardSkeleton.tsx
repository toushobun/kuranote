import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { designTokens } from "theme/theme";

/**
 * 收起状态的分组卡片骨架（箭头、图标、名称与小字、编辑与拖动）。
 * 商家管理、分类管理的加载画面共用，与 ExpandableGroupCard 的标题行同尺寸。
 */
export function ExpandableGroupCardListSkeleton({ count }: { count: number }) {
  return (
    <DataItemCardList>
      {Array.from({ length: count }, (_, index) => (
        <DataItemCard
          disablePadding
          key={index}
          sx={{ px: dataItemCardPadding }}
        >
          <Stack
            direction="row"
            spacing={{ xs: 0.5, sm: 1 }}
            sx={{ alignItems: "center", minHeight: 60, py: 0.75 }}
          >
            <KeyboardArrowRightRoundedIcon
              aria-hidden="true"
              sx={{ color: "text.disabled", mx: 0.5 }}
            />
            <Skeleton
              height={38}
              sx={{ borderRadius: `${designTokens.radius.sm}px` }}
              variant="rounded"
              width={38}
            />
            <Stack spacing={0.5} sx={{ flex: 1, pl: { xs: 0.75, sm: 0.25 } }}>
              <Skeleton width="36%" />
              <Skeleton width="24%" />
            </Stack>
            <Skeleton height={28} variant="circular" width={28} />
            <Skeleton height={28} variant="circular" width={28} />
          </Stack>
        </DataItemCard>
      ))}
    </DataItemCardList>
  );
}
