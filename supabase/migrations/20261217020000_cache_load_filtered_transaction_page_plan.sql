-- Issue #1213：列表搜索 / 选原支出候选的 load_filtered_transaction_page 每次调用都重新规划。
-- PostgreSQL 17 的 language sql 函数不缓存执行计划，约 380 行的 CTE 每次调用都要重新规划
-- （生产数据很少时单次约 40ms，几乎全是规划时间）。
-- 改为 plpgsql 并强制使用通用计划：同一数据库连接内只规划一次，之后直接复用。
-- 函数体、参数、返回值与权限都不变（create or replace 保留现有 grant）。
begin;

CREATE OR REPLACE FUNCTION "public"."load_filtered_transaction_page"("p_ledger_id" "uuid", "p_scope" "text", "p_query" "text" DEFAULT ''::"text", "p_merchant_priority_id" "uuid" DEFAULT NULL::"uuid", "p_special_statuses" "text"[] DEFAULT NULL::"text"[], "p_settled" boolean DEFAULT false, "p_offset" integer DEFAULT 0, "p_limit" integer DEFAULT 20, "p_history_merchant_id" "uuid" DEFAULT NULL::"uuid", "p_link_kind" "text" DEFAULT NULL::"text", "p_month" "date" DEFAULT NULL::"date") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    SET "plan_cache_mode" TO 'force_generic_plan'
    AS $$
