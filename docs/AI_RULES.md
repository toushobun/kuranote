# AI_RULES.md

本文件用于约束 AI Agent 在本仓库中的开发行为。
本项目会在多台设备（Windows / macOS）之间流转，以项目级规则为准。

## 必须先确认的内容

开始任何开发任务前，必须按以下顺序确认规则：

1. 阅读本文件全文。
2. 如果任务对应 GitHub Issue，再阅读当前要处理的目标 Issue。
3. 涉及 `src/internal/**`、`app/api/**` 等后端分层结构或错误处理的任务，再阅读 `docs/backend-rules.md`。Issue #468（后端架构重构父 Issue）已关闭，规则已定型并整理进该文件，不再需要每次任务都去读取其最新正文。

> Issue #1 保留项目背景、技术选型、产品方向等上下文说明，按需参考。
> Issue #90 保留前端骨架历史决策记录，按需参考。
> Issue #468（后端架构重构父 Issue）已于重构完成后关闭，规则已定型并整理进 `docs/backend-rules.md`，不再随迁移进度变化；如需追溯设计决策背景，可按需参考存档正文，但不作为日常任务的必读项。
> 后端业务迁移完成后，业务代码统一归入 `src/internal/<module>/`。不得重新建立顶级 `src/internal/actions`、`services`、`loaders`、`errors`、`validators`、`http` 或 `context` 兼容目录；Next.js 专用行为放入模块 `adapter/next/`，跨模块协作只依赖公开窄 Service Interface。
> `src/internal/<module>/index.ts` 是模块公共契约入口，Router 与 `basePath` 只在 `moduleRegistry.ts` 集中登记。`src/internal/` 外部代码只能通过模块根入口或模块内 `adapter/next/**` 访问业务模块，不得深度导入 Controller、Service、Repository、Schema、errors、entity 或 util 等实现文件。
> 前端与后端相关的核心行为约束均已整理在本文件与 `docs/backend-rules.md` 中，无需每次强制读取 #1 / #90 / #468。

`AGENTS.md`（Codex）与 `CLAUDE.md`（Claude Code）只保留指向本文件的最小说明，二者内容必须保持一致（仅工具名与文件名不同），由 `agentInstructions.test.ts` 校验。新增或修改通用 AI Agent 行为规则统一写入本文件；后端架构模型与统一错误处理的专属规则统一维护在 `docs/backend-rules.md`。不得回退到在 `AGENTS.md` / `CLAUDE.md` 中堆叠规则。

## CodeGraph

如果仓库根目录存在 `.codegraph/`，需要优先使用 CodeGraph 理解或定位代码，再使用 grep/find 或直接读取文件。

- MCP 工具可用时，优先使用 `codegraph_explore` 获取相关符号源码、调用路径和影响范围。工具名称可能以 `mcp__codegraph__` 为前缀，用 ToolSearch 加载。
- 需要读取单个符号或文件时，使用 `codegraph_node`。
- 如果 MCP 工具不可用，可以使用 shell 命令 `codegraph explore "<query>"` 或 `codegraph node <symbol-or-file>`。

## 语言规范

- Issue 正文、PR 正文、PR 描述一律使用中文。
- commit message 使用中文，格式为 `type: 中文说明`，常用类型：`feat / fix / docs / refactor / style / test / chore / perf`。
- 测试文件中的 `it()` 描述一律使用中文，例如：`it("显示错误信息")`。
- 代码注释（行内注释、块注释）一律使用中文。
- 例外：`describe()` 参数使用组件名或文件名等专有名词时保持英文，例如：`describe("RegisterForm")`；HTML / MUI 属性名（`placeholder`、`label`、`href` 等）不翻译；变量名、函数名、类型名保持英文。

## 图标规范

- 静态语义图标优先使用 `@mui/icons-material`。
  - 例如：成功、错误、编辑、删除、添加、日历、账户等。
- 非按钮的加载 / 处理中状态优先使用 `@mui/material/CircularProgress` 或同类 MUI loading 组件。
  - 例如：页面加载、邮箱检查、数据读取。按钮处理状态统一使用 `ActionButton`，不各自插入转圈。
- 不为了统一 import 来源而把 loading 状态改成静态 icon。
- UI 整体固定 MUI 风格，自定义组件需与 MUI 视觉风格保持一致。
- 不引入 MUI 以外的新图标库，除非当前 Issue 明确要求并说明理由。
- 若 MUI 图标库或 MUI loading 组件中无合适方案，需在对应 Issue 或 PR 中说明原因，经人工确认后方可使用其他方案。

## 安全边界

