"use client";

import { useState, useTransition } from "react";

import { translate } from "i18n/translate";
import type { ApiTokenLifetime, CreatedApiToken } from "internal/apiToken";
import type { CreateApiTokenActionState } from "internal/apiToken/adapter/next/actions";
import type { OperationFeedbackState } from "molecules/ui/OperationFeedbackDialogs";

export type CreateApiTokenAction = (input: {
  canWrite: boolean;
  ledgerId: string;
  lifetime: ApiTokenLifetime;
  name: string;
}) => Promise<CreateApiTokenActionState>;

type UseApiTokenCreateDialogOptions = {
  action: CreateApiTokenAction;
  defaultLedgerId: string;
  onClose: () => void;
};

/** 生成令牌弹框：填写 → 生成 → 显示一次令牌原文并复制。 */
export function useApiTokenCreateDialog({
  action,
  defaultLedgerId,
  onClose,
}: UseApiTokenCreateDialogOptions) {
  const [name, setName] = useState<string>(translate("apiToken.defaultName"));
  const [ledgerId, setLedgerId] = useState(defaultLedgerId);
  const [canWrite, setCanWrite] = useState(true);
  const [lifetime, setLifetime] = useState<ApiTokenLifetime>("never");
  const [created, setCreated] = useState<CreatedApiToken | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<OperationFeedbackState | null>(null);
  const [pending, startTransition] = useTransition();

  function reset() {
    setName(translate("apiToken.defaultName"));
    setLedgerId(defaultLedgerId);
    setCanWrite(true);
    setLifetime("never");
    setCreated(null);
    setCopied(false);
  }

  function close() {
    if (pending) return;
    onClose();
    reset();
  }

  function submit() {
    startTransition(async () => {
      const result = await action({ canWrite, ledgerId, lifetime, name });
      if (result.token) {
        setCreated(result.token);
        return;
      }
      setFeedback({
        kind: "failure",
        message: result.error ?? "",
        title: translate("apiToken.createFailedTitle"),
      });
    });
  }

  async function copy() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.token);
      setCopied(true);
    } catch {
      setFeedback({
        kind: "failure",
        message: translate("apiToken.copyFailed"),
        title: translate("apiToken.copy"),
      });
    }
  }

  return {
    canSubmit: name.trim().length > 0 && ledgerId.length > 0,
    canWrite,
    close,
    closeFeedback: () => setFeedback(null),
    copied,
    copy,
    created,
    feedback,
    ledgerId,
    lifetime,
    name,
    pending,
    setCanWrite,
    setLedgerId,
    setLifetime,
    setName,
    submit,
  };
}
