-- Local member display color seed data.

begin;

insert into public.ledger_member_display_setting (
    id,
    ledger_id,
    user_id,
    display_color,
    created_by,
    updated_by
)
values
    ('00000000-0000-4000-8000-000000000081', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000031', 'sky', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000082', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000034', 'sakura', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031')
on conflict (ledger_id, user_id) do update
set
    display_color = excluded.display_color,
    updated_by = excluded.updated_by,
    updated_at = now();

-- The household ledger is created by seed.sql after migrations have already run,
-- so seed its default merchant tags explicitly before creating merchant-tag links.
insert into public.merchant_tags (
    ledger_id,
    name,
    icon,
    sort_order,
    created_by
)
select
    '00000000-0000-4000-8000-000000000032'::uuid,
    defaults.name,
    defaults.icon,
    defaults.sort_order,
    '00000000-0000-4000-8000-000000000031'::uuid
from (
    values
        ('超市', 'supermarket', 0),
        ('便利店', 'convenience-store', 1),
        ('餐饮', 'dining', 2),
        ('百货店', 'department-store', 3),
        ('电商', 'parcel', 4),
        ('旅行', 'airplane', 5),
        ('通讯', 'telecom', 6),
        ('生活', 'home', 7)
) defaults(name, icon, sort_order)
where exists (
    select 1
    from public.ledger
    where id = '00000000-0000-4000-8000-000000000032'
)
and not exists (
    select 1
    from public.merchant_tags
    where ledger_id = '00000000-0000-4000-8000-000000000032'
      and is_archived = false
      and lower(name) = lower(defaults.name)
);

