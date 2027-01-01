-- 明细搜索提速：原函数对账本里每一笔记录都逐笔读取带退款计算的明细视图，
-- 单次约 0.7 秒，搜索一次要并行调用 3 次，高峰时超过 8 秒上限被取消（「搜索读取失败」）。
-- 改为：文字命中（商家、记录备注、记录人、明细分类、明细备注）只读原表；
-- 金额只在关键词含数字时按账本一次汇总。命中规则、签名与权限不变。
begin;

create or replace function public.transaction_search_matched_records(p_ledger_id uuid, p_query text)
returns table (
    record_id uuid,
    transaction_at timestamptz,
    created_at timestamptz,
    merchant_id uuid
)
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
with args as materialized (
    select
        lower(left(trim(coalesce(p_query, '')), 80)) as term,
        regexp_replace(left(trim(coalesce(p_query, '')), 80), '[[:space:],，¥￥円]', '', 'g') as amount_term
)
, records as materialized (
    select tr.id, tr.type, tr.transaction_at, tr.created_at, tr.merchant_id, tr.note, tr.created_by
    from public.transaction_record tr
    where tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type in ('normal', 'transfer', 'balance_adjustment')
      and (select public.current_user_is_active_ledger_member(p_ledger_id))
)
-- 正式名或任一未归档别名命中的商家（#1283）。
, matched_merchants as materialized (
    select m.id
    from public.merchant m
    cross join args
    where m.ledger_id = p_ledger_id
      and args.term <> ''
      and strpos(lower(btrim(coalesce(m.name, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')), args.term) > 0
    union
    select ma.merchant_id
    from public.merchant_alias ma
    join public.merchant am
      on am.id = ma.merchant_id
    cross join args
    where am.ledger_id = p_ledger_id
      and args.term <> ''
      and not ma.is_archived
      and strpos(lower(btrim(ma.alias, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')), args.term) > 0
)
-- 明细的分类名或所属大分类名命中的分类（含已删除分类）。
, matched_categories as materialized (
    select c.id
    from public.category c
    left join public.category pc
      on pc.id = c.parent_id and pc.ledger_id = c.ledger_id
    cross join args
    where c.ledger_id = p_ledger_id
      and args.term <> ''
      and (
          strpos(lower(c.name), args.term) > 0
          or strpos(lower(coalesce(pc.name, '')), args.term) > 0
      )
)
-- 任一明细的分类或备注命中（只读明细原表，不经退款计算视图）。
, item_text_hits as materialized (
    select distinct ti.transaction_record_id as record_id
    from public.transaction_item ti
    cross join args
    where ti.ledger_id = p_ledger_id
      and args.term <> ''
      and (
          ti.category_id in (select id from matched_categories)
          or strpos(lower(coalesce(ti.note, '')), args.term) > 0
      )
)
-- 金额：关键词含数字时才按账本一次汇总（带退款/报销抵消后的净额）。
, amounts as materialized (
    select
        ti.transaction_record_id as record_id,
        coalesce(bool_or(
            ti.category_id is null
            and strpos(trim_scale(ti.amount)::text, (select amount_term from args)) > 0
        ), false) as has_transfer_amount,
        (array_agg(ti.balance_delta order by ti.sort_order, ti.id))[1] as first_delta,
        coalesce(sum(
            case
                when c.type = 'income' then ti.business_net_amount
                when c.type = 'expense' then -ti.business_net_amount
                else 0::numeric
            end
        ), 0::numeric) as net_amount,
        coalesce(bool_or(
            ti.category_id is not null
            and strpos(trim_scale(ti.amount)::text, (select amount_term from args)) > 0
        ), false) as has_item_amount
    from public.transaction_item_with_refund ti
    left join public.category c
      on c.id = ti.category_id and c.ledger_id = ti.ledger_id
    where ti.ledger_id = p_ledger_id
      and regexp_replace(left(trim(coalesce(p_query, '')), 80), '[[:space:],，¥￥円]', '', 'g') ~ '[0-9]'
    group by ti.transaction_record_id
)
select
    r.id as record_id,
    r.transaction_at,
    r.created_at,
    r.merchant_id
from records r
cross join args
left join public.app_user au on au.id = r.created_by
left join public.ledger_member_display_setting setting
  on setting.ledger_id = p_ledger_id and setting.user_id = r.created_by
left join amounts on amounts.record_id = r.id
where args.term = ''
   or (r.type = 'normal' and r.merchant_id in (select id from matched_merchants))
   or r.id in (select record_id from item_text_hits)
   or strpos(lower(left(btrim(coalesce(r.note, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), 80)), args.term) > 0
   or strpos(lower(left(btrim(coalesce(nullif(btrim(setting.display_name, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), ''), au.display_name, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), 80)), args.term) > 0
   or (
       args.amount_term ~ '[0-9]'
       and (
           (r.type = 'normal' and strpos(abs(trim_scale(coalesce(amounts.net_amount, 0::numeric)))::text, args.amount_term) > 0)
           or (r.type = 'transfer' and coalesce(amounts.has_transfer_amount, false))
           or (r.type = 'balance_adjustment' and strpos(coalesce(trim_scale(amounts.first_delta)::text, ''), args.amount_term) > 0)
           or (r.type = 'normal' and coalesce(amounts.has_item_amount, false))
       )
   );
$$;

commit;
