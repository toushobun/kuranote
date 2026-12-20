"use client";

import ButtonBase from "@mui/material/ButtonBase";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState, useTransition } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { actionPendingMessages } from "config/actionPendingMessages";
import { merchantMergeText } from "config/merchantText";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { LoadingState } from "molecules/ui/LoadingState";
import { SectionCard } from "molecules/ui/SectionCard";
import { MerchantFailureFeedback } from "organisms/merchants/MerchantFailureFeedback/MerchantFailureFeedback";
import type {
  MerchantMergeOption,
  MerchantMergeOptions,
} from "internal/merchant";
import { designTokens } from "theme/theme";
import type {
  MerchantActionState,
  MerchantMergeOptionsLoadAction,
} from "types/merchants";

import {
  MerchantMergeConfirm,
  type MerchantMergeSide,
} from "./MerchantMergeConfirm";
import { MerchantMergePickList } from "./MerchantMergePickList";

const mergeFormId = "merchant-merge-form";

type MerchantMergeSectionProps = {
  loadOptionsAction: MerchantMergeOptionsLoadAction;
  mergeAction: (formData: FormData) => void;
  mergePending: boolean;
  mergeState: MerchantActionState;
  source: Omit<MerchantMergeSide, "recordCount">;
};

/** 编辑商家页底部的「合并到其他商家」入口与两层抽屉（#1237）。 */
export function MerchantMergeSection({
  loadOptionsAction,
  mergeAction,
  mergePending,
  mergeState,
  source,
}: MerchantMergeSectionProps) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<MerchantMergeOptions | null>(null);
  const [loadState, setLoadState] = useState<MerchantActionState>({});
  const [loading, startLoading] = useTransition();
  const [target, setTarget] = useState<MerchantMergeOption | null>(null);
  const [name, setName] = useState("");

  const openPicker = () => {
    setOpen(true);
    setLoadState({});
    startLoading(async () => {
      const result = await loadOptionsAction(source.id);
      if (result.mergeOptions) {
        setLoaded(result.mergeOptions);
        return;
      }
      setLoadState(result);
      setOpen(false);
    });
  };
  const selectTarget = (option: MerchantMergeOption) => {
    setTarget(option);
    setName(option.name);
  };
  const closeAll = () => {
    if (mergePending) return;
    setTarget(null);
    setOpen(false);
  };

  return (
    <>
      <SectionCard sx={{ mt: 2, p: 0 }}>
        <ButtonBase
          onClick={openPicker}
          sx={{
            alignItems: "center",
            borderRadius: `${designTokens.radius.lg}px`,
            display: "flex",
            gap: 1,
            p: { xs: 2, sm: 3 },
            textAlign: "left",
            width: "100%",
          }}
        >
          <Stack sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700 }}>
              {merchantMergeText.entryTitle}
            </Typography>
            <Typography color="textSecondary" variant="body2">
              {merchantMergeText.entryDescription}
            </Typography>
          </Stack>
          <ChevronRightRoundedIcon color="action" />
        </ButtonBase>
      </SectionCard>

      <BottomEditorDrawer
        closeLabel={merchantMergeText.close}
        onClose={closeAll}
        open={open}
        suspended={target !== null}
        title={merchantMergeText.pickTitle}
      >
        {loading || !loaded ? (
          <LoadingState />
        ) : (
          <MerchantMergePickList
            onSelect={selectTarget}
            options={loaded.options}
            sourceName={source.displayName}
          />
        )}
      </BottomEditorDrawer>

      <BottomEditorDrawer
        closeLabel={merchantMergeText.back}
        footer={
          <ActionButton
            color="error"
            disabled={!target}
            form={mergeFormId}
            fullWidth
            pending={mergePending}
            pendingLabel={actionPendingMessages.merge}
            sx={{ borderRadius: `${designTokens.radius.full}px` }}
            type="submit"
            variant="contained"
          >
            {merchantMergeText.submit}
          </ActionButton>
        }
        onClose={() => {
          if (!mergePending) setTarget(null);
        }}
        open={open && target !== null}
        title={merchantMergeText.confirmTitle}
      >
        {target && loaded ? (
          <form action={mergeAction} id={mergeFormId}>
            <input name="merchantId" type="hidden" value={source.id} />
            <input name="targetMerchantId" type="hidden" value={target.id} />
            <input name="name" type="hidden" value={name} />
            <MerchantMergeConfirm
              name={name}
              onNameChange={setName}
              source={{ ...source, recordCount: loaded.sourceRecordCount }}
              target={target}
            />
          </form>
        ) : null}
      </BottomEditorDrawer>

      <MerchantFailureFeedback
        state={loadState}
        title={merchantMergeText.errorTitle}
      />
      <MerchantFailureFeedback
        state={mergeState}
        title={merchantMergeText.errorTitle}
      />
    </>
  );
}
