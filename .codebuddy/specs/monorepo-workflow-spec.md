# TDesign Monorepo 工作流规范 (Monorepo Workflow Spec)

> 本规范定义 tdesign-react pnpm workspace monorepo 的日常开发、构建、测试工作流。

## 1. Workspace 配置

### pnpm-workspace.yaml

```yaml
packages:
  - 'packages/**'
  - 'internal/**'
  - 'test'
```

所有 `packages/` 子目录自动作为 workspace 包。内部包之间使用 `workspace:^` 协议引用。

### 包管理器

```bash
# 项目锁定 pnpm 版本
packageManager: pnpm@9.15.9

# 安装依赖（首次 clone 或更新后）
pnpm install

# 初始化子仓库
pnpm run init    # = git submodule init && git submodule update
```

## 2. packages/common（Git Submodule）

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

2. **更新 common 到最新**：
   ```bash
   git submodule update --init --remote
   # 或
   pnpm run init
   ```

3. **跨框架共享**：common 中的样式和 JS 工具被 React/Vue/小程序等多个框架实现共用，修改需谨慎评估影响。

### common 内部结构

```
packages/common/
├── style/web/
│   ├── components/              # 73 个组件的 Less 样式
│   │   ├── button/index.less
│   │   ├── input/index.less
│   │   └── ...
│   ├── _variables/              # Design Token 变量
│   │   ├── global.less          # 全局变量
│   │   └── component/           # 组件级变量
│   └── index.less               # 全量样式入口
├── js/                          # 跨框架公共 JS 工具
│   ├── tree/                    # Tree 数据结构
│   ├── upload/                  # Upload 工具
│   └── ...
└── docs/                        # 公共文档
    ├── api.md                   # API 设计规范源文档
    ├── css-naming.md            # CSS 命名规范源文档
    └── develop-install.md       # 构建安装规范源文档
```

## 3. 日常开发流程

### 3.1 基础组件开发

```bash
# 1. 启动站点开发服务
pnpm dev:web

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
pnpm dev:chat

# 2. 在 packages/pro-components/chat/ 下开发

# 3. 构建 AIGC 包
pnpm build:chat
```

### 3.3 新建组件

```bash
# 使用脚本初始化组件结构
pnpm run init:component

# 或手动创建，参考 .codebuddy/skills/tdesign-create-component/
```

## 4. 构建流程

### 4.1 基础组件构建

```bash
# 完整构建（清理 → Rollup 打包 → TypeScript 声明）
pnpm build:web

# 等同于执行（构建入口位于 internal/builds/web）：
#   1. pnpm -C internal/builds build:web
#   2. 清理产物 → rollup 程序化打包 → esm 路径重写 → tsc 生成 es/esm/cjs/lib 声明
```

**产物目录**：`packages/tdesign-react/{es,esm,lib,cjs,dist}/`

### 4.2 AIGC 组件构建

```bash
pnpm build:chat

# 等同于执行（构建入口位于 internal/builds/chat）：
#   1. pnpm -C internal/builds build:chat
#   2. rollup 程序化打包 es 产物 → tsc -p tsconfig.aigc.build.json 生成声明
```

**产物目录**：`packages/tdesign-react-aigc/es/`

### 4.3 站点构建

```bash
# 基础组件官网
pnpm -C packages/tdesign-react/site build

# Chat 组件官网
pnpm -C packages/tdesign-react-aigc/site build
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
vitest run --project @tdesign/react-test

# 覆盖率报告
pnpm -C packages/tdesign-react/test test:unit-coverage
pnpm -C packages/tdesign-mobile-react/test test:unit-coverage

# 生成对应端站点覆盖率数据（输出到 site/test-coverage.js）
pnpm -C packages/tdesign-react/test generate:coverage-badge
pnpm -C packages/tdesign-mobile-react/test generate:coverage-badge
```

### 5.2 测试文件位置

| 类型 | 位置 | 命名 |
|------|------|------|
| 单元测试 | `packages/components/<component>/__tests__/` | `vitest-*.test.tsx` |
| CSR 快照 | `packages/tdesign-react/test/src/snap/csr.test.jsx`（Mobile：`packages/tdesign-mobile-react/test/src/snap/csr.test.jsx`） | — |
| SSR 快照 | `packages/tdesign-react/test/src/snap/ssr.test.jsx`（Mobile：`packages/tdesign-mobile-react/test/src/snap/ssr.test.jsx`） | — |
| 测试工具 | `internal/tests/` | — |
| 路径工具 | `internal/utils/` | — |
| 覆盖率生成脚本 | `packages/tdesign-react/test/scripts/generate-coverage.js`（Mobile：`packages/tdesign-mobile-react/test/scripts/generate-coverage.js`） | — |

### 5.3 路径别名

Vitest 配置了以下别名：

| 别名 | 实际路径 |
|------|---------|
| `tdesign-react` | `./packages/components` |
| `tdesign-react/*` | `./packages/components/*` |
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
