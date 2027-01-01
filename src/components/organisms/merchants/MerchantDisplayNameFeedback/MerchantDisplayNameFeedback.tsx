"use client";

import { useState } from "react";

import { translate } from "i18n/translate";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";

import { MerchantFailureFeedback } from "../MerchantFailureFeedback/MerchantFailureFeedback";
import type { MerchantActionState } from "types/merchants";

export function MerchantDisplayNameFeedback({
  errorTitle = translate("merchant.preferredErrorTitle"),
  state,
}: {
  errorTitle?: string;
  state: MerchantActionState;
}) {
  const [dismissedState, setDismissedState] =
    useState<MerchantActionState | null>(null);

  return (
    <>
      <MerchantFailureFeedback state={state} title={errorTitle} />
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={() => setDismissedState(state)}
        open={Boolean(state.success) && state !== dismissedState}
        title={state.success ?? translate("merchant.preferredSuccess")}
      />
    </>
  );
}