- 浏览器端只允许使用 Supabase anon key。`service_role` key 只能在服务端使用，禁止出现在 Client Component、浏览器 bundle、前端环境变量中。
- 所有业务表必须启用 RLS 后才允许通过前端访问。
- 所有写操作必须在 Server Action / Route Handler 内部重新验证登录状态，以及用户是否以 `active` 成员身份属于目标 `ledger`，不能信任来自客户端的身份信息。
- 所有来自客户端的数据（表单、URL 参数、searchParams、headers）必须在服务端重新校验，不能直接使用。
- 数据访问逻辑优先封装在 server-only 的 Data Access Layer 中，避免敏感逻辑被 Client Component 引入。
- Route Handler 的 `POST / PUT / PATCH / DELETE` 请求需要进行认证、授权与来源校验。使用 cookie 型认证时，写操作需考虑 CSRF 风险，并通过 SameSite、Origin 校验或 CSRF token 等方式处理。
- Cookie 认证的写请求必须复用 `internal/shared/middleware/sameOriginRequest` 进行同源校验，或采用项目后续统一的 CSRF 防护机制，不得各自实现一套判断逻辑。
- 服务端不得自动抓取任意外部 URL。若未来实现外部 URL 抓取（如商家 icon），必须限制协议、校验域名、禁止内网 IP / localhost / metadata address，并处理重定向，单独设计 SSRF 防护后方可实现。

## TypeScript 类型安全

- 禁止使用 `any`。需要表达未知类型时使用 `unknown` 并做类型 narrow。
- 表单状态类型以 `BaseActionState = { error?: string; success?: string }` 为基础扩展，定义在 `src/types/actions.ts`。带 `errorKey` / `successKey` 的状态直接使用或扩展同文件的共享 `ActionState`，失败 / 成功状态由 `internal/shared/adapter/next/actionState` 的 `createErrorState` / `createSuccessState` 生成，不得在各模块重复定义。

## 后端规则（按需阅读）

「统一错误处理」与「后端架构模型」两部分规则位于 `docs/backend-rules.md`，与本文件具有同等约束力。涉及 `src/internal/**`、`app/api/**`、Server Action、Repository / Service / Controller / Router 或错误处理的任务，必须先阅读该文件全文；纯前端 / 样式任务无需阅读。

## GitHub Issue 规则

创建或编辑 GitHub Issue 时，必须遵循以下规则：

- Issue 标题使用 `type: 中文说明` 格式，例如 `fix: 修复账户错误`。
- Issue 正文默认使用中文。
- 新建 Issue 时必须加上对应 label。日常开发 Issue 优先使用以下 label：`enhancement`、`bug`、`refactor`、`test`、`documentation`、`chore`、`performance`。`design` 作为辅助 label 使用，不作为独立 Issue 类型。
- Issue 标题前缀对应的主 label 必须存在：`feat:` → `enhancement`，`fix:` → `bug`，`docs:` → `documentation`，`chore:` → `chore`，`refactor:` → `refactor`，`test:` → `test`，`perf:` → `performance`。在主 label 基础上可按需追加辅助 label，例如 `feat: 新增画面` 必须包含 `enhancement`，也可以追加 `design`、`documentation` 等；`docs: 更新说明` 必须包含 `documentation`，也可以追加其他辅助 label。
- 暂时不要默认使用 `help wanted`、`invalid`、`question`。这些 label 仅在人工明确要求时使用，不作为 AI Agent 创建 Issue 时的常规选择项。
- Label 选择规则：
  - `bug`：问题修复、异常行为、回归缺陷。
  - `enhancement`：新功能、既有功能改善、用户可见能力增强。
  - `documentation`：README、docs、Issue / PR 模板、开发规则等文档变更。
  - `chore`：依赖更新、配置调整、CI、维护作业、非用户可见的杂项整理。
  - `refactor`：不改变既有行为的代码结构调整、组件拆分、职责整理。
  - `test`：测试追加、测试修正、测试基础设施整理。
  - `performance`：加载速度、查询效率、渲染性能、构建效率或运行效率改善。
  - `design`：辅助 label。仅在 `enhancement` 类 Issue 涉及新画面、UI / UX、视觉设计、布局、插图、主题风格等设计工作时追加使用，不单独作为 Issue 主 label。
- 如果一个 Issue 同时涉及多个维度，优先选择最能代表主要目的的 label，可按需追加辅助 label；不要为了凑数添加无关 label。
- Issue 正文格式必须参考 `.github/ISSUE_TEMPLATE/` 下对应类型的模板：
  - 新功能 / 功能改善使用 `.github/ISSUE_TEMPLATE/feature.yml`。
  - Bug 修正 / 问题修复使用 `.github/ISSUE_TEMPLATE/fix.yml`。
  - 重构 / 结构整理使用 `.github/ISSUE_TEMPLATE/refactor.yml`。
  - 测试追加 / 测试整理使用 `.github/ISSUE_TEMPLATE/test.yml`。
  - 文档新增 / 文档修改使用 `.github/ISSUE_TEMPLATE/docs.yml`。
  - 依赖更新 / 配置调整 / 维护作业使用 `.github/ISSUE_TEMPLATE/chore.yml`。
  - 性能改善 / 效率优化使用 `.github/ISSUE_TEMPLATE/performance.yml`。
