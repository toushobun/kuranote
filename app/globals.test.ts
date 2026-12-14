import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const globalCss = readFileSync(
  join(process.cwd(), "app", "globals.css"),
  "utf8",
);

describe("globals.css", () => {
  it("只由文档画布绘制固定用户主题背景，body 保持透明", () => {
    expect(globalCss).toMatch(
      /html\s*\{[^}]*background:\s*var\(--user-theme-page-bg\) fixed;/,
    );
    expect(globalCss).toMatch(
      /body\s*\{[^}]*background:\s*transparent;/,
    );
    expect(globalCss).toMatch(/#app-root\s*\{[^}]*min-height:\s*100dvh/);
  });

  it("明细和搜索页的浅色画布覆盖整个文档", () => {
    expect(globalCss).toMatch(
      /html:has\(\[data-page-background="transactions"\]\)\s*\{[^}]*background:\s*var\(--user-theme-tx-page-bg\)/,
    );
  });

  it("使用环境安全区变量且不写死刘海高度", () => {
    const safeAreaDefinitions = globalCss.match(/:root\s*\{([^}]*)\}/)?.[1];

    expect(safeAreaDefinitions).toContain("env(safe-area-inset-top, 0px)");
    expect(safeAreaDefinitions).toContain("env(safe-area-inset-bottom, 0px)");
    expect(safeAreaDefinitions).not.toMatch(/(?:44|47|59)px/);
  });
});
