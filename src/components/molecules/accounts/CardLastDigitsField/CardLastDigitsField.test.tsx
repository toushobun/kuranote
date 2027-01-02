import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { CardLastDigitsField } from "./CardLastDigitsField";

function Field({ initial = [] }: { initial?: string[] }) {
  const [values, setValues] = useState(initial);
  return (
    <form data-testid="form">
      <CardLastDigitsField
        name="cardLastDigits"
        onChange={setValues}
        values={values}
      />
    </form>
  );
}

function submitted() {
  return new FormData(screen.getByTestId("form") as HTMLFormElement).getAll(
    "cardLastDigits",
  );
}

describe("CardLastDigitsField", () => {
  it("输满 4 位数字变成标签并随表单提交，输入框清空", () => {
    render(<Field />);
    const input = screen.getByLabelText("卡号后四位");

    fireEvent.change(input, { target: { value: "63a" } });
    expect(input).toHaveValue("63");
    fireEvent.change(input, { target: { value: "６３３７" } });

    expect(screen.getByText("•••• 6337")).toBeInTheDocument();
    expect(input).toHaveValue("");
    expect(submitted()).toEqual(["6337"]);
  });

  it("已有的号码不重复添加，点 × 删除", () => {
    render(<Field initial={["6337", "1024"]} />);
    fireEvent.change(screen.getByLabelText("卡号后四位"), {
      target: { value: "6337" },
    });
    expect(submitted()).toEqual(["6337", "1024"]);

    const chip = screen.getByText("•••• 6337").closest(".MuiChip-root")!;
    fireEvent.click(chip.querySelector(".MuiChip-deleteIcon")!);
    expect(submitted()).toEqual(["1024"]);
  });

  it("填满 10 个后不能再输入", () => {
    render(
      <Field
        initial={Array.from({ length: 10 }, (_, index) => String(1000 + index))}
      />,
    );
    expect(screen.getByLabelText("卡号后四位")).toBeDisabled();
  });
});
