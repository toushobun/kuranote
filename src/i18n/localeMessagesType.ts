import type { AppMessages } from "./messages/zh-CN";

type WidenMessages<T> = T extends string
  ? string
  : T extends readonly (infer TItem)[]
    ? readonly WidenMessages<TItem>[]
    : { readonly [TKey in keyof T]: WidenMessages<T[TKey]> };

/** 各语言字典的类型：key 和结构与简体中文字典一致，文字不限。 */
export type LocaleMessages = WidenMessages<AppMessages>;
