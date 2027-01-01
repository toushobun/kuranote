import { fireEvent, screen, within } from "@testing-library/react";
import { translate } from "i18n/translate";

/** 外层入口共用的危险确认交互，避免文案与弹框查询分散维护。 */
export async function openLedgerSetupAbandonConfirm(
  ledgerName: string,
  trigger: string = translate("ledgerSetup.abandon.abandon"),
) {
  fireEvent.click(await screen.findByRole("button", { name: trigger }));
  return screen.findByRole("dialog", {
    name: translate("ledgerSetup.abandon.title", { name: ledgerName }),
  });
}

export function confirmLedgerSetupAbandon(dialog: HTMLElement) {
  fireEvent.click(
    within(dialog).getByRole("button", {
      name: translate("ledgerSetup.abandon.abandon"),
    }),
  );
}

/** 任意步骤主动退出都要先通过三按钮确认；此操作只丢弃本地修改。 */
export async function discardLedgerSetupWizardChanges() {
  const guard = await screen.findByRole("dialog", { name: "尚未保存" });
  fireEvent.click(within(guard).getByRole("button", { name: "放弃修改" }));
}
