"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { MouseEvent } from "react";

import {
  elementCenter,
  useRevealInPage,
} from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import type { NavigationOrigin } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";

import { ledgerSetupLoadErrorMessages } from "internal/ledger";
import type {
  LedgerSetupWizardLauncherActions,
  LedgerSetupWizardView,
  LedgerSetupWizardViewActionState,
} from "types/ledgers";

/**
 * 打开意图：create = 「新增账本」「创建账本」，已有创建中账本时向导显示草稿提示；
 * resume = 「继续创建」，用户明确要继续该账本，不显示提示。
 */
export type LedgerSetupWizardOpenIntent = "create" | "resume";

type LauncherState =
  | { status: "closed" }
  | { intent: LedgerSetupWizardOpenIntent; status: "loading" }
  | { intent: LedgerSetupWizardOpenIntent; message: string; status: "error" }
  | {
      intent: LedgerSetupWizardOpenIntent;
      status: "ready";
      view: LedgerSetupWizardView;
    };

/**
 * 打开创建账本向导：打开时才通过 Server Action 读取向导数据，
 * 读取中 / 失败在弹框内显示；关闭向导后刷新页面，使入口页的创建中进度与账本列表更新。
 * 入口页把 openWizard 交给按钮，并把返回值整体传给 LedgerSetupWizardLauncher 渲染弹框。
 * 按钮传入点击事件时弹框从按钮圆形展开，关闭时缩回按钮。
 */
export function useLedgerSetupWizardLauncher(
  actions: LedgerSetupWizardLauncherActions,
) {
  const router = useRouter();
  const [state, setState] = useState<LauncherState>({ status: "closed" });
  // 只采用最后一次发起的读取结果；读取中关闭弹框后，迟到的结果不再打开向导。
  const latestRequestRef = useRef(0);
  // 圆形展开打开时的圆心；有值时弹框不淡入淡出，关闭时缩回这里。
  const [revealOrigin, setRevealOrigin] = useState<NavigationOrigin | null>(
    null,
  );
  const revealInPage = useRevealInPage();

  /** 有圆心时圆形收回后关闭，否则直接关闭。 */
  function close(update: () => void) {
    function closeNow() {
      update();
      setRevealOrigin(null);
    }
    if (!revealOrigin || !revealInPage?.("collapse", revealOrigin, closeNow))
      closeNow();
  }

  async function openWizard(
    intent: LedgerSetupWizardOpenIntent,
    origin?: NavigationOrigin,
  ) {
    const requestId = ++latestRequestRef.current;
    const revealed =
      origin &&
      revealInPage?.("expand", origin, () => {
        setRevealOrigin(origin);
        // 转场里才更新；读取已先完成时不再退回读取中。
        setState((current) =>
          current.status === "closed" ? { intent, status: "loading" } : current,
        );
      });
    if (!revealed) setState({ intent, status: "loading" });

    let result: LedgerSetupWizardViewActionState;

    try {
      result = await actions.loadWizard();
    } catch {
      // 网络断开等导致 Server Action 本身调用失败。
      result = { error: ledgerSetupLoadErrorMessages.loadFailed };
    }

    if (requestId !== latestRequestRef.current) return;

    setState(
      result.view
        ? { intent, status: "ready", view: result.view }
        : {
            intent,
            message: result.error ?? ledgerSetupLoadErrorMessages.loadFailed,
            status: "error",
          },
    );
  }

  /** 读取失败后按同一打开意图重新读取。 */
  function retry() {
    if (state.status === "error") void openWizard(state.intent);
  }

  /** 关闭读取中 / 读取失败的弹框。 */
  function cancel() {
    latestRequestRef.current += 1;
    close(() => setState({ status: "closed" }));
  }

  /** 关闭向导：创建中进度或已完成的账本可能已变化，刷新入口页。 */
  function closeWizard() {
    close(() => setState({ status: "closed" }));
    router.refresh();
  }

  return {
    cancel,
    closeWizard,
    /** 传入按钮的点击事件时从按钮中心圆形展开。 */
    openWizard: (intent: LedgerSetupWizardOpenIntent, event?: MouseEvent) =>
      void openWizard(
        intent,
        event?.currentTarget instanceof Element
          ? elementCenter(event.currentTarget)
          : undefined,
      ),
    retry,
    revealed: revealOrigin !== null,
    state,
    wizardActions: actions.wizard,
  };
}
