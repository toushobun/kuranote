-- 「归档」改为可撤回的「删除」（#1437）第二步：删除满 7 天（撤回期限）后彻底删除。
-- 每天的操作记录清理（cleanup_ledger_activity，Cron /api/cron/activity-cleanup）里一起执行：
-- 1. 先彻底删除删除满 7 天的记录（明细、付款行、照片信息一起删，照片文件进既有的删除队列）。
-- 2. 再彻底删除删除满 7 天、且没被任何东西用到的别名、商家、商家分类、分类、账户。
--    用到 = 任何记录（含还没彻底删除的已删除记录）、小分类、预算、定期记账规则、7 天内还能撤回的操作。
--    被用到的保持隐藏，记录里照常显示原名称。
-- 只新增函数，不改动已有业务数据（之后由每天的定时任务按删除时间清理）。
begin;

-- 余额变更的明细平时不能删；彻底删除已删除的记录时放行。
create or replace function public.guard_balance_adjustment_item()
returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare v_type text;
begin
    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(old.ledger_id) then
        return old;
    end if;
    if tg_op = 'DELETE'
       and current_user = 'postgres'
       and current_setting('kuranote.purge_deleted_flow', true) = 'on'
       and exists (
           select 1 from public.transaction_record r
           where r.id = old.transaction_record_id and r.status = 'deleted'
       ) then
        return old;
    end if;
 select type into v_type from public.transaction_record where id=coalesce(new.transaction_record_id,old.transaction_record_id);
 if v_type='balance_adjustment' then
  if tg_op <> 'INSERT' or current_user <> 'postgres' then
   raise exception 'transaction_type_invalid' using errcode='22023',detail='transaction_type_invalid';
  end if;
  if new.category_id is not null or new.special_status is not null or new.balance_delta=0 or new.amount<>abs(new.balance_delta)
     or exists(select 1 from public.transaction_item where transaction_record_id=new.transaction_record_id) then
   raise exception 'items_invalid' using errcode='22023',detail='items_invalid';
  end if;
 end if;
 return coalesce(new,old);
end;
$$;

