<p align="center">
  <a href="https://tdesign.tencent.com/" target="_blank">
    <img alt="TDesign Logo" width="200" src="https://tdesign.gtimg.com/site/TDesign.png" />
  </a>
</p>

<p align="center">
  <a href="./LICENSE">
    <img src="https://img.shields.io/github/license/Tencent/tdesign-react" alt="MIT License" />
  </a>
  <a href="./packages/components/">
    <img src="https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black" alt="React" />
  </a>
  <a href="./tsconfig.json">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  </a>
  <a href="./pnpm-workspace.yaml">
    <img src="https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white" alt="pnpm workspace" />
  </a>
  <a href="https://app.codecov.io/gh/Tencent/tdesign-react">
    <img src="https://img.shields.io/codecov/c/github/Tencent/tdesign-react/develop.svg?style=flat-square" alt="Code coverage" />
  </a>
  <a href="https://pkg.pr.new/~/Tencent/tdesign-react">
    <img src="https://pkg.pr.new/badge/Tencent/tdesign-react?style=flat&color=000&logoSize=auto" alt="Continuous Releases" />
  </a>
  <a href="https://deepwiki.com/Tencent/tdesign-react">
    <img src="https://img.shields.io/badge/Ask-DeepWiki-0052CC" alt="Ask DeepWiki" />
  </a>
</p>

简体中文 | [English](./README.md)

