# @tdesign/react

TDesign 的原子化 React 组件包，样式基于 Tailwind v4 与
`@tdesign/preset-tailwind` 设计 token。

## 目录结构

```
packages/
├── atomic/                    @tdesign/react 包
│   ├── components/            每个组件一个目录
│   │   ├── <name>/            <name>.tsx、<name>.variants.ts、index.ts
│   │   │   ├── _example/      用法示例
│   │   │   └── __test__/      行为测试
│   │   └── index.ts           汇总导出全部组件
│   ├── shared/                跨组件共享的 hooks 与工具
│   ├── index.ts               顶层导出
│   ├── env.d.ts               CSS 模块声明
│   ├── package.json           包声明（@tdesign/react）
│   ├── tsconfig.json          独立类型检查 project（tsc）
│   └── README.md
└── atomic-site/               最小可运行站点（验证原子类与 preset token 生成）
```

## 样式用法

```css
@import 'tailwindcss';
@import '@tdesign/preset-tailwind/v4.css';

/* 组件源码目录不在当前 CSS 同级时，显式纳入扫描 */
@source '../../atomic/components';
```

`layer-td` / `layer-td1` custom variant 由 preset 提供，组件类名（如
`layer-td:bg-brand`）依赖它们。

## 命令

```bash
# 单测（根 vitest.config.mts 的 include 覆盖 packages/atomic/**/__test__，jsdom）
pnpm exec vitest run packages/atomic

# site 构建（产物 CSS 可 grep 到 .layer-td\:bg-brand 等原子类与 --color-brand-* token）
pnpm -C packages/atomic-site build

# 类型检查（独立 project，tsc）
pnpm -C packages/atomic exec tsc --noEmit
```
