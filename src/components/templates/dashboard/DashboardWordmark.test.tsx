import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DashboardWordmark } from "./DashboardWordmark";

describe("DashboardWordmark", () => {
  it("字标以「暮记」作为读屏名称", () => {
    render(<DashboardWordmark />);

    expect(screen.getByRole("img", { name: "暮记" })).toBeTruthy();
  });
});
