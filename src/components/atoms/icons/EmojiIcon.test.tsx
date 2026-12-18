import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { categoryEmojiGroups } from "config/categoryEmojis";
import {
  defaultMerchantTagEmoji,
  merchantTagEmojiOptions,
} from "config/merchantTagEmojis";
import { findEmojiIconImage } from "test/emojiIcon";

import { EmojiIcon } from "./EmojiIcon";
import { resolveKuraItemIcon } from "./kuraItemIconRegistry";

describe("EmojiIcon", () => {
  it("有 KuraNote 图标的 emoji 显示图片", () => {
    const { container } = render(<EmojiIcon emoji="🛒" />);

    expect(findEmojiIconImage(container, "🛒")).toHaveAttribute(
      "src",
      "/assets/kura-icons/items/supermarket.webp?v=1",
    );
  });

  it("没有对应图标的 emoji 原样显示文本", () => {
    const { container } = render(<EmojiIcon emoji="🦄" />);

    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("🦄");
  });

  it("分类与商家分类可选的 emoji 全部有对应图标", () => {
    const emojis = [
      ...categoryEmojiGroups.flatMap((group) => [
        group.groupIcon,
        ...group.options.map((option) => option.emoji),
      ]),
      ...merchantTagEmojiOptions.map((option) => option.emoji),
      defaultMerchantTagEmoji,
    ];

    for (const emoji of emojis) {
      expect(resolveKuraItemIcon({ emoji }), emoji).not.toBeNull();
    }
  });

  it("同一个图标选择列表里不出现重复图标", () => {
    const optionLists = [
      categoryEmojiGroups.flatMap((group) =>
        group.options.map((option) => option.emoji),
      ),
      merchantTagEmojiOptions.map((option) => option.emoji),
    ];

    for (const emojis of optionLists) {
      const icons = emojis.map((emoji) => resolveKuraItemIcon({ emoji }));

      expect(new Set(icons).size).toBe(icons.length);
    }
  });

  it("系统分类按 system_key 优先使用专用图标", () => {
    const { container } = render(<EmojiIcon emoji="💴" systemKey="refund" />);

    expect(findEmojiIconImage(container, "💴")).toHaveAttribute(
      "src",
      "/assets/kura-icons/items/refund.webp?v=1",
    );
  });

  it("图片是装饰图标，不提供无障碍名称", () => {
    const { container } = render(<EmojiIcon emoji="🏦" />);
    const image = findEmojiIconImage(container, "🏦");

    expect(image).toHaveAttribute("aria-hidden", "true");
    expect(image).toHaveAttribute("alt", "");
  });
});