- 通过 PowerShell 写入 issue body 文件时，必须显式使用 UTF-8 no BOM，避免 GitHub 正文乱码。

## Git / GitHub 工作流程

- 不要直接向 `main` 提交代码。
- 原则上先创建 GitHub Issue，再根据 Issue 创建对应分支。
- 分支命名遵循 `type/issueNumber_brief_description`，例如：
  - `feature/302_new_bill_can_change_account`
  - `fix/192_account_error`
  - `refactor/158_fab_text_color`
- 通过 Claude Code on the web 开发时，执行环境会预分配形如 `claude/xxx` 的分支名，但此命名不符合规范。必须无视预分配名称，按上述规则另建正确命名的分支后再开发。
- 例外：仅修改 AI Agent 规则文件（`docs/AI_RULES.md`、`AGENTS.md`、`CLAUDE.md` 等）的变更，不需要先创建 Issue，也不受上述分支命名约束（可直接使用预分配的 `claude/xxx` 分支），直接创建 PR 即可；PR 正文「对应 Issue」一栏写明“规则修改，无对应 Issue”。
- 保持最小差分，不混入无关重构。
- 同一个 Issue 下，如果多个模块采用完全相同且已经定型的机械模式、模块之间没有耦合，并且拆分后子 PR 因 base 不是 `main` 而无法独立触发 CI，必须合并为一个以 `main` 为 base 的 PR，不得按模块堆叠。
- 只有当后一个改动确实依赖前一个先合并才能验证或避免冲突，并且每个子 PR 都能以 `main` 为 base 独立运行 CI 时，才允许使用堆叠 PR。
- 检查以 PR 上的 GitHub Actions CI 结果为准。本地能运行时，提交前建议先跑 `npm run check`（依次执行 `tsc --noEmit`、`eslint .`、`prettier . --check`、`vitest run --exclude "tests/rsc/**"`），至少对改动文件跑 `prettier --write`，减少 CI 往返；本地环境跑不了时不必另找沙盒（如 Vercel Sandbox）运行，在 PR 正文「测试」中写明未在本地运行即可。
- 将 draft 转为 ready for review 或合并前，PR 上的 CI 必须全部通过；CI 失败时修正后重新推送，不得以「本地已通过」或「本轮暂不以 CI 结果作为处理重点」等说明代替。

## PR 正文规则

创建 PR 时，正文必须遵循 `.github/pull_request_template.md`。

- PR 不需要添加 label。Issue label 规则仅适用于 Issue，除非人工明确要求，否则 AI Agent 不应为 PR 添加 label。
- PR 关联 Issue 时统一使用 `Refs #N`，只建立关联，不触发自动关闭。
- 禁止在 PR 正文中使用 GitHub 自动关闭 Issue 的关键字，包括 `Closes` / `Fixes` / `Resolves` 及其等价形式。

### Issue / PR 关联与关闭规则

- PR merge 与 Issue close 是两个独立步骤。PR merge 后不得自动视为 Issue 已完成，也不得依赖 GitHub 自动关闭关联 Issue。
- PR 自身如果包含 TODO checkbox，在 merge 或手动关闭 PR 前必须全部按实际结果处理；存在未经处理的 checkbox 时禁止 merge / 关闭 PR。
- 关联 Issue 可以在 PR merge 时保留待验收或待回收的 checkbox；这些 checkbox 不因 PR merge 自动视为完成。merge 后必须根据实际合并内容更新对应 checkbox、说明和关联 PR。
- 已完成事项必须有实现、测试、人工验收或明确记录作为依据后才能勾选，禁止为了关闭而虚假勾选。
- 对于不再实施、不适用、拆分到其他 Issue 或改为后续处理的事项，必须先在原正文记录处理结果与去向，再将对应 checkbox 标记为已处理；不得通过删除历史或直接关闭来掩盖剩余事项。
- 涉及 UI、真机、业务流程等人工验收的事项，必须在人工验收通过后再勾选对应验收 checkbox。
- 只要 Issue 仍存在未经处理的 checkbox，就必须保持 open。
- Issue 仅在相关 PR 已 merge（或事项已明确决定不实施 / 转交）、必要自动化验证完成、必要人工验收通过、所有 checkbox 已处理后，由维护者人工关闭。
- closed Issue / PR 不允许残留未经处理的 checkbox。该规则适用于 `completed`、`not planned`、`duplicate` 等任何关闭原因。

PR merge 前后需要回收相关状态：

- merge 前检查 PR 自身的 TODO checkbox 和说明是否已经处理完；关联 Issue 的 post-merge 验收项可以保持未勾选，但不得使用自动关闭关键字。
- merge 前确认 PR 正文通过 `Refs #N` 正确关联 Issue。
- merge 后更新对应 Issue 的 checkbox、状态说明、完成记录、后续事项和关联 PR 链接。
- 如 PR 描述中有 Storybook / 测试说明或 follow-up，merge 后同步更新。
- 完成必要人工验收后，再次确认 Issue 不存在未经处理的 checkbox；满足关闭条件时人工关闭，否则继续保持 open。

