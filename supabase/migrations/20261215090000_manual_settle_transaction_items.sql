-- Issue #1206：退款 / 报销部分抵消时支持手动结清原支出明细。

alter table public.transaction_item
    add column manually_settled boolean not null default false;

comment on column public.transaction_item.manually_settled
is '原支出明细的手动结清标记；仅在存在正向退款 / 报销抵消时生效。';

-- 报销 special_status 跟随数据库结清字段：手动结清且已有正向抵消时也视为已报销。
create or replace function public.recalculate_transaction_item_settlement_status(
    p_ledger_id uuid,
    p_target_expense_item_id uuid
)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $
declare
    v_current_status public.transaction_item_special_status;
    v_amount numeric;
    v_manually_settled boolean;
    v_previous_income_link_edit_flow text :=
        current_setting('kuranote.income_link_edit_flow', true);
    v_previous_reimbursement_link_flow text :=
        current_setting('kuranote.reimbursement_link_flow', true);
    v_remaining_amount numeric;
    v_next_status public.transaction_item_special_status;
begin
    perform 1
    from public.ledger l
    where l.id = p_ledger_id
    for update;

    select target_item.special_status, target_item.amount, target_item.manually_settled
    into v_current_status, v_amount, v_manually_settled
    from public.transaction_item target_item
    where target_item.ledger_id = p_ledger_id
      and target_item.id = p_target_expense_item_id
    for update;

    if not found then
        return;
    end if;

    if v_current_status is null then
        perform set_config('kuranote.income_link_edit_flow', 'on', true);
        perform set_config('kuranote.reimbursement_link_flow', 'on', true);

        update public.transaction_item target_item
        set updated_at = now()
        where target_item.ledger_id = p_ledger_id
          and target_item.id = p_target_expense_item_id;

        perform set_config(
            'kuranote.reimbursement_link_flow',
            coalesce(v_previous_reimbursement_link_flow, 'off'),
            true
        );
        perform set_config(
            'kuranote.income_link_edit_flow',
            coalesce(v_previous_income_link_edit_flow, 'off'),
            true
        );
        return;
    end if;

    v_remaining_amount := public.calculate_transaction_item_remaining_offset_amount(
        p_ledger_id,
        p_target_expense_item_id
    );
    v_next_status := case
        when v_manually_settled is true and v_remaining_amount < v_amount
            then 'reimbursed'::public.transaction_item_special_status
        when v_remaining_amount > 0
            then 'pending_reimbursement'::public.transaction_item_special_status
        else 'reimbursed'::public.transaction_item_special_status
    end;

    if v_next_status is not distinct from v_current_status then
        perform set_config('kuranote.income_link_edit_flow', 'on', true);
        perform set_config('kuranote.reimbursement_link_flow', 'on', true);

        update public.transaction_item target_item
        set updated_at = now()
        where target_item.ledger_id = p_ledger_id
          and target_item.id = p_target_expense_item_id;

        perform set_config(
            'kuranote.reimbursement_link_flow',
            coalesce(v_previous_reimbursement_link_flow, 'off'),
            true
        );
        perform set_config(
            'kuranote.income_link_edit_flow',
            coalesce(v_previous_income_link_edit_flow, 'off'),
            true
        );
        return;
    end if;

    perform set_config('kuranote.income_link_edit_flow', 'on', true);
    perform set_config('kuranote.reimbursement_link_flow', 'on', true);

    update public.transaction_item target_item
    set special_status = v_next_status,
        updated_at = now()
    where target_item.ledger_id = p_ledger_id
      and target_item.id = p_target_expense_item_id;

    perform set_config(
        'kuranote.reimbursement_link_flow',
        coalesce(v_previous_reimbursement_link_flow, 'off'),
        true
    );
    perform set_config(
        'kuranote.income_link_edit_flow',
        coalesce(v_previous_income_link_edit_flow, 'off'),
        true
    );
end;
$;

-- 标记只能挂在支出明细上；实际写权限仍由 transaction_item 的 RLS 和受控 RPC 校验。
create or replace function public.validate_transaction_item_manually_settled()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $
declare
    v_category_type text;
