import { describe, expect, it } from "vitest";
import {
  guessReceiptItemCategory,
  normalizeReceiptItemText,
} from "./receiptItemKeywordCategory";

function category(
  id: string,
  name: string,
  iconName: string | null,
  parentId: string | null = "food",
) {
  return { id, name, iconName, parentId, type: "expense" as const };
}

// 新账本的默认支出分类（initialize_ledger_default_categories），id 用分类名
const defaults = (
  [
    ["🍽️ 饮食", "dining", null],
    ["🏠 住房", "home", null],
    ["🚃 出行", "train", null],
    ["👗 穿衣", "dress", null],
    ["🎮 玩耍", "game", null],
    ["💊 医疗", "medicine", null],
    ["📚 教育", "books", null],
    ["📱 通讯", "electronics", null],
    ["🤝 人情", "social-gift", null],
    ["💴 金融", "cash", null],
    ["🥬 做饭食材/调料", "groceries", "🍽️ 饮食"],
    ["🍱 便当", "bento", "🍽️ 饮食"],
    ["🍜 外食", "noodles", "🍽️ 饮食"],
    ["🍎 水果", "fruit", "🍽️ 饮食"],
    ["🍿 零食", "snack", "🍽️ 饮食"],
    ["🧃 饮料", "juice", "🍽️ 饮食"],
    ["🛵 外卖", "delivery", "🍽️ 饮食"],
    ["🏠 房租", "home", "🏠 住房"],
    ["🏢 物业费", "apartment", "🏠 住房"],
    ["💧 水", "water", "🏠 住房"],
    ["⚡ 电", "electricity", "🏠 住房"],
    ["🔥 煤气", "gas-fire", "🏠 住房"],
    ["🧴 日常用品", "toiletries", "🏠 住房"],
    ["🛋️ 家具", "furniture", "🏠 住房"],
    ["📺 家电", "appliance", "🏠 住房"],
    ["🔧 人工费", "home-repair", "🏠 住房"],
    ["🏫 宿舍费", "dormitory", "🏠 住房"],
    ["🚃 JR地铁公交", "train", "🚃 出行"],
    ["🚄 高铁大巴新干线", "bullet-train", "🚃 出行"],
    ["✈️ 飞机票", "airplane", "🚃 出行"],
    ["🚢 船票", "ship", "🚃 出行"],
    ["🚕 打车", "taxi", "🚃 出行"],
    ["🚗 租车", "car", "🚃 出行"],
    ["⛽ 油费", "gas", "🚃 出行"],
    ["🛣️ 过路费", "road", "🚃 出行"],
    ["🅿️ 停车费", "parking", "🚃 出行"],
    ["🔩 保养", "car-maintenance", "🚃 出行"],
    ["🚲 共享单车", "bicycle", "🚃 出行"],
    ["🛠️ 自行车用品", "repair-tools", "🚃 出行"],
    ["👕 上衣", "shirt", "👗 穿衣"],
    ["👖 下裤", "pants", "👗 穿衣"],
    ["👟 鞋子", "shoes", "👗 穿衣"],
    ["🩲 内衣裤", "underwear", "👗 穿衣"],
    ["💍 饰品", "jewelry", "👗 穿衣"],
    ["💇 美容美发", "hair-salon", "👗 穿衣"],
    ["💄 化妆品", "cosmetics", "👗 穿衣"],
    ["🧴 护肤品", "toiletries", "👗 穿衣"],
    ["🎮 游戏", "game", "🎮 玩耍"],
    ["🎁 纪念品", "gift", "🎮 玩耍"],
    ["🎣 钓鱼", "fishing", "🎮 玩耍"],
    ["🎫 门票", "ticket", "🎮 玩耍"],
    ["🎤 KTV", "karaoke", "🎮 玩耍"],
    ["🗺️ 旅行服务费", "travel", "🎮 玩耍"],
    ["🏨 酒店费", "hotel", "🎮 玩耍"],
    ["💒 结婚", "wedding", "🎮 玩耍"],
    ["💱 换汇手续费", "exchange", "🎮 玩耍"],
    ["💊 药费", "medicine", "💊 医疗"],
    ["🏥 检查费", "hospital", "💊 医疗"],
    ["💉 治疗费", "treatment", "💊 医疗"],
    ["🌿 保健品", "wellness", "💊 医疗"],
    ["💻 网课", "online-course", "📚 教育"],
    ["📖 资料费", "reading", "📚 教育"],
    ["🖨️ 打印费", "printing", "📚 教育"],
    ["🎓 学费报名费", "education", "📚 教育"],
    ["📲 APP订阅费", "subscription", "📱 通讯"],
    ["☎️ 话费", "phone", "📱 通讯"],
    ["🌐 网费", "internet", "📱 通讯"],
    ["📦 快递费", "parcel", "📱 通讯"],
    ["📱 电子数码", "electronics", "📱 通讯"],
    ["🎁 份子钱", "gift", "🤝 人情"],
    ["🎀 特产", "souvenir", "🤝 人情"],
    ["🪙 小费", "coin", "🤝 人情"],
    ["💴 厚生年金", "cash", "💴 金融"],
    ["💴 国民年金", "cash", "💴 金融"],
    ["🏥 健康保险", "hospital", "💴 金融"],
    ["📋 雇佣保险", "insurance", "💴 金融"],
    ["🏛️ 个人所得税", "tax", "💴 金融"],
    ["👶 子育支援金", "baby", "💴 金融"],
    ["🚲 自行车保险", "bicycle", "💴 金融"],
    ["⚠️ 罚款", "fine", "💴 金融"],
    ["🗾 故乡纳税", "furusato-tax", "💴 金融"],
    ["🏦 办事手续费", "bank", "💴 金融"],
  ] as const
).map(([name, iconName, parent]) => category(name, name, iconName, parent));

