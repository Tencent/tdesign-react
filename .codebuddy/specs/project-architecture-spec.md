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

图中目录均相对于 `packages/`。实线从组件源码指向 npm 发布包，虚线从使用方指向依赖。

```mermaid
flowchart LR
    mobile["Mobile 组件<br/>mobile-components/"] --> mobilePkg(["tdesign-mobile-react"])
    web["Web 组件<br/>components/"] --> webPkg(["tdesign-react"])
    chat["React Chat 组件<br/>pro-components/chat/"] --> chatPkg(["@tdesign-react/chat"])

    mobile -.-> common["共享样式与工具<br/>common/"]
    web -.-> common
    chat -.-> webPkg
    chat -.-> engine["外部 ChatEngine<br/>@tdesign/web-components-chat"]

    classDef default font-size:13px
```

- **共享资源**：三个产品的文档站点也使用 `packages/common` 中的公共文档和样式。
- **单向依赖**：React Chat 通过 `tdesign-react` 使用 Web 组件，基础组件不得反向依赖 `pro-components`。
- **引擎接入**：`packages/pro-components/chat/chat-engine/` 提供 React Hooks 和渲染组件，并从 `@tdesign/web-components-chat/chat-engine` 转导出核心 API。`packages/ai-core` 是独立 workspace，修改其中的 SDK 源码不会自动影响 React Chat。

## 2. 技术栈

| 类别       | 技术                            | 配置来源                                                                         |
| ---------- | ------------------------------- | -------------------------------------------------------------------------------- |
| UI 框架    | React                           | 各发布包的 `peerDependencies`；Web / Chat 与 Mobile 的最低版本要求不同           |
| 语言       | TypeScript                      | 根目录及各包的 `package.json`、`tsconfig*.json`                                  |
| 样式       | Less + CSS Variables            | `packages/common/style/` 与各包样式入口                                          |
| 包管理     | pnpm workspace                  | 根 `package.json` 的 `packageManager`、`pnpm-workspace.yaml`；子仓库使用各自配置 |
| 库构建     | Rollup                          | `script/rollup*.config.js`                                                       |
| 站点构建   | Vite                            | 各产品 `site/package.json` 与 Vite 配置                                          |
| 测试       | Vitest + @testing-library/react | 根 `vitest.config.ts`、各产品 `test/vitest.config.ts`                            |
| 代码检查   | ESLint + Prettier + TypeScript  | 根目录脚本与对应配置                                                             |
| 运行时依赖 | 图标、dayjs、lodash-es 等       | 各发布包的 `dependencies`                                                        |

## 3. 构建产物

### 3.1 Web 组件 (`tdesign-react`)

使用 `pnpm build` 构建，产出到 `packages/tdesign-react/`：

| 目录    | 格式              | 用途                    |
| ------- | ----------------- | ----------------------- |
| `es/`   | ES Modules + CSS  | 按需引入组件及 CSS 样式 |
| `esm/`  | ES Modules + Less | 自定义主题              |
| `lib/`  | ES Modules 无样式 | 搭配全量 CSS 使用       |
| `cjs/`  | CommonJS          | Node.js 环境或 SSR      |
| `dist/` | UMD               | CDN / `<script>` 直引   |

详见 [构建产物规范](build-output-spec.md)。

### 3.2 AIGC 组件 (`@tdesign-react/chat`)

使用 `pnpm build:aigc` 构建，产出 ES Modules 及类型声明到 `packages/tdesign-react-aigc/es/`。

### 3.3 Mobile 组件 (`tdesign-mobile-react`)

使用 `pnpm build:mobile` 构建，产出到 `packages/tdesign-mobile-react/{es,esm,lib,cjs,dist}/`。

构建逻辑见 `script/rollup.mobile.config.js`、`tsconfig.mobile.build.json` 与发布包的构建脚本。

## 4. 站点开发

