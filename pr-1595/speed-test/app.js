const PG =
  location.hostname === "localhost"
    ? new URL("./pglite", location.href).href
    : "https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.6.4/dist";
const { PGlite } = await import(`${PG}/index.js`);
const { pgcrypto } = await import(`${PG}/contrib/pgcrypto.js`);
const { pg_trgm } = await import(`${PG}/contrib/pg_trgm.js`);

const $ = (id) => document.getElementById(id);
const L = "00000000-0000-4000-8000-000000000032";
const U = "00000000-0000-4000-8000-000000000031";
const CAT = "00000000-0000-4000-8000-000000005021";
const ACC = "00000000-0000-4000-8000-000000000041";
const NAME = "kura-speed-test";
const IDB = `idb://${NAME}`;
const SNAP_DB = "kura-speed-snapshot";
const extensions = { pgcrypto, pg_trgm };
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
  results.push([label, value, slow]);
  $("rows").innerHTML = results
    .map(
      ([l, v, s]) =>
        `<tr><td>${esc(l)}</td><td class="v${s ? " slow" : ""}">${esc(v)}</td></tr>`,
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

const idbRequest = (req) =>
  new Promise((ok, ng) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ng(req.error);
  });
async function idbUsable() {
  try {
    (await idbRequest(indexedDB.open("kura-speed-probe"))).close();
    return true;
  } catch {
    return false;
  }
}
async function clearStorage() {
  for (const name of [`/pglite/${NAME}`, NAME, SNAP_DB]) {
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
async function usageMb() {
  try {
    return (await navigator.storage.estimate()).usage / 1048576;
  } catch {
    return null;
  }
}
// 「整份快照」：数据库只在内存里跑，需要保存时把整个库压缩成一个文件，覆盖存进浏览器。
async function snapStore(mode, value) {
  const open = indexedDB.open(SNAP_DB, 1);
  open.onupgradeneeded = () => open.result.createObjectStore("s");
  const db = await idbRequest(open);
  const tx = db.transaction("s", mode);
  const req =
    value === undefined
      ? tx.objectStore("s").get("db")
      : tx.objectStore("s").put(value, "db");
  const out = await idbRequest(req);
  await new Promise((r) => (tx.oncomplete = r));
  db.close();
  return out;
}
async function saveSnapshot(db) {
  const blob = await db.dumpDataDir("gzip");
  // Safari 的 IndexedDB 存 Blob 不稳定，转成 ArrayBuffer 存。
  await snapStore("readwrite", await blob.arrayBuffer());
  return blob.size;
}
async function openDb(mode, persist, fresh) {
  if (mode === "snap") {
    const buf = fresh || !persist ? null : await snapStore("readonly");
    return PGlite.create({
      extensions,
      ...(buf ? { loadDataDir: new Blob([buf]) } : {}),
    });
  }
  return PGlite.create({
    dataDir: persist ? IDB : undefined,
    relaxedDurability: true,
    extensions,
  });
}
async function flush(db, mode) {
  if (mode === "snap") return saveSnapshot(db);
  await db.syncToFs();
  await new Promise((r) => setTimeout(r, 300));
}

async function run() {
  $("go").disabled = true;
  $("copy").disabled = true;
  results.length = 0;
  $("rows").innerHTML = "";
  const n = Number($("n").value);
  const mode = $("mode").value;
  add("设备", navigator.userAgent.replace(/^Mozilla\/5\.0 /, "").slice(0, 90));
  add("存储方式", mode === "snap" ? "整份快照" : "逐个文件（IndexedDB）");
  const persist = await idbUsable();
  if (persist) await clearStorage();
  const base = await usageMb();
  const space = async (label) => {
    const used = await usageMb();
    if (persist && used !== null && base !== null) {
      add(label, (used - base).toFixed(0) + " MB", used - base > 150);
    }
  };
  try {
    step("1/7 下载并启动数据库", "第一次会下载约 17MB 的运行文件", 3);
    const [tBoot, db] = await timed(() => openDb(mode, persist, true));
    add("启动数据库（含第一次下载）", fmt(tBoot));

    step("2/7 建表和函数", "执行全部 239 个 migration", 10);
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
    await flush(db, mode);
    await space("空间：建好空库后");

    step(`3/7 写入 ${n.toLocaleString()} 笔`, "每一笔都经过正式的记账函数", 15);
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
    const s = performance.now();
    await db.exec("begin");
    for (let i = 1; i < n; i++) {
      await create(i);
      if (i % 250 === 0) {
        const el = performance.now() - s;
        step(
          `3/7 写入 ${n.toLocaleString()} 笔`,
          `已写 ${i.toLocaleString()} 笔，约剩 ${fmt((el / i) * (n - i))}`,
          15 + (i / n) * 50,
        );
        await tick();
      }
    }
    await db.exec("commit");
    const tBulk = performance.now() - s;
    add(`连续写入 ${n.toLocaleString()} 笔（像导入）`, fmt(tBulk));
    add("平均每笔", fmt(tBulk / (n - 1)));
    await db.exec("reset role; analyze;" + asUser);
    const [tFlush, snapBytes] = await timed(() => flush(db, mode));
    add("保存到手机", fmt(tFlush));
    if (snapBytes)
      add("快照文件大小", (snapBytes / 1048576).toFixed(0) + " MB");
    await space(`空间：写入 ${n.toLocaleString()} 笔后`);

    step("4/7 日常记账", "像平时一样一笔一笔记，每笔都保存", 68);
    const daily = [];
    for (let i = 0; i < 30; i++) {
      const [t] = await timed(async () => {
        await create(n + i);
        if (mode === "idb") await db.syncToFs();
      });
      daily.push(t);
      await tick();
    }
    add("平时记一笔（30 笔平均）", fmt(daily.reduce((a, b) => a + b) / 30));
    if (mode === "snap") {
      const [tSnap] = await timed(() => saveSnapshot(db));
      add("记完后保存快照", fmt(tSnap));
    }
    await space("空间：再记 30 笔后");

    step("5/7 日常查询", "汇总、搜索", 75);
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
      "全部记录按商家",
      `${G}(p_ledger_id=>$1, p_group_by=>'merchant', p_limit=>100)`,
      [L],
    );
    await q(
      "搜索「午饭」",
      `${G}(p_ledger_id=>$1, p_group_by=>'month', p_query=>'午饭')`,
      [L],
    );

    if (!persist) {
      await db.close();
      add("保存与重新打开", "这个页面环境不允许存储，已跳过");
    } else {
      step("6/7 重新打开", "模拟下次打开 App", 85);
      await flush(db, mode);
      await db.close();
      const [tReopen, db2] = await timed(() => openDb(mode, persist, false));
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

      if (mode === "idb") {
        step("7/7 整理空间", "把库导出、清掉旧存储、再导回去", 92);
        const [tCompact] = await timed(async () => {
          const blob = await db2.dumpDataDir("gzip");
          await db2.close();
          await clearStorage();
          const db3 = await PGlite.create({
            dataDir: IDB,
            loadDataDir: blob,
            relaxedDurability: true,
            extensions,
          });
          await db3.exec("checkpoint");
          await db3.syncToFs();
          await new Promise((res) => setTimeout(res, 1000));
          await db3.close();
        });
        add("整理空间耗时", fmt(tCompact));
        await space("空间：整理后");
        const db4 = await openDb(mode, persist, false);
        const c = (
          await db4.query(
            `select count(*)::int c from public.transaction_record where ledger_id=$1`,
            [L],
          )
        ).rows[0].c;
        add("整理后数据还在", `${c.toLocaleString()} 笔`);
        await db4.close();
      } else {
        await db2.close();
      }
      await clearStorage();
    }
    step("测完了", "点「复制结果」发给我就行", 100);
  } catch (e) {
    add("出错", String(e?.message ?? e).slice(0, 200), true);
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
