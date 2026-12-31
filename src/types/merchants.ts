import type {
  MerchantEntryOptions,
  MerchantMergeOptions,
  MerchantNameCheck,
  MerchantPresetOptions,
} from "internal/merchant";
import type { ActionState } from "types/actions";

export type MerchantActionState = ActionState & {
  createdMerchant?: MerchantEntryOptions["merchants"][number];
};

export type MerchantStateAction = (
  previousState: MerchantActionState,
  formData: FormData,
) => Promise<MerchantActionState>;

export type MerchantIconActionState = MerchantActionState & {
  iconUrl?: string;
  /** 实际取到图标的官网写法（补全 https:// / www. 后），表单网址改成它。 */
  websiteUrl?: string;
};

export type MerchantIconStateAction = (
  previousState: MerchantIconActionState,
  formData: FormData,
) => Promise<MerchantIconActionState>;

export type MerchantAlias = {
  id: string;
  merchant_id: string;
  alias: string;
  is_preferred: boolean;
  sort_order: number;
  created_at: string;
};

export type MerchantTag = {
  icon: string;
  id: string;
  merchant_count: number;
  name: string;
  sort_order: number;
};

export type Merchant = {
  id: string;
  name: string;
  display_name: string;
  website_url: string | null;
  icon_url: string | null;
  note: string | null;
  sort_order: number;
  created_at: string;
  aliases: MerchantAlias[];
  tags: MerchantTag[];
};

export type MerchantTagActionState = ActionState;

export type MerchantTagStateAction = (
  previousState: MerchantTagActionState,
  formData: FormData,
) => Promise<MerchantTagActionState>;

export type MerchantTagReorderAction = (
  formData: FormData,
) => Promise<MerchantTagActionState>;

export type MerchantReorderAction = (
  formData: FormData,
) => Promise<MerchantActionState>;

export type MerchantPresetStateAction = MerchantStateAction;

export type MerchantPresetLoadState = MerchantActionState & {
  options?: MerchantPresetOptions;
};
export type MerchantPresetLoadAction = () => Promise<MerchantPresetLoadState>;

/** 读不到时返回 null，不打扰填写。 */
export type MerchantPresetMatchAction = (
  name: string,
) => Promise<MerchantNameCheck | null>;

export type MerchantMergeOptionsLoadState = MerchantActionState & {
  mergeOptions?: MerchantMergeOptions;
};
export type MerchantMergeOptionsLoadAction = (
  merchantId: string,
) => Promise<MerchantMergeOptionsLoadState>;
