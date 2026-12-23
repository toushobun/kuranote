import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ledgerFeatureSettingMessages } from "config/ledgerMessages";

import { LedgerMultiAccountPaymentSetting } from "./LedgerMultiAccountPaymentSetting";

const messages = ledgerFeatureSettingMessages.multiAccountPayment;

describe("LedgerMultiAccountPaymentSetting", () => {
  it("开启状态允许关闭开关", () => {
    const onChange = vi.fn();
    render(<LedgerMultiAccountPaymentSetting enabled onChange={onChange} />);

    const toggle = screen.getByRole("switch", { name: messages.switchLabel });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("关闭状态点开关可开启", () => {
    const onChange = vi.fn();
    render(
      <LedgerMultiAccountPaymentSetting enabled={false} onChange={onChange} />,
    );

    fireEvent.click(screen.getByRole("switch", { name: messages.switchLabel }));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
