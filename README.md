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

English | [简体中文](./README-zh_CN.md)

This repository brings together the React component ecosystem of [TDesign](https://tdesign.tencent.com/): desktop and mobile component libraries, and AI chat components. Component implementations, documentation sites, shared test utilities, and build tooling are developed in one workspace.

## Packages

Choose a package for your application. The repository root is a private workspace; install the published packages below in your project.

| Package                                                                      | Description        | Documentation                                       |
| ---------------------------------------------------------------------------- | ------------------ | --------------------------------------------------- |
| [`tdesign-react`](https://www.npmjs.com/package/tdesign-react)               | Desktop components | [Desktop](https://tdesign.tencent.com/react/)       |
| [`tdesign-mobile-react`](https://www.npmjs.com/package/tdesign-mobile-react) | Mobile components  | [Mobile](https://tdesign.tencent.com/mobile-react/) |
| [`@tdesign-react/chat`](https://www.npmjs.com/package/@tdesign-react/chat)   | AI chat components | [Chat](https://tdesign.tencent.com/react-chat/)     |

## Built for React

- **Desktop and mobile interactions** — separate component libraries for each platform, built around the TDesign design language.
- **TypeScript APIs** — typed component props and exported declarations for application development.
- **Themes and dark mode** — shared design tokens and styles, with [theme customization](https://tdesign.tencent.com/react/custom-theme) and [dark mode](https://tdesign.tencent.com/react/dark-mode).
- **Internationalization and global configuration** — built-in locale resources and ConfigProvider support for component language and defaults.
- **Flexible imports** — named exports for tree-shaking and multiple build outputs for different style and bundler requirements.
- **AI chat interfaces** — ChatBot for a complete chat interface, with ChatEngine React hooks and individual components for custom layouts.

## Quick start

### Desktop

In an existing React project, install the desktop package:

```bash
npm install tdesign-react
```

Import a component and the shared styles:

```tsx
import React from "react";
import { Button } from "tdesign-react";
import "tdesign-react/es/style/index.css";

export default function App() {
  return <Button theme="primary">Hello TDesign</Button>;
}
```

See the [getting started guide](https://tdesign.tencent.com/react/getting-started) for import options and React 19 integration. The package provides multiple build outputs; see the [bundle guide](https://github.com/Tencent/tdesign/blob/main/docs/develop-install.md) for their differences.

For a complete application scaffold, explore [TDesign Starter](https://tdesign.tencent.com/starter/react/).

### Mobile and Chat

Install the package that matches your application:

```bash
# Mobile UI
npm install tdesign-mobile-react

# AI chat UI
npm install @tdesign-react/chat
```

Follow the [Mobile guide](https://tdesign.tencent.com/mobile-react/getting-started) or [Chat guide](https://tdesign.tencent.com/react-chat/getting-started) for component usage, required styles, and React version requirements.

### Browser support

See the [desktop browser compatibility guide](https://github.com/Tencent/tdesign/wiki/Browser-Compatibility). Check the documentation for your chosen package and the browser features used by your application when targeting mobile or chat interfaces.

## Repository architecture

The workspace separates component source from package entry points, documentation sites, and test projects. Shared styles, design tokens, framework-independent utilities, and documentation resources are maintained in the `tdesign-common` Git submodule.

```text
tdesign-react/
├── packages/
│   ├── components/             # Desktop component source, examples, and tests
│   ├── mobile-components/      # Mobile component source, examples, and tests
│   ├── pro-components/chat/    # Chat components and ChatEngine React integration
│   ├── common/                 # tdesign-common Git submodule
│   ├── ai-core/                # Framework-independent AI SDK submodule; separate workspace
│   ├── tdesign-react/          # Desktop package entry points, site, and test project
│   ├── tdesign-mobile-react/   # Mobile package entry points, site, and test project
│   └── tdesign-react-aigc/     # Chat package entry points, site, and test project
├── internal/
│   ├── tests/                  # Shared test utilities
│   └── utils/                  # Internal path utilities
└── script/                     # Library builds, maintenance, and code generation
```

The workspace uses **pnpm workspaces** for package management, **Vite** for component documentation sites, **Rollup** for component library builds, and **Vitest + Testing Library** for component testing.

For component fixes, start in `packages/components`, `packages/mobile-components`, or `packages/pro-components/chat`. For shared styles and design tokens, see `packages/common`. The `ai-core` submodule has its own workspace; React Chat currently imports core engine APIs through `@tdesign/web-components-chat`.

## Local development

Use **Node.js 22**, as specified in [`.node-version`](./.node-version), and **pnpm 10**. The root [`package.json`](./package.json) pins the pnpm version. These are repository development requirements; application runtime requirements depend on the package you use.

```bash
git clone https://github.com/Tencent/tdesign-react.git
cd tdesign-react

# Initialize the shared resources and AI SDK submodules
pnpm run init
pnpm install

# Start the desktop documentation site
pnpm run dev
```

Run the following commands from the repository root:

| Target  | Development           | Build                   | Tests                  |
| ------- | --------------------- | ----------------------- | ---------------------- |
| Desktop | `pnpm run dev`        | `pnpm run build`        | `pnpm run test:web`    |
| Mobile  | `pnpm run dev:mobile` | `pnpm run build:mobile` | `pnpm run test:mobile` |
| Chat    | `pnpm run dev:aigc`   | `pnpm run build:aigc`   | `pnpm run test:chat`   |

Run `pnpm run lint` for type and lint checks. See the [desktop testing guide](./packages/tdesign-react/test/README.md) for focused test commands, and [Contributing](./CONTRIBUTING.md) for component development and submodule collaboration.

## TDesign ecosystem

Explore other TDesign implementations: [Vue 3](https://github.com/Tencent/tdesign-vue-next), [Vue 2](https://github.com/Tencent/tdesign-vue), [WeChat Mini Program](https://github.com/Tencent/tdesign-miniprogram), and [Flutter](https://github.com/Tencent/tdesign-flutter).

## Contributing

Bug reports, documentation improvements, tests, and component contributions are welcome. Read [Contributing](./CONTRIBUTING.md) and the [Code of Conduct](./CODE_OF_CONDUCT.md) before opening a [pull request](https://github.com/Tencent/tdesign-react/pulls). For agent-assisted contributions, start with [AGENTS.md](./AGENTS.md).

### Contributors

<a href="https://openomy.app/github/tencent/tdesign-react" target="_blank" style="display: block; width: 100%;" align="center">
  <img src="https://openomy.app/svg?repo=tencent/tdesign-react&chart=bubble&latestMonth=12" alt="Contribution Leaderboard" style="display: block; width: 100%;" />
</a>

## Feedback and community

Report bugs and feature requests through [GitHub Issues](https://github.com/Tencent/tdesign-react/issues). Include the affected package, version, and a minimal reproduction to help us investigate.

Scan the QR code to join the TDesign React user group:

<img src="https://raw.githubusercontent.com/Tencent/tdesign/main/packages/site-components/src/images/groups/react-group.png" width="200" alt="TDesign React user group QR code" />

## License

Released under the [MIT License](./LICENSE).
