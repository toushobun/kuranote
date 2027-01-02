# 手机数据库测速页（实验，不合并）

在 iPhone 浏览器里用 PGlite 建一个和暮记相同的数据库（全部 migration + 开发用 seed），写入测试记录，测记账、汇总、搜索、保存与重开的耗时。

- `schema.sql`：Supabase 替身（auth/storage/cron 等）+ 全部 migration 拼接
- `seed.sql`：`supabase/config.toml` 里的 seed 文件拼接（只有开发用示例数据）
- 随 Storybook 预览发布：`https://toushobun.github.io/kuranote/pr-<PR 号>/speed-test/`
