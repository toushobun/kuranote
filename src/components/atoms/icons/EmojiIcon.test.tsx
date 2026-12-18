import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { findEmojiIconImage } from "test/emojiIcon";

import { EmojiIcon } from "./EmojiIcon";

describe("EmojiIcon", () => {
  it("有 KuraNote 图标的 emoji 显示图片", () => {
    const { container } = render(<EmojiIcon emoji="🛒" />);

    expect(findEmojiIconImage(container, "🛒")).toHaveAttribute(
      "src",
      "/assets/kura-icons/items/supermarket.webp",
    );
  });

  it("没有对应图标的 emoji 原样显示文本", () => {
    const { container } = render(<EmojiIcon emoji="📦" />);

    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("📦");
  });

  it("系统分类按 system_key 优先使用专用图标", () => {
    const { container } = render(<EmojiIcon emoji="💴" systemKey="refund" />);

    expect(findEmojiIconImage(container, "💴")).toHaveAttribute(
      "src",
      "/assets/kura-icons/items/refund.webp",
    );
  });

  it("图片是装饰图标，不提供无障碍名称", () => {
    const { container } = render(<EmojiIcon emoji="🏦" />);
    const image = findEmojiIconImage(container, "🏦");

    expect(image).toHaveAttribute("aria-hidden", "true");
    expect(image).toHaveAttribute("alt", "");
  });
});
