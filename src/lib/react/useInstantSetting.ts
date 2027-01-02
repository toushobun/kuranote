import { useRef, useState } from "react";

import type { OperationFeedbackState } from "molecules/ui/OperationFeedbackDialogs";
import type { ActionState } from "types/actions";
import { translatedMessages } from "i18n/translatedMessages";

const feedbackTitles = translatedMessages({
  failure: "sharedUi.useInstantSetting.failure",
  success: "sharedUi.useInstantSetting.success",
});

type InstantSettingOptions<T> = {
  /** 当前显示的值（由调用方持有，例如主题 Provider 或组件 state）。 */
  value: T;
  /** 立即显示新值；保存失败时用原值再调用一次撤回。 */
  apply: (value: T) => void;
  /** 写库。返回 error 视为失败。 */
  submit: (value: T) => Promise<ActionState | void>;
  /** Server Action 直接抛出（网络中断等）时显示的文案。 */
  failureMessage: string;
};

/**
 * 点了立即生效的设置（开关、主题、选项等）共用的保存流程：
 * 先显示新值并锁定，保存中忽略再次点击（不变灰）；成功提示「保存成功」，失败撤回原值并提示原因。
 * 不用 useActionState / async transition，避免保存未完成时挡住页面跳转。
 */
export function useInstantSetting<T>({
  apply,
  failureMessage,
  submit,
  value,
}: InstantSettingOptions<T>) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<OperationFeedbackState | null>(null);
  const busy = useRef(false);

  async function change(next: T) {
    if (busy.current || Object.is(next, value)) return;
    busy.current = true;
    const previous = value;
    apply(next);
    setPending(true);
    setFeedback(null);

    try {
      const result = await submit(next);
      if (result?.error) {
        apply(previous);
        setFeedback(failure(result.error));
      } else {
        setFeedback({ kind: "success", title: feedbackTitles.success });
      }
    } catch {
      apply(previous);
      setFeedback(failure(failureMessage));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return {
    change,
    closeFeedback: () => setFeedback(null),
    feedback,
    pending,
  };
}

function failure(message: string): OperationFeedbackState {
  return { kind: "failure", message, title: feedbackTitles.failure };
}
