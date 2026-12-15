import { defineConfig } from 'vitest/config';
import {
  joinComponentsRoot,
  joinProComponentsChatRoot,
  joinTdesignReactRoot,
  joinWorkspaceRoot,
} from '@tdesign/internal-utils';

import pkg from '../package.json';

export default defineConfig({
  root: joinWorkspaceRoot(),
  define: {
    __VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    // 强制 dayjs 单实例，避免多版本并存时 dayjs.extend(插件) 作用的实例与运行时实例不一致
    dedupe: ['dayjs'],
    alias: {
      'tdesign-react/es': joinComponentsRoot(),
      'tdesign-react': joinComponentsRoot(),
      '@tdesign-react/chat': joinProComponentsChatRoot(),
      '@tdesign/internal-utils': joinWorkspaceRoot('internal/utils/tests.ts'),
    },
  },
  test: {
    name: '@tdesign/react-test',
    include:
      process.env.NODE_ENV === 'test-snap'
        ? [joinTdesignReactRoot('test/src/snap/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}')]
        : [joinComponentsRoot('**/__tests__/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}')],
    globals: true,
    environment: 'jsdom',
    testTimeout: 16000,
    testTransformMode: {
      web: ['\\.[jt]sx$'],
    },
    setupFiles: [joinTdesignReactRoot('test/src/setup.js')],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['packages/components/**/*.{ts,tsx}'],
      reportsDirectory: joinTdesignReactRoot('test/coverage'),
      exclude: [
        '**/__tests__/**',
        '**/*.{test,spec}.{ts,tsx}',
        '**/_example/**',
        '**/_example-js/**',
        '**/node_modules/**',
        'packages/pro-components/**',
      ],
    },
    typecheck: {
      tsconfig: joinWorkspaceRoot('tsconfig.vitest.json'),
    },
  },
});
