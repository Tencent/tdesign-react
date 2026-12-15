# 测试规范

## 单元测试

```bash
# Web 组件测试（单元 + 快照）
pnpm test:web

# Mobile 组件测试（单元 + 快照）
pnpm test:mobile

# Chat 组件测试
pnpm test:chat
```

## 测试目录

- Web 组件测试配置、setup 与快照：`packages/tdesign-react/test/`
- Mobile 组件测试配置、setup 与快照：`packages/tdesign-mobile-react/test/`
- Chat 组件测试配置：`packages/tdesign-react-aigc/test/`
- 共享测试工具：`internal/tests/`
- 路径工具：`internal/utils/`

各包的单元测试仍放在对应组件目录的 `__tests__/` 下；快照测试放在各包 `test/src/snap/` 下。