## Code Review 规则

Review（包括 review 他人 PR、自查 diff、处理 review 意见）的核心判断标准永远是：**哪种做法让长期维护成本最低**。正确性问题之外，所有取舍都以此为准。

- 每一条 review 意见都必须给出明确结论：**改** 或 **不改**，并附一句基于维护成本的理由。禁止使用“可改可不改”“看情况”“后续再说”“optional”等不下结论的表述，把判断推回给作者。
- 废弃代码（死码、不再被调用的函数 / 组件 / 类型 / 导出、失效的兼容分支、过期的 TODO / 注释、已无对应源文件的测试或 Story 等）：只要能确认已无引用，结论默认是 **删**。保留废弃代码必须说明它仍被谁依赖。
- 可改可不改的代码（命名、写法、结构上的小分歧）：以“改完后是否降低后续维护成本”判断。能减少理解成本、减少分支、减少需要同步修改的位置 → **改**；只是个人风格偏好、改完维护成本不变 → **不改**，并明确写出“不改”，不留悬而未决的意见。
- 重复代码 / 提取公共实现：遵循「实现时的注意事项」中的复用硬性规则（两处以上相同或高度相似实现必须抽取），review 时必须主动检查，不因“只是测试代码”“影响范围小”而放过；同时反向检查是否存在只用一次的过度抽象，此类抽象结论同样是 **改**（内联）。
- 与「外科手术式修改」的关系：review 结论不受“不清理原有死码”的限制，发现即判定；若结论为 **改** 但超出当前 PR 范围，需在 review 结论中写明并拆出 follow-up Issue，而不是降级为“可改可不改”。
- Review 最终输出一份“尽可能减少维护成本”的结果清单：逐条列出问题、结论（改 / 不改）与理由，作者据此直接执行，不需要再次判断。

## API 与 Swagger

- 网页上能做的记账相关操作（新增、修改、删除、批量操作、明细查询 / 筛选 / 搜索、各类设置），都要同时提供 HTTP API，并出现在 Swagger 文档（`/api/docs`，由 `/api/openapi.json` 生成）里。网页本身仍按「后端规则」用 Server Component 直连 Service、Server Action 写入；API 是给外部程序（以后包括 GPT）调用的同一套能力。
- 新功能或给现有功能加新操作时，同一个 PR 内在对应模块的 `router.ts` 增加 Route（新模块要在 `moduleRegistry.ts` 登记），Controller 只调用与 Server Action 相同的 Service，不另写一套业务逻辑。
- 每个 Route 必须写 `tags`（取自 `internal/shared/http/openApiTags.ts`，新分组在那里加）与中文 `summary`，参数或返回不直观时补一句 `description`；请求与响应用 zod schema 声明。
- 按 `ledgerId` 操作账本的接口先用 `internal/shared/http/accessibleLedger` 的 `requireAccessibleLedger` 确认成员资格；写接口挂 `sameOriginMiddleware`，写入成功后调用与 Server Action 相同的 revalidate 函数。
- 新 Route 要登记进 `routeRegistry.test.ts`，并补 Router 测试（成功状态码、参数校验失败 400、Service 调用参数）。
- API 令牌（`Authorization: Bearer`，给 GPT 等外部程序用）只能调用 `internal/apiToken/util/apiTokenRouteScope.ts` 白名单里的接口，并且只能操作令牌所属账本；外部程序也需要的新接口要加进白名单（写明 ledgerId 的位置、是否需要「可记账」、operationId），记录可以新增、修改和删除单条，分类可以新增、修改和删除单个，批量删除、账本设置、成员与令牌管理等接口不加。白名单同时决定 GPT 用精简文档 `/api/openapi-gpt.json` 的内容（最多 30 个接口）。

## 依赖管理

- 能用 MUI、Supabase 或现有依赖解决的，禁止引入新 npm 包。
- 确实需要新增包时，必须在对应 Issue 或 PR 中说明理由，经人工确认后方可执行 `npm install`。

## 当前前端骨架方针

- 测试框架继续使用 Vitest。
- 不进行 Jest 迁移。
- 前端继续使用 Atomic Design。
- 不新增 `features/` 目录。
- 不新增 `containers/` 目录。
- 业务组件继续放在 `organisms` 下，并按业务模块归属管理，例如：
  - `organisms/dashboard/`
  - `organisms/accounts/`
  - `organisms/merchants/`
- 复杂业务组件优先采用「组件 + hook」结构。
- Theme 本期只支持 light mode。
- 不实现 dark mode。

## 视觉方向

- KuraNote 是家庭共享的生活记录工具，不是企业后台，也不是强金融工具。
- 页面优先采用浅色背景、柔和卡片、适中信息密度。
- 移动端优先，按钮、表单、列表项需要适合手指点击。
- Dashboard 和统计区域优先采用轻量数据卡片风格，不做重型 BI 看板。
- 避免高密度表格、ERP 感、强装饰、赛博风、暗色模式优先设计。

