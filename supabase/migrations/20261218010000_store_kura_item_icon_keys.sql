-- #1223 分类 / 商家分类图标改存 KuraNote 图标 key（如 dining），分类名称去掉 emoji 前缀。
-- 现有数据按 #1150 的 emoji→图标对照回填；对照不到的用默认图标。

create temporary table kura_item_icon_by_emoji (
    emoji text primary key,
    icon text not null
) on commit drop;

insert into kura_item_icon_by_emoji (emoji, icon)
values
    ('🍜', 'noodles'),
    ('🍱', 'bento'),
    ('🍞', 'bread'),
    ('🍔', 'burger'),
    ('🍕', 'pizza'),
    ('🍣', 'sushi'),
    ('☕', 'coffee'),
    ('🧃', 'juice'),
    ('🍰', 'dessert'),
    ('🍎', 'fruit'),
    ('🥬', 'groceries'),
    ('🍿', 'snack'),
    ('🛵', 'delivery'),
    ('🛍️', 'shopping-bag'),
    ('👗', 'dress'),
    ('👕', 'shirt'),
    ('👖', 'pants'),
    ('👟', 'shoes'),
    ('🩲', 'underwear'),
    ('💍', 'jewelry'),
    ('💇', 'hair-salon'),
    ('💄', 'cosmetics'),
    ('🧴', 'toiletries'),
    ('📱', 'electronics'),
    ('🎁', 'gift'),
    ('🚄', 'bullet-train'),
    ('🚌', 'bus'),
    ('🚗', 'car'),
    ('🚕', 'taxi'),
    ('🚲', 'bicycle'),
    ('✈️', 'airplane'),
    ('🚢', 'ship'),
    ('⛽', 'gas'),
    ('🛣️', 'road'),
    ('🅿️', 'parking'),
    ('🔩', 'car-maintenance'),
    ('🛠️', 'repair-tools'),
    ('🏢', 'apartment'),
    ('🛋️', 'furniture'),
    ('📺', 'appliance'),
    ('💡', 'lighting'),
    ('⚡', 'electricity'),
    ('💧', 'water'),
    ('🔥', 'gas-fire'),
    ('🧹', 'cleaning'),
    ('🔧', 'home-repair'),
    ('🏫', 'dormitory'),
    ('👶', 'baby'),
    ('🐱', 'pet'),
    ('🌱', 'plant'),
    ('🎮', 'game'),
    ('🎣', 'fishing'),
    ('🎫', 'ticket'),
    ('🎤', 'karaoke'),
    ('🗺️', 'travel'),
    ('🏨', 'hotel'),
    ('💒', 'wedding'),
    ('🎬', 'movie'),
    ('🎵', 'music'),
    ('📷', 'camera'),
    ('🏋️', 'fitness'),
    ('🏥', 'hospital'),
    ('💉', 'treatment'),
    ('🌿', 'wellness'),
    ('📚', 'books'),
    ('💻', 'online-course'),
    ('📖', 'reading'),
    ('🖨️', 'printing'),
    ('🎓', 'education'),
    ('💸', 'expense'),
    ('📈', 'investment'),
    ('💱', 'exchange'),
    ('🧾', 'bill'),
    ('🤝', 'social-gift'),
    ('💼', 'work'),
    ('📄', 'reimbursement'),
    ('🏅', 'bonus'),
    ('🔑', 'deposit'),
    ('🏛️', 'tax'),
    ('📋', 'insurance'),
    ('🪙', 'coin'),
    ('⚠️', 'fine'),
    ('🗾', 'furusato-tax'),
    ('📁', 'default'),
    ('⭐', 'favorite'),
    ('📌', 'pin'),
    ('📝', 'note'),
    ('🔔', 'reminder'),
    ('❤️', 'like'),
    ('📲', 'subscription'),
    ('☎️', 'phone'),
    ('🌐', 'internet'),
    ('📦', 'parcel'),
    ('🎀', 'souvenir'),
    ('🏧', 'transfer-fee'),
    ('🎭', 'group-entertainment'),
    ('🧩', 'group-other'),
    ('🏬', 'department-store'),
    ('🔌', 'electronics-store'),
    ('📶', 'telecom'),
    ('🏷️', 'tag-default'),
    ('🍽️', 'dining'),
    ('🍚', 'food'),
    ('🍴', 'dining'),
    ('🛒', 'supermarket'),
    ('🚃', 'train'),
    ('🏠', 'home'),
    ('💊', 'medicine'),
    ('💰', 'income'),
    ('💴', 'cash'),
    ('🏦', 'bank'),
    ('💳', 'credit-card'),
    ('🏪', 'convenience-store');

