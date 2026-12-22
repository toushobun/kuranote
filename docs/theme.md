# KuraNote Theme 使用规范

本文件定义 KuraNote 的 Theme / Design Token 使用规则。

## 视觉方向

KuraNote 是家庭共享的生活记录工具，不是企业后台，也不是强金融工具。

整体视觉关键词：

- 清爽
- 生活感
- 低压力
- 卡片式布局
- 信息密度适中
- 移动端优先

实现页面和组件时，优先采用：

- 浅色背景
- 柔和卡片
- 适中留白
- 适合手指点击的按钮、表单、列表项
- 轻量数据卡片，而不是重型 BI 看板

避免以下方向：

- 高密度 Excel / ERP 风格
- 复杂企业后台风格
- 强金融工具压迫感
- 霓虹、赛博、强装饰风格
- 暗色模式优先设计

## Theme 策略

本期只支持 light mode。

暂不实现 dark mode。

如未来需要 dark mode，应单独立 Issue 设计，不要在当前 Theme 中提前混入暗色分支。

## Design Token

通用颜色、圆角、阴影、间距优先从 `src/theme/theme.ts` 的 `designTokens` 获取。

主要 token：

- `designTokens.color.background.app`：应用背景色
- `designTokens.color.background.paper`：基础 MUI paper 色，主要用于 Dialog / Menu / Popover / Drawer 等浮层
- `designTokens.color.background.subtle`：弱背景色
- `designTokens.color.border.subtle`：弱边框色
- `designTokens.color.brand.*`：品牌主色
- `designTokens.color.text.*`：文字色
- `designTokens.radius.*`：圆角
- `designTokens.shadow.*`：阴影
- `designTokens.spacing.*`：页面和卡片间距语义
- `designTokens.spacing.listItemGap`：一张张卡片排成的列表（账户、分类、商家、账本等）卡片之间的间距；新列表直接用 `atoms/ui/DataItemCardList`，不要各自写 `spacing`
- `designTokens.size.listRowMinHeight`：列表单行条目（分类行、设置入口等）的最小高度

`designTokens.spacing.*` 的值为 MUI spacing 单位，使用时需要配合 `theme.spacing()`，或在 `sx` 中直接传入数字，让 MUI 自动换算。

### 圆角层级

项目圆角统一使用以下 6 档层级，新增或修改任何组件的圆角时**必须**从这 6 档里选一个：

- `designTokens.radius.sm`（8px）：头像以外的图标容器、紧凑型小 surface。
- `designTokens.radius.item`（12px）：列表 item、筛选 item 等需要保持偏方轮廓的可点击块。
- `designTokens.radius.md`（16px）：普通按钮、输入控件等标准 control，也是 `theme.shape.borderRadius` 的基准值。
- `designTokens.radius.lg`（24px）：卡片、Dialog、Paper 等较大的 surface。
- `designTokens.radius.xl`（32px）：强调型大卡片 / 大尺寸 Dialog，比常规 `lg` 卡片更突出的展示型 surface。
- `designTokens.radius.full`（999px）：明确需要胶囊形态的按钮、胶囊型 Chip、徽标、进度条等。

不允许再新增档位，也不允许继续用裸数字（例如 `borderRadius: 2`、`borderRadius: 1.25`）表达组件圆角。

普通矩形标签 / Chip 不因为组件类型本身而使用 `radius.full`；应根据视觉语义选择 `sm`、`item` 等对应层级。

真正的圆形头像或圆形状态层继续使用 MUI `Avatar` / `variant="circular"` 或 `50%`，不要用 `radius.full` 替代圆形语义。

MUI `sx` 中数字类型的 `borderRadius` 会按 `theme.shape.borderRadius` 做倍率换算。例如当前基准值为 16px 时，`borderRadius: 2.5` 实际会得到 40px。组件需要指定设计圆角时，必须显式引用 token 并传入像素字符串，例如：

```tsx
borderRadius: `${designTokens.radius.item}px`,
```

现有组件按页面范围分批迁移。商家管理专属组件及对应 loading skeleton，以及跨模块共通组件 `IconBadge`、`EmojiIconField`、`ListRowButton` 已完成代码迁移；跨模块组件影响页面的人工视觉验收仍待进行。上述规范不代表全仓组件已完成迁移或视觉验收。

## Card / Paper / Overlay 色值策略

- 普通页面背景使用 `theme.palette.background.default`，动态用户主题下对应 `userThemeTokens[themeKey].palette.page`。
- 普通业务卡片、页面内信息块优先使用 `SoftCard` / `SectionCard` / `PageCard`，背景来自 `--user-theme-card-bg`，也就是用户主题的 `palette.card`。
- 用户主题的 `palette.card` 由 `palette.surface` 派生；当前六套主题里二者没有设计差异，避免重复维护两套相同色值。
- 动态 MUI theme 中，普通 `Paper` / `Card` 的默认 `background.paper` 跟随 `palette.card`，用于没有显式使用共通卡片组件的普通 surface。
- `Dialog` / `Menu` / `Popover` / `Drawer` 等浮层组件固定使用基础 `designTokens.color.background.paper`，不套普通业务 card token，避免薰衣草 / 粉樱等主题的页面卡片色污染浮层语义。
- 半透明边框、阴影和装饰背景应优先从 theme token、用户主题 CSS variables 或 `createAlphaColor()` 等既有 helper 派生，不在组件内继续散落新的 `rgba(...)` / hex 色值。

## 组件默认样式

Theme 中已经定义以下组件的默认方向：

- `MuiCard`
- `MuiButton`
- `MuiTextField`
- `MuiOutlinedInput`
- `MuiDialog`
- `MuiPaper`

新组件应优先复用这些默认样式，不要在每个页面重复手写圆角、阴影和边框。

## `sx` 使用规则

可以使用 `sx`，但应遵守：

- 优先使用 theme token 和语义化值
- 不在多个组件里重复硬编码颜色
- 不在多个组件里重复硬编码大段 boxShadow / borderRadius
- 页面级 layout 可以使用 `sx` 控制局部间距，但不要绕过 Theme 重新定义视觉体系

## Storybook

Storybook 必须使用与应用相同的 Theme。

当前 Storybook 入口 `.storybook/preview.tsx` 已通过 `ThemeProvider` 引入 `src/theme/theme.ts`。

新增可复用 UI 组件时，应在 Storybook 中确认：

- light mode 下显示正常
- 卡片、按钮、输入框、弹窗与整体视觉一致
- 移动端宽度下布局不拥挤

## 新页面检查清单

新增页面或重构页面时，检查：

- 是否复用 Theme，而不是局部新建颜色体系
- 是否优先使用卡片分组信息
- 是否避免高密度表格和企业后台感
- 是否移动端优先
- 是否复用现有基础组件和 MUI 默认样式
- 是否避免散落 hard-coded style
