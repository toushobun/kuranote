"use client";

import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { translate } from "i18n/translate";
import { LoadingState } from "molecules/ui/LoadingState";
import { ActionFailureFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { WizardDialog } from "molecules/ui/WizardDialog/WizardDialog";
import { WizardStepLayout } from "molecules/ui/WizardDialog/WizardStepLayout";
import type {
  MerchantPresetLoadAction,
  MerchantPresetStateAction,
} from "types/merchants";
import { MerchantPresetDialog } from "../MerchantPresetDialog/MerchantPresetDialog";
import { useMerchantPresetLoader } from "./useMerchantPresetLoader";

type MerchantPresetLauncherProps = {
  action: MerchantPresetStateAction;
  loadAction: MerchantPresetLoadAction;
  onClose: () => void;
  onSaved?: () => void;
};

/** 弹框打开才读取数据；读取失败沿用 Action 失败反馈。读取完成后选择弹框直接接替读取中弹框，不再淡入。 */
export function MerchantPresetLauncher({
  action,
  loadAction,
  onClose,
  onSaved,
}: MerchantPresetLauncherProps) {
  const state = useMerchantPresetLoader(loadAction);
  useBackLayer(!state.options, onClose);
  if (state.options)
    return (
      <MerchantPresetDialog
        action={action}
        disableEnterTransition
        options={state.options}
        onClose={onClose}
        onSaved={onSaved}
      />
    );
  return (
    <>
      {!state.error ? (
        <WizardDialog
          closeLabel={translate("merchantPreset.close")}
          title={translate("merchantPreset.title")}
          onClose={onClose}
          open
        >
          <WizardStepLayout actions={null}>
            <LoadingState
              description={null}
              title={translate("merchantPreset.loading")}
            />
          </WizardStepLayout>
        </WizardDialog>
      ) : null}
      <ActionFailureFeedback
        state={state}
        title={translate("merchantPreset.loadFailureTitle")}
      />
    </>
  );
}
