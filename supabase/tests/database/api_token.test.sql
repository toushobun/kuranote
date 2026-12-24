-- #1402：API 令牌表只能由本人查看、新建与作废；令牌认证函数只给 service_role，
-- 作废、过期、不再是账本成员的令牌都认证失败；经令牌写入的操作记录带上令牌 ID。
begin;

set local search_path = public, extensions;

select plan(17);

select set_config(
    'request.jwt.claims',
    json_build_object('sub', '00000000-0000-4000-8000-000000000031', 'role', 'authenticated')::text,
    true
);

set local role authenticated;

select lives_ok(
    $$insert into public.api_token (user_id, ledger_id, name, token_hash, token_prefix, can_write)
      values ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000032',
              'GPT', repeat('a', 64), 'kn_aaaaa', true)$$,
    '本人可以给自己所在的账本生成令牌'
);

select throws_ok(
    $$insert into public.api_token (user_id, ledger_id, name, token_hash, token_prefix)
      values ('00000000-0000-4000-8000-000000000034', '00000000-0000-4000-8000-000000000032',
              'GPT', repeat('b', 64), 'kn_bbbbb')$$,
    '42501',
    null,
    '不能替别人生成令牌'
);

select throws_ok(
    $$insert into public.api_token (user_id, ledger_id, name, token_hash, token_prefix)
      values ('00000000-0000-4000-8000-000000000031', gen_random_uuid(),
              'GPT', repeat('c', 64), 'kn_ccccc')$$,
    '42501',
    null,
    '不能给不属于自己的账本生成令牌'
);

select throws_ok(
    $$insert into public.api_token (user_id, ledger_id, name, token_hash, token_prefix, expires_at)
      values ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000032',
              'GPT', repeat('d', 64), 'kn_ddddd', now() - interval '1 day')$$,
    '42501',
    null,
    '不能生成已经过期的令牌'
);

select throws_ok(
    $$select token_hash from public.api_token$$,
    '42501',
    null,
    '网页里读不到令牌哈希'
);

select throws_ok(
    $$update public.api_token set can_write = false$$,
    '42501',
    null,
    '不能改令牌权限，只能作废'
);

select throws_ok(
    $$select * from public.authenticate_api_token(repeat('a', 64))$$,
    '42501',
    null,
    '登录用户不能调用令牌认证函数'
);

reset role;
set local role anon;

select throws_ok(
    $$select * from public.authenticate_api_token(repeat('a', 64))$$,
    '42501',
    null,
    '未登录也不能调用令牌认证函数'
);

reset role;
set local role service_role;

select results_eq(
    $$select user_id, ledger_id, can_write from public.authenticate_api_token(repeat('a', 64))$$,
    $$values ('00000000-0000-4000-8000-000000000031'::uuid, '00000000-0000-4000-8000-000000000032'::uuid, true)$$,
    '有效令牌认证成功，返回用户、账本与权限'
);

select is(
    (select count(*) from public.authenticate_api_token(repeat('f', 64))),
    0::bigint,
    '不存在的令牌认证失败'
);

reset role;

select isnt(
    (select last_used_at from public.api_token where token_hash = repeat('a', 64)),
    null,
    '认证成功后记下上次使用时间'
);

-- 经令牌签发的 JWT 带 api_token_id，操作记录自动带上令牌 ID。
select set_config(
    'request.jwt.claims',
    json_build_object(
        'sub', '00000000-0000-4000-8000-000000000031',
        'role', 'authenticated',
        'api_token_id', (select id from public.api_token where token_hash = repeat('a', 64))
    )::text,
    true
);

insert into public.ledger_activity (ledger_id, actor_user_id, tx_id)
values ('00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000031', '1'::xid8);

select is(
    (select api_token_id from public.ledger_activity where tx_id = '1'::xid8),
    (select id from public.api_token where token_hash = repeat('a', 64)),
    '经令牌写入的操作记录带上令牌 ID'
);

select set_config(
    'request.jwt.claims',
    json_build_object('sub', '00000000-0000-4000-8000-000000000031', 'role', 'authenticated')::text,
    true
);

insert into public.ledger_activity (ledger_id, actor_user_id, tx_id)
values ('00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000031', '2'::xid8);

select is(
    (select api_token_id from public.ledger_activity where tx_id = '2'::xid8),
    null,
    '网页登录写入的操作记录不带令牌 ID'
);

select set_config('test.api_token_id', id::text, true)
from public.api_token
where token_hash = repeat('a', 64);

set local role authenticated;

select lives_ok(
    $$update public.api_token set revoked_at = now() where id = current_setting('test.api_token_id')::uuid$$,
    '本人可以作废令牌'
);

reset role;
set local role service_role;

select is(
    (select count(*) from public.authenticate_api_token(repeat('a', 64))),
    0::bigint,
    '作废后的令牌认证失败'
);

reset role;

insert into public.api_token (user_id, ledger_id, name, token_hash, token_prefix, expires_at, created_at)
values
    ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000032',
     '过期', repeat('e', 64), 'kn_eeeee', now() - interval '1 minute', now() - interval '1 day'),
    ('00000000-0000-4000-8000-000000000034', '00000000-0000-4000-8000-000000000032',
     '已退出', repeat('9', 64), 'kn_99999', null, now());

update public.ledger_member
set status = 'removed', removed_at = now(), removed_by = '00000000-0000-4000-8000-000000000031'
where ledger_id = '00000000-0000-4000-8000-000000000032'
  and user_id = '00000000-0000-4000-8000-000000000034';

set local role service_role;

select is(
    (select count(*) from public.authenticate_api_token(repeat('e', 64))),
    0::bigint,
    '过期的令牌认证失败'
);

select is(
    (select count(*) from public.authenticate_api_token(repeat('9', 64))),
    0::bigint,
    '已不是账本成员时令牌认证失败'
);

reset role;

select * from finish();

rollback;
