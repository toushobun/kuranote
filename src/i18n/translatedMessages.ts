import type { MessageKeys, NestedKeyOf, NestedValueOf } from "use-intl/core";

import type { AppMessages } from "./messages/zh-CN";
import { translate } from "./translate";

type AppMessageKey = MessageKeys<AppMessages, NestedKeyOf<AppMessages>>;

/** 不带占位符的文案 key：不传参数就能取文案。 */
export type PlainMessageKey = {
  [TKey in AppMessageKey]: NestedValueOf<
    AppMessages,
    TKey
  > extends `${string}{${string}`
    ? never
    : TKey;
}[AppMessageKey];

const translatePlain = translate as (key: PlainMessageKey) => string;

/**
 * 按 key 表生成文案表（#1148）：读属性时才取文案，模块加载时不取，
 * 切换语言后读到的就是当前语言。用法同普通对象：`categoryErrorMessages[code]`。
 * 混有其他值的对象，文案属性改写成 getter（`get label() { return translate(...); }`）。
 */
export function translatedMessages<
  const TKeys extends Readonly<Record<PropertyKey, PlainMessageKey>>,
>(keys: TKeys): { readonly [TName in keyof TKeys]: string } {
  const messages = {} as { [TName in keyof TKeys]: string };

  for (const name of Reflect.ownKeys(keys) as (keyof TKeys)[]) {
    Object.defineProperty(messages, name, {
      enumerable: true,
      get: () => translatePlain(keys[name]),
    });
  }

  return messages;
}

/** 合并文案表并保留「读属性时才取文案」（对象展开 `...` 会在合并时就取好文案）。 */
export function mergeTranslatedMessages<
  TBase extends object,
  TExtra extends object,
>(base: TBase, extra: TExtra): TBase & TExtra {
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(base),
      ...Object.getOwnPropertyDescriptors(extra),
    },
  ) as TBase & TExtra;
}
