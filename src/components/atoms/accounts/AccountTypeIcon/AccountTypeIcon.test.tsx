import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { AccountType } from "types/accounts";

import { AccountTypeIcon } from "./AccountTypeIcon";

describe("AccountTypeIcon", () => {
  it.each<[AccountType, string]>([
    ["cash", "/assets/kura-icons/items/cash.webp"],
    ["bank", "/assets/kura-icons/items/bank.webp"],
    ["credit_card", "/assets/kura-icons/items/credit-card.webp"],
    ["e_money", "/assets/kura-icons/items/e-money.webp"],
    ["other", "/assets/kura-icons/items/account-other.webp"],
  ])("%s 类型显示 KuraNote 风格图片", (type, src) => {
    const { container } = render(<AccountTypeIcon type={type} />);

    expect(container.querySelector("img")).toHaveAttribute("src", src);
  });
});
