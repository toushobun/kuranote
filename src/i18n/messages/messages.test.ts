import { parse, TYPE } from "@formatjs/icu-messageformat-parser";
import type { MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import { describe, expect, it } from "vitest";

import { enMessages } from "./en";
import { jaMessages } from "./ja";
import { zhCNMessages } from "./zh-CN";

/** 随机轮换的问候语等「一组文案」用数组存放，数组下标当作 key。 */
type MessageTree =
  | readonly MessageValue[]
  | { readonly [key: string]: MessageValue };
type MessageValue = string | MessageTree;

function flattenMessages(tree: MessageTree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string"
      ? [[path, value] as [string, string]]
      : flattenMessages(value, path);
  });
}

function collectArguments(elements: MessageFormatElement[]): string[] {
  return elements.flatMap((element) => {
    switch (element.type) {
      case TYPE.argument:
      case TYPE.number:
      case TYPE.date:
      case TYPE.time:
        return [element.value];
      case TYPE.select:
      case TYPE.plural:
        return [
          element.value,
          ...Object.values(element.options).flatMap((option) =>
            collectArguments(option.value),
          ),
        ];
      case TYPE.tag:
        return [element.value, ...collectArguments(element.children)];
      default:
        return [];
    }
  });
}

describe("zh-CN messages", () => {
  const entries = flattenMessages(zhCNMessages);

  it("每条文案都是合法的 ICU 格式", () => {
    for (const [key, message] of entries) {
      expect(() => parse(message), key).not.toThrow();
    }
  });

  it("key 只用英文字母、数字和下划线（「.」用来分隔层级）", () => {
    for (const [key] of entries) {
      for (const segment of key.split(".")) {
        expect(segment, key).toMatch(/^[A-Za-z0-9_]+$/);
      }
    }
  });

  it("占位符名只用英文字母和数字", () => {
    for (const [key, message] of entries) {
      for (const name of collectArguments(parse(message))) {
        expect(name, key).toMatch(/^[A-Za-z][A-Za-z0-9]*$/);
      }
    }
  });
});

describe.each([
  ["ja", jaMessages],
  ["en", enMessages],
])("%s messages", (_locale, messages) => {
  const baseArguments = new Map(
    flattenMessages(zhCNMessages).map(([key, message]) => [
      key,
      new Set(collectArguments(parse(message))),
    ]),
  );
  // 随机轮换的问候语等数组，各语言句数可以不同，只比较字符串文案。
  const entries = flattenMessages(messages).filter(([key]) =>
    baseArguments.has(key),
  );

  it("每条文案都是合法的 ICU 格式", () => {
    for (const [key, message] of flattenMessages(messages)) {
      expect(() => parse(message), key).not.toThrow();
    }
  });

  it("key 和简体中文一致（没有多余的 key）", () => {
    const keysOf = (tree: MessageTree) =>
      new Set(
        flattenMessages(tree).map(([key]) => key.replace(/\.\d+(?=\.|$)/g, "")),
      );
    expect(keysOf(messages)).toEqual(keysOf(zhCNMessages));
  });

  it("占位符和简体中文一致", () => {
    for (const [key, message] of entries) {
      expect(new Set(collectArguments(parse(message))), key).toEqual(
        baseArguments.get(key),
      );
    }
  });
});

describe("en messages", () => {
  it("不含汉字", () => {
    for (const [key, message] of flattenMessages(enMessages)) {
      expect(message, key).not.toMatch(/\p{Script=Han}/u);
    }
  });
});