-- 回填期间跳过系统分类保护、管理权限等业务触发器（迁移以表所有者执行）。
alter table public.category disable trigger user;
alter table public.merchant_tags disable trigger user;

alter table public.category drop constraint category_icon_name_check;

update public.category c
   set name = coalesce(
           nullif(
               case
                   when c.icon_name is not null
                    and left(btrim(c.name), length(c.icon_name)) = c.icon_name
                   then btrim(substr(btrim(c.name), length(c.icon_name) + 1))
                   else btrim(c.name)
               end,
               ''
           ),
           btrim(c.name)
       ),
       icon_name = case c.system_key
           when 'refund' then 'refund'
           when 'special_income' then 'special-income'
           else coalesce(
               (select i.icon from kura_item_icon_by_emoji i where i.emoji = btrim(c.icon_name)),
               'default'
           )
       end;

alter table public.category
    alter column icon_name set default 'default',
    alter column icon_name set not null,
    add constraint category_icon_name_check
        check (icon_name ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(icon_name) <= 100);

alter table public.merchant_tags drop constraint merchant_tags_icon_check;

update public.merchant_tags mt
   set icon = coalesce(
       (select i.icon from kura_item_icon_by_emoji i where i.emoji = btrim(mt.icon)),
       'tag-default'
   );

alter table public.merchant_tags
    add constraint merchant_tags_icon_check
        check (icon ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(icon) <= 32);

alter table public.category enable trigger user;
alter table public.merchant_tags enable trigger user;

-- 保留名称：名称不再带 emoji 前缀，直接按名称判断。
CREATE OR REPLACE FUNCTION "public"."guard_system_category"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
  v_parent_key text;
  v_normalized_name text;
  v_allow_system_write boolean :=
    current_user = 'postgres'
    and current_setting('app.allow_system_category_write', true) = 'true';
