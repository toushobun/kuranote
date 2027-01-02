-- 用户的界面语言（#1148），跨设备同步的主数据；cookie kuranote-locale 只是渲染时用的缓存。
-- 取值必须与 src/i18n/locales.ts 的 appLocales 保持一致。
-- null = 没有选过，跟随浏览器语言。
-- 已有用户此前一直用简体中文，补为 'zh-CN'，避免开放多语言后按浏览器语言突然变了。
-- app_user 现有 RLS（app_user_update_self）与表级 UPDATE 授权已覆盖本列，无需新增策略。
alter table public.app_user
add column locale text;

alter table public.app_user
add constraint app_user_locale_check
check (locale is null or locale in ('zh-CN', 'ja', 'en'));

update public.app_user
set locale = 'zh-CN'
where locale is null;
