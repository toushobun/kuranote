import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import Alert from "@mui/material/Alert";

import { placeholderMemberText } from "config/placeholderMemberText";

/**
 * 「以某人身份加入」说明，邀请弹窗（邀请人看）与邀请落地页（被邀请人看）共用。
 * 名字必须来自实时读取的待邀请成员显示名，不使用链接参数或快照。
 */
export function LedgerInviteIdentityNotice({
  name,
  viewer = "invitee",
}: {
  name: string;
  viewer?: "invitee" | "inviter";
}) {
  return (
    <Alert
      icon={<BadgeRoundedIcon fontSize="inherit" />}
      severity="info"
      sx={noticeSx}
    >
      {viewer === "inviter"
        ? placeholderMemberText.inviterIdentityNotice(name)
        : placeholderMemberText.identityNotice(name)}
    </Alert>
  );
}

const noticeSx = {
  alignItems: "center",
  fontWeight: 600,
};