begin
  if tg_op = 'DELETE' then
    -- 删除整个账本由既有的受控 RPC 执行，不能被系统分类防线阻断。
    if public.ledger_deletion_allows_delete(old.ledger_id) then
      return old;
    end if;
    if old.system_key is not null then
      raise exception 'category_system_locked'
        using errcode = '22023', detail = 'category_system_locked';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.system_key is not null then
    -- 排序可以改变，但系统分类的身份、名称、图标及归档等业务字段不可改变。
    if (to_jsonb(new) - array['sort_order', 'updated_at', 'updated_by'])
       is distinct from
       (to_jsonb(old) - array['sort_order', 'updated_at', 'updated_by']) then
      raise exception 'category_system_locked'
        using errcode = '22023', detail = 'category_system_locked';
    end if;
    return new;
  end if;

  if new.system_key is not null and not v_allow_system_write then
    raise exception 'category_system_locked'
      using errcode = '22023', detail = 'category_system_locked';
  end if;

  if new.parent_id is not null then
    select c.system_key into v_parent_key
      from public.category c
     where c.id = new.parent_id
       and c.ledger_id = new.ledger_id;
    if v_parent_key = 'transfer_fee' then
      raise exception 'category_system_parent_locked' using errcode = '22023', detail = 'category_system_parent_locked';
    end if;
    if v_parent_key = 'special_income'
       and coalesce(new.system_key, '') not in ('refund', 'reimbursement') then
      raise exception 'category_system_parent_locked'
        using errcode = '22023', detail = 'category_system_parent_locked';
    end if;
  end if;

  if new.system_key is not null then
    if (new.system_key = 'transfer_fee' and (new.type <> 'expense' or new.parent_id is not null))
       or (new.system_key <> 'transfer_fee' and new.type <> 'income')
       or (new.system_key = 'special_income' and new.parent_id is not null)
       or (new.system_key in ('refund', 'reimbursement')
           and (new.parent_id is null or v_parent_key is distinct from 'special_income')) then
      raise exception 'category_system_invalid'
        using errcode = '22023', detail = 'category_system_invalid';
    end if;
  else
    v_normalized_name := btrim(new.name);
    if v_normalized_name in ('特殊收入', '退款', '报销', '手续费')
       and (tg_op = 'INSERT' or v_normalized_name is distinct from btrim(old.name)) then
      raise exception 'category_name_reserved'
        using errcode = '22023', detail = 'category_name_reserved';
    end if;
  end if;

  return new;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."ledger_default_categories"() RETURNS TABLE("category_type" "text", "parent_name" "text", "name" "text", "icon_name" "text", "color" "text", "sort_order" integer)
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select *
    from (
        values
        ('income', null, '工资收入', 'income', '#D1FAE5', 10),
        ('income', null, '其他收入', 'expense', '#DBEAFE', 20),
        ('expense', null, '饮食', 'dining', '#FEE2E2', 30),
        ('expense', null, '住房', 'home', '#FEF3C7', 40),
        ('expense', null, '出行', 'train', '#A5F3FC', 50),
        ('expense', null, '穿衣', 'dress', '#E9D5FF', 60),
        ('expense', null, '玩耍', 'game', '#FCE7F3', 70),
        ('expense', null, '医疗', 'medicine', '#FED7AA', 80),
        ('expense', null, '教育', 'books', '#BFDBFE', 90),
        ('expense', null, '通讯', 'electronics', '#DDD6FE', 100),
        ('expense', null, '人情', 'social-gift', '#BBF7D0', 110),
        ('expense', null, '金融', 'cash', '#FDE68A', 120),
        ('income', '工资收入', '工资', 'cash', '#D1FAE5', 10),
        ('income', '工资收入', '奖金', 'gift', '#D1FAE5', 20),
        ('income', '工资收入', '职务手当', 'work', '#D1FAE5', 30),
        ('income', '工资收入', '资格手当', 'bonus', '#D1FAE5', 50),
        ('income', '工资收入', '住房手当', 'home', '#D1FAE5', 60),
        ('income', '工资收入', '通勤手当', 'train', '#D1FAE5', 70),
        ('income', '工资收入', '结婚手当', 'wedding', '#D1FAE5', 80),
        ('income', '其他收入', '理财收益', 'investment', '#DBEAFE', 10),
        ('income', '其他收入', '活动返现', 'work', '#DBEAFE', 20),
        ('income', '其他收入', '其他收入', 'income', '#DBEAFE', 40),
        ('income', '其他收入', '退押金', 'deposit', '#DBEAFE', 50),
        ('income', '其他收入', '現金還元', 'cash', '#DBEAFE', 60),
        ('income', '其他收入', '利息スーパーフウツ', 'bank', '#DBEAFE', 70),
        ('income', '其他收入', 'デビットキャンペン', 'gift', '#DBEAFE', 80),
        ('income', '其他收入', '退税', 'tax', '#DBEAFE', 90),
        ('expense', '饮食', '做饭食材/调料', 'groceries', '#FEE2E2', 10),
        ('expense', '饮食', '便当', 'bento', '#FEE2E2', 20),
        ('expense', '饮食', '外食', 'noodles', '#FEE2E2', 30),
        ('expense', '饮食', '水果', 'fruit', '#FEE2E2', 40),
        ('expense', '饮食', '零食', 'snack', '#FEE2E2', 50),
        ('expense', '饮食', '饮料', 'juice', '#FEE2E2', 60),
        ('expense', '饮食', '外卖', 'delivery', '#FEE2E2', 70),
        ('expense', '住房', '房租', 'home', '#FEF3C7', 10),
        ('expense', '住房', '物业费', 'apartment', '#FEF3C7', 20),
        ('expense', '住房', '水', 'water', '#FEF3C7', 30),
        ('expense', '住房', '电', 'electricity', '#FEF3C7', 40),
        ('expense', '住房', '煤气', 'gas-fire', '#FEF3C7', 50),
        ('expense', '住房', '日常用品', 'toiletries', '#FEF3C7', 60),
        ('expense', '住房', '家具', 'furniture', '#FEF3C7', 70),
        ('expense', '住房', '家电', 'appliance', '#FEF3C7', 80),
        ('expense', '住房', '人工费', 'home-repair', '#FEF3C7', 90),
        ('expense', '住房', '宿舍费', 'dormitory', '#FEF3C7', 100),
        ('expense', '出行', 'JR地铁公交', 'train', '#A5F3FC', 10),
        ('expense', '出行', '高铁大巴新干线', 'bullet-train', '#A5F3FC', 20),
        ('expense', '出行', '飞机票', 'airplane', '#A5F3FC', 30),
        ('expense', '出行', '船票', 'ship', '#A5F3FC', 40),
        ('expense', '出行', '打车', 'taxi', '#A5F3FC', 50),
        ('expense', '出行', '租车', 'car', '#A5F3FC', 60),
        ('expense', '出行', '油费', 'gas', '#A5F3FC', 70),
        ('expense', '出行', '过路费', 'road', '#A5F3FC', 80),
        ('expense', '出行', '停车费', 'parking', '#A5F3FC', 90),
        ('expense', '出行', '保养', 'car-maintenance', '#A5F3FC', 100),
        ('expense', '出行', '共享单车', 'bicycle', '#A5F3FC', 110),
        ('expense', '出行', '自行车用品', 'repair-tools', '#A5F3FC', 120),
        ('expense', '穿衣', '上衣', 'shirt', '#E9D5FF', 10),
        ('expense', '穿衣', '下裤', 'pants', '#E9D5FF', 20),
        ('expense', '穿衣', '鞋子', 'shoes', '#E9D5FF', 30),
        ('expense', '穿衣', '内衣裤', 'underwear', '#E9D5FF', 40),
        ('expense', '穿衣', '饰品', 'jewelry', '#E9D5FF', 50),
        ('expense', '穿衣', '美容美发', 'hair-salon', '#E9D5FF', 60),
        ('expense', '穿衣', '化妆品', 'cosmetics', '#E9D5FF', 70),
        ('expense', '穿衣', '护肤品', 'toiletries', '#E9D5FF', 80),
        ('expense', '玩耍', '游戏', 'game', '#FCE7F3', 10),
        ('expense', '玩耍', '纪念品', 'gift', '#FCE7F3', 20),
        ('expense', '玩耍', '钓鱼', 'fishing', '#FCE7F3', 30),
        ('expense', '玩耍', '门票', 'ticket', '#FCE7F3', 40),
        ('expense', '玩耍', 'KTV', 'karaoke', '#FCE7F3', 50),
        ('expense', '玩耍', '旅行服务费', 'travel', '#FCE7F3', 60),
        ('expense', '玩耍', '酒店费', 'hotel', '#FCE7F3', 70),
        ('expense', '玩耍', '结婚', 'wedding', '#FCE7F3', 80),
        ('expense', '玩耍', '换汇手续费', 'exchange', '#FCE7F3', 90),
        ('expense', '医疗', '药费', 'medicine', '#FED7AA', 10),
        ('expense', '医疗', '检查费', 'hospital', '#FED7AA', 20),
        ('expense', '医疗', '治疗费', 'treatment', '#FED7AA', 30),
        ('expense', '医疗', '保健品', 'wellness', '#FED7AA', 40),
        ('expense', '教育', '网课', 'online-course', '#BFDBFE', 10),
        ('expense', '教育', '资料费', 'reading', '#BFDBFE', 20),
        ('expense', '教育', '打印费', 'printing', '#BFDBFE', 30),
        ('expense', '教育', '学费报名费', 'education', '#BFDBFE', 40),
        ('expense', '通讯', 'APP订阅费', 'subscription', '#DDD6FE', 10),
        ('expense', '通讯', '话费', 'phone', '#DDD6FE', 20),
        ('expense', '通讯', '网费', 'internet', '#DDD6FE', 30),
        ('expense', '通讯', '快递费', 'parcel', '#DDD6FE', 40),
        ('expense', '通讯', '电子数码', 'electronics', '#DDD6FE', 50),
        ('expense', '人情', '份子钱', 'gift', '#BBF7D0', 10),
        ('expense', '人情', '特产', 'souvenir', '#BBF7D0', 20),
        ('expense', '人情', '小费', 'coin', '#BBF7D0', 30),
        ('expense', '金融', '厚生年金', 'cash', '#FDE68A', 10),
        ('expense', '金融', '国民年金', 'cash', '#FDE68A', 20),
        ('expense', '金融', '健康保险', 'hospital', '#FDE68A', 30),
        ('expense', '金融', '雇佣保险', 'insurance', '#FDE68A', 40),
        ('expense', '金融', '个人所得税', 'tax', '#FDE68A', 50),
        ('expense', '金融', '子育支援金', 'baby', '#FDE68A', 60),
        ('expense', '金融', '自行车保险', 'bicycle', '#FDE68A', 70),
        ('expense', '金融', '罚款', 'fine', '#FDE68A', 80),
        ('expense', '金融', '故乡纳税', 'furusato-tax', '#FDE68A', 90),
        ('expense', '金融', '办事手续费', 'bank', '#FDE68A', 100)
    ) as default_category(category_type, parent_name, name, icon_name, color, sort_order);
