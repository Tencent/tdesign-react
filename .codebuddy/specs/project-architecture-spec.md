# TDesign React 项目架构全景图 (Project Architecture Spec)

> 本规范描述 tdesign-react monorepo 的整体架构、子包关系、构建流程和关键配置。
> 包名、版本与命令以根目录及各包的 `package.json` 为准，workspace 成员以 `pnpm-workspace.yaml` 为准。

## 1. Monorepo 子包一览

```text
tdesign-react-mono (根)
├── packages/components          @tdesign/components           [私有] Web 组件源码
├── packages/mobile-components   @tdesign/mobile-components    [私有] Mobile 组件源码
├── packages/pro-components/chat @tdesign/pro-components-chat  [私有] AIGC/Chat 组件与 React 适配层
├── packages/common                                           [Git 子模块] 跨框架共享资源
│   ├── docs                     @tdesign/common-docs          [私有] 公共文档
│   ├── js                       @tdesign/common-js            [私有] 公共 JS 工具
│   └── style                    @tdesign/common-style         [私有] Web / Mobile 样式
├── packages/ai-core             @tdesign/ai-core              [Git 子模块] 独立 workspace
│   └── packages/chat-engine     @tdesign/ai-chat-engine        框架无关的对话引擎
├── packages/tdesign-react       tdesign-react                 [发布] Web 组件包，含 site/、test/
├── packages/tdesign-mobile-react tdesign-mobile-react         [发布] Mobile 组件包，含 site/、test/
├── packages/tdesign-react-aigc  @tdesign-react/chat             [发布] AIGC 组件包，含 site/、test/
└── internal/
    ├── tests                    @tdesign/internal-tests       [私有] 共享测试工具
    └── utils                    @tdesign/internal-utils       [私有] 路径工具
```

根 workspace 显式纳入三个产品的站点和测试工程，以及 common 的 `docs`、`js`、`style` 子包。`packages/common` 和 `packages/ai-core` 本身被排除；ai-core 的嵌套包也未纳入根 workspace。

### 子包依赖关系

```text
packages/common（共享样式、工具、文档）
  ├── 被 packages/components 使用        → packages/tdesign-react
  ├── 被 packages/mobile-components 使用 → packages/tdesign-mobile-react
  └── 被 packages/pro-components/chat 使用 → packages/tdesign-react-aigc

packages/pro-components/chat → packages/components（通过 tdesign-react 引用）
packages/pro-components/chat/chat-engine → @tdesign/web-components-chat/chat-engine
```

- 基础组件不得反向依赖 pro-components。
- React Chat 当前通过外部依赖 `@tdesign/web-components-chat` 转导出核心引擎 API，本地 `chat-engine/` 维护 React hooks、渲染组件等集成代码。
- `packages/ai-core` 保存独立的框架无关 SDK 源码。当前根 workspace 未将它接入 React Chat 依赖链，修改该子仓库不会自动替换 React Chat 使用的依赖。

## 2. 技术栈

| 类别 | 技术 | 配置来源 |
|------|------|------|
| UI 框架 | React | 各发布包的 `peerDependencies`；Web / Chat 与 Mobile 的最低版本要求不同 |
| 语言 | TypeScript | 根目录及各包的 `package.json`、`tsconfig*.json` |
| 样式 | Less + CSS Variables | `packages/common/style/` 与各包样式入口 |
| 包管理 | pnpm workspace | 根 `package.json` 的 `packageManager`、`pnpm-workspace.yaml`；子仓库使用各自配置 |
| 库构建 | Rollup | `script/rollup*.config.js` |
| 站点构建 | Vite | 各产品 `site/package.json` 与 Vite 配置 |
| 测试 | Vitest + @testing-library/react | 根 `vitest.config.ts`、各产品 `test/vitest.config.ts` |
| 代码检查 | ESLint + Prettier + TypeScript | 根目录脚本与对应配置 |
| 运行时依赖 | 图标、dayjs、lodash-es 等 | 各发布包的 `dependencies` |

## 3. 构建产物

### 3.1 Web 组件 (`tdesign-react`)

