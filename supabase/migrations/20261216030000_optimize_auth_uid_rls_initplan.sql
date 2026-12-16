-- Issue #1171：让不依赖当前行的 auth.uid() 通过 InitPlan 计算。

drop policy app_user_select_self_or_same_ledger_member on public.app_user;

create policy app_user_select_self_or_same_ledger_member
on public.app_user
for select
to authenticated
using (
    id = (select auth.uid())
    or
    (
        public.current_app_user_is_active()
        and exists (
            select 1
            from public.ledger_member lm_self
            join public.ledger_member lm_target
              on lm_target.ledger_id = lm_self.ledger_id
            where lm_self.user_id = (select auth.uid())
              and lm_self.status = 'active'
              and lm_target.user_id = app_user.id
              and lm_target.status = 'active'
        )
    )
);

drop policy app_user_update_self on public.app_user;

create policy app_user_update_self
on public.app_user
for update
to authenticated
using (
    id = (select auth.uid())
    and public.current_app_user_is_active()
)
with check (
    id = (select auth.uid())
    and status = 'active'
);

drop policy ledger_member_select_same_ledger_or_self on public.ledger_member;

create policy ledger_member_select_same_ledger_or_self
on public.ledger_member
for select
to authenticated
using (
    user_id = (select auth.uid())
    or public.current_user_is_active_ledger_member(ledger_id)
);

drop policy ledger_member_accept_own_invitation on public.ledger_member;

create policy ledger_member_accept_own_invitation
on public.ledger_member
for update
to authenticated
using (
    user_id = (select auth.uid())
    and status = 'invited'
    and public.current_app_user_is_active()
)
with check (
    user_id = (select auth.uid())
    and status = 'active'
    and joined_at is not null
    and removed_at is null
    and removed_by is null
    and public.current_app_user_is_active()
);

drop policy ledger_member_insert_admin on public.ledger_member;

create policy ledger_member_insert_admin
on public.ledger_member
for insert
to authenticated
with check (
    public.current_user_can_manage_ledger(ledger_id)
    and role in ('admin', 'member', 'viewer')
    and status = 'invited'
    and invited_by = (select auth.uid())
);

drop policy account_holder_select_active_ledger_member on public.account_holder;

create policy account_holder_select_active_ledger_member
on public.account_holder
for select
using (
    exists (
        select 1
        from public.ledger_member lm
        join public.app_user au on au.id = lm.user_id
        where lm.ledger_id = account_holder.ledger_id
          and lm.user_id = (select auth.uid())
          and lm.status = 'active'
          and au.status = 'active'
    )
);

drop policy transaction_record_insert_writer on public.transaction_record;

create policy transaction_record_insert_writer
on public.transaction_record
for insert
to authenticated
with check (
    public.current_user_can_write_ledger(transaction_record.ledger_id)
    and transaction_record.status = 'active'
    and transaction_record.created_by = (select auth.uid())
    and (
        transaction_record.merchant_id is null
        or exists (
            select 1
            from public.merchant m
            where m.id = transaction_record.merchant_id
              and m.ledger_id = transaction_record.ledger_id
              and m.is_archived = false
        )
    )
);

drop policy transaction_record_update_authorized on public.transaction_record;

create policy transaction_record_update_authorized
on public.transaction_record
for update
to authenticated
using (
    public.current_user_can_mutate_transaction(
        transaction_record.ledger_id,
        transaction_record.id
    )
)
with check (
    public.current_user_can_mutate_transaction(
        transaction_record.ledger_id,
        transaction_record.id
    )
    and (
        transaction_record.created_by is not distinct from (select auth.uid())
        or public.current_user_can_manage_ledger(transaction_record.ledger_id)
    )
);
