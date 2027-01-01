import { toTokyoMonth } from "utils/tokyoMonth";

/** 候选月份统一使用 Asia/Tokyo 的自然月，年月值在客户端、RPC 之间传 YYYY-MM。 */
export function currentTokyoCandidateMonth(): string {
  return toTokyoMonth(new Date());
}

export function changeCandidateMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function candidateInMonth(
  transactionAt: string,
  month: string | null,
): boolean {
  return month === null || toTokyoMonth(transactionAt) === month;
}
