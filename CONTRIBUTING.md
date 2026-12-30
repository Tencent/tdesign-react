# 参与贡献

欢迎为 TDesign React 反馈问题、完善文档、补充测试和贡献组件。本仓库采用 Monorepo 结构，维护桌面端、移动端和 AI Chat 三条产品线。

参与前请阅读[行为准则](./CODE_OF_CONDUCT.md)。使用 AI Agent 开发时，从 [AGENTS.md](./AGENTS.md) 的任务路由选择对应技能。

## 本地开发

### 开发环境

使用 [`.node-version`](./.node-version) 指定的 **Node.js 22** 和 **pnpm 10**；pnpm 的具体版本以根目录 [`package.json`](./package.json) 的 `packageManager` 字段为准。以下命令均在仓库根目录执行，另有说明的除外。

先 Fork [tdesign-react](https://github.com/Tencent/tdesign-react)，再克隆自己的 Fork。将 `YOUR_USERNAME` 替换为你的 GitHub 用户名：

```bash
git clone https://github.com/YOUR_USERNAME/tdesign-react.git
cd tdesign-react

# 初始化共享样式、工具、文档和 AI SDK 子模块
pnpm run init

# 安装工作空间依赖
pnpm install
```

`pnpm run init` 会检出主仓库记录的子模块提交，不会自动跟进子仓库远程分支的最新版本。

### 启动文档站点

按需启动对应产品的开发服务：

| 产品   | 命令                  | 默认入口                                                           |
| ------ | --------------------- | ------------------------------------------------------------------ |
| 桌面端 | `pnpm run dev`        | [React 站点](http://127.0.0.1:15000/react/getting-started)         |
| 移动端 | `pnpm run dev:mobile` | [Mobile 站点](http://127.0.0.1:19000/mobile-react/getting-started) |
| Chat   | `pnpm run dev:aigc`   | [Chat 站点](http://127.0.0.1:15001/react-chat/getting-started)     |

端口以各产品的 Vite 配置和终端实际输出为准。站点开发使用组件源码，修改组件及示例后可直接查看效果。

## 目录结构

组件源码与发布包分开维护。日常组件开发主要关注 `packages/components`、`packages/mobile-components`、`packages/pro-components/chat` 和 `packages/common`。

```text
tdesign-react/
├── packages/
│   ├── components/             # 桌面端组件源码
│   │   ├── button/             # 每个组件独立目录
│   │   │   ├── __tests__/      # 组件单元测试与相关快照
│   │   │   ├── _example/       # TypeScript 示例
│   │   │   └── style/          # 共享样式的引入入口
│   │   ├── hooks/              # 公共 hooks
│   │   └── _util/              # 工具函数
│   ├── mobile-components/      # 移动端组件源码、示例与测试
│   ├── pro-components/chat/    # Chat 组件与 ChatEngine React 集成
│   ├── common/                 # tdesign-common Git 子模块
│   │   ├── docs/               # Web / Mobile 公共组件文档
│   │   ├── js/                 # 跨框架共享逻辑
│   │   └── style/              # Web / Mobile 样式与 Design Token
│   ├── ai-core/                # 框架无关的 AI SDK 子模块，独立 workspace
│   ├── tdesign-react/          # 桌面端发布包，含 site/ 与 test/
│   ├── tdesign-mobile-react/   # 移动端发布包，含 site/ 与 test/
│   └── tdesign-react-aigc/     # Chat 发布包，含 site/ 与 test/
├── internal/
│   ├── tests/                  # 共享测试工具
│   └── utils/                  # 路径工具
└── script/                     # 构建、代码生成与仓库维护脚本
```

Workspace 成员由 [`pnpm-workspace.yaml`](./pnpm-workspace.yaml) 显式声明。根 workspace 包含各产品的源码、发布包、站点、测试工程和 common 的指定子包；ai-core 使用独立 workspace。

## 组件开发

### API 与实现

修改前先查看目标组件已有的实现、示例和测试，保持同平台各框架间的 API 与交互一致。

- `type.ts` 和 `defaultProps.ts` 是自动生成文件，不能手工修改。公开 API 的新增或调整应在 [tdesign-api](https://github.com/tdesignoteam/tdesign-api) 中维护定义，再同步生成产物。
- 组件默认属性通过 `useDefaultProps` 处理，受控与非受控状态复用 `useControlled`，TNode 内容使用项目的渲染工具处理。
- CSS 类名前缀从 `useConfig().classPrefix` 获取，避免硬编码 `t-`。
- lodash 使用 `lodash-es` 或 `lodash/xxx` 按需导入。
- 基础组件不得依赖 pro-components；Chat 可以复用基础组件。

新增组件时还需同步所属包的导出入口、样式入口、站点路由、示例和测试。实现约定见 [AGENTS.md](./AGENTS.md) 和 [API 设计规范](./.codebuddy/specs/api-design-spec.md)。

### 样式与 Design Token

Web 样式位于 `packages/common/style/web/components/`，Mobile 样式位于 `packages/common/style/mobile/components/`。组件自己的 `style/` 目录负责引入共享样式。

组件结构应复用 TDesign 共享 UI，样式遵循 BEM 命名并复用所属端的变量和 mixins。涉及共享样式的修改时，需评估同平台其他框架的影响，并按下文的子模块流程提交。

详细规范见 [Web UI 开发指南](./packages/common/style/web/README.md)、[Mobile UI 开发指南](./packages/common/style/mobile/README.md)和 [CSS 命名规范](./.codebuddy/specs/css-naming-spec.md)。

### Chat 与 ChatEngine

Chat 组件位于 `packages/pro-components/chat/`，其中 `chat-engine/` 维护 React hooks、渲染组件与核心 API 的转导出。相关开发先阅读 [ChatEngine 指南](./packages/pro-components/chat/chat-engine/AGENTS.md)和[组件文档](./packages/pro-components/chat/chat-engine/chat-engine.md)。

React Chat 当前通过 `@tdesign/web-components-chat` 引用核心引擎 API。`packages/ai-core` 是独立的框架无关 SDK 子仓库，尚未纳入根 workspace；修改本地 ai-core 不会自动替换 React Chat 使用的引擎依赖。

## 文档与示例

### 站点路由

三个产品分别维护组件路由：

| 产品   | 路由配置                                                                  |
| ------ | ------------------------------------------------------------------------- |
| 桌面端 | [site.config.mjs](./packages/tdesign-react/site/site.config.mjs)          |
| 移动端 | [site.config.js](./packages/tdesign-mobile-react/site/web/site.config.js) |
| Chat   | [site.config.mjs](./packages/tdesign-react-aigc/site/site.config.mjs)     |

路由条目将组件页面映射到 Markdown 文档。以桌面端 Button 的配置为例：

```js
const buttonRoute = {
  title: "Button 按钮",
  titleEn: "Button",
  name: "button",
  path: "/react/components/button",
  component: () => import("@tdesign/components/button/button.md"),
  componentEn: () => import("@tdesign/components/button/button.en-US.md"),
};
```

### Markdown 与示例映射

桌面端和移动端组件文档使用 `:: BASE_DOC ::` 引入公共说明，再追加 React 特有的 API。公共文档中的占位符对应组件 `_example/` 下的示例：

```markdown
{{ base }}
```

| 产品   | 公共文档                                         | React API 与示例目录                      |
| ------ | ------------------------------------------------ | ----------------------------------------- |
| 桌面端 | `packages/common/docs/web/api/<component>.md`    | `packages/components/<component>/`        |
| 移动端 | `packages/common/docs/mobile/api/<component>.md` | `packages/mobile-components/<component>/` |

例如，Button 文档中的 `{{ base }}` 对应 `packages/components/button/_example/base.tsx`。Chat 组件直接在 `packages/pro-components/chat/<component>/<component>.md` 中维护说明和示例索引。

示例使用 TypeScript 编写并默认导出 React 组件。修改文档占位符时，确认对应示例文件存在；修改示例时，确认文档页面能够正常渲染。

### 调试示例

启动桌面端站点后，可通过以下页面调试 Button：

- [完整组件页面](http://127.0.0.1:15000/react/components/button)：查看全部示例和 API。
- [单独的 base 示例](http://127.0.0.1:15000/react/demos/button/base)：单独调试示例，便于观察生命周期和交互。

桌面端示例路由格式为 `/react/demos/<component>/<example>`。Chat 使用 `/react-chat/demos/<component>/<example>`，端口为对应站点的开发端口。

## 测试与验证

### 运行测试

各产品的完整测试依次运行单元测试和示例快照测试：

| 产品   | 完整测试               | 更新快照                      |
| ------ | ---------------------- | ----------------------------- |
| 桌面端 | `pnpm run test:web`    | `pnpm run test:web:update`    |
| 移动端 | `pnpm run test:mobile` | `pnpm run test:mobile:update` |
| Chat   | `pnpm run test:chat`   | `pnpm run test:chat:update`   |

开发过程中，优先用完整相对路径运行目标文件，避免匹配到其他产品的同名组件：

```bash
# 运行桌面端 Button 的单元测试
pnpm exec vitest run packages/components/button/__tests__/button.test.tsx

# 运行 Mobile 项目的单元测试
pnpm exec vitest run --project @tdesign/mobile-react-test
```

需要单独运行某端的示例快照时，在其测试工程内执行 `test:snap`，例如 `pnpm -C packages/tdesign-react/test test:snap`。更新快照前先核对差异与预期行为一致。

### 编写测试

单元测试放在各产品组件目录的 `__tests__/` 中，示例快照测试位于各发布包的 `test/src/snap/` 中。

补充测试必须复用被测对象已有的文件与分组，禁止按功能、属性或回归问题拆分新文件；仅在对应端没有可承载的单测时创建首份测试。用例使用 `it` 或 `it.each`，组件根下按需组织为 `props`、`events`、`instanceFunctions` 和 `scenarios`。

共享测试工具位于 `internal/tests/`。完整编写规则见 [tdesign-component-test](./.codebuddy/skills/tdesign-component-test/SKILL.md)，运行与覆盖率说明见[测试指南](./packages/tdesign-react/test/README.md)。

### 代码检查与构建

根据改动涉及的产品运行对应测试与构建，并通过类型和代码规范检查：

```bash
pnpm run lint
```

| 产品   | 组件库构建              | 文档站点构建           |
| ------ | ----------------------- | ---------------------- |
| 桌面端 | `pnpm run build`        | `pnpm run site`        |
| 移动端 | `pnpm run build:mobile` | `pnpm run site:mobile` |
| Chat   | `pnpm run build:aigc`   | `pnpm run site:aigc`   |

组件库构建产物输出到各发布包目录的 `es/` 等目录中，不能作为源码修改。具体产物布局见[构建产物规范](./.codebuddy/specs/build-output-spec.md)。

## 子模块协作

子模块由 [`.gitmodules`](./.gitmodules) 声明，分别维护自己的 Git 历史：

| 目录               | 仓库                                                               | 职责                                |
| ------------------ | ------------------------------------------------------------------ | ----------------------------------- |
| `packages/common`  | [tdesign-common](https://github.com/Tencent/tdesign-common)        | 跨框架共享的样式、工具和文档        |
| `packages/ai-core` | [tdesign-ai-core](https://github.com/TDesignOteam/tdesign-ai-core) | 框架无关的 AI SDK，使用独立开发配置 |

涉及子模块的修改时：

1. 在对应子仓库中创建开发分支并提交修改；主仓库与子仓库可使用同名分支，便于协作。
2. 向子仓库提交 PR，并在主仓库 PR 中关联，说明依赖关系和验证方式。
3. 子仓库 PR 合入后，将本地子模块检出到已合入的提交，再更新主仓库的子模块指针。

以 common 为例，确认其代码已在子仓库提交并合入后，在主仓库中记录指针更新：

```bash
git add packages/common
git commit -m "chore: update common submodule"
```

仅在主仓库执行 `git add packages/common` 不会提交子仓库内尚未提交的文件。需要更新远程分支版本时，应明确指定目标子模块与提交，核对差异，避免同时推进无关子模块。

## 分支与提交

### 创建开发分支

贡献提交面向 `develop` 分支。首次为 Fork 配置上游仓库后，从最新的上游 `develop` 创建分支：

```bash
git remote add upstream https://github.com/Tencent/tdesign-react.git
git fetch upstream develop
git switch -c fix/button-focus upstream/develop
```

新组件可使用 `feature/button`，问题修复可使用 `fix/button-focus` 等名称。已有 `upstream` 时直接获取更新即可，无需重复添加。

### 提交信息

提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/)，由 [`commitlint.config.js`](./commitlint.config.js) 校验：

```text
feat(button): 新增 loading 状态
fix(input): 修复输入框聚焦问题
docs: 完善贡献指南
```

本地提交会通过 Husky 执行提交钩子；`lint-staged` 会格式化和检查匹配的暂存源码。提交前检查 `git diff` 和 `git status --short`，确保仅包含本次改动所需的源码、文档、测试和快照。

### 提交 Pull Request

按 [PR 模板](./.github/PULL_REQUEST_TEMPLATE.md) 填写变更性质、关联 Issue、需求背景和解决方案，并说明验证结果。

- 涉及 UI 或交互变化时，提供截图或 GIF。
- 涉及公开 API 或用法变化时，同步说明类型、文档、示例和 API 平台的变更。
- 在模板中按受影响的发布包填写更新日志；不需要纳入 Changelog 时注明。
- 涉及子模块时，关联对应 PR，并说明主仓库指针更新情况。
