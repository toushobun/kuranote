import { describe, expect, it } from "vitest";
import { candidateItems } from "../TransactionLinkCandidatePanel/transactionLinkCandidateFixtures";
import { sumLinkAmounts, toggleLinkSelection } from "./linkMultiSelect";

describe("toggleLinkSelection", () => {
  it("未勾选的追加到末尾，已勾选的取消并保持其余顺序", () => {
    const [a, b, c] = candidateItems;
    expect(toggleLinkSelection([a, b], c)).toEqual([a, b, c]);
    expect(toggleLinkSelection([a, b, c], a)).toEqual([b, c]);
  });
});

describe("sumLinkAmounts", () => {
  it("合计各笔金额，含小数", () => {
    expect(sumLinkAmounts(["1340", "3200.5", "0"])).toBe("4540.5");
  });
  it("任何一笔未定时返回 null", () => {
    expect(sumLinkAmounts(["1340", null])).toBeNull();
  });
});