## 样式规范

- 颜色、间距、圆角、阴影、字体大小必须优先来自 MUI theme token，禁止大量散落的 hard-coded 值（例如 `color: "#333"`、`padding: "12px"`）。
- `sx` 可以使用，但应优先引用 theme token（如 `spacing`、`palette`、`shape` 等）。
- MUI 9 已移除 Typography 等组件的 system props，`<Typography color="text.secondary">` 这类点路径 `color` 不会生成任何颜色（#894）。Typography 的 `color` 只使用 `textPrimary` / `textSecondary` / `textDisabled` 或 palette 名称（`primary`、`error`、`success` 等）；其他颜色写进 `sx={{ color: "..." }}`。该规则由 ESLint `no-restricted-syntax` 校验。
- 实现圆角时以 [docs/theme.md](theme.md) 的"圆角层级"一节为权威参照，必须从其中定义的 6 档 token 里选择，禁止裸数字或新增档位。
- 面向用户显示的文案不得硬编码散落在多个组件中（多语言 #1148 进行中）：
  - 新文案写进 `src/i18n/messages/zh-CN/<模块>.ts` 的字典（简体中文为基准，模块文件在同目录 `index.ts` 登记），代码里用 `i18n/translate` 的 `translate("模块.key")` 取；服务端、客户端、普通函数都用同一个 `translate`。
  - 带变量的文案用 ICU 占位符（`"作废「{name}」？"` + `translate("apiToken.revokeTitle", { name })`），不在代码里拼接字符串；数字按原样显示时传 `String(n)`。需要加粗、换行等富文本用 `translate.rich`。
  - 已提取的范围由 ESLint 禁止直接写中文（`eslint.config.mjs` 的 `i18nExtractedFiles`，提取一批加一批）；还没提取的模块暂时沿用 `src/config/*Messages.ts`，改到哪个模块时顺手迁进字典。
- 自定义 `sx` 中使用 `"&:hover"` 时必须包一层 `"@media (hover: hover)"`，避免触屏设备没有 `mouseleave` 事件，点击后 hover 样式卡住不消失；`:active`、`:focus-visible` 不受此问题影响，不需要同样处理。参考写法见 `src/components/molecules/transactions/TransactionDateTimePicker/DateTimeSettingRows.tsx` 的 `settingRowSx`：
  ```tsx
  "@media (hover: hover)": {
    "&:hover": { bgcolor: "action.hover" },
  },
  ```
- 底部导航栏固定在屏幕最下方（`appZIndex.bottomNavigation`），会盖住同层级以下的所有内容。页面内容由 `AppShell` 统一留出底部空间；自己写的固定 / 贴底元素（底部抽屉、贴底按钮、提示条等）必须显示在导航栏之上或避开它：底部抽屉用共用 `BottomSheetDrawer`（默认已在导航栏之上），贴底按钮与提示条用 `bottomNavigationLayout` 的偏移量。新页面、新弹层做完要在带底部导航的真实页面里确认最下面的内容没被挡住。

## 交互反馈