使用 `pnpm build` 构建，产出到 `packages/tdesign-react/`：

| 目录 | 格式 | 用途 |
|------|------|------|
| `es/` | ES Modules + CSS | 按需引入组件及 CSS 样式 |
| `esm/` | ES Modules + Less | 自定义主题 |
| `lib/` | ES Modules 无样式 | 搭配全量 CSS 使用 |
| `cjs/` | CommonJS | Node.js 环境或 SSR |
| `dist/` | UMD | CDN / `<script>` 直引 |

详见 [构建产物规范](build-output-spec.md)。

### 3.2 AIGC 组件 (`@tdesign-react/chat`)

使用 `pnpm build:aigc` 构建，产出 ES Modules 及类型声明到 `packages/tdesign-react-aigc/es/`。

### 3.3 Mobile 组件 (`tdesign-mobile-react`)

使用 `pnpm build:mobile` 构建，产出到 `packages/tdesign-mobile-react/{es,esm,lib,cjs,dist}/`。构建逻辑见 `script/rollup.mobile.config.js`、`tsconfig.mobile.build.json` 与发布包的构建脚本。

## 4. 站点开发

| 站点 | 命令 | 配置 | 路由 |
|------|------|------|------|
| Web | `pnpm dev` | `packages/tdesign-react/site/vite.config.js` | `packages/tdesign-react/site/site.config.mjs` |
| AIGC/Chat | `pnpm dev:aigc` | `packages/tdesign-react-aigc/site/vite.config.js` | `packages/tdesign-react-aigc/site/site.config.mjs` |
| Mobile | `pnpm dev:mobile` | `packages/tdesign-mobile-react/site/vite.config.mjs` | `packages/tdesign-mobile-react/site/web/site.config.js` |

## 5. 关键配置文件与 Agent 入口

| 文件 | 说明 |
|------|------|
| `pnpm-workspace.yaml` | 源码包、发布包、站点、测试工程及 common 子包的 workspace 声明 |
| `tsconfig.json` | TypeScript 主配置及源码路径映射 |
| `tsconfig.build.json` | Web 组件构建用 TS 配置 |
| `tsconfig.aigc.build.json` | AIGC 组件构建用 TS 配置 |
| `tsconfig.mobile.build.json` | Mobile 组件构建用 TS 配置 |
| `tsconfig.dev.json` | 开发用 TS 配置 |
| `tsconfig.vitest.json` | 测试用 TS 配置 |
| `vitest.config.ts` | 汇总 `packages/*/test/vitest.config.ts` 的 projects 配置 |
| `packages/*/test/vitest.config.ts` | 各产品的测试范围、环境、路径别名等配置 |
| `script/rollup.config.js` | Web 组件 Rollup 构建 |
| `script/rollup.aigc.config.js` | AIGC 组件 Rollup 构建 |
| `script/rollup.mobile.config.js` | Mobile 组件 Rollup 构建 |
| `.gitmodules` | common 与 ai-core 的 Git 子模块配置 |
| `commitlint.config.js` | Commit 规范配置 |
| `AGENTS.md` | 项目入口、核心约定与任务到 skill 的路由 |
| `.codebuddy/specs/` | 静态开发规范 |
| `.codebuddy/skills/` | 技能的统一维护位置，按任务读取 `SKILL.md` |
| `.agents/skills`、`.claude/skills`、`.cursor/skills` | 指向 `.codebuddy/skills/` 的工具发现入口 |

## 6. 组件文档与示例映射机制

每个组件都有配套的 **Markdown 文档** 和 **`_example/` 示例目录**，二者通过 `{{ xxx }}` 占位符建立一对一映射关系。

### 6.1 映射规则

```
组件 Markdown 中:   {{ basic }}
                        ↓ 站点构建时自动解析
对应文件:           _example/basic.tsx  （导出 React 组件，作为可交互 Demo 渲染到文档中）
```

**核心规律**：Markdown 中每个 `{{ xxx }}` 占位符对应同目录下 `_example/xxx.tsx` 文件中默认导出的 React 组件。

### 6.2 基础组件文档结构（双层拼接）

