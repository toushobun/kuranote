import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { createMerchantAliasRow } from "@/test/mocks/merchants";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import {
  addMerchantAlias,
  openMerchantDisplayNameDrawer,
  readMerchantAliasFormData,
} from "test/merchantDisplayNameDrawer";
import type { MerchantAlias } from "types/merchants";

import { MerchantDisplayNameField } from "./MerchantDisplayNameField";
import { useMerchantAliasDraft } from "./useMerchantAliasDraft";

afterEach(cleanup);

function Harness({
  initialAliases,
  pending,
}: {
  initialAliases?: MerchantAlias[];
  pending?: boolean;
}) {
  const draft = useMerchantAliasDraft(initialAliases);
  return (
    <form>
      <MerchantDisplayNameField
        draft={draft}
        merchantName="LIFE超市"
        pending={pending}
      />
    </form>
  );
}

function renderField(props: Parameters<typeof Harness>[0] = {}) {
  const { container } = render(
    <ConfirmDialogTestProviders>
      <Harness {...props} />
    </ConfirmDialogTestProviders>,
  );
  return () =>
    readMerchantAliasFormData(
      container.querySelector("form") as HTMLFormElement,
    );
}

describe("MerchantDisplayNameField", () => {
  it("没有别名时显示正式名，提交空的别名变更", () => {
    const formData = renderField();
    expect(screen.getByLabelText("显示名")).toHaveValue("LIFE超市");
    expect(
      screen.getByRole("button", { name: "管理显示名与别名" }),
    ).toHaveTextContent("别名 0 个");
    expect(formData()).toEqual({
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: "",
    });
  });

  it("新加别名并设为显示名，确定后放进表单", async () => {
    const formData = renderField();
    openMerchantDisplayNameDrawer();
    addMerchantAlias("来福");
    fireEvent.click(screen.getByRole("button", { name: "将来福设为展示名" }));
    fireEvent.click(screen.getByRole("button", { name: "确定" }));

    await waitFor(() =>
      expect(screen.getByLabelText("显示名")).toHaveValue("来福"),
    );
    expect(formData()).toEqual({
      addedAliases: ["来福"],
      archivedAliasIds: [],
      preferredAlias: "来福",
    });
  });

  it("删除已有别名时记入归档列表，显示名回到正式名", async () => {
    const formData = renderField({
      initialAliases: [
        createMerchantAliasRow({ id: "alias-1", is_preferred: true }),
      ],
    });
    expect(screen.getByLabelText("显示名")).toHaveValue("来福");
    openMerchantDisplayNameDrawer();
    fireEvent.click(screen.getByRole("button", { name: "移除别名来福" }));
    fireEvent.click(await screen.findByRole("button", { name: "删除" }));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "移除别名来福" })).toBeNull(),
    );
    fireEvent.click(screen.getByRole("button", { name: "确定" }));

    await waitFor(() =>
      expect(screen.getByLabelText("显示名")).toHaveValue("LIFE超市"),
    );
    expect(formData()).toEqual({
      addedAliases: [],
      archivedAliasIds: ["alias-1"],
      preferredAlias: "",
    });
  });

  it("提交中不能打开抽屉", () => {
    renderField({ pending: true });
    expect(
      screen.getByRole("button", { name: "管理显示名与别名" }),
    ).toHaveAttribute("aria-disabled", "true");
  });
});
