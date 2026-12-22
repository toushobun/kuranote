import { existsSync } from "node:fs";
import { join } from "node:path";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";
import { userThemeKeys, userThemeTokens } from "theme/userThemeTokens";

import { ThemedIllustration } from "./ThemedIllustration";

const assetPaths = [
  "/assets/kura-account-form/account_illustration",
  "/assets/kura-merchant-empty/merchant_empty",
  "/assets/kura-search/search_illustration",
];

describe("ThemedIllustration", () => {
  it("按当前用户主题选择插画", () => {
    render(
      <UserThemeProvider initialThemeKey="lavenderDream">
        <ThemedIllustration
          alt="还没有商家"
          assetPath="/assets/kura-merchant-empty/merchant_empty"
        />
      </UserThemeProvider>,
    );

    expect(screen.getByRole("img", { name: "还没有商家" })).toHaveAttribute(
      "src",
      "/assets/kura-merchant-empty/merchant_empty_lavender_dream.png",
    );
  });

  it.each(assetPaths)("%s 的所有主题插画都存在", (assetPath) => {
    const missing = userThemeKeys
      .map(
        (key) =>
          `${assetPath}_${userThemeTokens[key].illustration.assetSuffix}.png`,
      )
      .filter((path) => !existsSync(join(process.cwd(), "public", path)));

    expect(missing).toEqual([]);
  });
});
