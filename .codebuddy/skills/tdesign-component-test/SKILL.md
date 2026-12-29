---
name: tdesign-component-test
description: This skill should be used when writing and maintaining unit tests for TDesign React components across all three product lines — web (packages/components), mobile (packages/mobile-components), and chat/AIGC (packages/pro-components/chat). It provides Vitest testing patterns, test-case specifications, best practices, and snapshot testing guidance.
---

# TDesign 组件测试指南

本技能提供 TDesign React 组件单元测试的最佳实践，覆盖 **web / mobile / chat 三条产品线**。

## 测试触发条件

当用户需要执行以下任务时使用此技能：

- 为组件编写单元测试（web / mobile / chat 任一产品线）
- 更新或修复测试用例
- 运行快照测试
- 提高测试覆盖率

## 三条产品线（重要）

仓库在 `packages/` 下同时维护三条产品线。测试必须按**组件所属产品线**放到对应源码目录与测试工程，命令也不能混用：

| 产品线 | 源码根目录 | 测试文件位置 | 测试工程 | 测试命令 | 更新快照 | 覆盖率 |
| --- | --- | --- | --- | --- | --- | --- |
| Web（桌面端组件） | `packages/components/` | `packages/components/<comp>/__tests__/` | `packages/tdesign-react/test` | `pnpm test:web` | `pnpm test:web:update` | `pnpm -C packages/tdesign-react/test test:unit-coverage` |
| Mobile（移动端组件） | `packages/mobile-components/` | `packages/mobile-components/<comp>/__tests__/` | `packages/tdesign-mobile-react/test` | `pnpm test:mobile` | `pnpm test:mobile:update` | `pnpm -C packages/tdesign-mobile-react/test test:unit-coverage` |
| Chat（AIGC 组件） | `packages/pro-components/chat/` | `packages/pro-components/chat/<comp>/__tests__/`（子模块可嵌套，如 `chat-engine/components/<sub>/__tests__/`） | `packages/tdesign-react-aigc/test` | `pnpm test:chat` | `pnpm test:chat:update` | `pnpm -C packages/tdesign-react-aigc/test test:unit-coverage` |

要点：

- 三条产品线各有独立的 vitest 工程（`packages/*/test/vitest.config.ts`），根 `vitest.config.ts` 通过 `projects` 聚合。
- 源码 import 别名不同：web 用 `tdesign-react`，mobile 用 `tdesign-mobile-react`，chat 用 `@tdesign-react/chat`。测试里按所属产品线 import，不要跨产品线引用。
- 测试工程的 `include` 直接指向各自源码根目录下的 `__tests__/`，因此测试文件必须放在对应源码目录内才会被收集。
- 快照工程相互独立：`packages/tdesign-react/test/src/snap/`、`packages/tdesign-mobile-react/test/src/snap/`、`packages/tdesign-react-aigc/test/src/snap/`。

## 测试框架和工具

| 工具                        | 用途               |
| --------------------------- | ------------------ |
| Vitest                      | 测试运行器         |
| @testing-library/react      | React 组件测试工具 |
| @testing-library/user-event | 用户交互模拟       |
| @testing-library/jest-dom   | DOM 断言扩展       |

`@tdesign/internal-tests` 已封装常用工具，包括：

- `render` - 组件渲染
- `fireEvent` - 事件触发
- `vi` - Vitest mock 工具
- `act` - React act wrapper
- `userEvent` - 用户交互模拟
- `mockDelay` / `mockTimeout` - 异步等待
- `simulateInputChange` - 输入模拟
- `simulateKeydownEvent` - 键盘事件模拟
- `waitFor` - 异步断言

## 测试文件规范

### 文件位置和命名

按组件所属产品线选择对应源码根目录，测试文件统一放在组件目录的 `__tests__/` 下：

```bash
# Web
packages/components/[component-name]/__tests__/
# Mobile
packages/mobile-components/[component-name]/__tests__/
# Chat（子模块可嵌套）
packages/pro-components/chat/[component-name]/__tests__/
packages/pro-components/chat/chat-engine/components/[sub-module]/__tests__/
```

文件名统一使用 kebab-case 并对应组件/子模块名，如 `action-sheet-grid.test.tsx`、`dropdown-item-clickaway.test.tsx`、`use-event-listener.test.tsx`；避免 `ActionSheetGrid.test.tsx`、`dropdown-item.clickaway.test.tsx` 等命名。

每个 `__tests__/` 目录结构：

```bash
└── __tests__/
    ├── [component-name].test.tsx    # 主组件单元测试（推荐）
    ├── [sub-module].test.tsx        # 子模块拆分测试（可选）
    └── __snapshots__/               # 快照目录（按需生成）
```

### 文件内容和结构

> **以下用例规范对 web / mobile / chat 三条产品线统一适用。**

- 固定顶层结构：每个组件的测试文件仅允许以下四种顶层 describe：`props`、`events`、`instanceFunctions`、`scenarios`。禁止新增以下四类平级的顶层 describe。

- **统一使用 `it(...)`**：`describe` 下的用例一律使用 `it(...)`（含 `it.each` / `it.skip` 等），禁止使用 `test(...)`；禁止在组件根 describe 下直接编写 `it(...)`。