$$;

CREATE OR REPLACE FUNCTION "public"."initialize_ledger_system_categories"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
  v_root_id uuid;
begin
  perform set_config('app.allow_system_category_write', 'true', true);

  insert into public.category (
    ledger_id, parent_id, type, name, icon_name, color,
    system_key, sort_order, created_by, updated_by
  )
  values (
    p_ledger_id, null, 'income', '特殊收入', 'special-income', '#DBEAFE',
    'special_income', 30, p_user_id, p_user_id
  )
  on conflict (ledger_id, system_key) where system_key is not null do nothing;

  select id into strict v_root_id
    from public.category
   where ledger_id = p_ledger_id and system_key = 'special_income';

  insert into public.category (
    ledger_id, parent_id, type, name, icon_name, color,
    system_key, sort_order, created_by, updated_by
  )
  values
    (p_ledger_id, v_root_id, 'income', '退款', 'refund', '#DBEAFE',
     'refund', 10, p_user_id, p_user_id),
    (p_ledger_id, v_root_id, 'income', '报销', 'reimbursement', '#DBEAFE',
     'reimbursement', 20, p_user_id, p_user_id)
  on conflict (ledger_id, system_key) where system_key is not null do nothing;

  insert into public.category (ledger_id,parent_id,type,name,icon_name,color,system_key,sort_order,created_by,updated_by)
  values (p_ledger_id,null,'expense','手续费','transfer-fee','#FDE68A','transfer_fee',99999,p_user_id,p_user_id)
  on conflict (ledger_id,system_key) where system_key is not null do nothing;

  perform set_config('app.allow_system_category_write', 'false', true);