基础组件的文档由 **两层 Markdown 文件拼接** 而成：

| 层级 | 文件位置 | 内容 |
|------|----------|------|
| **文档主体（跨框架通用）** | `packages/common/docs/web/api/<component>.md` | 包含组件的**使用说明文本** + `{{ xxx }}` 示例占位符（这才是文档的核心内容） |
| **框架入口（React 特有）** | `packages/components/<component>/<component>.md` | 以 `:: BASE_DOC ::` 开头引入上层文档主体，后接框架特有的 API 表格 |

> ⚠️ **关键**：当基础组件的 `<component>.md` 以 `:: BASE_DOC ::` 开头时，说明文档主体（使用说明、示例占位符）**不在这个文件中**，而是在 `packages/common/docs/web/api/<component>.md` 里。AI 要了解组件用法，**应直接读取 `common/docs/web/api/` 下的对应文件**。

**拼接流程**：
```
packages/components/button/button.md        ← React 框架入口
  │
  ├─ :: BASE_DOC ::  ──→ 引入 packages/common/docs/web/api/button.md（文档主体）
  │     ├─ {{ base }}      ──→ _example/base.tsx
  │     ├─ {{ icon }}      ──→ _example/icon.tsx
  │     ├─ {{ ghost }}     ──→ _example/ghost.tsx
  │     └─ ...（使用说明和示例都在 common 中）
  │
  └─ ## API（React 特有的 API 表格）
```

**Mobile 组件**使用同样的双层拼接机制：公共文档位于 `packages/common/docs/mobile/api/<component>.md`，React API 和示例位于 `packages/mobile-components/<component>/`。查找示例时以当前文档中的占位符为准。

### 6.3 Pro 组件文档结构（直接编写）

Pro 组件（Chat 系列）**不使用 `:: BASE_DOC ::` 机制**，文档内容直接写在组件自身的 Markdown 文件中：

```
packages/pro-components/chat/chat-engine/chat-engine.md
  ├─ {{ basic }}           ──→ _example/basic.tsx
  ├─ {{ initial-messages }}──→ _example/initial-messages.tsx
  ├─ {{ agui-basic }}      ──→ _example/agui-basic.tsx
  └─ ...
```

### 6.4 AI 如何快速索引组件

> 🤖 **AI 索引路径**：
>
> **基础组件**（`packages/components/` 下）：
> 1. **先读取** `packages/common/docs/web/api/<component>.md` —— 这里是文档主体，包含使用说明和 `{{ xxx }}` 示例占位符
> 2. 通过 `{{ xxx }}` 定位 `packages/components/<component>/_example/xxx.tsx` —— 获取可运行示例代码
> 3. 再读取 `packages/components/<component>/<component>.md` 的 `:: BASE_DOC ::` 之后的内容 —— 获取 React 特有 API 表格
>
> **Mobile 组件**（`packages/mobile-components/` 下）：
> 1. 读取 `packages/common/docs/mobile/api/<component>.md` 获取公共说明
> 2. 读取 `packages/mobile-components/<component>/<component>.md` 获取 React API，并从同目录的 `_example/` 定位示例
>
> **Pro 组件**（`packages/pro-components/` 下）：
> 1. 直接读取 `<component>/<component>.md` —— 全部文档内容都在这里
> 2. 通过 `{{ xxx }}` 定位 `_example/xxx.tsx` —— 获取可运行示例代码

### 6.5 站点配置引用

站点通过动态 `import()` 引入 Markdown 文件，构建工具自动解析 `:: BASE_DOC ::` 和 `{{ xxx }}`：

```javascript
// packages/tdesign-react/site/site.config.mjs
{
  title: 'Button 按钮',
  name: 'button',
  component: () => import('@tdesign/components/button/button.md'),
}
```

## 7. React 19 兼容

项目通过 `_util/react-19-adapter.ts` 提供 React 19 兼容层：

- 该文件在 `sideEffects` 中声明，防止被 tree-shaking
- 路径：`packages/components/_util/react-19-adapter.ts`
- 作用：通过 `renderAdapter(createRoot)` 接入 `react-dom/client` 的渲染接口
