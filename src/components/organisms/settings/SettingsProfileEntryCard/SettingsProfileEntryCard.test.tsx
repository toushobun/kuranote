import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SettingsProfileEntryCard } from "./SettingsProfileEntryCard";

afterEach(() => {
  cleanup();
});

describe("SettingsProfileEntryCard", () => {
  it("显示昵称，整张卡片点进个人主页", () => {
    render(
      <SettingsProfileEntryCard
        profile={{ avatarUrl: null, displayName: "小布" }}
      />,
    );

    const link = screen.getByRole("link", { name: /小布.*个人主页/ });
    expect(link).toHaveAttribute("href", "/settings/profile");
  });

  it("没有头像时显示昵称首字", () => {
    render(
      <SettingsProfileEntryCard
        profile={{ avatarUrl: null, displayName: "bob" }}
      />,
    );

    expect(screen.getByText("B")).toBeInTheDocument();
  });

  it("加载中也能点进个人主页", () => {
    render(<SettingsProfileEntryCard />);

    expect(screen.getByRole("link", { name: /个人主页/ })).toHaveAttribute(
      "href",
      "/settings/profile",
    );
  });
});
