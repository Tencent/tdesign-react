import React from 'react';
import glob from 'glob';
import MockDate from 'mockdate';
import { vi } from 'vitest';
import { normalizeIconMaskIds, render } from '@tdesign/internal-tests';
import { getWorkspaceRoot, joinWorkspaceRoot } from '@tdesign/internal-utils';

// 固定时间，当使用 new Date() 时，返回固定时间，防止“当前时间”的副作用影响，导致 snapshot 变更
MockDate.set('2020-12-28 00:00:00');

// chatbot / chat-engine 示例包含较多交互与异步逻辑，暂不纳入快照
const IGNORE_EXAMPLE_LIST = [
  'packages/pro-components/chat/attachments/_example/*.tsx',
  // 以下示例依赖远程 CDN / 浏览器全局 Chart / 随机样式类名，快照不稳定
  'packages/pro-components/chat/chat-markdown/_example/plugin.tsx',
  'packages/pro-components/chat/chat-markdown/_example/theme.tsx',
  'packages/pro-components/chat/chat-message/_example/custom.tsx',
  'packages/pro-components/chat/chatbot/_example/custom-content.tsx',
  'packages/pro-components/chat/chat-sender/_example/custom.tsx',
  // 无 default export，非独立示例
  'packages/pro-components/chat/chat-engine/_example/travel-actions.tsx',
];

function runTest() {
  const workspaceRoot = getWorkspaceRoot();
  const files = glob
    .sync('packages/pro-components/chat/**/_example/*.tsx', {
      cwd: workspaceRoot,
      ignore: IGNORE_EXAMPLE_LIST,
    })
    .sort();

  describe('csr snapshot test', () => {
    HTMLCanvasElement.prototype.getContext = vi.fn();

    files.forEach((file) => {
      it(`csr test ${file}`, async () => {
        const demo = await import(joinWorkspaceRoot(file));
        // omi 初始化时会将 window.HTMLElement 替换为匿名函数，补回 name 以让快照 DOM 序列化器识别元素
        if (typeof window.HTMLElement === 'function' && !window.HTMLElement.name) {
          Object.defineProperty(window.HTMLElement, 'name', {
            value: 'HTMLElement',
            configurable: true,
          });
        }
        const RealDemoComp = demo.default ? demo.default : demo;
        const { container } = render(<RealDemoComp />);
        normalizeIconMaskIds(container);
        expect(container).toMatchSnapshot();
      });
    });
  });
}

runTest();
