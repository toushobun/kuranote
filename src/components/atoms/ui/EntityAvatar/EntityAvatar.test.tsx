import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EntityAvatar } from "./EntityAvatar";

afterEach(cleanup);

describe("EntityAvatar", () => {
  it("图片铺满头像显示，加载失败后改用名称文字", () => {
    const iconUrl = "https://example.com/icon.png";
    const { container } = render(
      <EntityAvatar
        iconUrl={iconUrl}
        kind="account"
        name="三井住友银行"
        size={48}
        toneKey="account-1"
      />,
    );
    const image = container.querySelector(".EntityAvatar-image")!;
    expect(image).toHaveAttribute("src", iconUrl);
    expect(image).toHaveStyle({ objectFit: "cover" });

    fireEvent.error(image);
    expect(screen.getByText("三井")).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });

  it("预设图标显示对应的 KuraNote 图标，居中不铺满", () => {
    const { container } = render(
      <EntityAvatar
        iconUrl="kura:bank"
        kind="account"
        name="三井住友银行"
        size={48}
        toneKey="account-1"
      />,
    );
    const image = container.querySelector(".EntityAvatar-image")!;
    expect(image).toHaveAttribute("data-preset-icon", "bank");
    expect(image.getAttribute("src")).toContain(
      "/assets/kura-icons/items/bank.webp",
    );
    expect(image).toHaveStyle({ objectFit: "contain" });
  });

  it("没有图片时显示名称文字", () => {
    render(
      <EntityAvatar
        kind="merchant"
        name="Rakuten Card"
        size={40}
        toneKey="merchant-1"
      />,
    );

    expect(screen.getByText("RC")).toBeInTheDocument();
  });

  it("商家为圆形，账户为圆角方形", () => {
    const { container } = render(
      <>
        <EntityAvatar kind="merchant" name="LIFE" size={40} toneKey="m" />
        <EntityAvatar kind="account" name="现金" size={40} toneKey="a" />
      </>,
    );
    const [merchant, account] =
      container.querySelectorAll(".EntityAvatar-root");

    expect(getComputedStyle(merchant!).borderRadius).toBe("50%");
    expect(getComputedStyle(account!).borderRadius).toBe("24%");
  });

  it("获取中在头像上显示加载指示", () => {
    render(
      <EntityAvatar
        kind="merchant"
        loading
        loadingLabel="正在获取网站图标…"
        name="LIFE"
        size={72}
        toneKey="merchant-1"
      />,
    );

    expect(screen.getByLabelText("正在获取网站图标…")).toBeInTheDocument();
  });
});
