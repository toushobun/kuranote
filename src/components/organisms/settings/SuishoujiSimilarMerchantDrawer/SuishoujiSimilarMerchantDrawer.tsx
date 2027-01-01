"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { translate } from "i18n/translate";
import type { SuishoujiSimilarMerchantGroup } from "internal/dataImport";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { designTokens } from "theme/theme";
import { appZIndex } from "theme/zIndex";

type SuishoujiSimilarMerchantDrawerProps = {
  groups: readonly SuishoujiSimilarMerchantGroup[];
  onClose: () => void;
  onConfirm: (selections: Map<string, string>) => void;
  open: boolean;
  /** 勾选合并的组：组键 → 合并后的名称。 */
  selections: ReadonlyMap<string, string>;
  /** 每次打开时递增，用来重设抽屉草稿。 */
  sessionId: number;
};

type Draft = {
  checked: Set<string>;
  names: Map<string, string>;
};

function createDraft(
  groups: readonly SuishoujiSimilarMerchantGroup[],
  selections: ReadonlyMap<string, string>,
): Draft {
  return {
    checked: new Set(
      groups.filter((group) => selections.has(group.key)).map(({ key }) => key),
    ),
    // 默认选账本里已有的写法（排在最前），否则选笔数最多的写法。
    names: new Map(
      groups.map((group) => [
        group.key,
        selections.get(group.key) ?? group.names[0]!.name,
      ]),
    ),
  };
}

function nameLabel(name: SuishoujiSimilarMerchantGroup["names"][number]) {
  return [
    name.rowCount > 0 &&
      translate(
        "dataImportExport.suishoujiImport.similarMerchantDrawer.count",
        { count: String(name.rowCount) },
      ),
    name.existing &&
      translate(
        "dataImportExport.suishoujiImport.similarMerchantDrawer.existing",
      ),
  ]
    .filter(Boolean)
    .join(" · ");
}

function GroupCard({
  checked,
  chosen,
  group,
  onChoose,
  onToggle,
}: {
  checked: boolean;
  chosen: string;
  group: SuishoujiSimilarMerchantGroup;
  onChoose: (name: string) => void;
  onToggle: () => void;
}) {
  const names = group.names.map(({ name }) => name).join("、");
  return (
    <Box
      component="li"
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: `${designTokens.radius.item}px`,
        p: 1.5,
      }}
    >
      <FormControlLabel
        control={
          <Checkbox
            checked={checked}
            onChange={onToggle}
            slotProps={{
              input: {
                "aria-label": translate(
                  "dataImportExport.suishoujiImport.similarMerchantDrawer.mergeAriaLabel",
                  { names },
                ),
              },
            }}
          />
        }
        label={
          <Typography sx={{ fontWeight: 700 }}>
            {translate(
              "dataImportExport.suishoujiImport.similarMerchantDrawer.mergeLabel",
            )}
          </Typography>
        }
      />
      <Typography
        color="textSecondary"
        sx={{ display: "block", mb: 0.5 }}
        variant="caption"
      >
        {translate(
          "dataImportExport.suishoujiImport.similarMerchantDrawer.nameTitle",
        )}
      </Typography>
      <RadioGroup
        aria-label={`${translate("dataImportExport.suishoujiImport.similarMerchantDrawer.nameTitle")}：${names}`}
        onChange={(event) => onChoose(event.target.value)}
        value={chosen}
      >
        {group.names.map((name) => (
          <FormControlLabel
            control={<Radio size="small" />}
            disabled={!checked}
            key={name.name}
            label={
              <Typography sx={{ overflowWrap: "anywhere" }} variant="body2">
                {name.name}
                <Typography
                  color="textSecondary"
                  component="span"
                  sx={{ ml: 1 }}
                  variant="caption"
                >
                  {nameLabel(name)}
                </Typography>
              </Typography>
            }
            value={name.name}
          />
        ))}
      </RadioGroup>
    </Box>
  );
}

/** 随手记导入：写法相近的商家按组勾选合并，并选合并后的名称（#1238）。 */
export function SuishoujiSimilarMerchantDrawer({
  groups,
  onClose,
  onConfirm,
  open,
  selections,
  sessionId,
}: SuishoujiSimilarMerchantDrawerProps) {
  const [draft, setDraft] = useState(() => createDraft(groups, selections));
  const [activeSessionId, setActiveSessionId] = useState(sessionId);

  // 打开新一轮时同步重设草稿，避免重新挂载 Modal 打断退出动画。
  if (activeSessionId !== sessionId) {
    setActiveSessionId(sessionId);
    setDraft(createDraft(groups, selections));
  }

  function toggle(key: string) {
    setDraft((current) => {
      const checked = new Set(current.checked);
      if (!checked.delete(key)) checked.add(key);
      return { ...current, checked };
    });
  }

  function choose(key: string, name: string) {
    setDraft((current) => ({
      ...current,
      names: new Map(current.names).set(key, name),
    }));
  }

  function confirm() {
    onConfirm(
      new Map(
        groups
          .filter((group) => draft.checked.has(group.key))
          .map((group) => [
            group.key,
            draft.names.get(group.key) ?? group.names[0]!.name,
          ]),
      ),
    );
  }

  return (
    <BottomEditorDrawer
      zIndex={appZIndex.bottomSheet}
      closeLabel={translate(
        "dataImportExport.suishoujiImport.similarMerchantDrawer.close",
      )}
      footer={
        <Button
          fullWidth
          onClick={confirm}
          sx={{ borderRadius: `${designTokens.radius.full}px` }}
          variant="contained"
        >
          {translate(
            "dataImportExport.suishoujiImport.similarMerchantDrawer.confirm",
          )}
        </Button>
      }
      onClose={onClose}
      open={open}
      title={translate(
        "dataImportExport.suishoujiImport.similarMerchantDrawer.title",
      )}
    >
      <Stack spacing={1.5}>
        <Stack
          component="ul"
          spacing={1.5}
          sx={{ listStyle: "none", m: 0, p: 0 }}
        >
          {groups.map((group) => (
            <GroupCard
              checked={draft.checked.has(group.key)}
              chosen={draft.names.get(group.key) ?? group.names[0]!.name}
              group={group}
              key={group.key}
              onChoose={(name) => choose(group.key, name)}
              onToggle={() => toggle(group.key)}
            />
          ))}
        </Stack>
      </Stack>
    </BottomEditorDrawer>
  );
}
