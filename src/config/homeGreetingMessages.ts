import type { HomeGreetingHolidayCountry } from "internal/user";

/** 一句问候语：大标题后面跟一个 emoji，下方是小标题。 */
export type HomeGreetingText = {
  emoji: string;
  subtitle: string;
  title: string;
};

/** 节日当天按早上（6–12 点）、白天（12–18 点）、晚上（18 点到次日 6 点）各一句小标题。 */
export type HolidayGreetingCopy = {
  emoji: string;
  /** 倒计时里用的节日名，例如「离春节还有 3 天」。 */
  name: string;
  subtitles: readonly [morning: string, daytime: string, night: string];
  title: string;
};

export const homeGreetingDefault: HomeGreetingText = {
  emoji: "✍️",
  subtitle: "每一笔小票都是生活的线索",
  title: "今天也来记一笔吧",
};

export const holidayGreetingCopy = {
  newYear: {
    emoji: "🎉",
    name: "元旦",
    subtitles: [
      "新的一年，从第一笔开始",
      "新年第一顿饭，吃了什么？",
      "今年也请多关照",
    ],
    title: "新年快乐",
  },
  chineseNewYearEve: {
    emoji: "🏮",
    name: "除夕",
    subtitles: [
      "年货都备齐了吗？",
      "忙了一年，今天歇一歇",
      "年夜饭吃了什么？记一笔吧",
    ],
    title: "除夕快乐",
  },
  springFestival: {
    emoji: "🧧",
    name: "春节",
    subtitles: [
      "新年第一天，万事顺意",
      "收到的红包，也记一笔吧",
      "拜年辛苦了，早点休息",
    ],
    title: "新春快乐",
  },
  lanternFestival: {
    emoji: "🏮",
    name: "元宵节",
    subtitles: [
      "今天记得吃汤圆",
      "汤圆吃甜的还是咸的？",
      "出门看灯了吗？团团圆圆",
    ],
    title: "元宵节快乐",
  },
  labourDay: {
    emoji: "💪",
    name: "劳动节",
    subtitles: [
      "难得放假，睡个懒觉吧",
      "出去玩的花销，也记下来吧",
      "辛苦啦，今天好好歇歇",
    ],
    title: "劳动节快乐",
  },
  dragonBoatFestival: {
    emoji: "🎋",
    name: "端午节",
    subtitles: [
      "今天记得吃粽子",
      "粽子吃甜的还是咸的？",
      "看龙舟了吗？早点休息",
    ],
    title: "端午安康",
  },
  qixi: {
    emoji: "💕",
    name: "七夕",
    subtitles: [
      "今天也是被喜欢的一天",
      "给在意的人留一点心意",
      "今晚的星星很亮",
    ],
    title: "七夕快乐",
  },
  midAutumnFestival: {
    emoji: "🥮",
    name: "中秋节",
    subtitles: ["月饼准备好了吗？", "月圆人团圆，好好吃顿饭", "抬头看看月亮吧"],
    title: "中秋快乐",
  },
  nationalDay: {
    emoji: "🎆",
    name: "国庆节",
    subtitles: [
      "假期开始啦，出发吧",
      "出门玩的花销，也记下来吧",
      "玩得开心，早点休息",
    ],
    title: "国庆快乐",
  },
  hinamatsuri: {
    emoji: "🎎",
    name: "女儿节",
    subtitles: [
      "今天也给自己一点小确幸",
      "散寿司吃了吗？",
      "愿你一直被温柔以待",
    ],
    title: "女儿节快乐",
  },
  goldenWeek: {
    emoji: "🎏",
    name: "黄金周",
    subtitles: [
      "假期愉快，今天去哪儿玩？",
      "出去玩也别忘了记账哦",
      "玩得开心，早点休息",
    ],
    title: "黄金周快乐",
  },
  tanabata: {
    emoji: "🎋",
    name: "七夕",
    subtitles: [
      "今天写一张许愿笺吧",
      "许个愿吧，说不定会实现",
      "抬头找找织女星吧",
    ],
    title: "七夕快乐",
  },
  obon: {
    emoji: "🏮",
    name: "盂兰盆节",
    subtitles: ["回家路上辛苦了", "和家人好好聚一聚", "今晚好好休息"],
    title: "盂兰盆节到了",
  },
  valentinesDay: {
    emoji: "💝",
    name: "情人节",
    subtitles: [
      "今天也要好好爱自己",
      "甜甜的花销，也值得记住",
      "和重要的人，度过美好的夜晚",
    ],
    title: "情人节快乐",
  },
  independenceDay: {
    emoji: "🎆",
    name: "独立日",
    subtitles: ["假期愉快，今天放松一下", "烧烤吃了吗？记一笔吧", "去看烟花吧"],
    title: "独立日快乐",
  },
  halloween: {
    emoji: "🎃",
    name: "万圣节",
    subtitles: ["不给糖就捣蛋！", "糖果准备好了吗？", "今晚扮成什么了？"],
    title: "万圣节快乐",
  },
  thanksgiving: {
    emoji: "🦃",
    name: "感恩节",
    subtitles: [
      "谢谢一直认真生活的你",
      "和家人好好吃顿饭",
      "今天也有值得感谢的事",
    ],
    title: "感恩节快乐",
  },
  christmas: {
    emoji: "🎄",
    name: "圣诞节",
    subtitles: [
      "圣诞老人来过了吗？",
      "给喜欢的人挑份礼物吧",
      "圣诞夜，好好享受吧",
    ],
    title: "圣诞快乐",
  },
  yearEnd: {
    emoji: "🔔",
    name: "年末",
    subtitles: ["今年最后一天，慢慢来", "回头看看这一年吧", "明年也请多关照"],
    title: "今年辛苦啦",
  },
} as const satisfies Record<string, HolidayGreetingCopy>;

