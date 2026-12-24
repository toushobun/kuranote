-- 操作记录（#1324）：定期记账的改前改后写出具体内容（日期规则、金额、商家、账户、分类、备注），
-- 替代只比较是否改过的摘要值；筛选单独分出「定期记账」。
begin;

create or replace function public.ledger_setting_activity_snapshot(p_target_type text, p_target_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    select case p_target_type
        when 'ledger' then (
            select jsonb_build_object(
                'name', l.name,
                'baseCurrency', l.base_currency,
                'specialStatusEnabled', l.transaction_item_special_status_enabled,
                'multiAccountPaymentEnabled', l.multi_account_payment_enabled
            )
            from public.ledger l
            where l.id = p_target_id and l.setup_status = 'completed'
        )
        when 'member' then (
            select jsonb_build_object(
                'userId', lm.user_id,
                'role', lm.role,
                'status', lm.status,
                'name', coalesce(setting.display_name, au.display_name)
            )
            from public.ledger_member lm
            left join public.app_user au on au.id = lm.user_id
            left join public.ledger_member_display_setting setting
              on setting.ledger_id = lm.ledger_id and setting.user_id = lm.user_id
            where lm.id = p_target_id
        )
        when 'invite' then (
            select jsonb_build_object(
                'role', li.role,
                'status', case
                    when li.accepted_at is not null then 'accepted'
                    when li.revoked_at is not null then 'revoked'
                    else 'pending'
                end,
                'name', p.display_name
            )
            from public.ledger_invite li
            left join public.ledger_placeholder_member p on p.id = li.placeholder_id
            where li.id = p_target_id
        )
        -- 定期记账：生成起始日（关掉再开时自动调整）不算修改。记什么只保留列表 / 详情要显示的摘要。
        when 'recurring' then (
            select jsonb_build_object(
                'name', e.name,
                'enabled', e.enabled,
                'dueAction', e.due_action,
                'autoTime', to_char(e.auto_time, 'HH24:MI'),
                'endDate', e.end_date,
                'schedule', jsonb_build_object(
                    'frequency', e.frequency,
                    'dayRule', e.day_rule,
                    'dayOfMonth', e.day_of_month,
                    'month', e.month,
                    'weekday', e.weekday,
                    'holidayShift', e.holiday_shift,
                    'holidayCountry', e.holiday_country,
                    'startDate', e.start_date,
                    'endDate', e.end_date
                ),
                'content', jsonb_build_object(
                    'type', e.template ->> 'type',
                    'merchantId', e.template -> 'merchantId',
                    'accountId', coalesce(
                        e.template -> 'accountId',
                        e.template -> 'payments' -> 0 -> 'accountId'
                    ),
                    'targetAccountId', e.template -> 'transferTargetAccountId',
                    'amount', case
                        when e.template ->> 'type' = 'transfer' then e.template -> 'transferAmount'
                        else (
                            select to_jsonb(coalesce(sum((i ->> 'amount')::numeric), 0))
                            from jsonb_array_elements(coalesce(e.template -> 'items', '[]'::jsonb)) i
                        )
                    end,
                    'categoryIds', (
                        select coalesce(jsonb_agg(i -> 'categoryId'), '[]'::jsonb)
                        from jsonb_array_elements(coalesce(e.template -> 'items', '[]'::jsonb)) i
                    ),
                    'note', e.template -> 'note'
                )
            )
            from public.recurring_entry e
            where e.id = p_target_id
        )
    end;
$$;

create or replace function public.ledger_activity_filter_group(p_target_type text)
returns text
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select case
        when p_target_type = 'import' then 'transaction_record'
        when p_target_type in ('member', 'invite') then 'ledger'
        else p_target_type
    end;
$$;

-- 已有规则：快照换成新格式（只写操作记录的快照表），之后的修改按新格式比较。
update public.ledger_entity_activity_state s
set snapshot = public.ledger_setting_activity_snapshot('recurring', s.target_id)
where s.target_type = 'recurring'
  and exists (select 1 from public.recurring_entry e where e.id = s.target_id);

commit;