- 按下后需要等待服务器结果的按钮，必须复用 `src/components/atoms/ui/ActionButton/ActionButton.tsx` 的 `pending` / `pendingLabel`。处理中保留按钮原色、显示小转圈和「X中…」（全角省略号）、防重复点击；不要只设置 `disabled` 变灰，也不要各自实现 `CircularProgress`。
- 灰色 `disabled` 只表示输入不完整、权限不足等真正不能按的情况；处理中旁边的取消等按钮可继续按原有逻辑禁用。
- 按钮有按下反馈（约 0.97 缩放、轻微加深、约 120ms），动效尊重 `prefers-reduced-motion`。
- 请求开始立即锁定；持续 150ms 才显示处理中转圈；一旦显示至少保持 400ms。这些值统一放在 `designTokens.motion.actionButton`，不要在业务层复制计时器。
- 点了立即生效的设置（开关、主题、单选 / 多选选项、选择器列数等）统一用 `src/lib/react/useInstantSetting.ts`：点下立即显示新值，保存中同组选项不变灰、只是不响应，也不在控件上加转圈；每次保存成功弹「保存成功」，失败撤回原值并弹失败原因（hook 返回的 `feedback` 交给 `OperationFeedback`）。不要用 `useActionState` / `startTransition` 提交这类设置。
- 「我的」及各管理页统一用 `SettingsPageLayout`：页面是中性浅灰底、白色卡片（`theme/neutralPageSurface`，主题色只用在金额、选中和按钮文字等强调处；首页、记账页仍用主题暖色背景）；顶栏标题小字居中，两侧是只有图标的按钮（40px 圆形点击范围）：返回用 `PageBackButton`（默认圆形；`variant="plain"` 只给新增 / 编辑记账页顶栏），右侧「新增」用 `CreateIconButton`（加号圆钮，`label` 作为读屏名称），不要在顶栏放带文字的大按钮。
- 进入下一层页面的列表项 / 卡片统一用 `src/components/atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink.tsx`：按下时整行 / 整张卡片叠与展开行相同的文字色 10% 状态层（`rowPressColors`，不用主题色、灰色波纹或内容变淡；列表有左右内边距时用 `navigationPressBleedVar` 让颜色贴到边缘），点击后新页从右推入、旧页向左退（`NavigationTransitionProvider`，View Transitions）。返回上一层用 `PageBackButton`（同一缓动曲线反向滑出）。底部导航切换、浏览器 / 手势返回不加推入动画；不要故意停顿，骨架照常显示。
- 展开 / 收起、选择等不跳转的整行按钮：按下颜色要盖满整行（左右贴到卡片边缘，旁边有编辑 / 拖动等操作时连操作区一起），复用 `src/theme/actionHoverSx.ts` 的 `rowPressSx`（按钮本身就是整行）或 `rowPressWithinSx`（颜色画在整行容器上），搭配 `disableRipple`。颜色为文字色 10%（悬停 5%），按下立刻上色、松手淡出，不用灰色波纹、中性灰或主题色。
- 新增交互时，逐一确认按下、处理中、完成、失败阶段的用户反馈是否明确；成功 / 失败提示仍按现有业务方式处理。
- 操作结果的底部提示条统一用 `src/components/molecules/ui/OperationFeedbackDialogs.tsx` 的共用组件：同时显示的多条按出现顺序往上叠（新的在最下面，最多 3 条，叠放逻辑在同目录 `feedbackStack.ts`），点页面别处不收起。同一处可能连续操作的（连续保存、连续改设置、连续移动等）用 `useFeedbackToasts()` 每次弹一条新的，不要用一个 `open` 状态反复打开，也不要自己算 `bottom` 错开。
- 加载状态分两种：进入新页面（路由的 `loading.tsx` / 首屏）或整块内容换成新结果（切换筛选等）用骨架；在现有内容上继续加载（展开分组、滚动加载更多、抽屉内读取候选等）统一用 `src/components/atoms/ui/InlineLoading/InlineLoading.tsx` 的居中小转圈，不放骨架、不加说明文字，也不要各自插入 `CircularProgress`。
- 路由 `loading.tsx` / 骨架里，按钮、切换、筛选、搜索框、固定的菜单入口与标题直接显示真实组件（与页面共用同一个组件，不另画一份），只有要读取的数据画成骨架。读取完成前不能操作的包在 `src/components/atoms/ui/LoadingInert/LoadingInert.tsx` 里（样子不变、不变灰），只是跳转的链接照常可点。
- 会持续变多的列表（明细、操作记录、导入记录等）不要一次读完：每次读 `src/config/listPaging.ts` 的 `listPageSize`（20 条），服务端按游标分页，滚到底用 `src/components/molecules/ui/LoadMoreOnVisible/LoadMoreOnVisible.tsx` 自动读下一页（无限滚动，不放「加载更多」按钮）。不要自己写 IntersectionObserver。
- 「看」的页面（首页、明细、统计、我的，以及列表页、详情页）接本地缓存（#1171）：用 `src/lib/pageCache/createCachedPage.tsx` 生成 View / Fallback，page.tsx 经 View 渲染模板（会变的页面数据放 `data`，Server Action 等固定参数放 `staticProps`），loading.tsx 用 Fallback 包住原骨架：手机里有上次的数据就先显示它并出现「获取最新信息」（右上角没有按钮的页面固定在右上角，有按钮的页面在标题旁放 `PageRefreshingStatus`），没有才显示骨架。记账、编辑等「改」的页面和搜索结果不接。读取失败或没有账本时传 `cacheable={false}`。
- 页面里的后台读取（展开分组、滚动加载更多、筛选结果等）不要放进 `startTransition(async () => …)`：React 19 会让之后的页面跳转等它完成，点底部导航既不出骨架也不跳转。统一用 `src/lib/react/useBackgroundTask.ts` 记录处理中。

## 界面文案（不过度说明）

- 默认不加说明。标题、按钮、选项本身已经说清楚的，不再加副标题、小字、helperText 或提示消息的第二行。
- 只有四种情况写说明：不可撤销或会删除数据；会改变余额、统计或已有记录；出错后用户该怎么办；不知道就会填错的格式或限制。
- 不把设计讨论、实现方式、算法写进画面，例如「先…再…」「写完这一批再停」「按最近 N 笔」「保存后才生效」。
- 不写为没发生的问题辩解的话（「不会重复」「统计不受影响」「还能认出」），也不写「之后可以修改」「方便…」「点击 X 可以 Y」。
- 必须写时一句话、尽量 20 字以内，同一画面同一件事只说一次。
- Review 时把多余的说明当作问题提出。

## 实现时的注意事项

