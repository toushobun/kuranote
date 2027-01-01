// 统计页数据类型的权威定义在 internal/statistics（模块公共契约）。
export type {
  StatisticsFlowType,
  StatisticsFlowView,
  StatisticsRankItem,
  StatisticsViewData,
} from "internal/statistics";

export type StatisticsRankingKind = "category" | "merchant";
