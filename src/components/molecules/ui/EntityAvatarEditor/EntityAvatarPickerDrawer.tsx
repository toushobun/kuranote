"use client";

import AddPhotoAlternateRoundedIcon from "@mui/icons-material/AddPhotoAlternateRounded";
import ContentPasteRoundedIcon from "@mui/icons-material/ContentPasteRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useRef, useState, type ClipboardEvent, type DragEvent } from "react";

import { KuraItemIcon } from "atoms/icons";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import type { EntityAvatarKind } from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";
import { getEntityAvatarPresetGroups } from "config/entityAvatarPresets";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { ListSearchField } from "molecules/ui/ListSearchField/ListSearchField";
import { SearchNoResults } from "molecules/ui/SearchNoResults";
import { SegmentTabs } from "molecules/ui/SegmentTabs";
import { designTokens } from "theme/theme";
import type { EntityAvatarImageActions } from "types/actions";
import {
  getPresetAvatarIconName,
  toPresetAvatarIconUrl,
} from "utils/entityAvatarIcon";
import { normalizeSearchText } from "utils/merchants";

import { useEntityAvatarImage } from "./useEntityAvatarImage";

type PickerTab = "icon" | "image" | "url";

const tabs = [
  {
    get label() {
      return translate("entityAvatar.tabIcon");
    },
    value: "icon",
  },
  {
    get label() {
      return translate("entityAvatar.tabImage");
    },
    value: "image",
  },
  {
    get label() {
      return translate("entityAvatar.tabUrl");
    },
    value: "url",
  },
] as const;

/**
 * 更换头像抽屉（#1149，方案 B：参考 Notion 的分页选择）：
 * 「图标」搜索 + 分组网格选预设图标；「图片」从相册选择 / 粘贴；「网址」填图片地址。
 * 选好即换上并关闭，保存仍靠编辑页的「保存修改」。
 */
export function EntityAvatarPickerDrawer({
  imageActions,
  iconUrl,
  kind,
  onClose,
  onSelect,
  open,
}: {
  imageActions: EntityAvatarImageActions;
  iconUrl: string;
  kind: EntityAvatarKind;
  onClose: () => void;
  onSelect: (iconUrl: string) => void;
  open: boolean;
}) {
  const [tab, setTab] = useState<PickerTab>("icon");
  const choose = (nextIconUrl: string) => {
    onSelect(nextIconUrl);
    onClose();
  };
  const image = useEntityAvatarImage({
    actions: imageActions,
    onDone: choose,
  });

  return (
    <BottomEditorDrawer
      closeLabel={translate("entityAvatar.close")}
      height="84dvh"
      onClose={onClose}
      open={open}
      title={translate("entityAvatar.change")}
    >
      <Stack spacing={2} sx={{ pt: 0.5 }}>
        <SegmentTabs
          ariaLabel={translate("entityAvatar.tabsLabel")}
          items={tabs}
          onChange={(value) => setTab(value as PickerTab)}
          value={tab}
        />
        {tab === "icon" ? (
          <PresetIconPanel
            kind={kind}
            onSelect={(name) => choose(toPresetAvatarIconUrl(name))}
            selected={getPresetAvatarIconName(iconUrl)}
          />
        ) : tab === "image" ? (
          <ImagePanel image={image} />
        ) : (
          <ImageUrlPanel image={image} />
        )}
      </Stack>
    </BottomEditorDrawer>
  );
}

type AvatarImage = ReturnType<typeof useEntityAvatarImage>;

