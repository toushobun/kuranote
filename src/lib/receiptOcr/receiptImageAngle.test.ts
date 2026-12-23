import { describe, expect, it } from "vitest";

import { estimateSkewDegrees, isSideways } from "./receiptImageAngle";

/** 白底上画几条按 degrees 逆时针倾斜的黑色横线（模拟歪着拍的文字行）。 */
function tiltedLines(degrees: number) {
  const width = 300;
  const height = 300;
  const gray = new Uint8ClampedArray(width * height).fill(240);
  const slope = Math.tan((degrees * Math.PI) / 180);
  for (let line = 0; line < 8; line += 1) {
    const baseY = 60 + line * 25;
    for (let x = 40; x < 260; x += 1) {
      const y = Math.round(baseY - (x - 150) * slope);
      for (let thickness = 0; thickness < 3; thickness += 1) {
        gray[(y + thickness) * width + x] = 20;
      }
    }
  }
  return { gray, width, height };
}

describe("estimateSkewDegrees", () => {
  it.each([0, 4, -6])(
    "文字行逆时针歪 %d° 时，要逆时针转回的角度与之相反",
    (degrees) => {
      const { gray, width, height } = tiltedLines(degrees);
      expect(estimateSkewDegrees(gray, width, height) + degrees).toBeCloseTo(
        0,
        0,
      );
    },
  );
});

describe("isSideways", () => {
  it("横长文字框多时不是横拿", () => {
    expect(
      isSideways([
        { width: 200, height: 30 },
        { width: 20, height: 40 },
      ]),
    ).toBe(false);
  });

  it("竖长文字框面积多时是横拿", () => {
    expect(
      isSideways([
        { width: 30, height: 200 },
        { width: 30, height: 180 },
        { width: 100, height: 30 },
      ]),
    ).toBe(true);
  });
});
