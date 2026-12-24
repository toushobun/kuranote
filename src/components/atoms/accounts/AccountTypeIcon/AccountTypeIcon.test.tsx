import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { AccountType } from "types/accounts";

import { AccountTypeIcon } from "./AccountTypeIcon";

describe("AccountTypeIcon", () => {
  it.each<[AccountType, string]>([
    ["cash", "/assets/kura-icons/accounts/cash.webp?v=1"],
    ["bank", "/assets/kura-icons/accounts/bank.webp?v=1"],
    ["credit_card", "/assets/kura-icons/accounts/credit-card.webp?v=1"],
    ["e_money", "/assets/kura-icons/accounts/e-money.webp?v=1"],
    ["other", "/assets/kura-icons/accounts/other.webp?v=1"],
  ])("%s 类型显示对应的卡片图标", (type, src) => {
    const { container } = render(<AccountTypeIcon type={type} />);

    expect(container.querySelector("img")).toHaveAttribute("src", src);
  });
});
