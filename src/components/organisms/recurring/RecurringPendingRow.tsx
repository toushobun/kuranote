"use client";

import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";
import { designTokens } from "theme/theme";
import type { RecurringTemplateSummary } from "utils/recurring/recurringTemplateSummary";

type RecurringPendingRowProps = {
  avatar: RecurringTemplateSummary["avatar"];
  onSkip?: () => void;
  /** 没有记账权限时不显示「记一笔」。 */
  recordHref?: string | null;
  secondary: string;
  title: string;
};

/** 待记账的一行：定期记账列表与首页共用。 */
export function RecurringPendingRow({
  avatar,
  onSkip,
  recordHref,
  secondary,
  title,
}: RecurringPendingRowProps) {
  return (
    <Stack direction="row" spacing={1.3} sx={{ alignItems: "center" }}>
      <EntityAvatar
        iconUrl={avatar.iconUrl}
        kind={avatar.kind}
        name={avatar.name}
        size={40}
        toneKey={avatar.toneKey}
      />
      <Stack sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={titleSx}>
          {title}
        </Typography>
        <Typography noWrap sx={secondarySx}>
          {secondary}
        </Typography>
      </Stack>
      {recordHref ? (
        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
          {onSkip ? (
            <Button
              onClick={onSkip}
              size="small"
              sx={{ color: "text.secondary", minWidth: 0 }}
            >
              {translate("recurring.skip")}
            </Button>
          ) : null}
          <Button
            href={recordHref}
            size="small"
            sx={recordButtonSx}
            variant="contained"
          >
            {translate("recurring.record")}
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}

const titleSx = { fontSize: 15, fontWeight: 800 } as const;
const secondarySx = { color: "text.secondary", fontSize: 12.5 } as const;

const recordButtonSx = {
  borderRadius: `${designTokens.radius.full}px`,
  fontWeight: 800,
  px: 2,
  whiteSpace: "nowrap",
} as const;
