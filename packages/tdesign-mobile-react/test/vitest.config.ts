import { defineConfig } from 'vitest/config';
import { joinMobileComponentsRoot, joinTdesignMobileReactRoot, joinWorkspaceRoot } from '@tdesign/internal-utils';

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
      'tdesign-mobile-react/es': joinMobileComponentsRoot(),
      'tdesign-mobile-react': joinMobileComponentsRoot(),
      '@tdesign/internal-tests': joinWorkspaceRoot('internal/tests/index.ts'),
    },
  },
  test: {
    name: '@tdesign/mobile-react-test',
    include:
      process.env.NODE_ENV === 'test-snap'
        ? [joinTdesignMobileReactRoot('test/src/snap/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}')]
        : [joinMobileComponentsRoot('**/__tests__/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}')],
    globals: true,
    environment: 'jsdom',
    testTimeout: 16000,
    testTransformMode: {
      web: ['\\.[jt]sx$'],
    },
    setupFiles: [joinTdesignMobileReactRoot('test/src/setup.js')],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['packages/mobile-components/**/*.{ts,tsx}'],
      reportsDirectory: joinTdesignMobileReactRoot('test/coverage'),
      exclude: [
        '**/__tests__/**',
        '**/*.{test,spec}.{ts,tsx}',
        '**/_example/**',
        '**/_example-js/**',
        '**/node_modules/**',
      ],
    },
  },
});