function guess(name: string) {
  return guessReceiptItemCategory(name, defaults);
}

function expectGuesses(cases: Record<string, string | null>) {
  const actual = Object.fromEntries(
    Object.keys(cases).map((name) => [name, guess(name)]),
  );
  expect(actual).toEqual(cases);
}

describe("normalizeReceiptItemText", () => {
  it("统一全半角、片假名、浊点、小假名，去掉长音和空白", () => {
    expect(normalizeReceiptItemText("ｶﾙﾋﾟｽ ウォーター")).toBe(
      normalizeReceiptItemText("かるびすうおた"),
    );
  });
});

describe("guessReceiptItemCategory", () => {
  it("7-Eleven 2026-12-28 小票：PET 瓶饮料不算宠物，「一番搾り」认成「ー番搾り」也是饮料", () => {
    expectGuesses({
      "コカ・コーラペットボトル1.5L": "🧃 饮料",
      "コカ・コーラヘットボト1.5L": "🧃 饮料",
      キリンー番搾り缶350m: "🧃 饮料",
      "ダイセン シロバラキャンディー ミルク": "🍿 零食",
    });
  });

  it("7-Eleven 2026-12-30 小票：「丼」认成「井」也是便当，按尺寸卖的袋子是日常用品", () => {
    expectGuesses({
      ロ一スかつ井: "🍱 便当",
      炙り鶏の親子井: "🍱 便当",
      "バ30ジ袋 弁当1枚": "🧴 日常用品",
      "ﾊﾞｲｵ30ﾚｼﾞ袋 弁当1枚": "🧴 日常用品",
      "レジ袋 大1枚": "🧴 日常用品",
      紙袋: "🧴 日常用品",
      福井県産コシヒカリ: "🥬 做饭食材/调料",
    });
  });

  it("LIFE 2026-12-29 小票：厂家名不影响分类，牛奶面包卷是面包", () => {
    expectGuesses({
      パルテノプレーン２８０: "🥬 做饭食材/调料",
      "パスコ　牛乳ロール　４コ": "🥬 做饭食材/调料",
      ロッテカスタードケーキ６: "🍿 零食",
      森永チョイス: "🍿 零食",
      明治ブルガリアフローズン: "🍿 零食",
      オハヨージャージーカフェ: "🧃 饮料",
      トマト: "🥬 做饭食材/调料",
      // OCR 认丢一个字
      ロテカスタードケー6: "🍿 零食",
    });
  });

  it("有面包/主食分类时面包记到那里", () => {
    const withBread = [...defaults, category("主食", "🍚 主食", "rice")];
    expect(
      guessReceiptItemCategory("パスコ　牛乳ロール　４コ", withBread),
    ).toBe("主食");
  });

  it("超市（KOHYO 实拍小票）", () => {
    expectGuesses({
      PARMチョコレートバ: "🍿 零食",
      ガリガリ君ソーダ: "🍿 零食",
      "ローストチキン(バル": "🍱 便当",
      ミートオードプルM: "🍱 便当",
      "カルビス カルビスウォ": "🧃 饮料",
      "有料レジ袋(大)": "🧴 日常用品",
      かに甲羅グラタン: "🍱 便当",
      きはだ切り落とし: "🥬 做饭食材/调料",
      牡蛎グラタン3個入: "🍱 便当",
      "春菊(きくな)": "🥬 做饭食材/调料",
      生菌スムージーきなこ: "🧃 饮料",
      "ポイルロ (加熱": null,
    });
  });

  it("超市食材与调料", () => {
    expectGuesses({
      国産豚バラ切落し: "🥬 做饭食材/调料",
      "若鶏もも肉 唐揚用": "🥬 做饭食材/调料",
      明治おいしい牛乳: "🥬 做饭食材/调料",
      キッコーマン醤油: "🥬 做饭食材/调料",
      日清カップヌードル: "🥬 做饭食材/调料",
      冷凍食品ほうれん草: "🥬 做饭食材/调料",
      チキンラーメン: "🥬 做饭食材/调料",
      パン粉: "🥬 做饭食材/调料",
    });
  });

  it("便利店", () => {
    expectGuesses({
      "手巻おにぎり 鮭": "🍱 便当",
      "からあげクン レッド": "🍱 便当",
      幕の内弁当: "🍱 便当",
      ランチパック: "🥬 做饭食材/调料",
      メロンパン: "🥬 做饭食材/调料",
      ホットコーヒーR: "🧃 饮料",
      "伊右衛門 600ml": "🧃 饮料",
      アサヒスーパードライ: "🧃 饮料",
      レモンティー: "🧃 饮料",
      アイスコーヒー: "🧃 饮料",
      オレンジジュース: "🧃 饮料",
      ポッキー: "🍿 零食",
      チーズケーキ: "🍿 零食",
      ミルクチョコ: "🍿 零食",
    });
  });

  it("药妆店", () => {
    expectGuesses({
      "【第2類医薬品】パブロンゴールド": "💊 药费",
      ロキソニンS: "💊 药费",
      薬用ハンドソープ: "🧴 日常用品",
      "肌ラボ 化粧水": "🧴 护肤品",
      ビオレ日焼け止め: "🧴 护肤品",
      マスカラ: "💄 化妆品",
      "DHC ビタミンC": "🌿 保健品",
      "パンパース テープ M": "🧴 日常用品",
      トイレットペーパー12R: "🧴 日常用品",
    });
  });

  it("百元店、家居", () => {
    expectGuesses({
      保存容器: "🧴 日常用品",
      フライパン26cm: "🧴 日常用品",
      収納ボックス: "🛋️ 家具",
      LED電球: "🧴 日常用品",
      ボールペン: "📖 资料费",
      クリアファイル: "📖 资料费",
    });
  });

  it("服装店", () => {
    expectGuesses({
      ヒートテッククルーネックT: "🩲 内衣裤",
      スウェットパンツ: "👖 下裤",
      ウルトラライトダウンジャケット: "👕 上衣",
      スニーカー: "👟 鞋子",
      靴下3足組: "🩲 内衣裤",
      ネックレス: "💍 饰品",
    });
  });

  it("餐厅", () => {
    expectGuesses({
      醤油ラーメン: "🍜 外食",
      替玉: "🍜 外食",
      焼肉定食: "🍜 外食",
      生ビール中: "🧃 饮料",
      お子様ランチ: "🍜 外食",
    });
  });

  it("家电数码、交通、其他", () => {
    expectGuesses({
      ドライヤー: "📺 家电",
      USB充電器: "📱 电子数码",
      ワイヤレスイヤホン: "📱 电子数码",
      レギュラーガソリン: "⛽ 油费",
      駐車料金: "🅿️ 停车费",
      新幹線特急券: "🚄 高铁大巴新干线",
      宅急便: "📦 快递费",
      お土産: "🎀 特产",
      映画鑑賞券: "🎫 门票",
      カラオケルーム料: "🎤 KTV",
      宿泊料: "🏨 酒店费",
    });
  });

  it("中文小票", () => {
    expectGuesses({
      青菜: "🥬 做饭食材/调料",
      可乐: "🧃 饮料",
      薯片: "🍿 零食",
      纸巾: "🧴 日常用品",
    });
  });

  it("同一图标有多个分类时取名称也对得上的", () => {
    expect(guess("ティッシュ")).toBe("🧴 日常用品");
    expect(guess("化粧水")).toBe("🧴 护肤品");
  });

  it("母婴用品不会落到同图标的「子育支援金」，有名称对得上的 👶 分类时才用", () => {
    expect(guess("おむつ")).toBe("🧴 日常用品");
    const withBaby = [...defaults, category("baby", "宝宝用品", "baby")];
    expect(guessReceiptItemCategory("おむつ", withBaby)).toBe("baby");
  });

  it("宝宝分类拆成奶粉/尿不湿/玩具/宝宝用品时各归各的，不落到子育支援金", () => {
    const ledger = [
      ...defaults,
      category("formula", "奶粉", "baby", "宝宝"),
      category("diaper", "尿不湿", "baby", "宝宝"),
      category("goods", "宝宝用品", "pacifier", "宝宝"),
      category("toy", "玩具", "toy-blocks", "宝宝"),
    ];
    const pick = (name: string) => guessReceiptItemCategory(name, ledger);
    expect(pick("明治ほほえみ らくらくキューブ")).toBe("formula");
    expect(pick("メリーズパンツ Lサイズ")).toBe("diaper");
    expect(pick("ピジョン 母乳実感 哺乳びん")).toBe("goods");
    expect(pick("トミカ")).toBe("toy");
  });

  it("有「宠物用品」分类时猫砂记那里，猫粮记宠物图标的分类", () => {
    const ledger = [
      ...defaults,
      category("food", "粮", "pet", "宠物"),
      category("supplies", "宠物用品", "hair-salon", "宠物"),
    ];
    expect(guessReceiptItemCategory("固まる猫砂", ledger)).toBe("supplies");
    expect(guessReceiptItemCategory("キャットフード", ledger)).toBe("food");
  });

  it("图标改过时按分类名找", () => {
    const renamed = [category("drink", "饮料", "default")];
    expect(guessReceiptItemCategory("緑茶", renamed)).toBe("drink");
  });

  it("小分类优先于同档的大分类", () => {
    const categories = [
      category("parent", "零食", null, null),
      category("child", "零食", null),
    ];
    expect(guessReceiptItemCategory("ポテトチップス", categories)).toBe(
      "child",
    );
  });

  it("命中的规则在账本里没有分类时，换下一条命中的规则", () => {
    const categories = [category("bento", "🍱 便当", "bento")];
    expect(guessReceiptItemCategory("フルーツサンド", categories)).toBe(
      "bento",
    );
  });

  it("不猜收入分类和系统分类", () => {
    const categories = [
      { ...category("income", "饮料", "juice"), type: "income" as const },
      {
        ...category("tax", "饮料", "juice"),
        systemKey: "consumption_tax" as const,
      },
    ];
    expect(guessReceiptItemCategory("緑茶", categories)).toBeNull();
  });

  it("没有关键词时返回 null", () => {
    expect(guess("商品A")).toBeNull();
  });
});