-- 撤回期限内的操作（改前 / 改后快照）里出现了这个 id：撤回时可能要用到，不能删。
create or replace function public.ledger_id_in_undoable_activity(p_ledger_id uuid, p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    select exists (
        select 1
        from public.ledger_activity a
        join public.ledger_activity_target t on t.activity_id = a.id
        where a.ledger_id = p_ledger_id
          and a.created_at >= now() - make_interval(days => public.ledger_activity_undo_days())
          and (
              t.target_id = p_id
              or strpos(coalesce(t.before::text, ''), p_id::text) > 0
              or strpos(coalesce(t.after::text, ''), p_id::text) > 0
          )
    );
$$;

-- 定期记账规则的内容（商家、分类、账户）里用到了这个 id。
create or replace function public.ledger_id_in_recurring_entry(p_ledger_id uuid, p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    select exists (
        select 1
        from public.recurring_entry e
        where e.ledger_id = p_ledger_id
          and strpos(e.template::text, p_id::text) > 0
    );
$$;

create or replace function public.purge_deleted_ledger_data()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_cutoff timestamptz := now() - make_interval(days => public.ledger_activity_undo_days());
    v_row record;
    v_deleted boolean;
    v_records integer := 0;
    v_aliases integer := 0;
    v_merchants integer := 0;
    v_tags integer := 0;
    v_categories integer := 0;
    v_accounts integer := 0;
    v_failed integer := 0;
begin
    perform set_config('kuranote.purge_deleted_flow', 'on', true);

    -- 1. 删除满 7 天的记录。
    for v_row in
        select r.id, r.ledger_id
        from public.transaction_record r
        where r.status = 'deleted'
          and r.deleted_at < v_cutoff
          and not exists (
              select 1
              from public.transaction_item ti
              where ti.transaction_record_id = r.id
                and (
                    exists (select 1 from public.transaction_item_refund_link l
                            where ti.id in (l.refunded_item_id, l.refund_income_item_id))
                    or exists (select 1 from public.transaction_item_reimbursement_link l
                               where ti.id in (l.target_expense_item_id, l.reimbursement_income_item_id))
                )
          )
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id) then
            continue;
        end if;
        begin
            delete from public.transaction_payment where transaction_record_id = v_row.id;
            delete from public.transaction_item where transaction_record_id = v_row.id;
            delete from public.transaction_record where id = v_row.id;
            v_records := v_records + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    -- 2. 删除满 7 天的别名（商家本身还在用的）。
    for v_row in
        select ma.id, m.ledger_id
        from public.merchant_alias ma
        join public.merchant m on m.id = ma.merchant_id
        where ma.is_archived
          and ma.archived_at < v_cutoff
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id) then
            continue;
        end if;
        begin
            delete from public.merchant_alias where id = v_row.id;
            v_aliases := v_aliases + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    -- 3. 商家：没有记录、定期记账、可撤回的操作用到。别名与分类关联一起删。
    for v_row in
        select m.id, m.ledger_id
        from public.merchant m
        where m.is_archived
          and m.archived_at < v_cutoff
          and not exists (select 1 from public.transaction_record r where r.merchant_id = m.id)
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id)
           or public.ledger_id_in_recurring_entry(v_row.ledger_id, v_row.id)
           or exists (
               select 1 from public.merchant_alias ma
               where ma.merchant_id = v_row.id
                 and public.ledger_id_in_undoable_activity(v_row.ledger_id, ma.id)
           ) then
            continue;
        end if;
        begin
            delete from public.merchant_alias where merchant_id = v_row.id;
            delete from public.merchant where id = v_row.id;
            delete from public.ledger_entity_activity_state
            where target_type = 'merchant' and target_id = v_row.id;
            v_merchants := v_merchants + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    -- 4. 商家分类：删除时已去掉与商家的关联。
    for v_row in
        select mt.id, mt.ledger_id
        from public.merchant_tags mt
        where mt.is_archived
          and mt.archived_at < v_cutoff
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id) then
            continue;
        end if;
        begin
            delete from public.merchant_tags where id = v_row.id;
            delete from public.ledger_entity_activity_state
            where target_type = 'merchant_tag' and target_id = v_row.id;
            v_tags := v_tags + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    -- 5. 分类：先删小分类，大分类等下面的小分类都删掉后再删。
    loop
        v_deleted := false;
        for v_row in
            select c.id, c.ledger_id
            from public.category c
            where c.is_archived
              and c.archived_at < v_cutoff
              and not exists (select 1 from public.category child where child.parent_id = c.id)
              and not exists (select 1 from public.transaction_item ti where ti.category_id = c.id)
              and not exists (select 1 from public.budget b where b.category_id = c.id)
        loop
            if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id)
               or public.ledger_id_in_recurring_entry(v_row.ledger_id, v_row.id) then
                continue;
            end if;
            begin
                delete from public.category where id = v_row.id;
                delete from public.ledger_entity_activity_state
                where target_type = 'category' and target_id = v_row.id;
                v_categories := v_categories + 1;
                v_deleted := true;
            exception when others then
                v_failed := v_failed + 1;
            end;
        end loop;
        exit when not v_deleted;
    end loop;

    -- 6. 账户：没有记录、定期记账、可撤回的操作用到。持有人是账户自身的设定，一起删。
    for v_row in
        select a.id, a.ledger_id
        from public.account a
        where a.is_archived
          and a.archived_at < v_cutoff
          and not exists (select 1 from public.transaction_item ti where ti.account_id = a.id)
          and not exists (select 1 from public.transaction_payment p where p.account_id = a.id)
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id)
           or public.ledger_id_in_recurring_entry(v_row.ledger_id, v_row.id) then
            continue;
        end if;
        begin
            delete from public.account_holder where account_id = v_row.id;
            delete from public.account where id = v_row.id;
            delete from public.ledger_entity_activity_state
            where target_type = 'account' and target_id = v_row.id;
            v_accounts := v_accounts + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    return jsonb_build_object(
        'records', v_records,
        'aliases', v_aliases,
        'merchants', v_merchants,
        'merchantTags', v_tags,
        'categories', v_categories,
        'accounts', v_accounts,
        'failed', v_failed
    );
end;
$$;

revoke all on function public.ledger_id_in_undoable_activity(uuid, uuid) from public, anon, authenticated;
revoke all on function public.ledger_id_in_recurring_entry(uuid, uuid) from public, anon, authenticated;
revoke all on function public.purge_deleted_ledger_data() from public, anon, authenticated;
grant execute on function public.purge_deleted_ledger_data() to service_role;

-- 每天的清理：先彻底删除满 7 天的数据，再清操作记录的快照（7 天）与整条（90 天）。
create or replace function public.cleanup_ledger_activity()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_purged jsonb;
    v_cleared integer;
    v_deleted integer;
begin
    v_purged := public.purge_deleted_ledger_data();

    update public.ledger_activity_target t
    set before = null, after = null
    from public.ledger_activity a
    where a.id = t.activity_id
      and a.created_at < now() - make_interval(days => public.ledger_activity_undo_days())
      and (t.before is not null or t.after is not null);
    get diagnostics v_cleared = row_count;

    delete from public.ledger_activity a
    where a.created_at < now() - interval '90 days';
    get diagnostics v_deleted = row_count;

    return jsonb_build_object('cleared', v_cleared, 'deleted', v_deleted, 'purged', v_purged);
end;
$$;

commit;
