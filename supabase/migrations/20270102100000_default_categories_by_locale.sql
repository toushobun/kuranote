-- #1148 多语言：新建账本时的默认分类、默认商家标签用建账时的界面语言。
-- 界面语言由应用服务端随每个请求放在请求头 x-app-locale 里（与 x-client-request-id 相同的做法），
-- 没有请求头（测试、种子数据、后台任务）时按简体中文，和以前一样。
-- 只影响之后新建的账本；已有账本的分类名是用户的数据，不改。

create or replace function public.request_locale()
returns text
language sql
stable
set search_path to 'pg_catalog', 'pg_temp'
as $$
    select case v.locale when 'ja' then 'ja' when 'en' then 'en' else 'zh-CN' end
    from (
        select nullif(current_setting('request.headers', true), '')::json ->> 'x-app-locale' as locale
    ) v;
$$;

revoke all on function public.request_locale() from public, anon, authenticated, service_role;

comment on function public.request_locale() is
    '本次请求的界面语言（zh-CN / ja / en），取自请求头 x-app-locale，没有时为 zh-CN。';

-- 读请求头，所以从 immutable 改为 stable；返回列不变，调用方不用改。
-- 小分类的 parent_name 用同一语言的大分类名，initialize_ledger_default_categories 按名字挂到大分类下。
create or replace function public.ledger_default_categories()
returns table(category_type text, parent_name text, name text, icon_name text, color text, sort_order integer)
language sql
stable
set search_path to 'pg_catalog', 'pg_temp'
as $$
    with base(category_type, parent_zh, name_zh, name_ja, name_en, icon_name, color, sort_order) as (
        values
        ('income', null, '工资收入', '給与収入', 'Salary', 'income', '#D1FAE5', 10),
        ('income', null, '其他收入', 'その他の収入', 'Other income', 'expense', '#DBEAFE', 20),
        ('expense', null, '饮食', '食費', 'Food', 'dining', '#FEE2E2', 30),
        ('expense', null, '住房', '住まい', 'Housing', 'home', '#FEF3C7', 40),
        ('expense', null, '出行', '交通', 'Transport', 'train', '#A5F3FC', 50),
        ('expense', null, '穿衣', '衣服・美容', 'Clothing & beauty', 'dress', '#E9D5FF', 60),
        ('expense', null, '玩耍', '娯楽', 'Entertainment', 'game', '#FCE7F3', 70),
        ('expense', null, '医疗', '医療', 'Medical', 'medicine', '#FED7AA', 80),
        ('expense', null, '教育', '教育', 'Education', 'books', '#BFDBFE', 90),
        ('expense', null, '通讯', '通信', 'Communication', 'electronics', '#DDD6FE', 100),
        ('expense', null, '人情', '交際費', 'Social & gifts', 'social-gift', '#BBF7D0', 110),
        ('expense', null, '金融', '税・保険', 'Taxes & insurance', 'cash', '#FDE68A', 120),
        ('income', '工资收入', '工资', '給与', 'Wages', 'cash', '#D1FAE5', 10),
        ('income', '工资收入', '奖金', '賞与', 'Bonus', 'gift', '#D1FAE5', 20),
        ('income', '工资收入', '职务手当', '職務手当', 'Position allowance', 'work', '#D1FAE5', 30),
        ('income', '工资收入', '资格手当', '資格手当', 'Qualification allowance', 'bonus', '#D1FAE5', 50),
        ('income', '工资收入', '住房手当', '住宅手当', 'Housing allowance', 'home', '#D1FAE5', 60),
        ('income', '工资收入', '通勤手当', '通勤手当', 'Commuting allowance', 'train', '#D1FAE5', 70),
        ('income', '工资收入', '结婚手当', '結婚手当', 'Marriage allowance', 'wedding', '#D1FAE5', 80),
        ('income', '其他收入', '理财收益', '運用益', 'Investment income', 'investment', '#DBEAFE', 10),
        ('income', '其他收入', '活动返现', 'キャンペーン還元', 'Promotion cashback', 'work', '#DBEAFE', 20),
        ('income', '其他收入', '其他收入', 'その他の収入', 'Other income', 'income', '#DBEAFE', 40),
        ('income', '其他收入', '退押金', '敷金返還', 'Deposit refund', 'deposit', '#DBEAFE', 50),
        ('income', '其他收入', '現金還元', '現金還元', 'Cash rebate', 'cash', '#DBEAFE', 60),
        ('income', '其他收入', '利息スーパーフウツ', '普通預金利息', 'Savings interest', 'bank', '#DBEAFE', 70),
        ('income', '其他收入', 'デビットキャンペン', 'デビットキャンペーン', 'Debit card promotion', 'gift', '#DBEAFE', 80),
        ('income', '其他收入', '退税', '税金還付', 'Tax refund', 'tax', '#DBEAFE', 90),
        ('expense', '饮食', '做饭食材/调料', '食材・調味料', 'Groceries', 'groceries', '#FEE2E2', 10),
        ('expense', '饮食', '便当', '弁当', 'Bento', 'bento', '#FEE2E2', 20),
        ('expense', '饮食', '外食', '外食', 'Eating out', 'noodles', '#FEE2E2', 30),
        ('expense', '饮食', '水果', '果物', 'Fruit', 'fruit', '#FEE2E2', 40),
        ('expense', '饮食', '零食', 'お菓子', 'Snacks', 'snack', '#FEE2E2', 50),
        ('expense', '饮食', '饮料', '飲み物', 'Drinks', 'juice', '#FEE2E2', 60),
        ('expense', '饮食', '外卖', 'デリバリー', 'Delivery', 'delivery', '#FEE2E2', 70),
        ('expense', '住房', '房租', '家賃', 'Rent', 'home', '#FEF3C7', 10),
        ('expense', '住房', '物业费', '管理費', 'Management fee', 'apartment', '#FEF3C7', 20),
        ('expense', '住房', '水', '水道', 'Water', 'water', '#FEF3C7', 30),
        ('expense', '住房', '电', '電気', 'Electricity', 'electricity', '#FEF3C7', 40),
        ('expense', '住房', '煤气', 'ガス', 'Gas', 'gas-fire', '#FEF3C7', 50),
        ('expense', '住房', '日常用品', '日用品', 'Household goods', 'toiletries', '#FEF3C7', 60),
        ('expense', '住房', '家具', '家具', 'Furniture', 'furniture', '#FEF3C7', 70),
        ('expense', '住房', '家电', '家電', 'Appliances', 'appliance', '#FEF3C7', 80),
        ('expense', '住房', '人工费', '工事・修理費', 'Repairs & labor', 'home-repair', '#FEF3C7', 90),
        ('expense', '住房', '宿舍费', '寮費', 'Dormitory fee', 'dormitory', '#FEF3C7', 100),
        ('expense', '出行', 'JR地铁公交', '電車・バス', 'Train & bus', 'train', '#A5F3FC', 10),
        ('expense', '出行', '高铁大巴新干线', '新幹線・高速バス', 'Bullet train & coach', 'bullet-train', '#A5F3FC', 20),
        ('expense', '出行', '飞机票', '航空券', 'Flights', 'airplane', '#A5F3FC', 30),
        ('expense', '出行', '船票', '船', 'Ferry', 'ship', '#A5F3FC', 40),
        ('expense', '出行', '打车', 'タクシー', 'Taxi', 'taxi', '#A5F3FC', 50),
        ('expense', '出行', '租车', 'レンタカー', 'Car rental', 'car', '#A5F3FC', 60),
        ('expense', '出行', '油费', 'ガソリン代', 'Fuel', 'gas', '#A5F3FC', 70),
        ('expense', '出行', '过路费', '高速料金', 'Tolls', 'road', '#A5F3FC', 80),
        ('expense', '出行', '停车费', '駐車場代', 'Parking', 'parking', '#A5F3FC', 90),
        ('expense', '出行', '保养', '車の整備', 'Car maintenance', 'car-maintenance', '#A5F3FC', 100),
        ('expense', '出行', '共享单车', 'シェアサイクル', 'Bike share', 'bicycle', '#A5F3FC', 110),
        ('expense', '出行', '自行车用品', '自転車用品', 'Bike supplies', 'repair-tools', '#A5F3FC', 120),
        ('expense', '穿衣', '上衣', 'トップス', 'Tops', 'shirt', '#E9D5FF', 10),
        ('expense', '穿衣', '下裤', 'ボトムス', 'Bottoms', 'pants', '#E9D5FF', 20),
        ('expense', '穿衣', '鞋子', '靴', 'Shoes', 'shoes', '#E9D5FF', 30),
        ('expense', '穿衣', '内衣裤', '下着', 'Underwear', 'underwear', '#E9D5FF', 40),
        ('expense', '穿衣', '饰品', 'アクセサリー', 'Accessories', 'jewelry', '#E9D5FF', 50),
        ('expense', '穿衣', '美容美发', '美容院', 'Hair & beauty salon', 'hair-salon', '#E9D5FF', 60),
        ('expense', '穿衣', '化妆品', '化粧品', 'Cosmetics', 'cosmetics', '#E9D5FF', 70),
        ('expense', '穿衣', '护肤品', 'スキンケア', 'Skincare', 'toiletries', '#E9D5FF', 80),
        ('expense', '玩耍', '游戏', 'ゲーム', 'Games', 'game', '#FCE7F3', 10),
        ('expense', '玩耍', '纪念品', 'お土産・記念品', 'Souvenirs', 'gift', '#FCE7F3', 20),
        ('expense', '玩耍', '钓鱼', '釣り', 'Fishing', 'fishing', '#FCE7F3', 30),
        ('expense', '玩耍', '门票', '入場券', 'Tickets', 'ticket', '#FCE7F3', 40),
        ('expense', '玩耍', 'KTV', 'カラオケ', 'Karaoke', 'karaoke', '#FCE7F3', 50),
        ('expense', '玩耍', '旅行服务费', '旅行代金', 'Travel services', 'travel', '#FCE7F3', 60),
        ('expense', '玩耍', '酒店费', '宿泊費', 'Hotels', 'hotel', '#FCE7F3', 70),
        ('expense', '玩耍', '结婚', '結婚', 'Wedding', 'wedding', '#FCE7F3', 80),
        ('expense', '玩耍', '换汇手续费', '両替手数料', 'Currency exchange fees', 'exchange', '#FCE7F3', 90),
        ('expense', '医疗', '药费', '薬代', 'Medicine', 'medicine', '#FED7AA', 10),
        ('expense', '医疗', '检查费', '検査費', 'Medical checkups', 'hospital', '#FED7AA', 20),
        ('expense', '医疗', '治疗费', '治療費', 'Treatment', 'treatment', '#FED7AA', 30),
        ('expense', '医疗', '保健品', 'サプリメント', 'Supplements', 'wellness', '#FED7AA', 40),
        ('expense', '教育', '网课', 'オンライン講座', 'Online courses', 'online-course', '#BFDBFE', 10),
        ('expense', '教育', '资料费', '教材費', 'Study materials', 'reading', '#BFDBFE', 20),
        ('expense', '教育', '打印费', '印刷代', 'Printing', 'printing', '#BFDBFE', 30),
        ('expense', '教育', '学费报名费', '学費・受験料', 'Tuition & exam fees', 'education', '#BFDBFE', 40),
        ('expense', '通讯', 'APP订阅费', 'アプリ・サブスク', 'App subscriptions', 'subscription', '#DDD6FE', 10),
        ('expense', '通讯', '话费', '携帯料金', 'Phone bill', 'phone', '#DDD6FE', 20),
        ('expense', '通讯', '网费', 'ネット料金', 'Internet', 'internet', '#DDD6FE', 30),
        ('expense', '通讯', '快递费', '送料', 'Shipping', 'parcel', '#DDD6FE', 40),
        ('expense', '通讯', '电子数码', '電子機器', 'Electronics', 'electronics', '#DDD6FE', 50),
        ('expense', '人情', '份子钱', 'ご祝儀・香典', 'Gift money', 'gift', '#BBF7D0', 10),
        ('expense', '人情', '特产', '手土産', 'Local specialties', 'souvenir', '#BBF7D0', 20),
        ('expense', '人情', '小费', 'チップ', 'Tips', 'coin', '#BBF7D0', 30),
        ('expense', '金融', '厚生年金', '厚生年金', 'Employee pension', 'cash', '#FDE68A', 10),
        ('expense', '金融', '国民年金', '国民年金', 'National pension', 'cash', '#FDE68A', 20),
        ('expense', '金融', '健康保险', '健康保険', 'Health insurance', 'hospital', '#FDE68A', 30),
        ('expense', '金融', '雇佣保险', '雇用保険', 'Employment insurance', 'insurance', '#FDE68A', 40),
        ('expense', '金融', '个人所得税', '所得税', 'Income tax', 'tax', '#FDE68A', 50),
        ('expense', '金融', '子育支援金', '子育て支援金', 'Childcare support levy', 'baby', '#FDE68A', 60),
        ('expense', '金融', '自行车保险', '自転車保険', 'Bicycle insurance', 'bicycle', '#FDE68A', 70),
        ('expense', '金融', '罚款', '罰金', 'Fines', 'fine', '#FDE68A', 80),
        ('expense', '金融', '故乡纳税', 'ふるさと納税', 'Furusato tax donation', 'furusato-tax', '#FDE68A', 90),
        ('expense', '金融', '办事手续费', '各種手数料', 'Service fees', 'bank', '#FDE68A', 100)
    ),
    localized as (
        select
            b.*,
            case public.request_locale()
                when 'ja' then b.name_ja
                when 'en' then b.name_en
                else b.name_zh
            end as localized_name
        from base b
    )
    select
        child.category_type,
        parent.localized_name,
        child.localized_name,
        child.icon_name,
        child.color,
        child.sort_order
    from localized child
    left join localized parent
      on child.parent_zh is not null
     and parent.parent_zh is null
     and parent.category_type = child.category_type
     and parent.name_zh = child.parent_zh;
$$;

create or replace function public.initialize_ledger_default_data(p_ledger_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'pg_temp'
as $$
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
        select
            case public.request_locale()
                when 'ja' then t.name_ja
                when 'en' then t.name_en
                else t.name_zh
            end as name,
            t.icon,
            t.sort_order
        from (
            values
            ('超市', 'スーパー', 'Supermarkets', 'supermarket', 0),
            ('便利店', 'コンビニ', 'Convenience stores', 'convenience-store', 1),
            ('餐饮', '飲食', 'Dining', 'dining', 2),
            ('百货店', '百貨店', 'Department stores', 'department-store', 3),
            ('电商', 'ネット通販', 'Online shopping', 'parcel', 4),
            ('旅行', '旅行', 'Travel', 'airplane', 5),
            ('通讯', '通信', 'Telecom', 'telecom', 6),
            ('生活', '生活', 'Living', 'home', 7)
        ) t(name_zh, name_ja, name_en, icon, sort_order)
    ) defaults
    where not exists (
        select 1
        from public.merchant_tags mt
        where mt.ledger_id = p_ledger_id
          and mt.is_archived = false
          and lower(mt.name) = lower(defaults.name)
    );
end;
$$;
