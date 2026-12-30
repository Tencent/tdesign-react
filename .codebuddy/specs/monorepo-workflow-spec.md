# TDesign Monorepo 工作流规范 (Monorepo Workflow Spec)

> 本规范定义 tdesign-react pnpm workspace monorepo 的日常开发、构建、测试工作流。

## 1. Workspace 配置

### pnpm-workspace.yaml

```yaml
packages:
  - 'packages/*'
  - 'packages/pro-components/*'
  - 'packages/*/site'
  - 'packages/*/test'
  - 'internal/*'
  - '!packages/ai-core'
  - '!packages/common'
  - 'packages/common/docs'
  - 'packages/common/js'
  - 'packages/common/style'

shamefullyHoist: true
```

Workspace 成员以根目录 `pnpm-workspace.yaml` 为准；嵌套包需要显式匹配。`packages/ai-core` 使用独立 workspace，未纳入根 workspace。内部包之间使用 `workspace:^` 协议引用。

### 包管理器

```bash
# 先查看根目录 package.json 的 packageManager，使用声明的 pnpm 版本

# 安装依赖（首次 clone 或更新后）
pnpm install

# 初始化子仓库
pnpm run init    # = git submodule init && git submodule update
```

## 2. 共享子仓库（Git Submodule）

本仓库的子模块由 `.gitmodules` 声明：`packages/common` 提供共享样式、工具和文档，`packages/ai-core` 提供框架无关的 AI SDK。子仓库使用各自的包管理与开发配置，修改须在对应子仓库中提交，再更新主仓库指针。

### 特殊性

`packages/common` 是一个 **git submodule**，指向独立仓库 `Tencent/tdesign-common`。

```ini
# .gitmodules
[submodule "packages/common"]
    path = packages/common
    url = https://github.com/Tencent/tdesign-common.git
```

### ⚠️ 关键注意事项

1. **修改 common 中的文件**需要在子仓库内单独提交：
   ```bash
   cd packages/common
   git add .
   git commit -m "fix: 修改样式"
   git push origin develop
   cd ../..
   git add packages/common
   git commit -m "chore: update common submodule"
   ```

2. **初始化或恢复到主仓库记录的版本**：
   ```bash
   pnpm run init
   ```

   需要跟进 common 的远程分支时，单独执行 `git submodule update --init --remote packages/common`，核对变更后再更新主仓库指针。

3. **跨框架共享**：common 中的样式和 JS 工具被 React/Vue/小程序等多个框架实现共用，修改需谨慎评估影响。

### common 内部结构

```
packages/common/
├── style/web/
│   ├── components/              # Web 组件的 Less 样式
│   │   ├── button/index.less
│   │   ├── input/index.less
│   │   └── ...
│   ├── _variables.less          # 变量入口
│   ├── theme/                   # 主题与 Design Token
│   └── _global.less             # 全局样式
├── style/mobile/                # Mobile 组件样式
├── js/                          # 跨框架公共 JS 工具
│   ├── tree-v1/                 # Tree 数据结构
│   ├── upload/                  # Upload 工具
│   └── ...
├── docs/                        # Web / Mobile 公共组件文档
│   ├── web/api/
│   └── mobile/api/
├── api.md                       # API 设计规范源文档
├── css-naming.md                # CSS 命名规范源文档
└── develop-install.md           # 构建安装规范源文档
```

### ai-core 开发边界

`packages/ai-core` 包含 `@tdesign/ai-chat-engine` 等包，依赖安装、构建和测试在该子仓库内按其 `package.json` 执行。React Chat 当前从 `@tdesign/web-components-chat/chat-engine` 引用核心 API，根 workspace 没有将本地 ai-core 接入这条依赖链；修改本地子仓库不会自动替换 React Chat 的引擎依赖。

## 3. 日常开发流程

开始前按根 [AGENTS.md](../../AGENTS.md) 的任务路由读取相应技能；涉及测试时同时读取测试技能。

### 3.1 基础组件开发

```bash
# 1. 启动站点开发服务
pnpm dev

# 2. 在 packages/components/<component>/ 下开发
#    修改会自动热更新到站点

# 3. 样式修改（如需）
#    编辑 packages/common/style/web/components/<component>/index.less

# 4. 运行测试
pnpm test:web
```

### 3.2 AIGC 组件开发

```bash
# 1. 启动 AIGC 站点开发服务
pnpm dev:aigc

# 2. 在 packages/pro-components/chat/ 下开发

# 3. 构建 AIGC 包
pnpm build:aigc

# 4. 运行 Chat 测试
pnpm test:chat
```

### 3.3 Mobile 组件开发

```bash
# 启动 Mobile 站点，在 packages/mobile-components/<component>/ 下开发
pnpm dev:mobile

# 样式位于 packages/common/style/mobile/components/<component>/
pnpm test:mobile
pnpm build:mobile
```

### 3.4 新建组件

```bash
# 使用脚本初始化组件结构
pnpm run init:component

# 或手动创建，参考 .codebuddy/skills/tdesign-create-component/
```

