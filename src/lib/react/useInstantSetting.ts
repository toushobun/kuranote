import { useRef, useState } from "react";

import type { ActionState } from "types/actions";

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
 * 先显示新值并锁定，保存中忽略再次点击（不变灰）；失败撤回原值并给出失败状态。
 * 不用 useActionState / async transition，避免保存未完成时挡住页面跳转。
 */
export function useInstantSetting<T>({
  apply,
  failureMessage,
  submit,
  value,
}: InstantSettingOptions<T>) {
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const [failure, setFailure] = useState<ActionState>({});
  const busy = useRef(false);

  /** target 标记这次改动发生在哪个控件上，用来在那里显示小转圈。 */
  async function change(next: T, target: string) {
    if (busy.current || Object.is(next, value)) return;
    busy.current = true;
    const previous = value;
    apply(next);
    setPendingTarget(target);
    setFailure({});

    try {
      const result = await submit(next);
      if (result?.error) {
        apply(previous);
        setFailure({
          ...result,
          errorKey: result.errorKey ?? crypto.randomUUID(),
        });
      }
    } catch {
      apply(previous);
      setFailure({ error: failureMessage, errorKey: crypto.randomUUID() });
    } finally {
      busy.current = false;
      setPendingTarget(null);
    }
  }

  return {
    change,
    failure,
    pending: pendingTarget !== null,
    pendingTarget,
  };
}
