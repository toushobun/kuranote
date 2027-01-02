import type { CSSProperties, ReactElement, ReactNode } from "react";
import { isValidElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { AppShell } from "templates/protected/AppShell";
import { getUserThemeCssVariables } from "theme/userThemeCssVariables";
import { defaultUserThemeKey } from "theme/userThemeTokens";
import { embeddedPageInitScript } from "utils/embeddedPage";
import { RootLayoutShell } from "./RootLayoutShell";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => undefined })),
}));

vi.mock("@mui/material-nextjs/v16-appRouter", () => ({
  AppRouterCacheProvider: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("providers/AppProviders", () => ({
  AppProviders: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

type ElementProps = {
  children?: ReactNode;
  id?: string;
  style?: CSSProperties;
};

type ScriptProps = { dangerouslySetInnerHTML?: { __html: string } };

function elementProps(node: ReactNode) {
  expect(isValidElement(node)).toBe(true);
  return (node as ReactElement<ElementProps>).props;
}

describe("RootLayoutShell", () => {
  it("根节点通过主题样式表提供背景变量，内容从顶部安全区之后开始", async () => {
    const root = await RootLayoutShell({ children: <main>页面内容</main> });
    const html = elementProps(root);
    const [headNode, bodyNode] = html.children as ReactNode[];
    const head = elementProps(headNode);
    const [styleNode, scriptNode] = head.children as ReactNode[];
    const headStyle = elementProps(styleNode);
    const body = elementProps(bodyNode);
    const appRoot = elementProps(body.children);

    expect(html.style).toBeUndefined();
    expect(
      (scriptNode as ReactElement<ScriptProps>).props.dangerouslySetInnerHTML,
    ).toEqual({ __html: embeddedPageInitScript });
    expect(headStyle.children).toContain(":root {");
    expect(headStyle.children).toContain(
      "html:lang(ja){--locale-sans-cjk-fonts:",
    );
    expect(headStyle.children).toContain("--user-theme-page-bg:");
    expect(body.style?.background).toBeUndefined();
    expect(appRoot.id).toBe("app-root");
    expect(appRoot.style?.background).toBeUndefined();
    expect(appRoot.style).toMatchObject({
      paddingTop: "var(--app-safe-area-inset-top)",
    });
  });

  it("没有主题 Cookie 时，受保护页面的 SSR 根背景仍使用数据库主题", async () => {
    const root = await RootLayoutShell({
      children: (
        <AppShell
          themeKey="lavenderDream"
          transactionColorScheme="expense_green_income_red"
        >
          <main>页面内容</main>
        </AppShell>
      ),
    });
    const markup = renderToString(root);
    const themeRules = markup
      .split("<style>")
      .slice(1)
      .map((styleMarkup) => styleMarkup.split("</style>", 1)[0] ?? "")
      .filter((rule) => rule.includes("--user-theme-page-bg"));
    const defaultBackground =
      getUserThemeCssVariables(defaultUserThemeKey)["--user-theme-page-bg"];
    const userBackground = getUserThemeCssVariables(
      "lavenderDream",
      "expense_green_income_red",
    )["--user-theme-page-bg"];
    const htmlStart = markup.indexOf("<html");
    const htmlEnd = markup.indexOf(">", htmlStart);
    const htmlTag = markup.slice(htmlStart, htmlEnd + 1);

    expect(themeRules).toHaveLength(2);
    expect(themeRules[0]).toContain(
      "--user-theme-page-bg: " + defaultBackground + ";",
    );
    expect(themeRules[1]).toContain(
      "--user-theme-page-bg: " + userBackground + ";",
    );
    expect(htmlTag).not.toContain("style=");
  });
});
