-- 再记一笔（#1542）：读出自己在某个商家亲手记的普通支出记录（近 p_months 个月），
-- 由 Service 按「明细分类 + 明细备注」汇总成订单种类。
-- 与记账习惯相同，只看自己亲手记的；其他成员的记录和导入的记录都不算。
begin;

create function public.load_merchant_repeat_records(p_ledger_id uuid, p_merchant_id uuid, p_months integer, p_limit integer)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    with picked as (
        select r.id, r.transaction_at, r.created_at
        from public.transaction_record r
        where r.ledger_id = p_ledger_id and r.merchant_id = p_merchant_id
          and r.status = 'active' and r.type = 'normal'
          and r.transaction_at >= now() - make_interval(months => greatest(p_months, 1))
          and public.current_user_is_active_ledger_member(p_ledger_id)
          and public.entry_habit_tier(r.id, r.created_by) = 1
          -- 含收入明细（退款、报销等）或没有分类的记录不算。
          and exists (
            select 1 from public.transaction_item i
            where i.ledger_id = p_ledger_id and i.transaction_record_id = r.id
          )
          and not exists (
            select 1 from public.transaction_item i
            left join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
            where i.ledger_id = p_ledger_id and i.transaction_record_id = r.id
              and (c.id is null or c.type <> 'expense')
          )
        order by r.transaction_at desc, r.created_at desc, r.id desc
        limit greatest(p_limit, 0)
    )
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id,
        'transactionAt', r.transaction_at,
        'amount', (
            select trim_scale(coalesce(sum(p.amount), 0))::text
            from public.transaction_payment p
            where p.ledger_id = p_ledger_id and p.transaction_record_id = r.id
        ),
        'currency', coalesce((
            select a.currency
            from public.transaction_payment p
            join public.account a on a.id = p.account_id and a.ledger_id = p.ledger_id
            where p.ledger_id = p_ledger_id and p.transaction_record_id = r.id
            order by p.sort_order, p.id
            limit 1
        ), (select l.base_currency from public.ledger l where l.id = p_ledger_id)),
        'items', (
            select jsonb_agg(jsonb_build_object(
                'categoryId', i.category_id,
                'categoryName', c.name,
                'categoryIconName', c.icon_name,
                'parentCategoryName', pc.name,
                'note', nullif(trim(i.note), '')
            ) order by i.sort_order, i.id)
            from public.transaction_item i
            join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
            left join public.category pc on pc.id = c.parent_id and pc.ledger_id = c.ledger_id
            where i.ledger_id = p_ledger_id and i.transaction_record_id = r.id
        )
    ) order by r.transaction_at desc, r.created_at desc, r.id desc), '[]'::jsonb)
    from picked r;
$$;

revoke all on function public.load_merchant_repeat_records(uuid, uuid, integer, integer) from public, anon;
grant execute on function public.load_merchant_repeat_records(uuid, uuid, integer, integer) to authenticated;

commit;
