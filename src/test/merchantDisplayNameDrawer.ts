import { fireEvent, screen } from "@testing-library/react";

/** 商家新增 / 编辑表单：打开显示名与别名抽屉。 */
export function openMerchantDisplayNameDrawer() {
  fireEvent.click(screen.getByRole("button", { name: "管理显示名与别名" }));
}

/** 在已打开的显示名抽屉里输入并添加一个别名。 */
export function addMerchantAlias(alias: string) {
  const input = screen.getByRole("textbox", { name: "输入新的别名" });
  fireEvent.change(input, { target: { value: alias } });
  fireEvent.click(screen.getByRole("button", { name: "添加" }));
}

/** 读取表单里随保存一起提交的别名隐藏字段。 */
export function readMerchantAliasFormData(form: HTMLFormElement) {
  const formData = new FormData(form);
  return {
    addedAliases: JSON.parse(String(formData.get("addedAliases"))) as string[],
    archivedAliasIds: JSON.parse(
      String(formData.get("archivedAliasIds")),
    ) as string[],
    preferredAlias: formData.get("preferredAlias"),
  };
}