## 4. 构建流程

### 4.1 基础组件构建

```bash
# 完整构建（清理 → Rollup 打包 → TypeScript 声明）
pnpm build

# 等同于执行：
#   1. rimraf packages/tdesign-react/{es,lib,dist,esm,cjs}/*
#   2. rollup -c script/rollup.config.js
#   3. node script/utils/bundle-override.js
#   4. tsc --outDir packages/tdesign-react/{es,esm,cjs,lib}/  (4 个并行)
```

**产物目录**：`packages/tdesign-react/{es,esm,lib,cjs,dist}/`

### 4.2 AIGC 组件构建

```bash
pnpm build:aigc

# 等同于：
#   1. rollup -c script/rollup.aigc.config.js
#   2. tsc -p tsconfig.aigc.build.json --outDir packages/tdesign-react-aigc/es/
```

**产物目录**：`packages/tdesign-react-aigc/es/`

### 4.3 Mobile 组件构建

```bash
pnpm build:mobile
```

构建入口为 `packages/tdesign-mobile-react/package.json`，依次执行 Rollup、入口调整与类型声明生成。产物位于 `packages/tdesign-mobile-react/{es,esm,lib,cjs,dist}/`。

### 4.4 站点构建

```bash
# 基础组件官网
pnpm site

# AIGC 组件官网
pnpm site:aigc

# Mobile 组件官网
pnpm site:mobile
```

## 5. 测试流程

### 5.1 命令

```bash
# 运行对应端测试（单元测试 + 快照）
pnpm test:web      # Web 组件
pnpm test:mobile   # Mobile 组件
pnpm test:chat     # Chat 组件

# 更新对应端快照
pnpm test:web:update
pnpm test:mobile:update
pnpm test:chat:update

# 仅单元测试
pnpm exec vitest run --project @tdesign/react-test

# 覆盖率报告
pnpm -C packages/tdesign-react/test test:unit-coverage
pnpm -C packages/tdesign-mobile-react/test test:unit-coverage

# 生成对应端站点覆盖率数据（输出到 site/test-coverage.js）
pnpm -C packages/tdesign-react/test generate:coverage-badge
pnpm -C packages/tdesign-mobile-react/test generate:coverage-badge
```

### 5.2 测试文件位置

补用例先查对应端的已有单测，复用所属文件，禁止按功能拆文件。下表命名仅用于首份单测，具体规则见 [tdesign-component-test](../skills/tdesign-component-test/SKILL.md)。

| 类型 | 位置 | 命名 |
|------|------|------|
| Web 单测 | `packages/components/<component>/__tests__/` | `<component>.test.tsx` |
| Mobile 单测 | `packages/mobile-components/<component>/__tests__/` | `<component>.test.tsx` |
| Chat 单测 | `packages/pro-components/chat/<component>/` 下的 `__tests__/` | `<component>.test.tsx` 或纯逻辑的 `.test.ts` |
| Chat CSR 快照 | `packages/tdesign-react-aigc/test/src/snap/csr.test.jsx` | — |
| CSR 快照 | `packages/tdesign-react/test/src/snap/csr.test.jsx`（Mobile：`packages/tdesign-mobile-react/test/src/snap/csr.test.jsx`） | — |
| SSR 快照 | `packages/tdesign-react/test/src/snap/ssr.test.jsx`（Mobile：`packages/tdesign-mobile-react/test/src/snap/ssr.test.jsx`） | — |
| 测试工具 | `internal/tests/` | — |
| 路径工具 | `internal/utils/` | — |
| 覆盖率生成脚本 | `packages/tdesign-react/test/scripts/generate-coverage.js`（Mobile：`packages/tdesign-mobile-react/test/scripts/generate-coverage.js`） | — |

### 5.3 路径别名

各端在 `packages/*/test/vitest.config.ts` 中按需配置别名，根 `vitest.config.ts` 汇总测试项目。下表列出主要源码映射；TypeScript 路径映射另见根 `tsconfig.json`，不要假定每个测试项目都提供所有别名。

| 别名 | 实际路径 |
|------|---------|
| `tdesign-react` | `./packages/components` |
| `tdesign-react/*` | `./packages/components/*` |
| `tdesign-mobile-react` | `./packages/mobile-components` |
| `@tdesign-react/chat` | `./packages/pro-components/chat` |
| `@tdesign/internal-tests` | `./internal/tests` |
| `@tdesign/internal-utils` | `./internal/utils` |
| `@common/js/*` | `./packages/common/js/*` |

## 6. 代码规范

### Commit 规范

使用 Conventional Commits：

```
<type>(<scope>): <subject>

# 示例
feat(button): 新增 loading 状态
fix(input): 修复输入框聚焦问题
chore: 更新依赖版本
docs(table): 补充 API 文档
style(dialog): 调整对话框圆角
```

### Lint

```bash
# 完整检查
pnpm lint      # TypeScript 类型检查 + ESLint

# 自动修复
pnpm lint:fix  # ESLint 自动修复
```
