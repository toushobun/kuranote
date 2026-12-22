"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { actionPendingMessages } from "config/actionPendingMessages";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { SoftCard } from "atoms/ui/SoftCard";
import { routePaths } from "config/paths";
import { executeClientMutation } from "lib/api/clientMutation";
import { LedgerInviteRoleRow } from "molecules/ledgers/LedgerInviteRoleRow";
import { LedgerInviteIdentityNotice } from "molecules/ledgers/LedgerInviteIdentityNotice";
import { celebrationPopInSx } from "molecules/ui/celebration/celebrationMotion";
import { launchCelebration } from "molecules/ui/celebration/launchCelebration";
import { FailureFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import {
  ledgerInviteErrorCodes,
  ledgerInviteErrorMessages,
  type LedgerInvitePreview,
} from "internal/ledger";
import { PageShell } from "templates/layout/PageShell";
import { fullViewportPageBackgroundSx } from "templates/layout/fullViewportPageBackgroundSx";
import { designTokens } from "theme/theme";
import { defaultUserThemeKey } from "theme/userThemeTokens";
import type { LedgerInviteRole } from "types/ledgers";

const joinedIllustration = {
  alt: "已经加入账本插图",
  src: "/assets/ledger-invite/invite-joined.png",
};

const inviteRoleDescriptions: Record<LedgerInviteRole, string> = {
  admin: "加入后可管理账本、成员与基础设置，并共同记录数据。",
  member: "加入后可共同查看和记录该账本的数据。",
  viewer: "加入后可查看该账本的数据，但不能新增或修改记录。",
};

type LedgerInviteTemplateProps = {
  exitHref?: string;
  preview: LedgerInvitePreview;
  token: string;
};

export function LedgerInviteTemplate({
  exitHref = routePaths.dashboard,
  preview,
  token,
}: LedgerInviteTemplateProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // 刚接受邀请：插画换成「已加入」猫咪并放礼花，稍后进入首页。
  const [joined, setJoined] = useState(false);
  const illustrationSlotRef = useRef<HTMLDivElement>(null);
  const navigateTimerRef = useRef(0);

  useEffect(() => () => window.clearTimeout(navigateTimerRef.current), []);
  const isAlreadyMember = preview.status === "already_member";
  const isInvalid =
    preview.status === "invalid" ||
    preview.status === "revoked" ||
    preview.status === "accepted";
  const canJoin = !isInvalid && !isAlreadyMember;
  // 只有有效的绑定邀请才展示身份说明；名字来自预览 RPC 实时读取的占位名。
  const identityName =
    canJoin && preview.isPlaceholderBound
      ? preview.placeholderDisplayName
      : null;
  const illustration = isInvalid
    ? {
        alt: "邀请已失效插图",
        src: "/assets/ledger-invite/invite-invalid.png",
      }
    : isAlreadyMember
      ? joinedIllustration
      : {
          alt: "邀请加入账本插图",
          src: "/assets/kura-invite/invite_illustration.png",
        };

  async function acceptInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    const result = await executeClientMutation({
      fallbackErrorMessage:
        ledgerInviteErrorMessages[ledgerInviteErrorCodes.acceptFailed],
      init: {
        body: JSON.stringify({ token }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      },
      networkErrorMessage: "加入账本失败，请检查网络后重试。",
      onSuccess: celebrateAndEnterDashboard,
      url: "/api/ledger-invites/accept",
    });

    if (!result.ok) {
      setErrorMessage(result.errorMessage);
      setIsSubmitting(false);
    }
  }

  /** 加入成功：猫咪蹦出来、从插画处放一小束礼花，按钮保持处理中直到进入首页。 */
  function celebrateAndEnterDashboard() {
    setJoined(true);
    router.prefetch(routePaths.dashboard);
    const slot = illustrationSlotRef.current?.getBoundingClientRect();
    launchCelebration({
      origin: slot
        ? {
            x: (slot.left + slot.width / 2) / window.innerWidth,
            y: (slot.top + slot.height * 0.45) / window.innerHeight,
          }
        : undefined,
      pattern: "burst",
      // 邀请页在 AppShell 之外，按默认主题显示，礼花颜色与之一致。
      themeKey: defaultUserThemeKey,
    });
    navigateTimerRef.current = window.setTimeout(() => {
      router.push(routePaths.dashboard);
      router.refresh();
    }, designTokens.motion.celebration.joinNavigateDelay);
  }

  return (
    <>
      <Box aria-hidden="true" sx={fullViewportPageBackgroundSx} />
      <PageShell maxWidth="xs" sx={pageShellSx}>
        <Stack spacing={2.5} sx={{ minHeight: "100dvh", py: 2 }}>
          <Box
            data-testid="ledger-invite-page-illustration-slot"
            ref={illustrationSlotRef}
            sx={illustrationSlotSx}
          >
            {joined ? null : (
              <InviteIllustrationImage priority {...illustration} />
            )}
            {canJoin ? (
              // 先加载好「已加入」插图，加入成功时立即换上。
              <Box hidden={!joined} sx={joined ? joinedSx : undefined}>
                <InviteIllustrationImage
                  {...joinedIllustration}
                  alt={joined ? joinedIllustration.alt : ""}
                />
              </Box>
            ) : null}
            <IconButton
              aria-label="返回"
              component={Link}
              href={exitHref}
              sx={backButtonSx}
            >
              <ArrowBackRoundedIcon />
            </IconButton>
          </Box>

          <Stack spacing={1} sx={{ textAlign: "center" }}>
            <Typography component="h1" variant="h4" sx={{ fontWeight: 800 }}>
              {isInvalid
                ? "邀请已失效"
                : isAlreadyMember
                  ? "你已经加入该账本"
                  : "邀请你加入账本"}
            </Typography>
            <Typography color="textSecondary">
              {isInvalid
                ? "该邀请链接已经失效，请联系管理员重新发送邀请。"
                : isAlreadyMember
                  ? "当前账号已经是该账本成员，无需再次加入。"
                  : `${preview.inviterName ?? "账本管理员"} 邀请你共同记录生活。`}
            </Typography>
          </Stack>

          {!isInvalid && preview.ledgerName ? (
            <SoftCard sx={{ p: 2.25 }}>
              <Stack spacing={1.75}>
                <Stack
                  direction="row"
                  spacing={1.2}
                  sx={{ alignItems: "center" }}
                >
                  <Box sx={ledgerIconSx}>
                    <HomeRoundedIcon />
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    {preview.ledgerName}
                  </Typography>
                </Stack>
                <LedgerInviteRoleRow role={preview.inviteRole ?? "member"} />
                <Typography color="textSecondary" variant="body2">
                  {inviteRoleDescriptions[preview.inviteRole ?? "member"]}
                </Typography>
                {identityName ? (
                  <LedgerInviteIdentityNotice name={identityName} />
                ) : null}
              </Stack>
            </SoftCard>
          ) : null}

          <Stack spacing={1.25} sx={{ mt: "auto" }}>
            {isInvalid ? (
              <Button component={Link} href={exitHref} variant="contained">
                返回首页
              </Button>
            ) : isAlreadyMember ? (
              <Button
                component={Link}
                href={routePaths.dashboard}
                variant="contained"
              >
                进入账本
              </Button>
            ) : (
              <Stack direction="row" spacing={1.25}>
                <Button
                  component={Link}
                  href={exitHref}
                  sx={{ flex: 1 }}
                  variant="outlined"
                >
                  取消
                </Button>
                <Box component="form" onSubmit={acceptInvite} sx={{ flex: 1 }}>
                  <ActionButton
                    fullWidth
                    pending={isSubmitting}
                    pendingLabel={actionPendingMessages.join}
                    type="submit"
                    variant="contained"
                  >
                    加入账本
                  </ActionButton>
                </Box>
              </Stack>
            )}
          </Stack>
        </Stack>
      </PageShell>

      <FailureFeedbackDialog
        description={errorMessage ?? undefined}
        onClose={() => setErrorMessage(null)}
        open={errorMessage !== null}
        title="加入账本失败"
      />
    </>
  );
}

function InviteIllustrationImage({
  alt,
  priority = false,
  src,
}: {
  alt: string;
  priority?: boolean;
  src: string;
}) {
  return (
    <Image
      alt={alt}
      fill
      loading={priority ? undefined : "eager"}
      priority={priority}
      sizes="(max-width: 600px) 100vw, 420px"
      src={src}
      style={{ objectFit: "cover", objectPosition: "top right" }}
    />
  );
}

const joinedSx = {
  ...celebrationPopInSx,
  inset: 0,
  position: "absolute",
};

const pageShellSx = {
  px: { xs: 1.5, sm: 2 },
};

const illustrationSlotSx = {
  borderRadius: "0 0 28px 28px",
  minHeight: 280,
  mt: { xs: -2, sm: -3 },
  mx: { xs: -1.5, sm: -2 },
  overflow: "hidden",
  position: "relative",
};

const backButtonSx = {
  "@media (hover: hover)": {
    "&:hover": {
      bgcolor: "rgba(255, 255, 255, 0.95)",
    },
  },
  bgcolor: "rgba(255, 255, 255, 0.85)",
  boxShadow: 2,
  color: "text.primary",
  left: 12,
  position: "absolute",
  top: 12,
};

const ledgerIconSx = {
  alignItems: "center",
  bgcolor: "var(--user-theme-icon-badge-bg)",
  borderRadius: "50%",
  color: "var(--user-theme-icon-badge-color)",
  display: "inline-flex",
  flexShrink: 0,
  height: 44,
  justifyContent: "center",
  width: 44,
  "& .MuiSvgIcon-root": {
    fontSize: 24,
  },
} as const;
