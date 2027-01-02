import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { IconBadge } from "atoms/ui/IconBadge";

import { PageHeader } from "./PageHeader";

afterEach(() => {
  cleanup();
});

describe("PageHeader", () => {
  it("显示标题", () => {
    const { container } = render(<PageHeader title="账户" />);

    expect(
      within(container).getByRole("heading", { name: "账户" }),
    ).toBeInTheDocument();
  });

  it("显示副标题和操作区域", () => {
    const { container } = render(
      <PageHeader
        title="账户"
        subtitle="账户说明"
        action={<Button>新增账户</Button>}
      />,
    );

    expect(within(container).getByText("账户说明")).toBeInTheDocument();
    expect(
      within(container).getByRole("button", { name: "新增账户" }),
    ).toBeInTheDocument();
  });

  it("显示 ReactNode 副标题", () => {
    const { container } = render(
      <PageHeader
        title="统计"
        subtitle={
          <Stack spacing={0.5}>
            <span>当前账本：家庭账本</span>
            <Typography color="textSecondary" variant="body2">
              按月份整理收支、分类和商家，让家庭账本一眼看清。
            </Typography>
          </Stack>
        }
      />,
    );

    expect(
      within(container).getByText("当前账本：家庭账本"),
    ).toBeInTheDocument();
    expect(
      within(container).getByText(
        "按月份整理收支、分类和商家，让家庭账本一眼看清。",
      ),
    ).toBeInTheDocument();
  });

  it("显示前置图标区域", () => {
    const { container } = render(
      <PageHeader
        title="账户"
        leading={<IconBadge label="账户图标">账</IconBadge>}
      />,
    );

    expect(
      within(container).getByRole("img", { name: "账户图标" }),
    ).toBeInTheDocument();
  });

  it("紧凑模式标题居中，两侧放返回和操作按钮", () => {
    const { container } = render(
      <PageHeader
        action={<Button>新增</Button>}
        leading={<IconButton aria-label="返回">返</IconButton>}
        title="新增商家"
        variant="compact"
      />,
    );

    const heading = within(container).getByRole("heading", {
      name: "新增商家",
    });
    const [leadingCell, titleCell, actionCell] = Array.from(
      heading.parentElement!.parentElement!.children,
    );

    expect(getComputedStyle(heading).textAlign).toBe("center");
    expect(getComputedStyle(heading).fontWeight).toBe("600");
    expect(
      within(leadingCell as HTMLElement).getByRole("button", { name: "返回" }),
    ).toBeInTheDocument();
    expect(titleCell).toContainElement(heading);
    expect(
      within(actionCell as HTMLElement).getByRole("button", { name: "新增" }),
    ).toBeInTheDocument();
  });
});
