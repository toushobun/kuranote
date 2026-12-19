"use client";

import { useState } from "react";

type ConfirmableActionState = { error?: string };

type ConfirmSession<State> =
  | { submitted: false }
  | { sawPending: boolean; submitted: true; submittedFrom: State };

/**
 * Server Action（useActionState）用的确认弹窗状态：点确认后提交但不关闭，
 * 处理中禁止取消；失败留在弹窗显示错误，成功才关闭。
 * 本次是否已有结果：Action 返回了新的状态对象，或经历过处理中后结束
 * （成功后跳转回同一页面的 Action 不更新状态）。跳转到其他页面时，
 * 直到页面切换前都显示处理中。
 */
export function useActionConfirmDialog<State extends ConfirmableActionState>({
  pending,
  state,
  submit,
}: {
  pending: boolean;
  state: State;
  /** 点确认时调用，提交对应的 Server Action。 */
  submit: () => void;
}) {
  const [session, setSession] = useState<ConfirmSession<State> | null>(null);

  if (session?.submitted && pending && !session.sawPending) {
    setSession({ ...session, sawPending: true });
  }

  const submitted = session?.submitted === true;
  const returned =
    session?.submitted === true && state !== session.submittedFrom;
  const settled =
    session?.submitted === true && !pending && (returned || session.sawPending);
  // 没有返回新状态（跳转）时，旧状态里的错误不属于本次。
  const failed = settled && returned && Boolean(state.error);
  const open = session !== null && (!settled || failed);
  const busy = submitted && !settled;

  return {
    open,
    show: () => setSession({ submitted: false }),
    dialogProps: {
      error: failed ? state.error : undefined,
      onCancel: () => {
        if (!busy) setSession(null);
      },
      onConfirm: () => {
        if (busy) return;
        setSession({
          sawPending: false,
          submitted: true,
          submittedFrom: state,
        });
        submit();
      },
      open,
      pending: busy,
    },
  };
}
