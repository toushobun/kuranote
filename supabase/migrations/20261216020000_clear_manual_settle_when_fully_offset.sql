-- Issue #1206 验收：退款 / 报销改成全额抵完（含倒赚）后，原支出的手动结清标记同步清除。
-- 手动结清只在「有正向抵消且还没抵完」时有意义；抵完后由自然结清判定。

create or replace function public.recalculate_transaction_item_settlement_status(
    p_ledger_id uuid,
    p_target_expense_item_id uuid
)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
    v_current_status public.transaction_item_special_status;
    v_amount numeric;
    v_manually_settled boolean;
    v_previous_income_link_edit_flow text := current_setting('kuranote.income_link_edit_flow', true);
    v_previous_reimbursement_link_flow text := current_setting('kuranote.reimbursement_link_flow', true);
    v_remaining_amount numeric;
begin
    perform 1 from public.ledger where id = p_ledger_id for update;

    select special_status, amount, manually_settled
    into v_current_status, v_amount, v_manually_settled
    from public.transaction_item
    where ledger_id = p_ledger_id and id = p_target_expense_item_id
    for update;

    if not found then return; end if;

    -- 普通退款、无特殊状态的未标记明细不需要重复执行抵消查询。
    if v_current_status is not null or v_manually_settled then
        v_remaining_amount := public.calculate_transaction_item_remaining_offset_amount(
            p_ledger_id, p_target_expense_item_id
        );
        v_manually_settled := v_manually_settled
            and coalesce(v_remaining_amount > 0 and v_remaining_amount < v_amount, false);

        if v_current_status is not null then
            v_current_status := case
                when v_manually_settled or v_remaining_amount <= 0 then 'reimbursed'
                else 'pending_reimbursement'
            end;
        end if;
    end if;

    perform set_config('kuranote.income_link_edit_flow', 'on', true);
    perform set_config('kuranote.reimbursement_link_flow', 'on', true);

    update public.transaction_item
    set manually_settled = v_manually_settled,
        special_status = v_current_status,
        updated_at = now()
    where ledger_id = p_ledger_id and id = p_target_expense_item_id;

    perform set_config('kuranote.reimbursement_link_flow', coalesce(v_previous_reimbursement_link_flow, 'off'), true);
    perform set_config('kuranote.income_link_edit_flow', coalesce(v_previous_income_link_edit_flow, 'off'), true);
end;
$$;
