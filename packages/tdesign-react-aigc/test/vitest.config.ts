import { defineConfig } from 'vitest/config';
import {
  joinComponentsRoot,
  joinProComponentsChatRoot,
  joinTdesignReactAigcRoot,
  joinWorkspaceRoot,
} from '@tdesign/internal-utils';

import pkg from '../../tdesign-react/package.json';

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
    name: '@tdesign/react-aigc-test',
    include:
      process.env.NODE_ENV === 'test-snap'
        ? [joinTdesignReactAigcRoot('test/src/snap/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}')]
        : [joinProComponentsChatRoot('**/__tests__/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}')],
    globals: true,
    environment: 'jsdom',
    server: {
      deps: {
        inline: [/@tdesign\/web-components/, /@tdesign\/web-components-chat/, /tdesign-icons-web-components/],
      },
    },
    setupFiles: [joinTdesignReactAigcRoot('test/src/setup.js')],
    testTimeout: 16000,
    testTransformMode: {
      web: ['\\.[jt]sx$'],
    },
  },
});
