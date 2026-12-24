"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import CircularProgress from "@mui/material/CircularProgress";
import Snackbar from "@mui/material/Snackbar";
import type { Theme } from "@mui/material/styles";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useId, type ElementType, type ReactNode } from "react";

import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { designTokens } from "theme/theme";
import type { AppRoutePath } from "config/paths";
import { settingsComingSoonMessage } from "config/settingsMessages";
import { SectionCard } from "molecules/ui/SectionCard";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { actionHoverInteractionSx } from "theme/actionHoverSx";
import { typographyStyles } from "theme/typographyTokens";
import { userThemeCardBorder } from "theme/userThemeCardSx";

type SettingsEntryGroupCardProps = {
  children: ReactNode;
  label: string;
  /** 在卡片上方显示小标题（label）。 */
  showLabel?: boolean;
};

export function SettingsEntryGroupCard({
  children,
  label,
  showLabel = false,
}: SettingsEntryGroupCardProps) {
  const card = (
    <SectionCard component="section" aria-label={label} sx={settingsCardSx}>
      {children}
    </SectionCard>
  );

  if (!showLabel) return card;

  return (
    <Box>
      <Typography aria-hidden component="p" sx={settingsGroupLabelSx}>
        {label}
      </Typography>
      {card}
    </Box>
  );
}

type SettingsEntryTone = "default" | "danger" | "action";

type SettingsEntryLeadingProps =
  | { icon: ElementType<SvgIconProps>; leading?: never }
  // 头像等自定义前置内容，替代默认的圆形图标底
  | { icon?: never; leading: ReactNode };

type SettingsEntryButtonProps = SettingsEntryLeadingProps & {
  "aria-label"?: string;
  isLast: boolean;
  label: string;
  // danger 用于退出登录等操作、action 用于「＋ 邀请成员」等新增入口，均不显示右侧箭头
  tone?: SettingsEntryTone;
  trailing?: string;
  trailingTone?: "action" | "secondary";
} & (
    | { href: AppRoutePath }
    | {
        // 传入时表示展开式条目，右侧显示展开 / 收起箭头
        expanded?: boolean;
        href?: never;
        onClick?: () => void;
        type?: "button" | "submit";
      }
  );

export function SettingsEntryButton(props: SettingsEntryButtonProps) {
  const {
    "aria-label": ariaLabel,
    isLast,
    label,
    tone = "default",
    trailing,
    trailingTone = "action",
  } = props;
  const expanded = "expanded" in props ? props.expanded : undefined;
  const ChevronIcon =
    expanded === undefined
      ? ChevronRightRoundedIcon
      : expanded
        ? ExpandLessRoundedIcon
        : ExpandMoreRoundedIcon;
  const buttonContent = (
    <>
      <SettingsEntryLeading {...props} tone={tone} />

      <Typography
        component="span"
        variant="body2"
        sx={settingsEntryLabelSx(tone)}
      >
        {label}
      </Typography>

      {trailing ? (
        <Typography
          component="span"
          variant="body2"
          sx={settingsEntryTrailingSx(trailingTone)}
        >
          {trailing}
        </Typography>
      ) : null}

      {tone === "default" ? <ChevronIcon sx={settingsChevronSx} /> : null}
    </>
  );

  if (props.href) {
    return (
      <NavigationFeedbackLink
        aria-label={ariaLabel}
        href={props.href}
        sx={settingsEntryButtonSx(isLast)}
      >
        {buttonContent}
      </NavigationFeedbackLink>
    );
  }

  return (
    <ButtonBase
      aria-label={ariaLabel}
      aria-expanded={expanded}
      component="button"
      type={"type" in props ? props.type : "button"}
      onClick={"onClick" in props ? props.onClick : undefined}
      sx={settingsEntryButtonSx(isLast)}
    >
      {buttonContent}
    </ButtonBase>
  );
}