function PresetIconPanel({
  kind,
  onSelect,
  selected,
}: {
  kind: EntityAvatarKind;
  onSelect: (name: Parameters<typeof toPresetAvatarIconUrl>[0]) => void;
  selected: string | null;
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = normalizeSearchText(query);
  const groups = getEntityAvatarPresetGroups(kind)
    .map((group) => ({
      ...group,
      options: normalizedQuery
        ? group.options.filter((option) =>
            [option.label, ...option.keywords].some((text) =>
              normalizeSearchText(text).includes(normalizedQuery),
            ),
          )
        : group.options,
    }))
    .filter((group) => group.options.length > 0);

  return (
    <Stack spacing={1.5}>
      <ListSearchField
        ariaLabel={translate("entityAvatar.searchPlaceholder")}
        onChange={setQuery}
        placeholder={translate("entityAvatar.searchPlaceholder")}
        value={query}
      />
      {groups.length === 0 ? <SearchNoResults /> : null}
      {groups.map((group) => (
        <Box key={group.id} component="section" aria-label={group.label}>
          <Typography
            color="textSecondary"
            component="h3"
            sx={{ fontWeight: 700, mb: 0.5, px: 0.5 }}
            variant="body2"
          >
            {group.label}
          </Typography>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(6, 1fr)",
              rowGap: 0.5,
            }}
          >
            {group.options.map((option) => {
              const isSelected = option.icon === selected;
              return (
                <ButtonBase
                  key={option.icon}
                  aria-label={option.label}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(option.icon)}
                  sx={{
                    aspectRatio: "1",
                    bgcolor: isSelected ? "action.selected" : "transparent",
                    borderRadius: "50%",
                    fontSize: 28,
                    justifySelf: "center",
                    outline: isSelected ? "2px solid" : "none",
                    outlineColor: "primary.main",
                    width: 48,
                  }}
                >
                  <KuraItemIcon name={option.icon} />
                </ButtonBase>
              );
            })}
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

function ImagePanel({ image }: { image: AvatarImage }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pickImage = () => {
    if (!image.pending) inputRef.current?.click();
  };
  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file?.type.startsWith("image/")) image.submitFile(file);
  };
  const handlePaste = (event: ClipboardEvent) => {
    const file = Array.from(event.clipboardData.files).find((item) =>
      item.type.startsWith("image/"),
    );
    if (file) {
      event.preventDefault();
      image.submitPastedFile(file);
    }
  };

  return (
    <Stack spacing={1.5} onPaste={handlePaste}>
      <input
        ref={inputRef}
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // 清空选择，便于再次选择同一张图片。
          event.target.value = "";
          if (file) image.submitFile(file);
        }}
        type="file"
      />
      <ButtonBase
        aria-busy={image.pending === "file"}
        disabled={image.pending !== null}
        onClick={pickImage}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        sx={{
          border: "2px dashed",
          borderColor: "divider",
          borderRadius: `${designTokens.radius.lg}px`,
          color: "text.secondary",
          flexDirection: "column",
          gap: 1,
          py: 5,
        }}
      >
        {image.pending === "file" ? (
          <CircularProgress
            aria-label={translate("entityAvatar.pickImagePending")}
            size={44}
          />
        ) : (
          <AddPhotoAlternateRoundedIcon
            sx={{ color: "primary.main", fontSize: 44 }}
          />
        )}
        <Typography sx={{ color: "text.primary", fontWeight: 700 }}>
          {image.pending === "file"
            ? translate("entityAvatar.pickImagePending")
            : translate("entityAvatar.pickImage")}
        </Typography>
      </ButtonBase>
      <ActionButton
        disabled={image.pending !== null && image.pending !== "paste"}
        fullWidth
        onClick={image.paste}
        pending={image.pending === "paste"}
        pendingLabel={translate("entityAvatar.pasteImagePending")}
        size="large"
        startIcon={<ContentPasteRoundedIcon />}
        variant="outlined"
      >
        {translate("entityAvatar.pasteImage")}
      </ActionButton>
      {image.error ? (
        <Typography color="error" role="alert" variant="body2">
          {image.error}
        </Typography>
      ) : null}
    </Stack>
  );
}

function ImageUrlPanel({ image }: { image: AvatarImage }) {
  const [imageUrl, setImageUrl] = useState("");

  return (
    <Stack
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        // 抽屉在编辑表单外（Portal），这里的提交不会带上编辑表单。
        event.stopPropagation();
        if (imageUrl.trim()) image.submitImageUrl(imageUrl);
      }}
      spacing={1.5}
    >
      <TextField
        autoComplete="off"
        error={Boolean(image.error)}
        fullWidth
        helperText={image.error}
        inputMode="url"
        label={translate("entityAvatar.imageUrlLabel")}
        onChange={(event) => setImageUrl(event.target.value)}
        placeholder={translate("entityAvatar.imageUrlPlaceholder")}
        slotProps={{ htmlInput: { enterKeyHint: "go" } }}
        type="url"
        value={imageUrl}
      />
      <ActionButton
        disabled={!imageUrl.trim()}
        fullWidth
        pending={image.pending === "url"}
        pendingLabel={translate("entityAvatar.useImageUrlPending")}
        size="large"
        type="submit"
        variant="contained"
      >
        {translate("entityAvatar.useImageUrl")}
      </ActionButton>
    </Stack>
  );
}