- 保持最小差分，不混入无关重构。
- 产品已正式投入使用（2026-12 起），生产环境有需要保留的真实用户数据。修改表结构、约束、默认值、系统预设或导入导出格式时，必须同时处理已有数据：在新增的 migration 里把已有数据迁移到新结构（或确认已有数据本来就满足新规则），不得让已有记录、余额、关联、照片等丢失或变得不可用。无法自动迁移、或迁移方式会影响用户已有数据的含义时，先和用户确认方案。
- 已在生产执行过的 migration 不得修改、合并或删除，只能新增 migration。
- 新增或修改含有业务逻辑的 `.ts` 文件时，原则上需要补充 Vitest 单元测试。
- 类型定义文件、常量文件、纯配置文件不强制要求测试。
- 新增或修改 `.tsx` 组件时，原则上需要补充 Vitest 组件测试。
- 同一个源文件只保留一个与源文件同名的 `.test.ts` 或 `.test.tsx` 文件；不同场景使用 `describe` 分组组织，禁止再按 `regression`、`edit`、`pending` 等场景后缀拆分测试文件。migration / RPC 行为测试不对应单一同名源文件，不适用本规则。
- 可复用 UI 组件需要补充 Storybook。
- 新 UI 优先复用 MUI 和现有组件，不要重复造基础组件。
- 页面基础结构优先复用 Theme、PageShell、PageHeader、SectionCard、EmptyState、LoadingState、ErrorState。
- 需要二次确认的破坏性操作（删除、归档等）优先复用 `useConfirmDialog()`（`src/components/providers/ConfirmDialogProvider/ConfirmDialogProvider.tsx`），不要自行维护本地 `open` state + 内联 `ConfirmationDialog`/`DeleteConfirmationDialog`。
- 修改页面设计结构、PageShell / Layout、主要区块层级或 route-level 页面结构时，必须同步检查并更新对应 `loading.tsx`、skeleton 或 Suspense fallback，确保加载骨架与最终 UI 结构一致。
- 同类 UI 结构出现 2 次以上时，必须优先抽象为可复用组件，禁止复制粘贴维护相似 UI。
- 复用优先级：MUI 原生组件 → 项目通用组件 → 业务模块组件 → 页面内局部组件。
- 实现某个功能前，优先确认是否已有现成方案可以直接解决：先看是否有可用的 npm 包 / 内置能力 / 现有依赖（MUI、Supabase 等）能满足需求，其次看代码库中是否已有可复用的工具函数、组件或 Service，最后才考虑新写实现。
- 同一段业务逻辑不允许分散重复写在多个文件里（禁止“东写一处西写一处”）。发现相同或近似逻辑出现在两处以上时，必须先归并到统一的函数 / 工具 / Service，再让调用方引用，不允许各自复制一份维护。
- 硬性规则：随着代码规模增长，维护成本必须优先于“少改一步”的省事心态。任何可复用代码——UI 组件、业务逻辑、工具函数，也包括测试代码（test helper、mock、fixture、公共断言/渲染逻辑等）——只要在两处以上出现相同或高度相似实现，都必须优先抽取为共享实现并让各处引用，禁止各自复制一份维护。这条规则不因“只是测试代码”“影响范围小”而豁免。
- 测试文件内部或多个测试文件之间，若出现相同或高度相似的初始化 / 渲染 / 交互引导逻辑（例如多个 `render` 包装函数共享同一段"渲染后先展开/点击某个元素"的引导步骤），必须抽取为共享的 test helper 并复用，不允许为每个测试场景各自复制一份，导致后续修改需要多处同步维护。

## 组件与 Hook 拆分规则

复杂业务组件推荐采用「组件 + hook」结构，`Xxx.tsx` 只负责 UI 渲染，`useXxx.ts` 负责状态、派生数据、事件处理。

适用场景：

- 组件中存在复杂状态或多个事件处理函数
- 组件中存在数据过滤、排序、聚合等逻辑
- 组件体积明显变大，UI 和逻辑混在一起影响阅读

不适用场景（不拆 hook）：

- 纯展示组件、简单 layout 组件
- EmptyState / LoadingState / ErrorState 等状态组件
- 没有复杂逻辑的小组件

### 组件目录归属

- 模块下每个独立组件（尤其带 Form / Dialog / 专属 hook / 测试 / Story 等配套文件的组件），必须拥有自己的子目录，而不是把多个组件的文件平铺在模块根目录下混在一起。
- 组件本体、`.test.tsx`、`.stories.tsx`、专属 `useXxx.ts` 统一放在该组件自己的路径下，例如：
  - `organisms/merchants/MerchantForm/MerchantForm.tsx`
  - `organisms/merchants/MerchantForm/MerchantForm.test.tsx`
  - `organisms/merchants/MerchantForm/MerchantForm.stories.tsx`
  - `organisms/merchants/MerchantForm/useMerchantForm.ts`（如需要拆 hook）
