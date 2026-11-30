import { fetchClientJson } from "lib/api/clientQuery";

type DailyRateResponse = {
  rate: number | null;
  rateDate: string | null;
};

/** 与记账关联选择器使用同一历史汇率接口。 */
export async function fetchDailyLinkExchangeRate(
  from: string,
  to: string,
  date: string,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ from, to, date });
  const data = await fetchClientJson<DailyRateResponse>(
    "/api/exchange-rates/daily?" + query.toString(),
    signal,
  );
  return data?.rate && data.rate > 0 && data.rateDate
    ? { rate: data.rate, rateDate: data.rateDate }
    : null;
}
