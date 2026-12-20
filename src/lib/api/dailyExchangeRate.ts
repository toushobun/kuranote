import { fetchClientJson } from "lib/api/clientQuery";

export type DailyTransferRate = {
  rate: number | null;
  rateDate: string | null;
};

export type LoadDailyTransferRate = (
  query: { from: string; to: string; date: string },
  signal: AbortSignal,
) => Promise<DailyTransferRate | null>;

/** 取某天的参考汇率（转账页预填到账金额、随手记导入跨币种转账共用）。 */
export const fetchDailyTransferRate: LoadDailyTransferRate = (
  query,
  signal,
) => {
  const params = new URLSearchParams(query);
  return fetchClientJson<DailyTransferRate>(
    "/api/exchange-rates/daily?" + params.toString(),
    signal,
  );
};
