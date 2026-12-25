"use client";

import { DashboardGreeting } from "./DashboardGreeting";
import { usePreparedHomeGreeting } from "./useHomeGreeting";

/** 首页加载画面：直接显示上次预先挑好的问候语（没有时留空，不画骨架）。 */
export function DashboardPreparedGreeting() {
  return <DashboardGreeting text={usePreparedHomeGreeting()} />;
}