begin
    return (
    with args as (
        select
            lower(left(trim(coalesce(p_query, '')), 80)) as term,
            regexp_replace(left(trim(coalesce(p_query, '')), 80), '[[:space:],，¥￥円]', '', 'g') as amount_term
    ),
    history_merchants as materialized (
        select array(
            select distinct expense_record.merchant_id
            from public.transaction_record income_record
            join public.transaction_item income_item
              on income_item.transaction_record_id = income_record.id
             and income_item.ledger_id = income_record.ledger_id
            join lateral (
                select link.refunded_item_id as expense_item_id
                from public.transaction_item_refund_link link
                where p_link_kind = 'refund'
                  and link.refund_income_item_id = income_item.id
                  and link.ledger_id = income_item.ledger_id
                  and link.refund_amount > 0
                union all
                select link.target_expense_item_id
                from public.transaction_item_reimbursement_link link
                where p_link_kind = 'reimbursement'
                  and link.reimbursement_income_item_id = income_item.id
                  and link.ledger_id = income_item.ledger_id
                  and link.reimbursement_amount > 0
            ) history on true
            join public.transaction_item expense_item
              on expense_item.id = history.expense_item_id
             and expense_item.ledger_id = income_item.ledger_id
            join public.transaction_record expense_record
              on expense_record.id = expense_item.transaction_record_id
             and expense_record.ledger_id = expense_item.ledger_id
             and expense_record.status = 'active'
            where p_scope = 'candidates'
              and not coalesce(p_settled, false)
              and p_history_merchant_id is not null
              and (select public.current_user_is_active_ledger_member(p_ledger_id))
              and income_record.ledger_id = p_ledger_id
              and income_record.merchant_id = p_history_merchant_id
              and income_record.status = 'active'
              and expense_record.merchant_id is not null
        ) as ids
    ),
    candidate_accounts as materialized (
        select id, ledger_id, currency, name
        from public.account
        where p_scope = 'candidates' and ledger_id = p_ledger_id
    ),
    candidate_base as (
        select
            tr.id as record_id,
            ti.id as item_id,
            tr.transaction_at,
            tr.created_at,
            tr.merchant_id,
            tr.note as record_note,
            ti.note as item_note,
            cat.name as category_name,
            parent_cat.name as parent_category_name,
            first_payment.account_name,
            ti.amount as item_amount,
            greatest(
                ti.amount
                - coalesce(link_totals.positive_refund_amount, 0::numeric)
                - coalesce(link_totals.positive_reimbursement_amount, 0::numeric),
                0::numeric
            ) as business_net_amount,
            ti.sort_order,
            (
                ti.amount - coalesce(link_totals.refund_amount, 0::numeric)
                          - coalesce(link_totals.reimbursement_amount, 0::numeric) <= 0
                or (ti.manually_settled and
                    coalesce(link_totals.positive_refund_amount, 0::numeric)
                    + coalesce(link_totals.positive_reimbursement_amount, 0::numeric) > 0)
            ) as settled,
            coalesce(preferred_alias.alias, m.name) as preferred_merchant_name,
            coalesce(nullif(trim(setting.display_name), ''), au.display_name) as recorder_name
        from public.transaction_record tr
        join public.transaction_item ti
          on ti.transaction_record_id = tr.id and ti.ledger_id = tr.ledger_id
        -- 候选净额最终按零截断，无需重算各笔关联的时间轴分摊和超额部分。
        -- 无关联时不执行带汇率查询和窗口函数的抵扣计算。
        left join lateral (
            select
                sum(allocation.converted_amount) filter (where allocation.is_refund) as refund_amount,
                sum(allocation.converted_amount) filter (where not allocation.is_refund) as reimbursement_amount,
                sum(allocation.converted_amount) filter (where allocation.is_refund and allocation.converted_amount > 0) as positive_refund_amount,
                sum(allocation.converted_amount) filter (where not allocation.is_refund and allocation.converted_amount > 0) as positive_reimbursement_amount
            from (
                select ti.id where exists (
                    select 1 from public.transaction_item_refund_link link
                    where link.ledger_id = ti.ledger_id and link.refunded_item_id = ti.id
                ) or exists (
                    select 1 from public.transaction_item_reimbursement_link link
                    where link.ledger_id = ti.ledger_id and link.target_expense_item_id = ti.id
                )
            ) linked_expense
            cross join lateral public.transaction_link_allocations(tr.ledger_id, linked_expense.id) allocation
        ) link_totals on true
        join public.category cat
          on cat.id = ti.category_id and cat.ledger_id = ti.ledger_id
         and cat.type = 'expense'
        left join public.category parent_cat
          on parent_cat.id = cat.parent_id and parent_cat.ledger_id = cat.ledger_id
        left join public.merchant m
          on m.id = tr.merchant_id and m.ledger_id = tr.ledger_id
        -- 列表显示的是首选别名；搜索必须与 MerchantRepository 的显示名称一致。
        left join lateral (
            select ma.alias
            from public.merchant_alias ma
            where ma.merchant_id = tr.merchant_id
              and ma.is_preferred
              and not ma.is_archived
            limit 1
        ) preferred_alias on true
        left join public.app_user au on au.id = tr.created_by
        left join public.ledger_member_display_setting setting
          on setting.ledger_id = tr.ledger_id and setting.user_id = tr.created_by
        left join lateral (
            select a.currency, a.name as account_name
            from public.transaction_payment payment
            join candidate_accounts a
              on a.id = payment.account_id and a.ledger_id = payment.ledger_id
            where payment.ledger_id = tr.ledger_id
              and payment.transaction_record_id = tr.id
            order by payment.sort_order, payment.id
            limit 1
        ) first_payment on true
        where p_scope = 'candidates'
          and tr.ledger_id = p_ledger_id
          and tr.status = 'active'
          and tr.type = 'normal'
          and (
              p_month is null
              or (
                  tr.transaction_at >= (date_trunc('month', p_month::timestamp) at time zone 'Asia/Tokyo')
                  and tr.transaction_at < ((date_trunc('month', p_month::timestamp) + interval '1 month') at time zone 'Asia/Tokyo')
              )
          )
          and (select public.current_user_is_active_ledger_member(p_ledger_id))
          and (
              coalesce(array_length(p_special_statuses, 1), 0) = 0
              or ti.special_status::text = any(p_special_statuses)
          )
    ),
    candidate_decorated as (
        select
            candidate_base.*,
            first_value(item_note) over (
                partition by record_id order by sort_order, item_id
            ) as first_item_note,
            sum(business_net_amount) over (partition by record_id) as record_amount,
            bool_or(
                strpos(trim_scale(item_amount)::text, (select amount_term from args)) > 0
            ) over (partition by record_id) as any_item_amount_match
        from candidate_base
    ),
    candidate_matched as (
        select candidate_decorated.*
        from candidate_decorated
        cross join args
        where args.term = ''
           or strpos(lower(coalesce(preferred_merchant_name, '')), args.term) > 0
           or strpos(lower(coalesce(record_note, first_item_note, '')), args.term) > 0
           or strpos(lower(coalesce(item_note, '')), args.term) > 0
           or strpos(lower(coalesce(account_name, '')), args.term) > 0
           or strpos(lower(coalesce(category_name, '')), args.term) > 0
           or strpos(lower(coalesce(parent_category_name, '')), args.term) > 0
           or strpos(lower(coalesce(recorder_name, '')), args.term) > 0
           or (
               args.amount_term ~ '[0-9]'
               and (
                   any_item_amount_match
                   or strpos(abs(trim_scale(record_amount))::text, args.amount_term) > 0
               )
           )
    ),
    candidate_classified as materialized (
        select merchant_id,
            case
                when business_net_amount > 0 and business_net_amount < item_amount then 'partial'
                when p_link_kind = 'refund' and merchant_id = p_merchant_priority_id then 'sameMerchant'
                when merchant_id = any(array(select unnest(ids) from history_merchants)) then 'history'
                else 'other'
            end as group_key
        from candidate_matched
        where not settled
    ),
    candidate_group_counts as (
        select
            count(*) filter (where group_key = 'history') as history,
            count(*) filter (where group_key = 'sameMerchant') as same_merchant,
            count(*) filter (where group_key = 'other') as other,
            count(*) filter (where group_key = 'partial') as partial
        from candidate_classified
    ),
    history_names as (
        select coalesce(jsonb_agg(distinct coalesce(preferred_alias.alias, m.name)
            order by coalesce(preferred_alias.alias, m.name)), '[]'::jsonb) as names
        from public.merchant m
        left join lateral (
            select ma.alias
            from public.merchant_alias ma
            where ma.merchant_id = m.id and ma.is_preferred and not ma.is_archived
            limit 1
        ) preferred_alias on true
        where m.ledger_id = p_ledger_id
          and m.id = any(array(select unnest(ids) from history_merchants))
          and exists (
              select 1 from candidate_classified c
              where c.group_key = 'history' and c.merchant_id = m.id
          )
    ),
    record_matched as (
        select
            tr.id as record_id,
            null::uuid as item_id,
            tr.transaction_at,
            tr.created_at,
            tr.merchant_id,
            null::integer as sort_order,
            false as settled
        from public.transaction_record tr
        left join public.merchant m
          on m.id = tr.merchant_id and m.ledger_id = tr.ledger_id
        -- 列表显示的是首选别名；搜索必须与 MerchantRepository 的显示名称一致。
        left join lateral (
            select ma.alias
            from public.merchant_alias ma
            where ma.merchant_id = tr.merchant_id
              and ma.is_preferred
              and not ma.is_archived
            limit 1
        ) preferred_alias on true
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
        where p_scope = 'records'
          and tr.ledger_id = p_ledger_id
          and tr.status = 'active'
          and tr.type in ('normal', 'transfer', 'balance_adjustment')
          and (select public.current_user_is_active_ledger_member(p_ledger_id))
          and (
              args.term = ''
              or (tr.type = 'normal' and strpos(lower(left(btrim(coalesce(preferred_alias.alias, m.name, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), 80)), args.term) > 0)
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
          )
    ),
    all_matches as (
        select
            record_id, item_id, transaction_at, created_at, merchant_id, sort_order,
            coalesce(nullif(btrim(item_note), ''), nullif(btrim(record_note), '')) as candidate_note,
            not settled and business_net_amount > 0 and business_net_amount < item_amount as partial
        from candidate_matched
        where settled = p_settled
        union all
        select
            record_id, item_id, transaction_at, created_at, merchant_id, sort_order,
            null::text as candidate_note,
            false as partial
        from record_matched
    ),
    ordered_page as (
        select
            record_id,
            item_id,
            candidate_note,
            row_number() over (
                order by
                    case
                        when p_scope = 'candidates' and not coalesce(p_settled, false) and partial then 3
                        when p_scope = 'candidates' and not coalesce(p_settled, false)
                          and p_link_kind = 'refund' and merchant_id = p_merchant_priority_id then 0
                        when p_scope = 'candidates'
                          and coalesce(merchant_id = any(array(select unnest(ids) from history_merchants)), false) then
                            case when p_link_kind = 'refund' and not coalesce(p_settled, false) then 1 else 0 end
                        when p_scope = 'candidates' and merchant_id = p_merchant_priority_id then 1
                        else 2
                    end,
                    transaction_at desc,
                    created_at desc,
                    record_id desc,
                    sort_order asc nulls last,
                    item_id asc nulls last
            ) as ordinal
        from all_matches
    ),
    page as (
        select *
        from ordered_page
        where ordinal > greatest(p_offset, 0)
          and ordinal <= greatest(p_offset, 0) + least(greatest(p_limit, 1), 50) + 1
    )
    select jsonb_build_object(
        'entries', coalesce((
            select jsonb_agg(
                jsonb_build_object('recordId', record_id, 'itemId', item_id)
                || case when p_scope = 'candidates'
                  then jsonb_build_object('note', candidate_note)
                  else '{}'::jsonb end
                order by ordinal
            )
            from page
            where ordinal <= greatest(p_offset, 0) + least(greatest(p_limit, 1), 50)
        ), '[]'::jsonb),
        'nextOffset', case
            when exists (
                select 1 from page
                where ordinal > greatest(p_offset, 0) + least(greatest(p_limit, 1), 50)
            ) then greatest(p_offset, 0) + least(greatest(p_limit, 1), 50)
            else null
        end,
        'settledCount', (
            select count(*) from candidate_matched where settled
        ),
        'totalCount', (
            select count(*) from all_matches
        )
    ) || case when p_scope = 'candidates'
        then jsonb_build_object('historyMerchantIds', (select ids from history_merchants))
             || case when p_offset = 0 and not coalesce(p_settled, false)
                 then jsonb_build_object(
                     'groupCounts',
                     (select jsonb_build_object(
                         'history', history,
                         'sameMerchant', same_merchant,
                         'other', other,
                         'partial', partial
                     ) from candidate_group_counts),
                     'historyMerchantNames', (select names from history_names)
                 )
                 else '{}'::jsonb
             end
        else '{}'::jsonb
    end
    );
end;
$$;

commit;