begin
    if new.manually_settled is true then
        select c.type
        into v_category_type
        from public.category c
        where c.id = new.category_id
          and c.ledger_id = new.ledger_id;

        if v_category_type is distinct from 'expense' then
            raise exception 'manual_settlement_expense_only'
                using errcode = '22023', detail = 'manual_settlement_expense_only';
        end if;
    end if;

    return new;
end;
$;

revoke all on function public.validate_transaction_item_manually_settled()
from public, anon, authenticated, service_role;

create trigger transaction_item_validate_manually_settled
before insert or update of manually_settled, category_id
on public.transaction_item
for each row
execute function public.validate_transaction_item_manually_settled();


create view public.transaction_item_with_refund_and_manual_settlement
with (security_invoker = true)
as
select
    item_view.*,
    target_item.manually_settled,
    case
        when target_category.type = 'expense'
            then item_view.amount
                - coalesce(item_view.refunded_amount, 0::numeric)
                - coalesce(item_view.reimbursement_amount, 0::numeric)
        else null::numeric
    end as remaining_offset_amount,
    coalesce(
        target_category.type = 'expense'
        and (
            item_view.amount
                - coalesce(item_view.refunded_amount, 0::numeric)
                - coalesce(item_view.reimbursement_amount, 0::numeric) <= 0
            or (
                target_item.manually_settled is true
                and coalesce(item_view.refunded_amount, 0::numeric)
                    + coalesce(item_view.reimbursement_amount, 0::numeric) > 0
            )
        ),
        false
    ) as is_settled
from public.transaction_item_with_refund as item_view
join public.transaction_item as target_item
  on target_item.id = item_view.id
 and target_item.ledger_id = item_view.ledger_id
left join public.category as target_category
  on target_category.id = target_item.category_id
 and target_category.ledger_id = target_item.ledger_id;

revoke all on table public.transaction_item_with_refund_and_manual_settlement
from public, anon;
grant select on table public.transaction_item_with_refund_and_manual_settlement
to authenticated, service_role;

