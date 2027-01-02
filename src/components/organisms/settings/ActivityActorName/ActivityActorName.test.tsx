import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { translate } from "i18n/translate";
import { activityActor } from "test/activityLogFixtures";

import { ActivityActorName } from "./ActivityActorName";

describe("ActivityActorName", () => {
  it("亲手操作只显示名字", () => {
    render(<ActivityActorName actor={activityActor()} />);

    expect(screen.getByText("鄧")).toBeInTheDocument();
    expect(
      screen.queryByText(translate("apiToken.aiBadge")),
    ).not.toBeInTheDocument();
  });

  it("AI 代为操作时名字后加 AI 小标", () => {
    render(<ActivityActorName actor={activityActor(true)} />);

    expect(screen.getByText(translate("apiToken.aiBadge"))).toBeInTheDocument();
  });

  it("离开的成员显示占位名", () => {
    render(<ActivityActorName actor={null} />);

    expect(
      screen.getByText(translate("activityLog.unknownMember")),
    ).toBeInTheDocument();
  });
});