本仓库采用 Monorepo 结构，统一维护 [TDesign](https://tdesign.tencent.com/) 的 React 桌面端组件、移动端组件和 AI Chat 组件。仓库同时包含各组件库的文档站点、共享测试工具和构建脚本。

## 组件库

以下包均独立发布到 npm，可根据项目需要安装使用。仓库根目录是私有工作空间，应用中请安装对应的发布包。

| 包                                                                           | 简介        | 使用文档                                                |
| ---------------------------------------------------------------------------- | ----------- | ------------------------------------------------------- |
| [`tdesign-react`](https://www.npmjs.com/package/tdesign-react)               | 桌面端组件  | [桌面端文档](https://tdesign.tencent.com/react/)        |
| [`tdesign-mobile-react`](https://www.npmjs.com/package/tdesign-mobile-react) | 移动端组件  | [移动端文档](https://tdesign.tencent.com/mobile-react/) |
| [`@tdesign-react/chat`](https://www.npmjs.com/package/@tdesign-react/chat)   | AI 对话组件 | [Chat 文档](https://tdesign.tencent.com/react-chat/)    |

## 技术特性

- **桌面端与移动端支持**：分别提供适用于桌面端和移动端的组件库，遵循统一的 TDesign 设计规范。
- **TypeScript API**：提供组件 API 的类型声明，支持 TypeScript 类型检查和编辑器提示。
- **主题与深色模式**：基于统一的设计变量和基础样式，支持[主题定制](https://tdesign.tencent.com/react/custom-theme)与[深色模式](https://tdesign.tencent.com/react/dark-mode)。
- **国际化与全局配置**：内置多语言资源，支持通过 ConfigProvider 设置组件语言与默认选项。
- **按需引入**：支持 Tree Shaking，提供多种构建产物，适配不同的样式和构建工具需求。
- **AI 对话界面**：通过 ChatBot 快速集成完整聊天界面，也可通过 ChatEngine React hooks 与独立组件组合定制。

## 快速开始

### 桌面端

在已有 React 项目中安装桌面端组件库：

```bash
npm install tdesign-react
```

引入组件与公共样式：

```tsx
import React from "react";
import { Button } from "tdesign-react";
import "tdesign-react/es/style/index.css";

export default function App() {
  return <Button theme="primary">Hello TDesign</Button>;
}
```

引入方式与 React 19 适配见[快速开始指南](https://tdesign.tencent.com/react/getting-started)。npm 包包含多种格式的构建产物，各目录的用途见[构建产物说明](https://github.com/Tencent/tdesign/blob/main/docs/develop-install.md)。

可通过 [TDesign Starter](https://tdesign.tencent.com/starter/react/) 快速创建基于 TDesign 的业务项目。

### 移动端与 Chat

按应用场景安装对应组件库：

```bash
# 移动端 UI
npm install tdesign-mobile-react

# AI 对话组件
npm install @tdesign-react/chat
```

组件用法、样式引入方式与 React 版本要求，请分别参考[移动端指南](https://tdesign.tencent.com/mobile-react/getting-started)和 [Chat 指南](https://tdesign.tencent.com/react-chat/getting-started)。

### 浏览器兼容性

请查阅[桌面端组件库浏览器兼容性说明](https://github.com/Tencent/tdesign/wiki/Browser-Compatibility)。移动端和 Chat 场景还需结合对应组件库文档及应用使用的浏览器特性确认兼容范围。

## 仓库架构

组件源码、npm 包入口、文档站点和测试工程分别维护。共享样式、设计变量（Design Token）、框架无关的工具函数和文档资源统一维护在 `tdesign-common` Git 子模块中。

```text
tdesign-react/
├── packages/
│   ├── components/             # 桌面端组件源码、示例与测试
│   ├── mobile-components/      # 移动端组件源码、示例与测试
│   ├── pro-components/chat/    # Chat 组件与 ChatEngine React 集成
│   ├── common/                 # tdesign-common Git 子模块
│   ├── ai-core/                # 框架无关的 AI SDK 子模块，使用独立 workspace
│   ├── tdesign-react/          # 桌面端组件库入口、文档站点与测试工程
│   ├── tdesign-mobile-react/   # 移动端组件库入口、文档站点与测试工程
│   └── tdesign-react-aigc/     # Chat 组件库入口、文档站点与测试工程
├── internal/
│   ├── tests/                  # 公共测试工具
│   └── utils/                  # 内部路径工具
└── script/                     # 组件库构建、仓库维护与代码生成
```

仓库通过 **pnpm workspaces** 管理工作空间中的包，使用 **Vite** 运行和构建文档站点、**Rollup** 构建组件库，并使用 **Vitest 和 Testing Library** 编写和运行组件测试。

组件开发与问题修复主要涉及 `packages/components`、`packages/mobile-components` 和 `packages/pro-components/chat` 目录；共享样式与设计变量位于 `packages/common`。`ai-core` 子模块使用独立 workspace；React Chat 当前通过 `@tdesign/web-components-chat` 引用核心引擎 API。

## 本地开发

本地开发请使用 [`.node-version`](./.node-version) 指定的 **Node.js 22** 和 **pnpm 10**；pnpm 的具体版本以根目录 [`package.json`](./package.json) 的 `packageManager` 字段为准。这是仓库的开发环境要求，应用运行时要求请查阅对应组件库文档。

```bash
git clone https://github.com/Tencent/tdesign-react.git
cd tdesign-react

# 初始化共享资源与 AI SDK 子模块
pnpm run init
pnpm install

# 启动桌面端文档站点
pnpm run dev
```

以下命令均在仓库根目录执行：

| 目标   | 本地开发              | 构建                    | 测试                   |
| ------ | --------------------- | ----------------------- | ---------------------- |
| 桌面端 | `pnpm run dev`        | `pnpm run build`        | `pnpm run test:web`    |
| 移动端 | `pnpm run dev:mobile` | `pnpm run build:mobile` | `pnpm run test:mobile` |
| Chat   | `pnpm run dev:aigc`   | `pnpm run build:aigc`   | `pnpm run test:chat`   |

执行 `pnpm run lint` 进行类型与代码规范检查。运行指定组件测试的方法见[桌面端测试指南](./packages/tdesign-react/test/README.md)，组件开发及子模块协作方式见[贡献指南](./CONTRIBUTING.md)。

## TDesign 生态

TDesign 还提供其他技术栈实现：[Vue 3](https://github.com/Tencent/tdesign-vue-next)、[Vue 2](https://github.com/Tencent/tdesign-vue)、[微信小程序](https://github.com/Tencent/tdesign-miniprogram)与 [Flutter](https://github.com/Tencent/tdesign-flutter)。

## 参与贡献

欢迎反馈问题、完善文档、补充测试和贡献代码。提交 [Pull Request](https://github.com/Tencent/tdesign-react/pulls) 前，请阅读[贡献指南](./CONTRIBUTING.md)与[行为准则](./CODE_OF_CONDUCT.md)。使用 AI Agent 参与开发时，请先阅读 [AGENTS.md](./AGENTS.md)。

### 贡献成员

<a href="https://openomy.app/github/tencent/tdesign-react" target="_blank" style="display: block; width: 100%;" align="center">
  <img src="https://openomy.app/svg?repo=tencent/tdesign-react&chart=bubble&latestMonth=12" alt="贡献成员分布" style="display: block; width: 100%;" />
</a>

## 反馈与社区

请通过 [GitHub Issues](https://github.com/Tencent/tdesign-react/issues) 反馈问题与功能建议。反馈问题时，请提供相关包名、版本号和最小复现示例，以便排查。

扫描二维码加入 TDesign React 用户交流群：

<img src="https://raw.githubusercontent.com/Tencent/tdesign/main/packages/site-components/src/images/groups/react-group.png" width="200" alt="TDesign React 用户交流群二维码" />

## 开源协议

遵循 [MIT 协议](./LICENSE)。
