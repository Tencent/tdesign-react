# AGENTS.md — TDesign React Monorepo

> **AI Agent 入口指南**
> 本文件是 tdesign-react monorepo 的顶层 AI Agent 指引。在生成、修改或审查本仓库代码前，请先阅读本文件了解全局上下文。

## 1. Skills

按任务读取对应 `SKILL.md`，命中多项时组合使用。

| 任务 | 必须先读 |
|------|------|
| 新增组件、初始化组件结构 | [tdesign-create-component](.codebuddy/skills/tdesign-create-component/SKILL.md) |
| 新增或修改组件样式、样式入口 | [tdesign-component-style](.codebuddy/skills/tdesign-component-style/SKILL.md) |
| 定位、编写、修复或运行 Web、Mobile、Chat 测试及快照 | [tdesign-component-test](.codebuddy/skills/tdesign-component-test/SKILL.md) |
| 开发、修改或调试 AIGC/Chat 组件及 ChatEngine React 集成 | [tdesign-pro-component](.codebuddy/skills/tdesign-pro-component/SKILL.md)，以及 [ChatEngine 指南](packages/pro-components/chat/chat-engine/AGENTS.md) |

技能统一维护在 `.codebuddy/skills/`，`.agents/skills`、`.claude/skills` 和 `.cursor/skills` 通过软链接复用。新增或修改技能时同步更新本表。

## 2. 项目概览

目录与命令以 `pnpm-workspace.yaml`、根目录及各包的 `package.json` 为准。

| 项目 | 说明 |
|------|------|
| **名称** | TDesign React |
| **定位** | 腾讯 TDesign 设计体系的 React 实现，包含 Web、Mobile 和 AI/AIGC 组件 |
| **仓库结构** | pnpm workspace monorepo |
| **包管理器** | pnpm，版本以根目录 `package.json` 的 `packageManager` 为准 |
| **主要语言** | TypeScript + React，各产品的 React 版本要求以发布包的 `peerDependencies` 为准 |
| **样式方案** | Less + CSS Variables + BEM 命名 |
| **构建工具** | Rollup（库构建）+ Vite（站点开发）|
| **测试框架** | Vitest + @testing-library/react |

## 3. 产品线

本仓库维护 Web、AIGC/Chat 和 Mobile 三条产品线：

### 3.1 TDesign React（基础组件库）

- **npm 包名**: `tdesign-react`
- **官网**: tdesign.tencent.com/react
- **源码**: `packages/components/`
- **发布包**: `packages/tdesign-react/`
- **站点**: `packages/tdesign-react/site/`
- **开发命令**: `pnpm dev`

### 3.2 TDesign React AIGC（AI 组件库）

- **npm 包名**: `@tdesign-react/chat`
- **官网**: tdesign.tencent.com/react-chat
- **源码**: `packages/pro-components/chat/`（Chat 组件与 ChatEngine React 适配层）
- **发布包**: `packages/tdesign-react-aigc/`
- **站点**: `packages/tdesign-react-aigc/site/`
- **开发命令**: `pnpm dev:aigc`
- **详细指南**: `packages/pro-components/chat/chat-engine/AGENTS.md`

### 3.3 TDesign Mobile React（移动端组件库）

- **npm 包名**: `tdesign-mobile-react`
- **官网**: tdesign.tencent.com/mobile-react
- **源码**: `packages/mobile-components/`
- **发布包**: `packages/tdesign-mobile-react/`
- **站点**: `packages/tdesign-mobile-react/site/`
- **开发命令**: `pnpm dev:mobile`

### 3.4 共享子仓库

- `packages/common/`：跨框架共享的样式、工具和文档。
- `packages/ai-core/`：框架无关的 AI SDK，包含 `@tdesign/ai-chat-engine` 等包，拥有独立的 pnpm workspace；当前未纳入根 workspace。React Chat 当前通过 `@tdesign/web-components-chat` 引用引擎 API，不能假定修改本地 ai-core 会自动影响 React Chat。

## 4. 仓库目录结构

