-- #1298：商家管理页改为按分类分组后，列表上不再提供显示名快捷切换。
-- 显示名改在编辑页随「保存修改」一起保存（update_merchant_with_tags），
-- 独立的快捷切换函数已无调用方，删除。
drop function if exists public.set_merchant_preferred_alias(uuid, uuid, uuid);