function SettingsEntryLeading({
  icon: Icon,
  leading,
  tone,
}: SettingsEntryLeadingProps & { tone: SettingsEntryTone }) {
  if (!Icon) return <Box sx={settingsLeadingSx}>{leading}</Box>;

  return (
    <Box sx={settingsIconBoxSx(tone)}>
      <Icon fontSize="small" />
    </Box>
  );
}

type SettingsValueEntryProps = {
  icon: ElementType<SvgIconProps>;
  isLast: boolean;
  label: string;
  value: string;
};

/** 只读的「标签 + 值」行：无权限修改时代替可点的 SettingsEntryButton。 */
export function SettingsValueEntry({
  icon,
  isLast,
  label,
  value,
}: SettingsValueEntryProps) {
  return (
    <Box sx={settingsEntryRowSx(isLast)}>
      <SettingsEntryLeading icon={icon} tone="default" />
      <Typography
        component="span"
        variant="body2"
        sx={settingsEntryLabelSx("default")}
      >
        {label}
      </Typography>
      <Typography
        component="span"
        variant="body2"
        sx={settingsEntryTrailingSx("secondary")}
      >
        {value}
      </Typography>
    </Box>
  );
}

type SettingsSwitchEntryProps = {
  checked: boolean;
  description?: string;
  disabled?: boolean;
  icon: ElementType<SvgIconProps>;
  isLast: boolean;
  label: string;
  onChange: (checked: boolean) => void;
  /** 即时保存中：开关保持原样式（已拨到新值），忽略再次拨动，并在左侧显示小转圈。 */
  pending?: boolean;
  /** 行下方的补充内容（与文字左缘对齐），如开启后可用的状态标签。 */
  children?: ReactNode;
};

/** 开关行：拨动即生效的设置项。 */
export function SettingsSwitchEntry({
  checked,
  children,
  description,
  disabled = false,
  icon,
  isLast,
  label,
  onChange,
  pending = false,
}: SettingsSwitchEntryProps) {
  const labelId = useId();

  return (
    <Box sx={{ ...settingsEntryRowSx(isLast), display: "block" }}>
      <Box sx={switchRowSx}>
        <SettingsEntryLeading icon={icon} tone="default" />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="span"
            id={labelId}
            variant="body2"
            sx={{ ...typographyStyles.listText, display: "block" }}
          >
            {label}
          </Typography>
          {description ? (
            <Typography
              color="textSecondary"
              component="span"
              variant="caption"
              sx={switchDescriptionSx}
            >
              {description}
            </Typography>
          ) : null}
        </Box>
        {pending ? (
          <CircularProgress aria-hidden size={16} sx={switchPendingSx} />
        ) : null}
        <Switch
          checked={checked}
          disabled={disabled}
          edge="end"
          onChange={(event) => {
            if (!pending) onChange(event.target.checked);
          }}
          slotProps={{
            input: { "aria-busy": pending, "aria-labelledby": labelId },
          }}
        />
      </Box>
      {children ? <Box sx={switchExtraSx}>{children}</Box> : null}
    </Box>
  );
}

type SettingsExpandableEntryProps = {
  children: ReactNode;
  expanded: boolean;
  icon: ElementType<SvgIconProps>;
  isLast: boolean;
  label: string;
  onToggle: () => void;
};

export function SettingsExpandableEntry({
  children,
  expanded,
  icon,
  isLast,
  label,
  onToggle,
}: SettingsExpandableEntryProps) {
  return (
    <Box>
      <SettingsEntryButton
        expanded={expanded}
        icon={icon}
        isLast={isLast && !expanded}
        label={label}
        onClick={onToggle}
      />
      <Collapse
        in={expanded}
        timeout={designTokens.motion.collapse}
        unmountOnExit
      >
        <Box sx={expandablePanelSx(isLast)}>{children}</Box>
      </Collapse>
    </Box>
  );
}

type SettingsComingSoonToastProps = {
  onClose: () => void;
  open: boolean;
};

