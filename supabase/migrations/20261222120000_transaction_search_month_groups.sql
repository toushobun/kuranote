-- #1275：明细搜索结果按月份分组显示（与普通明细列表一样）。
-- 1. 搜索命中判定抽成 transaction_search_matched_records，搜索分页与分组合计共用，判定口径不变。
-- 2. load_filtered_transaction_page 的记录搜索（records）支持 p_month，只读取该月命中的流水。
-- 3. load_transaction_group_summaries_with_special_status 新增 p_query，只汇总命中的记录。
--    追加参数需要重建函数（create or replace 会产生重载），重新授予同样的权限。
begin;

-- 明细搜索的命中判定（商家显示名、备注、记录人、金额），搜索分页与月份分组合计共用（#1275）。
create function public.transaction_search_matched_records(p_ledger_id uuid, p_query text)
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
select
    tr.id as record_id,
    tr.transaction_at,
    tr.created_at,
    tr.merchant_id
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
where tr.ledger_id = p_ledger_id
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
  );
$$;
revoke all on function public.transaction_search_matched_records(uuid, text)
    from public, anon, authenticated, service_role;
grant execute on function public.transaction_search_matched_records(uuid, text)
    to authenticated, service_role;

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
            matched.record_id,
            null::uuid as item_id,
            matched.transaction_at,
            matched.created_at,
            matched.merchant_id,
            null::integer as sort_order,
            false as settled
        from public.transaction_search_matched_records(p_ledger_id, p_query) matched
        where p_scope = 'records'
          -- #1275：明细搜索按月份分组时，分组内流水只读取该月（Asia/Tokyo）。
          and (
              p_month is null
              or (
                  matched.transaction_at >= (date_trunc('month', p_month::timestamp) at time zone 'Asia/Tokyo')
                  and matched.transaction_at < ((date_trunc('month', p_month::timestamp) + interval '1 month') at time zone 'Asia/Tokyo')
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

drop function public.load_transaction_group_summaries_with_special_status(
    uuid, text, timestamptz, timestamptz, text, uuid, uuid, uuid, uuid, uuid, text[], integer, integer, text
);

create function public.load_transaction_group_summaries_with_special_status(
    p_ledger_id uuid,
    p_group_by text,
    p_date_start timestamptz default null,
    p_date_end timestamptz default null,
    p_record_type text default 'all',
    p_merchant_id uuid default null,
    p_account_id uuid default null,
    p_parent_category_id uuid default null,
    p_category_id uuid default null,
    p_member_id uuid default null,
    p_special_statuses text[] default null,
    p_offset integer default 0,
    p_limit integer default 20,
    p_holder_id text default null,
    p_query text default null
)
returns table (
    group_id text,
    group_key text,
    group_label text,
    income numeric,
    expense numeric,
    balance numeric,
    transaction_count integer,
    latest_transaction_at timestamptz,
    shared_payment_record_count integer,
    shared_payment_record_total_amount numeric,
    group_currency text,
    missing_rate_count integer
)
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
with filter_flags as (
    select
        -- 账户以外的明细级筛选：存在时命中部分由明细决定，账户筛选只决定记录是否出现。
        (
            p_parent_category_id is not null
            or p_category_id is not null
            or coalesce(array_length(p_special_statuses, 1), 0) > 0
            or p_record_type = 'refundableExpense'
        ) as has_other_item_filters,
        (p_account_id is not null or p_holder_id is not null) as has_account_scope,
        -- #1251：时间分组与商家 / 成员一样按记录级净额汇总（只在没有账户集合筛选时由 TS 调用）。
        p_group_by in ('year', 'quarter', 'month', 'week', 'day') as is_time_group
),
-- 账户的持有人：持有人 ID 为成员 user_id 或占位 placeholder_id，无持有人的账户归入 'none'。
account_holders as (
    select
        a.id as account_id,
        coalesce(ah.user_id, ah.placeholder_id)::text as holder_id
    from public.account a
    join public.account_holder ah
      on ah.account_id = a.id
     and ah.ledger_id = a.ledger_id
    where a.ledger_id = p_ledger_id

    union all

    select a.id, 'none'
    from public.account a
    where a.ledger_id = p_ledger_id
      and not exists (
          select 1
          from public.account_holder ah
          where ah.account_id = a.id
            and ah.ledger_id = a.ledger_id
      )
),
-- 账户集合筛选：账户筛选与持有人筛选的交集；没有这两个筛选时不使用。
scope_accounts as (
    select distinct ah.account_id
    from account_holders ah
    where (p_account_id is null or ah.account_id = p_account_id)
      and (p_holder_id is null or ah.holder_id = p_holder_id)
),
base_items as (
    select
        tr.id as record_id,
        tr.type as record_type,
        tr.transaction_at,
        tr.merchant_id,
        tr.created_by,
        ti.id as item_id,
        ti.account_id,
        ti.sort_order,
        ti.category_id,
        c.system_key as category_system_key,
        ti.special_status,
        ti.amount,
        ti.business_net_amount,
        ti.refunded_amount,
        ti.reimbursement_amount,
        c.type as category_type,
        c.parent_id,
        case
            when tr.type = 'balance_adjustment' then 0::numeric
            when tr.type = 'transfer' and c.system_key = 'transfer_fee' then -ti.business_net_amount
            when tr.type = 'transfer' then 0::numeric
            when c.type = 'income' then ti.business_net_amount
            when c.type = 'expense' then -ti.business_net_amount
            else 0::numeric
        end as signed_amount
    from public.transaction_record tr
    join public.transaction_item_with_refund ti
      on ti.transaction_record_id = tr.id
     and ti.ledger_id = tr.ledger_id
    left join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type in ('normal', 'transfer', 'balance_adjustment')
      and public.current_user_is_active_ledger_member(p_ledger_id)
      and (p_date_start is null or tr.transaction_at >= p_date_start)
      and (p_date_end is null or tr.transaction_at < p_date_end)
      and (p_merchant_id is null or tr.merchant_id = p_merchant_id)
      and (p_member_id is null or tr.created_by = p_member_id)
      -- #1275：明细搜索的月份分组只汇总命中搜索词的记录。
      and (
          p_query is null
          or tr.id in (
              select matched.record_id
              from public.transaction_search_matched_records(p_ledger_id, p_query) matched
          )
      )
),
record_profiles as (
    select
        record_id,
        bool_or(category_type = 'expense') as has_expense,
        bool_or(category_type = 'income') as has_income,
        sum(signed_amount) as net_amount
    from base_items
    group by record_id
),
record_payments as (
    select
        p.transaction_record_id as record_id,
        count(*) as payment_count,
        count(sa.account_id) as scope_payment_count,
        sum(p.amount) as record_total_amount,
        coalesce(sum(p.balance_delta) filter (where sa.account_id is not null), 0) as account_share_delta
    from public.transaction_payment p
    left join scope_accounts sa on sa.account_id = p.account_id
    where p.ledger_id = p_ledger_id
      and p.transaction_record_id in (select bi.record_id from base_items bi)
    group by p.transaction_record_id
),
-- 有账户集合筛选时，付款账户一部分在集合内、一部分在集合外的记录（「共同支付」）。
-- 付款账户全在集合内（例如同一持有人的两个账户）时份额 = 整笔，不算共同支付。
shared_records as (
    select
        rp.record_id,
        rp.record_total_amount
    from record_payments rp
    cross join filter_flags ff
    where ff.has_account_scope
      and rp.scope_payment_count >= 1
      and rp.scope_payment_count < rp.payment_count
),
matched_items as (
    select bi.*
    from base_items bi
    join record_profiles rp on rp.record_id = bi.record_id
    cross join filter_flags ff
    where (
        p_record_type = 'all'
        or (p_record_type = 'transfer' and bi.record_type = 'transfer')
        or (
            p_record_type = 'income'
            and (
                rp.net_amount > 0
                or (
                    rp.net_amount = 0
                    and rp.has_income
                    and not rp.has_expense
                )
            )
        )
        or (
            p_record_type = 'expense'
            and (
                rp.net_amount < 0
                or (
                    rp.net_amount = 0
                    and rp.has_expense
                    and not rp.has_income
                )
            )
        )
        or (
            p_record_type = 'refundableExpense'
            and bi.record_type = 'normal'
            and bi.category_type = 'expense'
        )
    )
      and (
          not ff.has_account_scope
          or exists (
              select 1
              from public.transaction_account_movement m
              join scope_accounts sa on sa.account_id = m.account_id
              where m.ledger_id = p_ledger_id
                and m.transaction_record_id = bi.record_id
          )
      )
      and (
          p_parent_category_id is null
          or bi.parent_id = p_parent_category_id
          or bi.category_id = p_parent_category_id
      )
      and (p_category_id is null or bi.category_id = p_category_id)
      and (bi.record_type <> 'transfer' or bi.category_system_key is distinct from 'transfer_fee'
           or not ff.has_account_scope or bi.account_id in (select account_id from scope_accounts))
      -- 支出筛选按发生手续费的转出账户归属，不将转入账户计为支出。
      and (p_record_type <> 'expense' or bi.record_type <> 'transfer'
           or not ff.has_account_scope
           or (bi.category_system_key = 'transfer_fee'
               and bi.account_id in (select account_id from scope_accounts)))
      and (
          coalesce(array_length(p_special_statuses, 1), 0) = 0
          or bi.special_status::text = any(p_special_statuses)
      )
),
matched_records as (
    select distinct
        mi.record_id,
        mi.record_type,
        mi.transaction_at,
        mi.merchant_id,
        mi.created_by
    from matched_items mi
),
share_records as (
    -- 记录级维度下只计账户集合份额（实际收付）的记录：共同支付记录；
    -- 持有人筛选时（#909 口径 1）为所有普通记录，退款 / 报销收入也按实际进入的账户计入。
    select rp.record_id, rp.account_share_delta
    from record_payments rp
    cross join filter_flags ff
    where p_group_by in ('merchant', 'member')
      and not ff.has_other_item_filters
      and (
          rp.record_id in (select sr.record_id from shared_records sr)
          or (p_holder_id is not null and rp.scope_payment_count >= 1)
      )
),
group_rows as (
    -- 按账户 / 按持有人分组：命中记录在账户集合内的实际收付，按账户或账户的持有人归组。
    select
        k.key,
        mr.record_id,
        null::uuid as item_id,
        mr.transaction_at,
        case
            when mr.record_type = 'normal' then m.balance_delta
            else 0::numeric
        end as signed_amount
    from matched_records mr
    join public.transaction_account_movement m
      on m.ledger_id = p_ledger_id
     and m.transaction_record_id = mr.record_id
    cross join filter_flags ff
    cross join lateral (
        select m.account_id::text as key
        where p_group_by = 'account'

        union all

        select ah.holder_id
        from account_holders ah
        where p_group_by = 'holder'
          and ah.account_id = m.account_id
    ) k
    where p_group_by in ('account', 'holder')
      and (
          not ff.has_account_scope
          or m.account_id in (select sa.account_id from scope_accounts sa)
      )

    union all

    -- 按已匹配的手续费分类明细归属转出账户，避免用 sort_order 判断业务含义。
    select
        k.key,
        mi.record_id,
        null::uuid,
        mi.transaction_at,
        mi.signed_amount
    from matched_items mi
    cross join filter_flags ff
    cross join lateral (
        select mi.account_id::text as key
        where p_group_by = 'account'

        union all

        select ah.holder_id
        from account_holders ah
        where p_group_by = 'holder'
          and ah.account_id = mi.account_id
    ) k
    where p_group_by in ('account', 'holder')
      and mi.record_type = 'transfer'
      and mi.category_system_key = 'transfer_fee'
      and (
          not ff.has_account_scope
          or mi.account_id in (select sa.account_id from scope_accounts sa)
      )

    union all

    -- 记录级维度下的份额行：每笔记录一行。
    select
        case p_group_by
            when 'merchant' then coalesce(mr.merchant_id::text, 'unknown')
            else coalesce(mr.created_by::text, 'unknown')
        end,
        mr.record_id,
        null::uuid,
        mr.transaction_at,
        sr.account_share_delta
    from matched_records mr
    join share_records sr on sr.record_id = mr.record_id

    union all

    -- #917：记录级维度先抵消同一笔内的收入与支出，再分收入 / 支出桶。
    select
        case p_group_by
            when 'merchant' then coalesce(mi.merchant_id::text, 'unknown')
            when 'member' then coalesce(mi.created_by::text, 'unknown')
            else public.transaction_time_group_key(p_group_by, mi.transaction_at)
        end,
        mi.record_id,
        null::uuid,
        max(mi.transaction_at),
        sum(mi.signed_amount)
    from matched_items mi
    cross join filter_flags ff
    where (p_group_by in ('merchant', 'member') or ff.is_time_group)
      and not ff.has_account_scope
      and not exists (
          select 1 from share_records sr where sr.record_id = mi.record_id
      )
    group by mi.record_id, mi.merchant_id, mi.created_by, mi.transaction_at

    union all

    -- 明细级维度仍逐行统计，不分摊同笔抵扣。

    select
        case p_group_by
            when 'merchant' then coalesce(mi.merchant_id::text, 'unknown')
            when 'parentCategory' then coalesce(mi.parent_id, mi.category_id)::text
            when 'category' then coalesce(mi.category_id::text, 'unknown')
            when 'member' then coalesce(mi.created_by::text, 'unknown')
            when 'specialStatus' then mi.special_status::text
            else 'unknown'
        end,
        mi.record_id,
        mi.item_id,
        mi.transaction_at,
        mi.signed_amount
    from matched_items mi
    cross join filter_flags ff
    where p_group_by not in ('account', 'holder')
      and not ff.is_time_group
      and (p_group_by not in ('merchant', 'member') or ff.has_account_scope)
      and (p_group_by <> 'specialStatus' or mi.special_status is not null)
      -- 分类分组只纳入普通记录：转账、余额调整没有分类，不进入「未知」组。
      and (p_group_by not in ('parentCategory', 'category') or mi.record_type = 'normal'
           or (mi.record_type = 'transfer' and mi.category_system_key = 'transfer_fee'))
      and not exists (
          select 1
          from share_records sr
          where sr.record_id = mi.record_id
      )
),
group_rows_per_record as (
    -- 只在每笔、每组内分别累计收入与支出：逐明细及持有人混合收支不可净额化。
    select gr.key, gr.record_id, max(gr.transaction_at) as latest_at,
           count(distinct gr.item_id) as item_count,
           sum(case when gr.signed_amount > 0 then gr.signed_amount else 0 end) as raw_income,
           sum(case when gr.signed_amount < 0 then -gr.signed_amount else 0 end) as raw_expense
    from group_rows gr
    group by gr.key, gr.record_id
),
group_rows_converted as (
    select gr.*,
        case when p_group_by = 'account' then gr.raw_income
             else public.convert_ledger_amount(gr.raw_income, rr.ledger_rate) end as converted_income,
        case when p_group_by = 'account' then gr.raw_expense
             else public.convert_ledger_amount(gr.raw_expense, rr.ledger_rate) end as converted_expense,
        case when p_group_by <> 'account' and rr.ledger_rate is null
               and (gr.raw_income <> 0 or gr.raw_expense <> 0)
             then 1 else 0 end as missing_rate
    from group_rows_per_record gr
    left join public.transaction_record_ledger_rate rr
      on rr.ledger_id = p_ledger_id and rr.record_id = gr.record_id
),
grouped as (
    select gr.key,
        (case when p_group_by = 'specialStatus'
              then sum(gr.item_count) else count(*) end)::bigint as count_value,
        sum(gr.converted_income) as income_value,
        sum(gr.converted_expense) as expense_value,
        sum(gr.converted_income - gr.converted_expense) as balance_value,
        sum(gr.missing_rate)::integer as missing_rate_count,
        max(gr.latest_at) as latest_at
    from group_rows_converted gr
    group by gr.key
),
shared_grouped as (
    -- 一笔记录在一个组内只计一次。
    select
        gr.key,
        count(*) as record_count,
        sum(case when p_group_by = 'account' then sr.record_total_amount
                 else public.convert_ledger_amount(sr.record_total_amount, rr.ledger_rate)
            end) as record_total_amount
    from (
        select distinct key, record_id
        from group_rows
    ) gr
    join shared_records sr on sr.record_id = gr.record_id
    left join public.transaction_record_ledger_rate rr on rr.ledger_id = p_ledger_id and rr.record_id = gr.record_id
    group by gr.key
),
labeled as (
    select
        g.*,
        case p_group_by
            when 'merchant' then coalesce((
                select m.name
                from public.merchant m
                where m.id::text = g.key
                  and m.ledger_id = p_ledger_id
            ), '未知商家')
            when 'account' then coalesce((
                select a.name
                from public.account a
                where a.id::text = g.key
                  and a.ledger_id = p_ledger_id
            ), '未知账户')
            when 'parentCategory' then coalesce((
                select c.name
                from public.category c
                where c.id::text = g.key
                  and c.ledger_id = p_ledger_id
            ), '未知大分类')
            when 'category' then coalesce((
                select c.name
                from public.category c
                where c.id::text = g.key
                  and c.ledger_id = p_ledger_id
            ), '未知小分类')
            when 'member' then coalesce(member_label.name, '未知成员')
            -- 占位成员与正式成员一样显示名称。
            when 'holder' then case
                when g.key = 'none' then '未指定持有人'
                else coalesce(
                    member_label.name,
                    (
                        select p.display_name
                        from public.ledger_placeholder_member p
                        where p.id::text = g.key
                          and p.ledger_id = p_ledger_id
                    ),
                    '未知持有人'
                )
            end
            when 'specialStatus' then case g.key
                when 'pending_reimbursement' then '待报销'
                when 'reimbursed' then '已报销'
                when 'reimbursement_surplus' then '核销结余'
                else '未知状态'
            end
            else '未知分组'
        end as label
    from grouped g
    left join lateral (
        select coalesce(nullif(trim(setting.display_name), ''), u.display_name) as name
        from public.app_user u
        left join public.ledger_member_display_setting setting
          on setting.user_id = u.id
         and setting.ledger_id = p_ledger_id
        where p_group_by in ('member', 'holder')
          and u.id::text = g.key
    ) member_label on true
)
select
    p_group_by || ':' || labeled.key,
    labeled.key,
    labeled.label,
    coalesce(labeled.income_value, 0),
    coalesce(labeled.expense_value, 0),
    coalesce(labeled.balance_value, 0),
    labeled.count_value::integer,
    labeled.latest_at,
    coalesce(sg.record_count, 0)::integer,
    coalesce(sg.record_total_amount, 0),
    case when p_group_by = 'account'
         then (select a.currency from public.account a where a.id::text = labeled.key and a.ledger_id = p_ledger_id)
         else (select l.base_currency from public.ledger l where l.id = p_ledger_id)
    end,
    coalesce(labeled.missing_rate_count, 0)
from labeled
left join shared_grouped sg on sg.key = labeled.key
order by
    case when p_group_by = 'specialStatus' then
        case labeled.key
            when 'pending_reimbursement' then 1
            when 'reimbursed' then 2
            when 'reimbursement_surplus' then 3
            else 4
        end
    end,
    labeled.latest_at desc,
    labeled.label
offset greatest(p_offset, 0)
limit greatest(p_limit, 1);
$$;
revoke all on function public.load_transaction_group_summaries_with_special_status(
    uuid, text, timestamptz, timestamptz, text, uuid, uuid, uuid, uuid, uuid, text[], integer, integer, text, text
) from public, anon, authenticated, service_role;
grant execute on function public.load_transaction_group_summaries_with_special_status(
    uuid, text, timestamptz, timestamptz, text, uuid, uuid, uuid, uuid, uuid, text[], integer, integer, text, text
) to authenticated;

commit;
