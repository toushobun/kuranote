/// <reference types="vite/client" />

import { beforeAll, describe, expect, it, vi } from "vitest";

/**
 * 文案要在用到时才取（#1148）：模块加载时就取好的文案，切换语言后不会跟着变。
 * 模块加载期间 translate 的结果都带上标记，加载完后再读一遍各模块导出的对象和数组（组件本身不执行），
 * 读到带标记的文字就是加载时取好的。
 */
const loadMarker = "⟪load⟫";
const phase = vi.hoisted(() => ({ loading: true }));

vi.mock("./translate", async (importOriginal) => {
  const actualModule = await importOriginal<typeof import("./translate")>();
  const actual = actualModule.translate;
  const mark = (value: unknown): unknown => {
    if (!phase.loading) return value;
    if (typeof value === "string") return `${loadMarker}${value}`;
    if (Array.isArray(value)) return value.map(mark);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([name, item]) => [name, mark(item)]),
      );
    }
    return value;
  };
  const call =
    (translateFunction: (...args: never[]) => unknown) =>
    (...args: never[]) =>
      mark(translateFunction(...args));

  return {
    ...actualModule,
    translate: Object.assign(call(actual), {
      has: actual.has,
      markup: call(actual.markup),
      raw: call(actual.raw),
      rich: call(actual.rich),
    }),
  };
});

const modules = import.meta.glob<Record<string, unknown>>([
  "/src/**/*.{ts,tsx}",
  "/app/**/*.{ts,tsx}",
  "!/**/*.test.{ts,tsx}",
  "!/**/*.stories.{ts,tsx}",
  "!/src/**/*.d.ts",
  "!/src/i18n/**",
  "!/src/test/**",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function findEagerMessages(
  value: unknown,
  path: string,
  seen: Set<unknown>,
  found: string[],
): void {
  if (typeof value === "string") {
    if (value.includes(loadMarker)) found.push(path);
    return;
  }
  if (!Array.isArray(value) && !isPlainObject(value)) return;
  if (seen.has(value)) return;
  seen.add(value);

  for (const [name, item] of Object.entries(value)) {
    findEagerMessages(item, `${path}.${name}`, seen, found);
  }
}

describe("模块加载时不取文案", () => {
  const eagerMessages: string[] = [];

  beforeAll(async () => {
    // 逐个加载：并行加载时多个模块会同时触发 translate 的 mock，
    // 后到的会拿到还没初始化完的 translate。
    const loaded: [string, Record<string, unknown>][] = [];
    for (const [file, load] of Object.entries(modules)) {
      loaded.push([file, await load()]);
    }
    phase.loading = false;

    const seen = new Set<unknown>();
    for (const [file, exports] of loaded) {
      for (const [name, value] of Object.entries(exports)) {
        findEagerMessages(value, `${file} ${name}`, seen, eagerMessages);
      }
    }
  }, 120_000);

  it("导出的对象和数组里没有加载时取好的文案", () => {
    expect(eagerMessages).toEqual([]);
  });
});
