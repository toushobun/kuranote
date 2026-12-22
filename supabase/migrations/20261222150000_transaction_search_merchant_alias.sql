-- #1283：明细搜索的商家名除列表显示名（首选别名或正式名）外，也匹配正式名与所有未归档别名。
-- 只替换共用命中函数 transaction_search_matched_records，搜索分页与月份分组合计（#1275）同时生效；签名与权限不变。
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
with args as (
    select
        lower(left(trim(coalesce(p_query, '')), 80)) as term,
        regexp_replace(left(trim(coalesce(p_query, '')), 80), '[[:space:],，¥￥円]', '', 'g') as amount_term
)
-- 正式名或任一未归档别名命中的商家（#1283）。先在账本商家里筛一次，避免每条记录逐个查别名。
, alias_merchants as materialized (
    select array(
        select ma.merchant_id
        from public.merchant_alias ma
        join public.merchant am
          on am.id = ma.merchant_id
        cross join args
        where am.ledger_id = p_ledger_id
          and args.term <> ''
          and not ma.is_archived
          and strpos(lower(btrim(ma.alias, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')), args.term) > 0
    ) as ids
)
select
    tr.id as record_id,
    tr.transaction_at,
    tr.created_at,
    tr.merchant_id
from public.transaction_record tr
left join public.merchant m
  on m.id = tr.merchant_id and m.ledger_id = tr.ledger_id
left join public.app_user au on au.id = tr.created_by
left join public.ledger_member_display_setting setting
  on setting.ledger_id = tr.ledger_id and setting.user_id = tr.created_by
left join lateral (
    select
        (array_agg(ti.note order by ti.sort_order, ti.id))[1] as first_note,
        coalesce(bool_or(
            ti.category_id is null
            and (select amount_term from args) ~ '[0-9]'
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
            (select amount_term from args) ~ '[0-9]'
            and ti.category_id is not null
            and strpos(trim_scale(ti.amount)::text, (select amount_term from args)) > 0
        ), false) as has_item_amount
    from public.transaction_item_with_refund ti
    left join public.category c
      on c.id = ti.category_id and c.ledger_id = ti.ledger_id
    where ti.ledger_id = tr.ledger_id
      and ti.transaction_record_id = tr.id
) amounts on true
cross join args
cross join alias_merchants
where tr.ledger_id = p_ledger_id
  and tr.status = 'active'
  and tr.type in ('normal', 'transfer', 'balance_adjustment')
  and (select public.current_user_is_active_ledger_member(p_ledger_id))
  and (
      args.term = ''
      or (
          tr.type = 'normal'
          and (
              strpos(lower(btrim(coalesce(m.name, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')), args.term) > 0
              or tr.merchant_id = any(alias_merchants.ids)
          )
      )
      or strpos(lower(left(btrim(coalesce(case when tr.type = 'normal' then coalesce(tr.note, amounts.first_note) else tr.note end, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), 80)), args.term) > 0
      or strpos(lower(left(btrim(coalesce(nullif(btrim(setting.display_name, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), ''), au.display_name, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), 80)), args.term) > 0
      or (
          args.amount_term ~ '[0-9]'
          and (
              (tr.type = 'normal' and strpos(abs(trim_scale(amounts.net_amount))::text, args.amount_term) > 0)
              or (tr.type = 'transfer' and amounts.has_transfer_amount)
              or (tr.type = 'balance_adjustment' and strpos(coalesce(trim_scale(amounts.first_delta)::text, ''), args.amount_term) > 0)
              or (tr.type = 'normal' and amounts.has_item_amount)
          )
      )
  );
$$;

commit;