```
tdesign-react/
├── packages/
│   ├── components/              # Web 基础组件源码
│   │   ├── button/              #    每个组件独立目录
│   │   ├── hooks/               #    公共 hooks
│   │   ├── _util/               #    工具函数
│   │   ├── common.ts            #    公共类型（TNode, StyledProps 等）
│   │   └── index.ts             #    统一导出
│   ├── mobile-components/       # Mobile 组件源码
│   ├── pro-components/          # 🟠 Pro 组件源码
│   │   └── chat/                #    AIGC Chat 组件套件
│   │       ├── chatbot/         #    ChatBot 高阶组件
│   │       ├── chat-engine/     #    ChatEngine React hooks、渲染组件与核心 API 转导出
│   │       ├── chat-message/    #    消息组件
│   │       ├── chat-sender/     #    发送组件
│   │       └── ...              #    更多子组件
│   ├── common/                  # 🟢 公共子仓库（git submodule）
│   │   ├── style/web/           #    跨框架共享的 Less 样式
│   │   │   ├── components/      #    Web 组件样式
│   │   │   ├── _variables.less #    变量入口
│   │   │   └── theme/          #    主题与 Design Token
│   │   ├── style/mobile/        #    Mobile 组件样式
│   │   ├── js/                  #    跨框架共享的 JS 工具
│   │   └── docs/                #    跨框架共享的组件文档
│   ├── ai-core/                 # AI SDK 子仓库，独立 workspace
│   ├── tdesign-react/           # 📦 基础组件发布包
│   │   ├── site/                #    官网站点
│   │   ├── test/                #    Web 测试工程
│   │   └── package.json         #    npm 发布配置
│   ├── tdesign-mobile-react/    # Mobile 发布包，含 site/、test/
│   └── tdesign-react-aigc/      # 📦 AIGC 组件发布包
│       ├── site/                #    AIGC 官网站点
│       ├── test/                #    Chat 测试工程
│       └── package.json         #    npm 发布配置
├── script/                      # 构建脚本
│   ├── rollup.config.js         #    基础组件构建
│   ├── rollup.aigc.config.js    #    AIGC 组件构建
│   └── rollup.mobile.config.js  #    Mobile 组件构建
├── internal/                    # 内部工具包
│   ├── tests/                   #    共享测试工具（@tdesign/internal-tests）
│   └── utils/                   #    路径工具（@tdesign/internal-utils）
├── vitest.config.ts             # Vitest 配置（projects 模式）
├── tsconfig.json                # TypeScript 主配置
├── .codebuddy/                  # AI Coding 规范和技能
│   ├── specs/                   #    开发规范文档
│   └── skills/                  #    AI 开发技能
├── .agents/skills               # Codex 入口 → ../.codebuddy/skills
├── .claude/skills               # Claude 入口 → ../.codebuddy/skills
├── .cursor/skills               # Cursor 入口 → ../.codebuddy/skills
└── pnpm-workspace.yaml          # Workspace 配置
```

## 5. 核心开发约定

### 5.1 组件开发模式（基础组件）

```typescript
// 标准组件结构
import { forwardRef } from 'react';
import useConfig from '../hooks/useConfig';
import useDefaultProps from '../hooks/useDefaultProps';
import { componentDefaultProps } from './defaultProps';
import type { ComponentProps } from './type';

const Component = forwardRef<HTMLDivElement, ComponentProps>((originProps, ref) => {
  const props = useDefaultProps(originProps, componentDefaultProps);
  const { classPrefix } = useConfig();
  // ...
});

Component.displayName = 'Component';
export default Component;
```

### 5.2 关键约定

- **禁止手动修改** `type.ts` 和 `defaultProps.ts`（自动生成文件）
- **禁止硬编码** CSS 前缀 `t-`，必须使用 `useConfig().classPrefix`
- **lodash 导入** 使用 `lodash-es` 或 `lodash/xxx` 按需导入
- **受控模式** 使用 `useControlled` hook
- **TNode 渲染** 使用 `parseTNode` 工具函数
- **样式**：Web 在 `packages/common/style/web/components/`，Mobile 在 `packages/common/style/mobile/components/` 中维护（git submodule）

### 5.3 组件文档与示例映射

每个组件的 API 文档和用法示例通过 `{{ xxx }}` 占位符与 `_example/xxx.tsx` 一一映射：

```
组件 Markdown 中:   {{ basic }}
                        ↓ 站点构建时自动解析
对应文件:           _example/basic.tsx  → 默认导出的 React 组件渲染为可交互 Demo
```

