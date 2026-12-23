-- Issue #1327：明细多选后批量删除。
-- 一次事务内逐笔走 void_transaction（余额恢复、退款/报销关联解除等完全沿用单笔删除）。
-- 能删的照删；有退款/报销关联的原支出、已归档账户的余额调整、找不到的记录跳过并返回原因。
-- 同一批里先删带退款/报销收入的记录，关联解除后原支出就能一起删除。
begin;

create function public.void_transactions(
    p_ledger_id uuid,
    p_transaction_record_ids uuid[]
)
returns table (record_id uuid, outcome text)
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_record_id uuid;
    v_detail text;
    v_message text;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden'
            using errcode = '42501', detail = 'ledger_forbidden';
    end if;

    if coalesce(cardinality(p_transaction_record_ids), 0) not between 1 and 500 then
        raise exception 'transaction_batch_size_invalid'
            using errcode = '22023', detail = 'transaction_batch_size_invalid';
    end if;

    for v_record_id in
        select requested.id
        from (
            select distinct requested_id as id
            from unnest(p_transaction_record_ids) requested_id
            where requested_id is not null
        ) requested
        order by
            case when exists (
                select 1
                from public.transaction_item income_item
                where income_item.ledger_id = p_ledger_id
                  and income_item.transaction_record_id = requested.id
                  and (
                      exists (
                          select 1
                          from public.transaction_item_refund_link refund_link
                          where refund_link.ledger_id = income_item.ledger_id
                            and refund_link.refund_income_item_id = income_item.id
                      )
                      or exists (
                          select 1
                          from public.transaction_item_reimbursement_link reimbursement_link
                          where reimbursement_link.ledger_id = income_item.ledger_id
                            and reimbursement_link.reimbursement_income_item_id = income_item.id
                      )
                  )
            ) then 0 else 1 end,
            requested.id
    loop
        record_id := v_record_id;
        begin
            perform public.void_transaction(p_ledger_id, v_record_id);
            outcome := 'deleted';
        exception
            when sqlstate 'P0001' or sqlstate '22023' then
                get stacked diagnostics
                    v_detail = pg_exception_detail,
                    v_message = message_text;
                outcome := case coalesce(nullif(v_detail, ''), v_message)
                    when 'linked_transaction_edit_forbidden' then 'linked'
                    when 'balance_adjustment_account_archived' then 'account_archived'
                    when 'transaction_not_found' then 'not_found'
                end;
                if outcome is null then
                    raise;
                end if;
        end;
        return next;
    end loop;
end;
$$;

revoke all on function public.void_transactions(uuid, uuid[])
from public, anon;
grant execute on function public.void_transactions(uuid, uuid[])
to authenticated;

commit;