CREATE OR REPLACE FUNCTION "public"."apply_transaction_item_links"("p_ledger_id" "uuid", "p_income_item_id" "uuid", "p_item" "jsonb", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_income_amount numeric;
    v_income_category_type text;
    v_income_currency text;
    v_income_at timestamptz;
    v_reimbursement_target_id uuid;
    v_reimbursement_target_type text;
    v_reimbursement_target_currency text;
    v_reimbursement_target_status public.transaction_item_special_status;
    v_reimbursement_amount numeric;
    v_refund_target_id uuid;
    v_refund_target_type text;
    v_refund_target_currency text;
    v_refund_amount numeric;
    v_special_status_enabled boolean;
    v_manually_settled boolean := false;
    v_manually_settled_supplied boolean := p_item ? 'manuallySettled';
    v_target_id uuid;
    v_target_amount numeric(14, 2);
    v_target_remaining numeric(14, 2);
    v_previous_income_link_edit_flow text;
    v_previous_reimbursement_link_flow text;
begin
    if v_manually_settled_supplied then
        begin
            v_manually_settled := coalesce(nullif(p_item ->> 'manuallySettled', '')::boolean, false);
        exception
            when invalid_text_representation then
                raise exception 'manual_settlement_invalid'
                    using errcode = '22023', detail = 'manual_settlement_invalid';
        end;
    end if;

    begin
        v_refund_target_id := nullif(p_item ->> 'refundedItemId', '')::uuid;
    exception
        when invalid_text_representation then
            raise exception 'refunded_item_invalid'
                using errcode = '22023', detail = 'refunded_item_invalid';
    end;

    begin
        v_reimbursement_target_id :=
            nullif(p_item ->> 'reimbursementItemId', '')::uuid;
    exception
        when invalid_text_representation then
            raise exception 'reimbursement_item_invalid'
                using errcode = '22023', detail = 'reimbursement_item_invalid';
    end;

    if v_reimbursement_target_id is null and v_refund_target_id is null then
        if v_manually_settled then
            raise exception 'manual_settlement_invalid'
                using errcode = '22023', detail = 'manual_settlement_invalid';
        end if;
        return;
    end if;

    select l.transaction_item_special_status_enabled
    into v_special_status_enabled
    from public.ledger l
    where l.id = p_ledger_id
    for update;

    if v_special_status_enabled is distinct from true then
        raise exception 'special_status_invalid'
            using errcode = '22023', detail = 'special_status_invalid';
    end if;

    select ti.amount, c.type, public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id), tr.transaction_at
    into v_income_amount, v_income_category_type, v_income_currency, v_income_at
    from public.transaction_item ti
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id
     and tr.ledger_id = ti.ledger_id
     and tr.status = 'active'
    join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where ti.id = p_income_item_id
      and ti.ledger_id = p_ledger_id;

    if v_income_category_type is distinct from 'income' then
        raise exception 'income_link_category_invalid'
            using errcode = '22023', detail = 'income_link_category_invalid';
    end if;

    if v_reimbursement_target_id is not null and v_refund_target_id is not null then
        raise exception 'income_link_conflict'
            using errcode = '22023', detail = 'income_link_conflict';
    end if;

    if v_reimbursement_target_id is not null then
        select ti.amount, ti.special_status, c.type, public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id)
        into
            v_target_amount,
            v_reimbursement_target_status,
            v_reimbursement_target_type,
            v_reimbursement_target_currency
        from public.transaction_item ti
        join public.transaction_record tr
          on tr.id = ti.transaction_record_id
         and tr.ledger_id = ti.ledger_id
         and tr.status = 'active'
        join public.category c
          on c.id = ti.category_id
         and c.ledger_id = ti.ledger_id
        where ti.ledger_id = p_ledger_id
          and ti.id = v_reimbursement_target_id
        for update of ti, tr;

        if not found
           or v_reimbursement_target_type is distinct from 'expense'
           or v_reimbursement_target_status is null
           or v_reimbursement_target_status not in (
               'pending_reimbursement',
               'reimbursed',
               'reimbursement_surplus'
           ) then
            raise exception 'reimbursement_item_invalid'
                using errcode = 'P0001', detail = 'reimbursement_item_invalid';
        end if;

        if public.exchange_rate_on(v_income_currency, v_reimbursement_target_currency, public.transaction_record_local_date(v_income_at)) is null then
            raise exception 'link_exchange_rate_missing' using errcode = '22023', detail = 'link_exchange_rate_missing';
        end if;

        if exists (
            select 1
            from public.transaction_item_refund_link link
            where link.ledger_id = p_ledger_id
              and link.refund_income_item_id = p_income_item_id
        ) then
            raise exception 'income_link_conflict'
                using errcode = '22023', detail = 'income_link_conflict';
        end if;

        v_reimbursement_amount := v_income_amount;

        insert into public.transaction_item_reimbursement_link (
            ledger_id,
            target_expense_item_id,
            reimbursement_income_item_id,
            reimbursement_amount,
            created_by
        ) values (
            p_ledger_id,
            v_reimbursement_target_id,
            p_income_item_id,
            v_reimbursement_amount,
            p_user_id
        );

        if v_reimbursement_amount > 0 then
            perform set_config('kuranote.reimbursement_link_flow', 'on', true);

            update public.transaction_item target_item
            set special_status = case
                    when public.calculate_transaction_item_remaining_offset_amount(
                        p_ledger_id,
                        v_reimbursement_target_id
                    ) > 0
                    then 'pending_reimbursement'::public.transaction_item_special_status
                    else 'reimbursed'::public.transaction_item_special_status
                end,
                updated_by = p_user_id,
                updated_at = now()
            where target_item.ledger_id = p_ledger_id
              and target_item.id = v_reimbursement_target_id;

            perform set_config('kuranote.reimbursement_link_flow', 'off', true);
        end if;
    end if;

    if v_refund_target_id is not null then
        if v_income_amount < 0 then
            raise exception 'refund_allocation_invalid'
                using errcode = '22023', detail = 'refund_allocation_invalid';
        end if;

        select ti.amount, c.type, public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id)
        into v_target_amount, v_refund_target_type, v_refund_target_currency
        from public.transaction_item ti
        join public.transaction_record tr
          on tr.id = ti.transaction_record_id
         and tr.ledger_id = ti.ledger_id
         and tr.status = 'active'
        join public.category c
          on c.id = ti.category_id
         and c.ledger_id = ti.ledger_id
        where ti.ledger_id = p_ledger_id
          and ti.id = v_refund_target_id
        for update of ti, tr;

        if not found or v_refund_target_type is distinct from 'expense' then
            raise exception 'refunded_item_invalid'
                using errcode = '22023', detail = 'refunded_item_invalid';
        end if;

        if public.exchange_rate_on(v_income_currency, v_refund_target_currency, public.transaction_record_local_date(v_income_at)) is null then
            raise exception 'link_exchange_rate_missing' using errcode = '22023', detail = 'link_exchange_rate_missing';
        end if;

        if exists (
            select 1
            from public.transaction_item_reimbursement_link link
            where link.ledger_id = p_ledger_id
              and link.reimbursement_income_item_id = p_income_item_id
        ) then
            raise exception 'income_link_conflict'
                using errcode = '22023', detail = 'income_link_conflict';
        end if;

        v_refund_amount := v_income_amount;

        insert into public.transaction_item_refund_link (
            ledger_id,
            refunded_item_id,
            refund_income_item_id,
            refund_amount,
            created_by
        ) values (
            p_ledger_id,
            v_refund_target_id,
            p_income_item_id,
            v_refund_amount,
            p_user_id
        );
    end if;

    if v_manually_settled_supplied then
        v_target_id := coalesce(v_reimbursement_target_id, v_refund_target_id);
        v_target_remaining :=
            public.calculate_transaction_item_remaining_offset_amount(
                p_ledger_id,
                v_target_id
            );
        v_manually_settled :=
            v_manually_settled and v_target_remaining < v_target_amount;

        v_previous_income_link_edit_flow :=
            current_setting('kuranote.income_link_edit_flow', true);
        v_previous_reimbursement_link_flow :=
            current_setting('kuranote.reimbursement_link_flow', true);
        perform set_config('kuranote.income_link_edit_flow', 'on', true);
        perform set_config('kuranote.reimbursement_link_flow', 'on', true);

        update public.transaction_item as target_item
        set manually_settled = v_manually_settled,
            special_status = case
                when v_manually_settled and target_item.special_status is not null
                    then 'reimbursed'
                else target_item.special_status
            end,
            updated_by = p_user_id,
            updated_at = now()
        where target_item.id = v_target_id
          and target_item.ledger_id = p_ledger_id
          and (
              target_item.manually_settled is distinct from v_manually_settled
              or (
                  v_manually_settled
                  and target_item.special_status is distinct from 'reimbursed'
              )
          );

        if not v_manually_settled then
            perform public.recalculate_transaction_item_settlement_status(
                p_ledger_id,
                v_target_id
            );
        end if;

        perform set_config(
            'kuranote.income_link_edit_flow',
            coalesce(v_previous_income_link_edit_flow, 'off'),
            true
        );
        perform set_config(
            'kuranote.reimbursement_link_flow',
            coalesce(v_previous_reimbursement_link_flow, 'off'),
            true
        );
    end if;
