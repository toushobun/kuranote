import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { CreateButton, CreateIconButton } from "./CreateButton";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: ReactNode;
    href: string;
  }) => (
    <a data-next-link="true" href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("CreateButton", () => {
  it("使用默认强调按钮和新增图标", () => {
    render(<CreateButton>新增项目</CreateButton>);

    const button = screen.getByRole("button", { name: "新增项目" });

    expect(button).toHaveClass("MuiButton-contained");
    expect(button.querySelector("svg")).toBeInTheDocument();
  });

  it("传入 href 时渲染站内链接", () => {
    render(<CreateButton href="/merchants/new">新增商家</CreateButton>);

    const link = screen.getByRole("link", { name: "新增商家" });
    expect(link).toHaveAttribute("href", "/merchants/new");
    expect(link).toHaveAttribute("data-next-link", "true");
  });
});

describe("CreateIconButton", () => {
  it("白色圆形加号按钮，名称读出新增内容", () => {
    const onClick = vi.fn();
    render(<CreateIconButton label="新增商家" onClick={onClick} />);

    const button = screen.getByRole("button", { name: "新增商家" });
    expect(getComputedStyle(button).borderRadius).toBe("50%");
    expect(button.querySelector("svg")).toBeInTheDocument();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("传入 href 时渲染站内链接", () => {
    render(<CreateIconButton href="/accounts/new" label="新增账户" />);

    const link = screen.getByRole("link", { name: "新增账户" });
    expect(link).toHaveAttribute("href", "/accounts/new");
    expect(link).toHaveAttribute("data-next-link", "true");
  });

  it("处理中时锁定按钮", () => {
    render(<CreateIconButton label="新增账本" pending />);

    expect(screen.getByRole("button", { name: "新增账本" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});
