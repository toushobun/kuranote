import { PGlite } from "https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.6.4/dist/index.js";
import { pgcrypto } from "https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.6.4/dist/contrib/pgcrypto.js";
import { pg_trgm } from "https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.6.4/dist/contrib/pg_trgm.js";

const $ = (id) => document.getElementById(id);
const L = "00000000-0000-4000-8000-000000000032";
const U = "00000000-0000-4000-8000-000000000031";
const CAT = "00000000-0000-4000-8000-000000005021";
const ACC = "00000000-0000-4000-8000-000000000041";
const IDB = "idb://kura-speed-test";
const results = [];

const fmt = (ms) =>
  ms >= 1000 ? (ms / 1000).toFixed(1) + " 秒" : Math.round(ms) + " 毫秒";
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function add(label, value, slow = false) {
  results.push([label, value]);
  $("rows").innerHTML = results
    .map(
      ([l, v], i) =>
        `<tr><td>${esc(l)}</td><td class="v${i === results.length - 1 && slow ? " slow" : ""}">${esc(v)}</td></tr>`,
    )
    .join("");
}
function step(title, detail = "", pct = null) {
  $("step").textContent = title;
  $("detail").textContent = detail;
  if (pct !== null) $("prog").style.width = pct + "%";
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function timed(fn) {
  const s = performance.now();
  const v = await fn();
  return [performance.now() - s, v];
}
const asUser = `set role authenticated; select set_config('request.jwt.claims', '{"sub":"${U}","role":"authenticated"}', false);`;

async function idbUsable() {
  try {
    await new Promise((ok, ng) => {
      const r = indexedDB.open("kura-speed-probe");
      r.onsuccess = () => {
        r.result.close();
        ok();
      };
      r.onerror = () => ng(r.error);
    });
    return true;
  } catch {
    return false;
  }
}
async function dropIdb() {
  for (const name of ["/pglite/kura-speed-test", "kura-speed-test"]) {
    await new Promise((r) => {
      try {
        const q = indexedDB.deleteDatabase(name);
        q.onsuccess = q.onerror = q.onblocked = () => r();
      } catch {
        r();
      }
    });
  }
}

async function run() {
  $("go").disabled = true;
  $("copy").disabled = true;
  results.length = 0;
  $("rows").innerHTML = "";
  const n = Number($("n").value);
  add("设备", navigator.userAgent.replace(/^Mozilla\/5\.0 /, "").slice(0, 90));
  const persist = await idbUsable();
  if (persist) await dropIdb();
  try {
    step("1/6 下载并启动数据库", "第一次会下载约 17MB 的运行文件", 3);
    const [tBoot, db] = await timed(() =>
      PGlite.create({
        dataDir: persist ? IDB : undefined,
        relaxedDurability: true,
        extensions: { pgcrypto, pg_trgm },
      }),
    );
    add("启动数据库（含第一次下载）", fmt(tBoot));

    step("2/6 建表和函数", "执行全部 239 个 migration", 10);
    const [tFetch, [schema, seed]] = await timed(() =>
      Promise.all(
        ["schema.sql", "seed.sql"].map((f) => fetch(f).then((r) => r.text())),
      ),
    );
    add("下载建库脚本（约 3MB）", fmt(tFetch));
    const [tSchema] = await timed(() => db.exec(schema));
    add("建好全部表和函数（239 个 migration）", fmt(tSchema));
    const [tSeed] = await timed(() => db.exec(seed));
    add("放入示例账本", fmt(tSeed));

    step(
      `3/6 写入 ${n.toLocaleString()} 笔`,
      "每一笔都经过正式的记账函数（余额、校验都照常算）",
      15,
    );
    const merchants = (
      await db.query(
        `select id from public.merchant where ledger_id=$1 and archived_at is null limit 30`,
        [L],
      )
    ).rows.map((r) => r.id);
    await db.exec(asUser);
    const create = (i) =>
      db.query(
        `select public.create_transaction($1,'expense',$2,$3::jsonb,$4::jsonb,$5,$6)`,
        [
          L,
          new Date(Date.UTC(2024, 0, 1) + i * 3 * 3600e3).toISOString(),
          JSON.stringify([{ amount: 100 + (i % 50) * 37, categoryId: CAT }]),
          JSON.stringify([{ accountId: ACC, amount: 100 + (i % 50) * 37 }]),
          merchants[i % merchants.length],
          i % 7 === 0 ? `备注 测试 ${i} 午饭` : null,
        ],
      );
    const [tOne] = await timed(() => create(0));
    add("记一笔（第一次）", fmt(tOne));
    const s = performance.now();
    await db.exec("begin");
    for (let i = 1; i < n; i++) {
      await create(i);
      if (i % 250 === 0) {
        const el = performance.now() - s;
        step(
          `3/6 写入 ${n.toLocaleString()} 笔`,
          `已写 ${i.toLocaleString()} 笔，约剩 ${fmt((el / i) * (n - i))}`,
          15 + (i / n) * 55,
        );
        await tick();
      }
    }
    await db.exec("commit");
    const tBulk = performance.now() - s;
    add(`连续写入 ${n.toLocaleString()} 笔（像导入）`, fmt(tBulk));
    add("平均每笔", fmt(tBulk / (n - 1)));
    await db.exec("reset role; analyze;" + asUser);

    step("4/6 日常操作", "汇总、搜索、记一笔", 75);
    const q = async (label, sql, params) => {
      const runs = [];
      for (let k = 0; k < 3; k++) {
        const [t] = await timed(() => db.query(sql, params));
        runs.push(t);
        await tick();
      }
      const best = Math.min(...runs);
      add(label, fmt(best), best > 1500);
    };
    const G = `select * from public.load_transaction_group_summaries_with_special_status`;
    const [tAfter] = await timed(() => create(n + 1));
    add(`已有 ${n.toLocaleString()} 笔时记一笔`, fmt(tAfter));
    await q(
      "明细页：全部记录按月汇总",
      `${G}(p_ledger_id=>$1, p_group_by=>'month')`,
      [L],
    );
    await q(
      "统计页：一个月按分类",
      `${G}(p_ledger_id=>$1, p_group_by=>'category', p_date_start=>'2025-06-01', p_date_end=>'2025-07-01', p_limit=>100)`,
      [L],
    );
    await q(
      "统计页：全部记录按分类",
      `${G}(p_ledger_id=>$1, p_group_by=>'category', p_limit=>100)`,
      [L],
    );
    await q(
      "全部记录按商家",
      `${G}(p_ledger_id=>$1, p_group_by=>'merchant', p_limit=>100)`,
      [L],
    );
    await q(
      "搜索「午饭」",
      `${G}(p_ledger_id=>$1, p_group_by=>'month', p_query=>'午饭')`,
      [L],
    );
    await q(
      "首页账户余额",
      `select id, current_balance from public.account where ledger_id=$1`,
      [L],
    );

    if (persist) {
      step("5/6 保存到手机", "写进浏览器存储", 85);
      const [tClose] = await timed(async () => {
        await db.syncToFs();
        await new Promise((r) => setTimeout(r, 300));
        await db.close();
      });
      add("保存到手机并关闭", fmt(tClose));
      step("6/6 重新打开", "模拟下次打开 App", 92);
      const [tReopen, db2] = await timed(() =>
        PGlite.create({ dataDir: IDB, extensions: { pgcrypto, pg_trgm } }),
      );
      add("重新打开数据库", fmt(tReopen));
      const [tFirst, r] = await timed(() =>
        db2.query(
          `select count(*)::int c from public.transaction_record where ledger_id=$1`,
          [L],
        ),
      );
      add(
        `重开后第一次查询（${r.rows[0].c.toLocaleString()} 笔都在）`,
        fmt(tFirst),
      );
      await db2.close();
      try {
        const est = await navigator.storage.estimate();
        add("占用手机空间", (est.usage / 1048576).toFixed(0) + " MB");
      } catch {}
      await dropIdb();
    } else {
      await db.close();
      add("保存与重新打开", "这个页面环境不允许存储，已跳过");
    }
    step("测完了", "点「复制结果」发给我就行", 100);
  } catch (e) {
    add("出错", String(e?.message ?? e).slice(0, 200));
    step("中途出错了", "把结果复制给我，我来看", null);
  }
  $("go").disabled = false;
  $("copy").disabled = false;
}

$("go").addEventListener("click", run);
$("copy").addEventListener("click", async () => {
  const text = results.map(([l, v]) => `${l}：${v}`).join("\n");
  try {
    await navigator.clipboard.writeText(text);
    $("copy").textContent = "已复制";
  } catch {
    $("detail").textContent = "复制不了，请截图发我";
  }
  setTimeout(() => {
    $("copy").textContent = "复制结果";
  }, 1500);
});
