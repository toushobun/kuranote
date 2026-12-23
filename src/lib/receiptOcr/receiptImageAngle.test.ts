import { describe, expect, it } from "vitest";

import {
  estimateSkewDegrees,
  isSideways,
  textRegion,
} from "./receiptImageAngle";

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

function box(width: number, height: number, x = 0, y = 0) {
  return { x, y, width, height };
}

describe("isSideways", () => {
  it("横长文字框多时不是横拿", () => {
    expect(isSideways([box(200, 30), box(20, 40)])).toBe(false);
  });

  it("竖长文字框面积多时是横拿", () => {
    expect(isSideways([box(30, 200), box(30, 180), box(100, 30)])).toBe(true);
  });
});

describe("textRegion", () => {
  it("只框住文字集中的区域，去掉隔得很远的零散文字框并留余白", () => {
    const lines = Array.from({ length: 30 }, (_, index) =>
      box(100, 10, 400, 300 + index * 20),
    );
    const region = textRegion([...lines, box(80, 20, 10, 10)], 1200, 2000);
    expect(region).not.toBeNull();
    expect(region!.x).toBeGreaterThan(380);
    expect(region!.y).toBeGreaterThan(250);
    expect(region!.x + region!.width).toBeLessThan(530);
    expect(region!.y + region!.height).toBeLessThan(950);
  });

  it("文字框太少时用整张照片", () => {
    expect(textRegion([box(100, 10, 0, 0)], 1200, 2000)).toBeNull();
  });
});