- 只有单文件、没有配套文件的极简组件（如纯展示型小组件）可以不建子目录，直接平铺。
- `organisms` 组件目录不使用 `index.ts` 桶文件。跨目录引用必须显式指向组件文件，例如 `organisms/merchants/MerchantForm/MerchantForm`；同目录内的测试、Story 与专属辅助文件可使用 `./MerchantForm`。
- 新增组件必须遵循该目录约定。

## Storybook 豁免条件

以下情况不需要新增 Storybook story：

- Next.js route-level 文件（`page.tsx`、`loading.tsx`、`error.tsx`、`layout.tsx`），内部只组合已有 Storybook 覆盖的组件。
- 仅调整运行时逻辑，无新增或变更可见 UI 状态（例如：provider 逻辑、hooks、工具函数、Server Actions、loader）。
- Bug 修复不涉及组件 props 新增或视觉输出变化。
- 纯服务端代码（Server Actions、loader、service、migration、RPC）。
- 对现有 Storybook 已覆盖组件的内部实现改动，不引入新的可测试 UI 状态。

## 测试豁免条件

以下情况不强制要求新增测试：

- 类型定义文件、常量文件、纯配置文件。
- Next.js 路由文件（`page.tsx`、`layout.tsx` 等）仅组合已有测试覆盖的组件时。
- 无任何逻辑的纯展示组件（无条件分支、无计算，只是将 props 原样渲染）。
- 只执行 `redirect()` 的 Server Actions（无验证逻辑、无条件分支）。
- 纯 re-export 文件、临时兼容文件。

不补测试时，需在 PR 描述中说明理由。不为追求覆盖率编写无意义测试，测试应优先覆盖渲染、主要交互、关键边界条件和业务规则。

## Issue 的角色

- #1：项目整体背景、技术选型、产品方向、安全设计说明。
- #90：前端骨架历史决策记录（已完成）。
- #92：Theme / Design Token（已完成）。
- #93：Layout / 状态组件（已完成）。
- #95：前端骨架整体验收记录（已完成）。
- #468：后端架构重构父 Issue（已完成），规则已并入 `docs/backend-rules.md`，不再随任务变化，仅作历史存档按需参考。

## Karpathy 编码行为准则

以下四条准则来自 [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills)，基于 Andrej Karpathy 对 LLM 编码常见陷阱的归纳，作为本项目 AI Agent 的附加行为约束。

**权衡说明：** 这些准则偏向谨慎而非速度。对于简单任务可酌情判断，但在非琐碎工作中应严格遵守。

### 1. 先思考再编码

**不要假设、不要隐藏困惑、明确呈现取舍。**

动手实现之前：

- 明确列出你的假设。如有不确定，先提问。
- 如果存在多种解读，逐一呈现——不要默默选择。
- 如果有更简单的方案，说出来。必要时提出异议。
- 遇到不清楚的地方，停下来，指出困惑点，提问。

### 2. 简洁优先

**解决问题的最少代码量，不写投机性内容。**

- 不实现未被要求的功能。
- 不为只用一次的代码抽象。
- 不添加未被要求的「灵活性」或「可配置性」。
- 不为不可能发生的场景编写错误处理。
- 如果你写了 200 行但 50 行就能解决，重写。

扪心自问：「高级工程师会觉得这过于复杂吗？」如果是，就简化。

### 3. 外科手术式修改

**只改必须改的，只清理自己制造的混乱。**

编辑现有代码时：

- 不「顺手优化」相邻代码、注释或格式。
- 不重构没有问题的代码。
- 保持与现有代码风格一致，即使你会选择不同的写法。
- 如果发现无关的死码，说出来——不要擅自删除。

当你的改动产生了孤立代码时：

- 删除因**你的改动**而变得无用的 import / 变量 / 函数。
- 不删除原本就存在的死码（除非被明确要求）。

检验标准：每一处改动都应能直接追溯到用户的需求。

### 4. 目标驱动执行

**定义成功标准，循环验证直到达成。**

将任务转化为可验证的目标：

- 「添加验证」→「为非法输入编写测试，然后使其通过」
- 「修复 bug」→「编写能复现该 bug 的测试，然后使其通过」
- 「重构 X」→「确认重构前后测试均通过」

多步骤任务时，先列出简要计划：

```
1. [步骤] → 验证：[检查方式]
2. [步骤] → 验证：[检查方式]
3. [步骤] → 验证：[检查方式]
```

强成功标准让你可以独立循环推进。弱标准（「让它能用」）则需要不断确认。

---

**这些准则有效的标志：** diff 中无用改动减少、因过度复杂导致的返工减少、澄清性提问出现在实现之前而非出错之后。

## 迷路时的判断顺序

如果实现过程中不知道该参考哪个规则，按以下优先级判断：

1. 本文件（AI_RULES.md）及 `docs/backend-rules.md`
2. 当前目标 Issue
3. Issue #1（项目背景与安全设计）

确认规则后，按最小差分实现。
