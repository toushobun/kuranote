import { describe, expect, it } from "vitest";

import { isLikelyMerchantName } from "./isLikelyMerchantName";

const categories = new Set(["饮食", "饮料", "外食", "打车", "纪念品"]);

describe("isLikelyMerchantName", () => {
  it.each([
    "海鲜市场",
    "拉面天道",
    "abc-mart",
    "松本清药局",
    "小草副食店",
    "鸟贵族",
    "オーエスドラッグ",
    "王记",
    "添惠超市",
  ])("「%s」可能是商家", (name) => {
    expect(isLikelyMerchantName(name, categories)).toBe(true);
  });

  it.each([
    ["235*2", "含数字"],
    ["打车100泰铢", "含数字"],
    ["嘉创e人国际2-308", "含数字"],
    ["李佳璐", "人名"],
    ["杨淼", "人名"],
    ["爹", "单字"],
    ["老婆", "称谓"],
    ["万里哥", "称谓"],
    ["七大姑八大姨", "称谓"],
    ["早餐啥的", "含糊说法"],
    ["洗手液和牙膏什么的", "含糊说法"],
    ["山竹", "泛称"],
    ["打车", "泛称"],
    ["退税", "泛称"],
    ["葡萄饮料", "以分类名结尾"],
    ["冲绳旅游买点纪念品", "以分类名结尾"],
  ])("「%s」不是商家（%s）", (name) => {
    expect(isLikelyMerchantName(name, categories)).toBe(false);
  });
});