export function SettingsComingSoonToast({
  onClose,
  open,
}: SettingsComingSoonToastProps) {
  return (
    <Snackbar
      anchorOrigin={{ horizontal: "center", vertical: "bottom" }}
      autoHideDuration={2400}
      message={settingsComingSoonMessage}
      onClose={onClose}
      open={open}
      sx={settingsToastSx}
    />
  );
}

const settingsCardSx = {
  overflow: "hidden",
  p: 0,
};

const settingsGroupLabelSx = {
  color: "text.secondary",
  fontSize: 13,
  fontWeight: 700,
  pb: 0.75,
  pt: 0.5,
  px: 1.5,
};

function expandablePanelSx(isLast: boolean) {
  return {
    borderBottom: isLast ? 0 : userThemeCardBorder,
    px: 2,
    py: 1.25,
  } as const;
}

function settingsEntryRowSx(isLast: boolean) {
  return {
    alignItems: "center",
    backgroundColor: "transparent",
    border: 0,
    borderBottom: isLast ? 0 : userThemeCardBorder,
    color: "text.primary",
    display: "flex",
    minHeight: 52,
    px: 2,
    py: 1.25,
    textAlign: "left",
    textDecoration: "none",
    width: "100%",
  } as const;
}

function settingsEntryButtonSx(isLast: boolean) {
  return [settingsEntryRowSx(isLast), actionHoverInteractionSx] as const;
}

const settingsIconSize = 30;
const settingsIconGap = 1.4;

const settingsLeadingSx = {
  display: "inline-flex",
  flexShrink: 0,
  height: settingsIconSize,
  mr: settingsIconGap,
  width: settingsIconSize,
};

const settingsToneColors: Record<
  SettingsEntryTone,
  { badge: string; icon: string; label: string }
> = {
  action: {
    badge: "transparent",
    icon: "var(--user-theme-action-text)",
    label: "var(--user-theme-action-text)",
  },
  danger: {
    badge: "rgba(211, 47, 47, 0.1)",
    icon: "error.main",
    label: "error.main",
  },
  default: {
    badge: "var(--user-theme-icon-badge-bg)",
    icon: "var(--user-theme-icon-badge-color)",
    label: "text.primary",
  },
};

function settingsIconBoxSx(tone: SettingsEntryTone) {
  return {
    ...settingsLeadingSx,
    alignItems: "center",
    bgcolor: settingsToneColors[tone].badge,
    borderRadius: "50%",
    color: settingsToneColors[tone].icon,
    justifyContent: "center",
  } as const;
}

function settingsEntryLabelSx(tone: SettingsEntryTone) {
  return {
    ...typographyStyles.listText,
    color: settingsToneColors[tone].label,
    flex: 1,
    fontWeight: tone === "action" ? 700 : undefined,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  } as const;
}

function settingsEntryTrailingSx(tone: "action" | "secondary") {
  return {
    ...typographyStyles.listText,
    color:
      tone === "action" ? "var(--user-theme-action-text)" : "text.secondary",
    flexShrink: 0,
    ml: 1,
  } as const;
}

const switchRowSx = {
  alignItems: "center",
  display: "flex",
} as const;

// 与图标右侧的文字左缘对齐（图标宽 + 图标右边距）。
const switchExtraSx = {
  pb: 0.25,
  pl: (theme: Theme) =>
    `calc(${settingsIconSize}px + ${theme.spacing(settingsIconGap)})`,
  pt: 1,
};

const switchDescriptionSx = {
  display: "block",
  fontWeight: 400,
};

const switchPendingSx = {
  color: "text.secondary",
  flexShrink: 0,
  mr: 1,
};

const settingsChevronSx = {
  color: "text.secondary",
  flexShrink: 0,
  fontSize: 22,
  ml: 0.75,
};

const settingsToastSx = {
  // MUI Snackbar 在 sm 以上自带 bottom: 24px 的媒体查询，需同样用断点值覆盖。
  bottom: {
    xs: bottomNavigationLayout.feedbackBottomOffset,
    sm: bottomNavigationLayout.feedbackBottomOffset,
  },
};