- 同一 prop、API 或场景存在 ≥ 3 条 `it`，或存在组内共用的 render、fixture、mock 数据时，在已选定的顶层 describe 内新增子 describe；否则直接编写 `it`，不新增子 describe。

```tsx
describe("ComponentName", () => {
  describe("props", () => {
    // 1. 优先合并同构用例。同一属性、同一行为下的多种类型、边界值及组合条件，合并为一个用例，具体取值留在用例内部。

    // 2. 按需拆分用例。断言无法共用时再拆分，每条用例只覆盖一种类型或一个枚举值。

    // 3. 规范用例标题。方括号内只写具体类型或合法枚举值；同一条用例覆盖多种类型或枚举值时，用斜杠写在同一个方括号内，如 `propName[boolean/TNode]`、`propName[TNode/function]`、`propName[top/bottom/left]`。禁止把同一属性写成 `propName[boolean] and propName[TNode]`。不同属性各自编写；一条用例必须同时覆盖多个属性时用 `and` 连接，各属性自己的多种类型仍用斜杠，如 `cancelBtn[object/TNode] and confirmBtn[object/TNode]`。需要区分同一属性、同一类型的多条用例时，统一在标题后加 ` - 场景说明`（如 `items[array<T>] - render items`）；禁止用 `with`、冒号、空格等其它分隔方式，也不要在说明中重复属性前缀。
  });
  describe("events", () => {
    // 事件回调；mobile 的触摸/滑动等交互事件同样归入此处。
    // 标题直接以回调/事件名开头（如 `onChange`、`onClick`），不加 `:` 前缀；多个事件用 `and` 连接（如 `onFocus and onBlur`）；需要补充场景时用 ` - 场景说明`（如 `onClick - disabled`）。不使用 props 的 `apiName[type]` 格式。
  });
  describe("instanceFunctions", () => {
    // ref 命令式 API、ChatEngine 引擎方法、Plugin 静态方法等（无则省略）。
    // 标题使用自然语言描述方法或行为，不加 `:`、`should` 前缀。
  });
  describe("scenarios", () => {
    // 1. 覆盖多 API 联动的完整业务流（chat 中多节点对话流也归此处）。

    // 2. 标题应明确涉及的 API 与测试目的，优先使用自然语言，不加 `:`、`should` 前缀；仅在枚举值是关键条件时保留 `[enumValue]`

    // 3. 单 prop、多 prop 组合的简单渲染测试归入 `props`，不应放在此模块

    // 4. 仅验证回调是否触发及参数的测试归入 `events`
  });
});
```

## 测试命令

```bash
pnpm test:web                                                # 运行 Web 组件测试（单元 + 快照）
pnpm test:mobile                                             # 运行 Mobile 组件测试（单元 + 快照）
pnpm test:chat                                               # 运行 Chat 组件测试（单元 + 快照）
pnpm test:web:update                                         # 更新 Web 测试快照
pnpm test:mobile:update                                      # 更新 Mobile 测试快照
pnpm test:chat:update                                        # 更新 Chat 测试快照
pnpm -C packages/tdesign-react/test test:unit-coverage        # Web 覆盖率
pnpm -C packages/tdesign-mobile-react/test test:unit-coverage # Mobile 覆盖率
pnpm -C packages/tdesign-react-aigc/test test:unit-coverage   # Chat 覆盖率
pnpm -C packages/tdesign-react/test generate:coverage-badge      # Web 覆盖率徽章数据
pnpm -C packages/tdesign-mobile-react/test generate:coverage-badge # Mobile 覆盖率徽章数据
pnpm exec vitest run <component>                             # 运行指定组件的测试（按所在工程执行）
```

> `<component>` 替换为实际组件名，例如 `button`。三条产品线各自的 `test` 命令均为「单元测试 + 快照测试」两步，定位单项问题时可分别用 `test:unit` / `test:snap` 子命令。

快照测试文件：

- CSR：各工程 `test/src/snap/csr.test.jsx`，自动为所有 `_example/*.tsx` 生成快照。
- SSR：`packages/tdesign-react/test/src/snap/ssr.test.jsx`、`packages/tdesign-mobile-react/test/src/snap/ssr.test.jsx`（chat 工程仅 CSR）。
- 路径：`packages/tdesign-react/test/src/snap/`、`packages/tdesign-mobile-react/test/src/snap/`、`packages/tdesign-react-aigc/test/src/snap/`。

---

## 常见问题

### Q: 如何处理异步组件？

A: 使用 `mockDelay`、`mockTimeout`、`waitFor` 或 `act`，在断言前等待 UI 更新。

### Q: 快照测试失败怎么办？

A: 首先检查变更是否预期内。如果是预期变更，用对应端的 `pnpm test:<scope>:update`（`web` / `mobile` / `chat`）或带 `-u` 的组件命令更新快照。

### Q: 测试该放到哪个目录、用哪条命令？

A: 按组件所属产品线决定：web → `packages/components/` + `pnpm test:web`；mobile → `packages/mobile-components/` + `pnpm test:mobile`；chat → `packages/pro-components/chat/` + `pnpm test:chat`。放错目录不会被对应工程收集到。