end;
$$;

CREATE OR REPLACE FUNCTION "public"."get_or_create_transfer_fee_category"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare v_id uuid;
begin
  perform set_config('app.allow_system_category_write','true',true);
  insert into public.category(ledger_id,parent_id,type,name,icon_name,color,system_key,sort_order,created_by,updated_by)
  values(p_ledger_id,null,'expense','手续费','transfer-fee','#FDE68A','transfer_fee',99999,p_user_id,p_user_id)
  on conflict (ledger_id,system_key) where system_key is not null do nothing;
  select c.id into strict v_id from public.category c where c.ledger_id=p_ledger_id and c.system_key='transfer_fee';
  perform set_config('app.allow_system_category_write','false',true);
  return v_id;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."initialize_ledger_default_data"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    perform public.initialize_ledger_default_data_without_merchant_tags(
        p_ledger_id,
        p_user_id
    );

    insert into public.merchant_tags (
        ledger_id, name, icon, sort_order, created_by
    )
    select p_ledger_id, defaults.name, defaults.icon, defaults.sort_order, p_user_id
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
    where not exists (
        select 1
        from public.merchant_tags mt
        where mt.ledger_id = p_ledger_id
          and mt.is_archived = false
          and lower(mt.name) = lower(defaults.name)
    );
end;
$$;
