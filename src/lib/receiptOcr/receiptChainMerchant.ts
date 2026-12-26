import {
  receiptChainStores,
  type ReceiptChainStore,
} from "config/receiptChainStores";

import { websiteIconBucket } from "utils/websiteIcons";

import { normalizeReceiptItemText } from "./receiptItemKeywordCategory";

type ChainMatchableMerchant = {
  id: string;
  name: string;
  icon_url?: string | null;
};

// 全文里找连锁店名时，太短的名字容易误中（广告、商品名里也会出现）。
const MIN_TEXT_NAME_LENGTH = 4;

const chains = receiptChainStores.map((chain) => ({
  chain,
  // 长度按原写法算（「ローソン」去掉长音后只剩 3 个字）。
  names: chain.names
    .filter((name) => name.normalize("NFKC").length >= MIN_TEXT_NAME_LENGTH)
    .map(normalizeReceiptItemText),
}));

/**
 * 小票全文里出现连锁店名（或印着这家连锁店的登録番号）时，找对应的商家：
 * 商家头像是这家官网（商家预设带官网域名），或商家名就是连锁店名。找不到返回 null。
 */
export function matchReceiptChainMerchant(
  text: string,
  registrationNumber: string | null,
  merchants: readonly ChainMatchableMerchant[],
): string | null {
  const chain = findChain(text, registrationNumber);
  if (!chain) return null;
  const chainNames = new Set(chain.names.map(normalizeReceiptItemText));
  return (
    merchants.find((merchant) => iconDomainMatches(merchant, chain.domain))
      ?.id ??
    merchants.find((merchant) =>
      chainNames.has(normalizeReceiptItemText(merchant.name)),
    )?.id ??
    null
  );
}

function findChain(
  text: string,
  registrationNumber: string | null,
): ReceiptChainStore | null {
  if (registrationNumber) {
    const byNumber = receiptChainStores.find((chain) =>
      chain.registrationNumbers?.includes(registrationNumber),
    );
    if (byNumber) return byNumber;
  }
  const normalized = normalizeReceiptItemText(text);
  let best: { chain: ReceiptChainStore; length: number } | null = null;
  for (const { chain, names } of chains)
    for (const name of names)
      if (normalized.includes(name) && (!best || name.length > best.length))
        best = { chain, length: name.length };
  return best?.chain ?? null;
}

/** 官网头像地址最后一段是官网主机名（website-icons/www.sej.co.jp），见 getWebsiteIconObjectKey。 */
function iconDomainMatches(merchant: ChainMatchableMerchant, domain: string) {
  const path = merchant.icon_url?.split(`/${websiteIconBucket}/`)[1];
  const host = path?.split(/[/?#_]/)[0];
  return !!host && (host === domain || host.endsWith(`.${domain}`));
}