end;
$$;



-- 原支出明细的手动结清标记。仅在存在正向退款 / 报销抵消时允许启用。
create or replace function public.set_transaction_item_manually_settled(
    p_ledger_id uuid,
    p_transaction_record_id uuid,
    p_transaction_item_id uuid,
    p_manually_settled boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_user_id uuid := auth.uid();
    v_amount numeric(14, 2);
    v_remaining numeric(14, 2);
    v_previous_income_link_edit_flow text;
    v_previous_reimbursement_link_flow text;
begin
    if v_user_id is null then
        raise exception 'authentication_required'
            using errcode = '42501', detail = 'authentication_required';
    end if;

    if p_manually_settled is null then
        raise exception 'manual_settlement_invalid'
            using errcode = '22023', detail = 'manual_settlement_invalid';
    end if;

    if not public.current_user_can_mutate_transaction(
        p_ledger_id,
        p_transaction_record_id
    ) then
        raise exception 'transaction_forbidden'
            using errcode = '42501', detail = 'transaction_forbidden';
    end if;

    select target_item.amount
    into v_amount
    from public.transaction_item as target_item
    join public.transaction_record as target_record
      on target_record.id = target_item.transaction_record_id
     and target_record.ledger_id = target_item.ledger_id
    join public.category as target_category
      on target_category.id = target_item.category_id
     and target_category.ledger_id = target_item.ledger_id
    where target_item.id = p_transaction_item_id
      and target_item.transaction_record_id = p_transaction_record_id
      and target_item.ledger_id = p_ledger_id
      and target_record.status = 'active'
      and target_category.type = 'expense'
    for update of target_item, target_record;

    if not found then
        raise exception 'transaction_item_not_found'
            using errcode = 'P0002', detail = 'transaction_item_not_found';
    end if;

    v_remaining :=
        public.calculate_transaction_item_remaining_offset_amount(
            p_ledger_id,
            p_transaction_item_id
        );

    if p_manually_settled and v_remaining >= v_amount then
        raise exception 'manual_settlement_requires_offset'
            using errcode = '22023', detail = 'manual_settlement_requires_offset';
    end if;

    v_previous_income_link_edit_flow :=
        current_setting('kuranote.income_link_edit_flow', true);
    v_previous_reimbursement_link_flow :=
        current_setting('kuranote.reimbursement_link_flow', true);
    perform set_config('kuranote.income_link_edit_flow', 'on', true);
    perform set_config('kuranote.reimbursement_link_flow', 'on', true);

    update public.transaction_item as target_item
    set manually_settled = p_manually_settled,
        special_status = case
            when p_manually_settled and target_item.special_status is not null
                then 'reimbursed'
            else target_item.special_status
        end,
        updated_by = v_user_id,
        updated_at = now()
    where target_item.id = p_transaction_item_id
      and target_item.transaction_record_id = p_transaction_record_id
      and target_item.ledger_id = p_ledger_id;

    if not p_manually_settled then
        perform public.recalculate_transaction_item_settlement_status(
            p_ledger_id,
            p_transaction_item_id
        );
    end if;

    perform set_config(
        'kuranote.income_link_edit_flow',
        coalesce(v_previous_income_link_edit_flow, 'off'),
        true
    );
    perform set_config(
        'kuranote.reimbursement_link_flow',
        coalesce(v_previous_reimbursement_link_flow, 'off'),
        true
    );
end;
$$;

revoke all on function public.set_transaction_item_manually_settled(uuid, uuid, uuid, boolean)
from public, anon, service_role;
grant execute on function public.set_transaction_item_manually_settled(uuid, uuid, uuid, boolean)
to authenticated;
comment on function public.set_transaction_item_manually_settled(uuid, uuid, uuid, boolean)
is '手动结清原支出明细；不修改退款 / 报销抵消金额。';


create or replace function public.load_filtered_transaction_page(
    p_ledger_id uuid,
    p_scope text,
    p_query text default '',
    p_merchant_priority_id uuid default null,
    p_special_statuses text[] default null,
    p_settled boolean default false,
    p_offset integer default 0,
    p_limit integer default 20,
    p_history_merchant_id uuid default null,
    p_link_kind text default null,
    p_month date default null
)
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, pg_temp
as $$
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
-- 账户信息在同一账本内复用，避免逐笔付款重复扫描账户并执行 RLS。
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
        coalesce(settlement_item.is_settled, false) as settled,
        coalesce(preferred_alias.alias, m.name) as preferred_merchant_name,
        coalesce(nullif(trim(setting.display_name), ''), au.display_name) as recorder_name
    from public.transaction_record tr
    join public.transaction_item ti
      on ti.transaction_record_id = tr.id and ti.ledger_id = tr.ledger_id
    left join public.transaction_item_with_refund_and_manual_settlement settlement_item
      on settlement_item.id = ti.id
     and settlement_item.ledger_id = ti.ledger_id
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
-- 分组条件只计算一次，商家名称仅对命中的历史商家读取。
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
end;
$$;

revoke all on function public.load_filtered_transaction_page(
    uuid, text, text, uuid, text[], boolean, integer, integer, uuid, text, date
) from public, anon, authenticated, service_role;
grant execute on function public.load_filtered_transaction_page(
    uuid, text, text, uuid, text[], boolean, integer, integer, uuid, text, date
) to authenticated;


