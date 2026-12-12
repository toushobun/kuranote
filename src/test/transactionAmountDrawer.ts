import { fireEvent, screen, within } from "@testing-library/react";

export function closeAmountDrawer() {
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
}

export function pressItemAmountKey(name: string) {
  const calculator = screen
    .getAllByLabelText("金额计算器")
    .find(
      (candidate) => within(candidate).queryByRole("button", { name }) !== null,
    );
  if (!calculator) {
    throw new Error(`当前金额抽屉中找不到按键：${name}`);
  }
  fireEvent.click(within(calculator).getByRole("button", { name }));
}