-- Merchant tag associations for local merchant-list and design verification.
with seed_merchant_tags(merchant_id, tag_name) as (
    values
        ('00000000-0000-4000-8000-000000001001'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001001'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001002'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001003'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001004'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001004'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001005'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001006'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001007'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001008'::uuid, '电商'),
        ('00000000-0000-4000-8000-000000001008'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001009'::uuid, '电商'),
        ('00000000-0000-4000-8000-000000001010'::uuid, '旅行'),
        ('00000000-0000-4000-8000-000000001012'::uuid, '便利店'),
        ('00000000-0000-4000-8000-000000001012'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001013'::uuid, '便利店'),
        ('00000000-0000-4000-8000-000000001013'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001014'::uuid, '便利店'),
        ('00000000-0000-4000-8000-000000001014'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001015'::uuid, '便利店'),
        ('00000000-0000-4000-8000-000000001015'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001017'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001018'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001019'::uuid, '旅行'),
        ('00000000-0000-4000-8000-000000001020'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001024'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001024'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001025'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001026'::uuid, '旅行'),
        ('00000000-0000-4000-8000-000000001028'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001034'::uuid, '通讯'),
        ('00000000-0000-4000-8000-000000001036'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001036'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001037'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001037'::uuid, '电商'),
        ('00000000-0000-4000-8000-000000001039'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001039'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001040'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001040'::uuid, '生活')
)
insert into public.merchant_tag_links (merchant_id, tag_id)
select seed_merchant_tags.merchant_id, merchant_tags.id
from seed_merchant_tags
join public.merchant
  on merchant.id = seed_merchant_tags.merchant_id
 and merchant.ledger_id = '00000000-0000-4000-8000-000000000032'
join public.merchant_tags
  on merchant_tags.ledger_id = merchant.ledger_id
 and merchant_tags.name = seed_merchant_tags.tag_name
 and merchant_tags.is_archived = false
on conflict (merchant_id, tag_id) do nothing;

-- Transaction list seed data for local infinite scroll verification.
with seed_records as (
    select
        series_index,
        ('00000000-0000-4000-8000-' || lpad((900000 + series_index)::text, 12, '0'))::uuid as record_id,
        ('00000000-0000-4000-8000-' || lpad((910000 + series_index)::text, 12, '0'))::uuid as item_id,
        case when series_index % 10 = 0 then 'income' else 'expense' end as transaction_type,
        case when series_index % 10 = 0 then '00000000-0000-4000-8000-000000005002'::uuid else (array[
            '00000000-0000-4000-8000-000000005021'::uuid,
            '00000000-0000-4000-8000-000000005022'::uuid,
            '00000000-0000-4000-8000-000000005023'::uuid,
            '00000000-0000-4000-8000-000000005029'::uuid,
            '00000000-0000-4000-8000-000000005040'::uuid,
            '00000000-0000-4000-8000-000000005082'::uuid
        ])[((series_index - 1) % 6) + 1] end as category_id,
        case when series_index % 10 = 0 then '00000000-0000-4000-8000-000000001021'::uuid else (array[
            '00000000-0000-4000-8000-000000001001'::uuid,
            '00000000-0000-4000-8000-000000001012'::uuid,
            '00000000-0000-4000-8000-000000001013'::uuid,
            '00000000-0000-4000-8000-000000001008'::uuid,
            '00000000-0000-4000-8000-000000001010'::uuid,
            '00000000-0000-4000-8000-000000001033'::uuid
        ])[((series_index - 1) % 6) + 1] end as merchant_id,
        (array[
            '00000000-0000-4000-8000-000000000041'::uuid,
            '00000000-0000-4000-8000-000000000043'::uuid,
            '00000000-0000-4000-8000-000000000045'::uuid,
            '00000000-0000-4000-8000-000000000047'::uuid
        ])[((series_index - 1) % 4) + 1] as account_id,
        case when series_index % 10 = 0 then 260000::numeric(14,2) else (300 + ((series_index * 137) % 9000))::numeric(14,2) end as amount,
        ('2026-06-05 12:00:00+09'::timestamptz - (series_index * interval '6 hours')) as transaction_at
    from generate_series(1, 100) as series_index
)
insert into public.transaction_record (
    id,
    ledger_id,
    type,
    status,
    transaction_at,
    merchant_id,
    title,
    note,
    discount_amount,
    discount_allocation_method,
    created_by,
    created_at,
    updated_by,
    updated_at
)
select
    record_id,
    '00000000-0000-4000-8000-000000000032',
    transaction_type,
    'active',
    transaction_at,
    merchant_id,
    null,
    'Infinite scroll 模拟记账 #' || series_index,
    0,
    'none',
    '00000000-0000-4000-8000-000000000031',
    transaction_at,
    '00000000-0000-4000-8000-000000000031',
    transaction_at
from seed_records
on conflict (id) do update
set
    type = excluded.type,
    status = excluded.status,
    transaction_at = excluded.transaction_at,
    merchant_id = excluded.merchant_id,
    note = excluded.note,
    updated_by = excluded.updated_by,
    updated_at = excluded.updated_at;

with seed_records as (
    select
        series_index,
        ('00000000-0000-4000-8000-' || lpad((900000 + series_index)::text, 12, '0'))::uuid as record_id,
        ('00000000-0000-4000-8000-' || lpad((910000 + series_index)::text, 12, '0'))::uuid as item_id,
        case when series_index % 10 = 0 then 'income' else 'expense' end as transaction_type,
        case when series_index % 10 = 0 then '00000000-0000-4000-8000-000000005002'::uuid else (array[
            '00000000-0000-4000-8000-000000005021'::uuid,
            '00000000-0000-4000-8000-000000005022'::uuid,
            '00000000-0000-4000-8000-000000005023'::uuid,
            '00000000-0000-4000-8000-000000005029'::uuid,
            '00000000-0000-4000-8000-000000005040'::uuid,
            '00000000-0000-4000-8000-000000005082'::uuid
        ])[((series_index - 1) % 6) + 1] end as category_id,
        (array[
            '00000000-0000-4000-8000-000000000041'::uuid,
            '00000000-0000-4000-8000-000000000043'::uuid,
            '00000000-0000-4000-8000-000000000045'::uuid,
            '00000000-0000-4000-8000-000000000047'::uuid
        ])[((series_index - 1) % 4) + 1] as account_id,
        case when series_index % 10 = 0 then 260000::numeric(14,2) else (300 + ((series_index * 137) % 9000))::numeric(14,2) end as amount,
        ('2026-06-05 12:00:00+09'::timestamptz - (series_index * interval '6 hours')) as transaction_at
    from generate_series(1, 100) as series_index
),
seeded_items as (
insert into public.transaction_item (
    id,
    ledger_id,
    transaction_record_id,
    category_id,
    amount,
    discount_amount,
    balance_delta,
    note,
    sort_order,
    created_by,
    created_at,
    updated_by,
    updated_at
)
select
    item_id,
    '00000000-0000-4000-8000-000000000032',
    record_id,
    category_id,
    amount,
    0,
    null,
    null,
    0,
    '00000000-0000-4000-8000-000000000031',
    transaction_at,
    '00000000-0000-4000-8000-000000000031',
    transaction_at
from seed_records
on conflict (id) do update
set
    category_id = excluded.category_id,
    amount = excluded.amount,
    updated_by = excluded.updated_by,
    updated_at = excluded.updated_at
returning id
)
-- 普通记录明细不保存账户，付款账户登记到测试辅助表后重建付款明细。
insert into tests.normal_item_payment_account (transaction_item_id, account_id)
select item_id, account_id
from seed_records
on conflict (transaction_item_id) do update
set account_id = excluded.account_id;

select tests.sync_normal_transaction_payments(array(
    select ('00000000-0000-4000-8000-' || lpad((900000 + series_index)::text, 12, '0'))::uuid
    from generate_series(1, 100) as series_index
));

-- 初始余额已包含在交易中，只汇总有效交易，避免重复累加。
-- 普通记录取付款明细，转账 / 余额调整取明细（transaction_account_movement）。
with account_balance_deltas as (
    select
        a.id as account_id,
        (coalesce(sum(m.balance_delta) filter (where tr.status = 'active'), 0)::numeric(14,2)) - a.current_balance as balance_delta
    from public.account a
    left join public.transaction_account_movement m
        on m.account_id = a.id
       and m.ledger_id = a.ledger_id
    left join public.transaction_record tr on tr.id = m.transaction_record_id
    where a.ledger_id = '00000000-0000-4000-8000-000000000032'
    group by a.id, a.current_balance
)
select public.apply_account_balance_delta(
    '00000000-0000-4000-8000-000000000032',
    account_id,
    balance_delta,
    '00000000-0000-4000-8000-000000000031'
)
from account_balance_deltas
where balance_delta <> 0;

commit;
