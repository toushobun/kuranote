import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { translate } from "i18n/translate";

import { AiBadge } from "./AiBadge";

describe("AiBadge", () => {
  it("显示 AI 小标", () => {
    render(<AiBadge />);

    expect(screen.getByText(translate("apiToken.aiBadge"))).toBeInTheDocument();
  });
});
