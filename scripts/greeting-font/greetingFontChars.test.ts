// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { collectGreetingFontChars } from "./greetingFontChars.mjs";

describe("greetingFontChars", () => {
  it("问候语字体子集包含当前问候语用到的所有字（改文案后需重新生成字体）", () => {
    const bundled = new Set(
      Array.from(
        readFileSync(
          new URL("./greetingFontChars.txt", import.meta.url),
          "utf8",
        ),
      ),
    );
    const missing = Array.from(collectGreetingFontChars()).filter(
      (char) => !bundled.has(char),
    );

    expect(missing.join("")).toBe("");
  });
});
