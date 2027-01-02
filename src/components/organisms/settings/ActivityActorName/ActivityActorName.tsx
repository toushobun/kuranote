import Box from "@mui/material/Box";

import { AiBadge } from "atoms/ui/AiBadge/AiBadge";
import { translate } from "i18n/translate";
import type { ActivityActor } from "utils/activityLogDisplay";

/** 操作记录里加粗的操作人名字；AI 代为操作时名字后加「AI」小标。 */
export function ActivityActorName({ actor }: { actor: ActivityActor | null }) {
  return (
    <Box component="span" sx={{ fontWeight: 700 }}>
      {actor?.name ?? translate("activityLog.unknownMember")}
      {actor?.viaAi ? <AiBadge /> : null}
    </Box>
  );
}
