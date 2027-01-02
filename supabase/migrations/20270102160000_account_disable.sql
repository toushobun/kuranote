-- #1597 账户可以手动停用：停用的账户记账时不显示，记录与余额不受影响，随时可重新启用。
-- 已有账户都按使用中处理（默认 false）。
alter table public.account
    add column is_disabled boolean not null default false;

drop function public.update_account_with_balance_adjustment(uuid, uuid, text, text, text, uuid[], numeric, text, uuid, text, text, text[]);

CREATE OR REPLACE FUNCTION public.update_account_with_balance_adjustment(p_ledger_id uuid, p_account_id uuid, p_name text, p_type text, p_currency text, p_holder_user_ids uuid[], p_target_balance numeric DEFAULT NULL::numeric, p_adjustment_note text DEFAULT NULL::text, p_placeholder_id uuid DEFAULT NULL::uuid, p_website_url text DEFAULT NULL::text, p_icon_url text DEFAULT NULL::text, p_card_last_digits text[] DEFAULT NULL::text[], p_is_disabled boolean DEFAULT NULL::boolean) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
declare
 v_balance numeric;
 v_delta numeric;
 v_record_id uuid;
 v_user_id uuid := auth.uid();
begin
 if v_user_id is null then
  raise exception 'not_authenticated' using errcode = '28000', detail = 'not_authenticated';
 end if;
 if not public.current_user_can_manage_ledger(p_ledger_id) then
  raise exception 'ledger_forbidden' using errcode = '42501', detail = 'ledger_forbidden';
 end if;
 if p_target_balance is not null and (p_target_balance::text in ('NaN','Infinity','-Infinity') or abs(p_target_balance) >= 1000000000000 or p_target_balance <> round(p_target_balance,2)) then
  raise exception 'account_balance_invalid' using errcode = '22023', detail = 'account_balance_invalid';
 end if;
 if length(p_adjustment_note) > 2000 then
  raise exception 'account_adjustment_note_invalid' using errcode = '22023', detail = 'account_adjustment_note_invalid';
 end if;
 -- 与既有账户资料 RPC 保持锁定顺序，资料更新取得账户行锁后再读取最新余额。
 perform public.update_account_with_holders(p_ledger_id,p_account_id,p_name,p_type,p_currency,p_holder_user_ids,p_placeholder_id);
 if p_website_url is not null then
  update public.account
  set website_url = nullif(p_website_url, ''), icon_url = nullif(p_icon_url, '')
  where id = p_account_id and ledger_id = p_ledger_id;
 end if;
 -- 不传（null）时保留原值，API 等只改其他资料的调用不会清空。
 if p_card_last_digits is not null then
  update public.account
  set card_last_digits = p_card_last_digits
  where id = p_account_id and ledger_id = p_ledger_id;
 end if;
 -- 停用状态同样不传（null）时保留原值。
 if p_is_disabled is not null then
  update public.account
  set is_disabled = p_is_disabled
  where id = p_account_id and ledger_id = p_ledger_id;
 end if;
 select current_balance into strict v_balance from public.account where id=p_account_id and ledger_id=p_ledger_id for update;
 v_delta := p_target_balance - v_balance;
 if v_delta is not null and v_delta <> 0 then
  if abs(v_delta) >= 1000000000000 then
   raise exception 'account_balance_invalid' using errcode = '22023', detail = 'account_balance_invalid';
  end if;
  insert into public.transaction_record(ledger_id,type,transaction_at,note,created_by,updated_by)
  values(p_ledger_id,'balance_adjustment',now(),nullif(btrim(p_adjustment_note),''),v_user_id,v_user_id)
  returning id into v_record_id;
  insert into public.transaction_item(ledger_id,transaction_record_id,account_id,amount,balance_delta,created_by,updated_by)
  values(p_ledger_id,v_record_id,p_account_id,abs(v_delta),v_delta,v_user_id,v_user_id);
  perform public.apply_account_balance_delta(p_ledger_id,p_account_id,v_delta,v_user_id);
 end if;
 return p_account_id;
end;
$$;



revoke all on function public.update_account_with_balance_adjustment(uuid, uuid, text, text, text, uuid[], numeric, text, uuid, text, text, text[], boolean) from public, anon, authenticated, service_role;
grant execute on function public.update_account_with_balance_adjustment(uuid, uuid, text, text, text, uuid[], numeric, text, uuid, text, text, text[], boolean) to authenticated;
