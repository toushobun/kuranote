import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { categoryIconGroups } from "config/categoryIcons";
import { isKuraItemIconName } from "config/kuraItemIcons";
import {
  defaultMerchantTagIcon,
  merchantTagIconOptions,
} from "config/merchantTagIcons";

import { KuraItemIcon } from "./KuraItemIcon";

describe("KuraItemIcon", () => {
  it("按保存的图标 key 显示图片", () => {
    const { container } = render(<KuraItemIcon name="supermarket" />);

    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "/assets/kura-icons/items/supermarket.webp?v=1",
    );
  });

  it("不在图标清单里的 key 显示默认图标", () => {
    const { container } = render(<KuraItemIcon name="unknown-icon" />);

    expect(container.querySelector("img")).toHaveAttribute(
      "data-icon",
      "default",
    );
  });

  it("可以指定找不到图标时的替代图标", () => {
    const { container } = render(
      <KuraItemIcon fallback="tag-default" name={null} />,
    );

    expect(container.querySelector("img")).toHaveAttribute(
      "data-icon",
      "tag-default",
    );
  });

  it("分类与商家分类可选的图标全部在图标清单里", () => {
    const icons = [
      ...categoryIconGroups.flatMap((group) => [
        group.groupIcon,
        ...group.options.map((option) => option.icon),
      ]),
      ...merchantTagIconOptions.map((option) => option.icon),
      defaultMerchantTagIcon,
    ];

    for (const icon of icons) {
      expect(isKuraItemIconName(icon), icon).toBe(true);
    }
  });

  it("同一个图标选择列表里不出现重复图标", () => {
    const optionLists = [
      categoryIconGroups.flatMap((group) =>
        group.options.map((option) => option.icon),
      ),
      merchantTagIconOptions.map((option) => option.icon),
    ];

    for (const icons of optionLists) {
      expect(new Set(icons).size).toBe(icons.length);
    }
  });

  it("图片是装饰图标，不提供无障碍名称", () => {
    const { container } = render(<KuraItemIcon name="bank" />);
    const image = container.querySelector("img");

    expect(image).toHaveAttribute("aria-hidden", "true");
    expect(image).toHaveAttribute("alt", "");
  });
});
