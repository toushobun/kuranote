export const homeGreeting = {
  /** 关闭问候语时固定显示的一句。 */
  default: {
    emoji: "✍️",
    subtitle: "每一笔小票都是生活的线索",
    title: "今天也来记一笔吧",
  },
  monthStartGreeting: {
    emoji: "🌱",
    subtitle: "慢慢来，一笔一笔记",
    title: "新的一个月",
  },
  monthEndGreeting: {
    emoji: "🌙",
    subtitle: "来看看都花在哪儿了",
    title: "这个月辛苦了",
  },
  settings: {
    countries: {
      CN: "中国",
      JP: "日本",
      US: "美国",
    },
    enabled: "启用",
    entry: "首页问候语",
    holidays: "节日",
  },
} as const;
