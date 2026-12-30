---
name: tdesign-component-test
description: This skill should be used when locating, writing, debugging, and running Vitest unit tests, regression tests, and example snapshots for TDesign React Web, Mobile, and Chat.
---

# TDesign React 测试

## 测试文件

补充用例和回归测试必须复用直接被测对象已有的文件与分组。组件行为归入组件主测试文件，不受内部目录或 Hook 划分影响。**禁止按功能、属性、场景新建文件**，文件长度和用例数量均不作为拆分依据。

| 框架   | 组件包名               | 源码目录                        | 测试工程目录                         | Vitest 项目名                | 完整测试           |
| ------ | ---------------------- | ------------------------------- | ------------------------------------ | ---------------------------- | ------------------ |
| Web    | `tdesign-react`        | `packages/components/`          | `packages/tdesign-react/test`        | `@tdesign/react-test`        | `pnpm test:web`    |
| Mobile | `tdesign-mobile-react` | `packages/mobile-components/`   | `packages/tdesign-mobile-react/test` | `@tdesign/mobile-react-test` | `pnpm test:mobile` |
| Chat   | `@tdesign-react/chat`  | `packages/pro-components/chat/` | `packages/tdesign-react-aigc/test`   | `@tdesign/react-aigc-test`   | `pnpm test:chat`   |

## 测试用例

组件根 `describe` 以组件名命名，直属分组按需使用以下四类，每类至多一个。用例统一使用 `it` 或 `it.each`，禁止在文件顶层或组件根下直接声明。独立 Hook、纯函数和引擎逻辑按函数或行为分组，不受 UI 组件分组限制。

| 分组                | 判断依据                                   | 标题格式                            |
| ------------------- | ------------------------------------------ | ----------------------------------- |
| `props`             | 属性、插槽、children、默认值、简单组合渲染 | 以属性名开头，按需标注类型或枚举值  |
| `events`            | 仅验证回调的触发条件、次数和参数           | 以回调或事件名开头，不标注类型      |
| `instanceFunctions` | ref 方法、Plugin 和命令式 API              | 描述调用的方法及其可观察结果        |
| `scenarios`         | 跨 API 联动、状态变化和完整交互流程        | 描述操作条件、涉及的 API 和预期结果 |

- **用例合并**：仅参数不同、断言相同的用例优先合并或使用 `it.each`。参数化标题的类型或枚举占位符放在方括号内，展开后须与实际验证的取值一致，同组不得重名。
- **子分组**：合并同类断言后，同一 API 或场景有 2 条及以上独立用例时归入同一子 `describe`，一组 `it.each` 计为一条。嵌套属性或回调按共同的上级对象分组。
- **排列顺序**：公共数据、辅助函数和生命周期钩子置于当前作用域顶部，其后依次为 `it` → `it.each` → `.forEach` 等循环生成的用例 → 子 `describe`。各类集中排列，同类用例按 API 相邻，用例之间空一行，子分组递归遵循此顺序。
- **标题表达**：省略父分组已声明的路径前缀。同一 API 的不同场景追加 ` - 场景说明`，父组已明确 API 且无需类型或枚举标注时只写场景说明。
- **类型枚举**：紧跟属性名放入方括号，仅写类型或合法枚举，禁止填写测试数据。数组写作 `array<T>`，同一属性的多种类型或枚举用 `/` 分隔。并列 API 的最后两项用 `and` 连接，其余用英文逗号加空格分隔。
- **布尔属性**：同一场景的开启与关闭状态合并为一条 `it`，标题追加 `[boolean]`。仅测开启时只写属性名，仅测关闭时追加 `[false]`。

## 测试工具

- **导入与等待**：从组件目录入口或对应组件包导入组件，优先复用 `@tdesign/internal-tests` 工具，使用 `findBy*` 或 `waitFor` 等待异步结果。
- **Mock 隔离**：计时器、尺寸和全局对象的模拟限制在最小作用域，通过 `afterEach` 或 `finally` 恢复。局部替换优先用 `vi.spyOn`。`vi.mock` 须从 `vitest` 直接导入 `vi`，调用会提升至文件级，嵌套 `describe` 无法隔离。

## 测试执行

- **运行范围**：从仓库根目录使用完整相对路径运行目标文件，避免匹配其他产品的同名组件。

```bash
pnpm exec vitest run <测试文件相对路径>
pnpm exec vitest run --project <Vitest 项目名>
```

- **完整验证**：表中完整测试依次执行单元测试和示例快照测试。单独运行时使用 `pnpm -C <测试工程目录> test:unit` 或 `pnpm -C <测试工程目录> test:snap`。
- **快照更新**：核对差异符合预期后，使用目标命令加 `-u` 或 `pnpm test:<web|mobile|chat>:update` 更新。
- **变更检查**：提交前通过 `git status --short` 确认没有意外新增的测试或快照。