| 站点      | 命令              | 配置                                                 | 路由                                                    |
| --------- | ----------------- | ---------------------------------------------------- | ------------------------------------------------------- |
| Web       | `pnpm dev`        | `packages/tdesign-react/site/vite.config.js`         | `packages/tdesign-react/site/site.config.mjs`           |
| AIGC/Chat | `pnpm dev:aigc`   | `packages/tdesign-react-aigc/site/vite.config.js`    | `packages/tdesign-react-aigc/site/site.config.mjs`      |
| Mobile    | `pnpm dev:mobile` | `packages/tdesign-mobile-react/site/vite.config.mjs` | `packages/tdesign-mobile-react/site/web/site.config.js` |

## 5. 关键配置文件

### 5.1 仓库通用配置

| 文件                   | 用途                                                     |
| ---------------------- | -------------------------------------------------------- |
| `package.json`         | 根目录的开发、构建和测试命令，以及 pnpm 版本             |
| `pnpm-workspace.yaml`  | 定义根 workspace 包含和排除的目录                        |
| `tsconfig.json`        | TypeScript 基础配置和三端源码路径映射                    |
| `tsconfig.dev.json`    | 开发时检查类型，不输出编译产物                           |
| `vitest.config.ts`     | 通过 `packages/*/test/vitest.config.ts` 加载三端测试项目 |
| `.gitmodules`          | 配置 common 和 ai-core 两个 Git 子模块                   |
| `commitlint.config.js` | 校验 Git 提交信息                                        |

### 5.2 Web、Mobile、AIGC 构建与测试配置

以下路径均相对于仓库根目录。各端的 Vite 配置和站点路由见[第 4 节](#4-站点开发)。

| 产品      | Rollup 构建                      | TypeScript 类型声明          | Vitest 测试                                           |
| --------- | -------------------------------- | ---------------------------- | ----------------------------------------------------- |
| Web       | `script/rollup.config.js`        | `tsconfig.build.json`        | `packages/tdesign-react/test/vitest.config.ts`        |
| Mobile    | `script/rollup.mobile.config.js` | `tsconfig.mobile.build.json` | `packages/tdesign-mobile-react/test/vitest.config.ts` |
| AIGC/Chat | `script/rollup.aigc.config.js`   | `tsconfig.aigc.build.json`   | `packages/tdesign-react-aigc/test/vitest.config.ts`   |

- **Web** 的 Vitest 配置额外引用 `tsconfig.vitest.json`，仅用于 Web 测试。
- **Mobile** 的 `pnpm build:mobile` 由 `packages/tdesign-mobile-react/package.json` 中的 `build` 脚本执行。
- **AIGC/Chat** 构建类型声明时，`tsconfig.aigc.build.json` 将 `tdesign-react` 映射到 AIGC 发布包安装的依赖，覆盖根配置中的 Web 源码映射。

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

| 层级                       | 文件位置                                         | 内容                                                                        |
| -------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------- |
| **文档主体（跨框架通用）** | `packages/common/docs/web/api/<component>.md`    | 包含组件的**使用说明文本** + `{{ xxx }}` 示例占位符（这才是文档的核心内容） |
| **框架入口（React 特有）** | `packages/components/<component>/<component>.md` | 以 `:: BASE_DOC ::` 开头引入上层文档主体，后接框架特有的 API 表格           |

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
>
> 1. **先读取** `packages/common/docs/web/api/<component>.md` —— 这里是文档主体，包含使用说明和 `{{ xxx }}` 示例占位符
> 2. 通过 `{{ xxx }}` 定位 `packages/components/<component>/_example/xxx.tsx` —— 获取可运行示例代码
> 3. 再读取 `packages/components/<component>/<component>.md` 的 `:: BASE_DOC ::` 之后的内容 —— 获取 React 特有 API 表格
>
> **Mobile 组件**（`packages/mobile-components/` 下）：
>
> 1. 读取 `packages/common/docs/mobile/api/<component>.md` 获取公共说明
> 2. 读取 `packages/mobile-components/<component>/<component>.md` 获取 React API，并从同目录的 `_example/` 定位示例
>
> **Pro 组件**（`packages/pro-components/` 下）：
>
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
- 作用：适配 React 19 中 `forwardRef`、`defaultProps` 等行为变更
