-- 恢复商家备注上限：临时放宽的 200000 字符（曾用于传输数据）恢复为最初的 1000 字符。
-- 传输数据改用「我的 › 个人主页 › 临时备忘录」。
alter table public.merchant
drop constraint merchant_note_check;

alter table public.merchant
add constraint merchant_note_check
    check (note is null or length(note) <= 1000);
