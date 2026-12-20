// 随手记备注开头一段是否可能是商家（#876 验收反馈）：排除数字、人名、称谓、
// 常见商品 / 餐食 / 出行等泛称与分类名，宁可少列，也不要把明显不是商家的词列进来。

/** 常见姓氏（单字），用于识别 2～3 个汉字的人名。 */
const commonSurnames = new Set(
  "王李张刘陈杨黄赵吴周徐孙马朱胡郭何林罗高郑梁谢宋唐许韩冯邓鄧曹彭曾肖田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付傅方白邹孟熊秦邱江尹薛闫阎段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤聂關关常牛乔齐柳纪舒岳邢葛".split(
    "",
  ),
);

/** 这些字结尾的多半是店名（如「王记」「周家」），不按人名、泛称处理。 */
const merchantSuffixes = new Set(
  "店馆屋记家堂坊局行社楼铺院厅场园所城站阁轩居庄号市".split(""),
);

/** 亲属称谓开头，或以称谓字结尾的短称呼（如「万里哥」）。 */
const kinshipPrefixPattern =
  /^(爸|妈|爹|娘|爷|奶|老婆|老公|媳妇|儿子|女儿|七大姑八大姨)/u;
const kinshipSuffixPattern = /(哥|姐|弟|妹|叔|姨|舅|姑|婶|嫂|爷|奶)$/u;

const vaguePattern = /(啥的|什么的|之类|等等)$/u;

/** 常见的商品、餐食、出行等泛称：写在备注里多是在说买了什么、做了什么。 */
const genericWords = [
  "早餐",
  "早饭",
  "午餐",
  "午饭",
  "晚餐",
  "晚饭",
  "夜宵",
  "宵夜",
  "外卖",
  "零食",
  "饮料",
  "水果",
  "蔬菜",
  "买菜",
  "打车",
  "出租车",
  "车费",
  "停车",
  "加油",
  "地铁",
  "公交",
  "电车",
  "新干线",
  "机票",
  "车票",
  "门票",
  "房租",
  "水费",
  "电费",
  "燃气",
  "话费",
  "红包",
  "转账",
  "还款",
  "退款",
  "退税",
  "退货",
  "工资",
  "奖金",
  "电商",
  "网购",
  "山竹",
  "葡萄",
  "苹果",
  "香蕉",
  "西瓜",
  "橘子",
  "橙子",
  "草莓",
  "芒果",
  "榴莲",
  "荔枝",
  "樱桃",
  "桃子",
  "菠萝",
  "哈密瓜",
  "蓝莓",
  "猕猴桃",
  "柚子",
];

const hanOnlyPattern = /^\p{Script=Han}+$/u;
const digitPattern = /[0-9０-９]/u;

function isPersonName(text: string) {
  if (!hanOnlyPattern.test(text)) return false;
  const chars = [...text];
  return (
    chars.length >= 2 &&
    chars.length <= 3 &&
    commonSurnames.has(chars[0]!) &&
    !merchantSuffixes.has(chars[chars.length - 1]!)
  );
}

/**
 * 判断备注开头一段能否列为「可能是商家」。`categoryNames` 为文件里的分类名：
 * 以分类名或泛称开头、结尾的（如「葡萄饮料」）多是在说买了什么；
 * 以「店」「屋」「市」等结尾的按店名处理。
 */
export function isLikelyMerchantName(
  text: string,
  categoryNames: ReadonlySet<string>,
) {
  const name = text.trim();
  if ([...name].length < 2) return false;
  if (digitPattern.test(name)) return false;
  if (vaguePattern.test(name)) return false;
  if (kinshipPrefixPattern.test(name)) return false;
  if (
    hanOnlyPattern.test(name) &&
    [...name].length <= 4 &&
    kinshipSuffixPattern.test(name)
  )
    return false;
  if (isPersonName(name)) return false;
  if (merchantSuffixes.has([...name].at(-1)!)) return true;
  const lower = name.toLowerCase();
  const startsOrEndsWith = (word: string) =>
    lower.startsWith(word) || lower.endsWith(word);
  if (genericWords.some(startsOrEndsWith)) return false;
  return ![...categoryNames].some(
    (category) =>
      [...category].length >= 2 && startsOrEndsWith(category.toLowerCase()),
  );
}
