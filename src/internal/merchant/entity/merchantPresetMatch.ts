/** 新增商家时名称对上的预设商家（#1505）：提醒卡片展示与「填进表单」用的资料。 */
export type MerchantPresetMatch = {
  aliases: string[];
  iconUrl: string | null;
  key: string;
  name: string;
  tagNames: string[];
  websiteUrl: string | null;
};

/**
 * 新增商家时边输入边检查名称（#1505）：exists=账本里已有同名商家（正式名或别名），
 * 否则 preset=对上的还没添加的预设商家，都没有就是可以新增。
 */
export type MerchantNameCheck = {
  exists: boolean;
  preset: MerchantPresetMatch | null;
};
