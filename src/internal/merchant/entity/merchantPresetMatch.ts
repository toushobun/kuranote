/** 新增商家时名称对上的预设商家（#1505）：提醒卡片展示与「填进表单」用的资料。 */
export type MerchantPresetMatch = {
  aliases: string[];
  iconUrl: string | null;
  key: string;
  name: string;
  tagNames: string[];
  websiteUrl: string | null;
};