export type HolidayKey = keyof typeof holidayGreetingCopy;

export const entryAnniversaryGreeting = {
  emoji: "🎂",
  subtitles: [
    "和暮记一起，又走过一年",
    "每一笔，都是这一年的足迹",
    "谢谢你一直认真记录",
  ],
  title: (years: number) => `记账满 ${years} 年啦`,
} as const;

/** 倒计时：提前天数 → 大标题与小标题。 */
export const holidayCountdownGreeting = {
  title: (name: string, daysBefore: number) => {
    if (daysBefore === 1) return `明天就是${name}啦`;
    if (daysBefore === 30) return `离${name}还有 1 个月`;
    if (daysBefore === 14) return `离${name}还有 2 周`;
    if (daysBefore === 7) return `离${name}还有 1 周`;
    return `离${name}还有 ${daysBefore} 天`;
  },
  subtitles: {
    1: "今晚早点休息",
    2: "就快到了",
    3: "准备得怎么样了？",
    7: "期待一下吧",
    14: "想去哪儿、买什么，先记下来",
    30: "可以慢慢计划起来了",
  },
} as const;

export type HolidayCountdownDays =
  keyof typeof holidayCountdownGreeting.subtitles;

export const longAbsenceGreetings: readonly HomeGreetingText[] = [
  { emoji: "👋", subtitle: "从今天这笔重新开始吧", title: "好久不见" },
  { emoji: "🌱", subtitle: "漏了几笔也没关系，想起来再补", title: "欢迎回来" },
];

export const monthStartGreeting: HomeGreetingText = {
  emoji: "🌱",
  subtitle: "慢慢来，一笔一笔记",
  title: "新的一个月",
};

export const monthEndGreeting: HomeGreetingText = {
  emoji: "🌙",
  subtitle: "来看看都花在哪儿了",
  title: "这个月辛苦了",
};

export const recordedTodayGreetings: readonly HomeGreetingText[] = [
  { emoji: "✨", subtitle: "又留下了一点生活的痕迹", title: "今天也记账了" },
  { emoji: "👍", subtitle: "柴米油盐，都值得被记住", title: "今天的你很棒" },
];

/** 按时间段的问候，每段 3 小时，从 0 点开始。 */
export const timeOfDayGreetings: readonly HomeGreetingText[] = [
  { emoji: "🦉", subtitle: "熬夜伤身，记完就睡吧", title: "夜猫子你好" },
  { emoji: "🌌", subtitle: "还是已经醒了？", title: "还没睡吗？" },
  { emoji: "☀️", subtitle: "新的一天，慢慢来", title: "早上好" },
  { emoji: "🌤️", subtitle: "今天也请多关照", title: "上午好" },
  { emoji: "🍙", subtitle: "午饭吃了什么？记一笔吧", title: "下午好" },
  { emoji: "☕", subtitle: "喝杯茶，歇一会儿", title: "傍晚好" },
  { emoji: "🌆", subtitle: "今天辛苦了，回头看看今天吧", title: "晚上好" },
  { emoji: "🌙", subtitle: "记完这笔早点睡", title: "该睡觉啦" },
];

export const homeGreetingSettingsMessages = {
  enabled: "启用",
  holidays: "节日",
  countries: {
    CN: "中国",
    JP: "日本",
    US: "美国",
  } satisfies Record<HomeGreetingHolidayCountry, string>,
  successTitle: "保存成功",
  errorTitle: "保存失败",
} as const;