**两种文档模式**：
- **基础组件**：组件的 `<component>.md` 以 `:: BASE_DOC ::` 开头，文档主体（使用说明 + `{{ xxx }}` 示例占位符）实际存放在 **`packages/common/docs/web/api/<component>.md`**，构建时自动拼接。组件自身的 `.md` 只追加 React 框架特有的 API 文档
- **Mobile 组件**：同样使用 `:: BASE_DOC ::`，文档主体位于 `packages/common/docs/mobile/api/<component>.md`，React API 与示例位于 `packages/mobile-components/<component>/`
- **Pro 组件**：直接在自身 `<component>.md` 中编写全部内容（不使用 `:: BASE_DOC ::`）

**AI 快速索引组件用法**：
1. **基础组件**：读取 `packages/common/docs/web/api/<component>.md` → 获取使用说明和 `{{ xxx }}` 示例索引；再读取 `packages/components/<component>/<component>.md` → 获取 React 特有 API
2. **Mobile 组件**：读取 `packages/common/docs/mobile/api/<component>.md`，再读取 `packages/mobile-components/<component>/<component>.md`
3. **Pro 组件**：直接读取 `packages/pro-components/chat/<component>/<component>.md` → 获取全部文档
4. 根据 `{{ xxx }}` 占位符找到对应组件的 `_example/xxx.tsx` → 获取可运行的示例代码

详见 `.codebuddy/specs/project-architecture-spec.md` 第 6 节。

### 5.4 AIGC 组件开发

AIGC/Chat 组件有独立的开发规范，详见：
- **Agent 指南**: `packages/pro-components/chat/chat-engine/AGENTS.md`
- **项目架构**: [项目架构全景图](.codebuddy/specs/project-architecture-spec.md)
- **组件文档**: `packages/pro-components/chat/chat-engine/chat-engine.md`

### 5.5 测试

编写或修改 Web、Mobile、Chat 测试时先读 [tdesign-component-test](.codebuddy/skills/tdesign-component-test/SKILL.md)。先查对应端已有的 `__tests__`，补用例必须复用所属测试文件，禁止按功能或回归问题拆文件。仅在该端没有可承载的单测时创建首份测试。统一用 `it`，组件根下按需使用 `props`、`events`、`instanceFunctions`、`scenarios`。

## 6. 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm install` | 安装依赖 |
| `pnpm run init` | 初始化 git submodule |
| `pnpm dev` | 启动基础组件站点开发 |
| `pnpm dev:aigc` | 启动 AIGC 组件站点开发 |
| `pnpm dev:mobile` | 启动 Mobile 组件站点开发 |
| `pnpm build` | 构建基础组件（输出 es/esm/lib/cjs/dist） |
| `pnpm build:aigc` | 构建 AIGC 组件 |
| `pnpm build:mobile` | 构建 Mobile 组件 |
| `pnpm test:web / test:mobile / test:chat` | 运行 Web / Mobile / Chat 测试 |
| `pnpm lint` | 代码检查 |

## 7. AI Coding 资源索引

### Specs（开发规范）

| 文件 | 说明 |
|------|------|
| `.codebuddy/specs/api-design-spec.md` | API 设计规范（TNode、事件、受控模式） |
| `.codebuddy/specs/css-naming-spec.md` | CSS 命名规范（BEM、状态类、Design Token） |
| `.codebuddy/specs/build-output-spec.md` | 构建产物目录与包入口规范 |
| `.codebuddy/specs/common-errors.md` | 常见错误与反模式参考 |
| `.codebuddy/specs/project-architecture-spec.md` | 项目架构全景图 |
| `.codebuddy/specs/monorepo-workflow-spec.md` | Monorepo 工作流规范 |
| `.codebuddy/specs/hooks-catalog-spec.md` | 公共 Hooks 目录与用法 |

### ChatEngine 专属文档

| 文件 | 说明 |
|------|------|
| `packages/pro-components/chat/chat-engine/AGENTS.md` | ChatEngine Agent 指南 |
| `packages/pro-components/chat/chat-engine/chat-engine.md` | 组件使用文档 |

## 8. Anti-Patterns（全局禁忌）

- ❌ 不要直接修改 `packages/common/` 中的文件后忘记在子仓库内提交
- ❌ 不要在组件中使用 `import { xxx } from 'lodash'`（应按需导入）
- ❌ 不要跳过 `useDefaultProps`，直接在参数解构中写默认值
- ❌ 不要在基础组件中引入 pro-components 的依赖（单向依赖）
- ❌ 不要在 React 组件中硬编码 CSS 类名前缀 `t-`
