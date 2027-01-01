import { translate } from "i18n/translate";

/** 中文界面显示的 App 名称（英文名 KuraNote 只在英文界面使用）。 */
export function getAppName(): string {
  return translate("appName.appName");
}

/** App 简介（浏览器 / 桌面 App 元数据）。 */
export function getAppDescription(): string {
  return translate("appName.appDescription", {
    appName: getAppName(),
  });
}

/** 首页「暮记」字标：单色透明 PNG，作遮罩按主题填渐变色。 */
export const appWordmarkSrc = "/assets/kura-brand/wordmark.png";

/** 首页字标右上角的小爪印（单色 SVG 遮罩）。 */
export const appWordmarkPawSrc = "/assets/kura-brand/paw.svg";

/** 吉祥物头像（App 图标）：系统自动做的操作（如定期记账自动记下）的头像。 */
export const appMascotAvatarSrc = "/icons/icon-192.png";
