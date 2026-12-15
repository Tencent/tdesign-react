import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import pkg from '../../tdesign-react/package.json';

const chatRoot = fileURLToPath(new URL('../../pro-components/chat', import.meta.url));
const componentsRoot = fileURLToPath(new URL('../../components', import.meta.url));
const internalTestsRoot = fileURLToPath(new URL('../../../internal/tests', import.meta.url));

export default defineConfig({
  define: {
    __VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    dedupe: ['dayjs'],
    // TODO: use joinProComponentsChatRoot() after @tdesign/internal-utils can be loaded correctly by the Chat Vitest ESM config.
    alias: {
      'tdesign-react/es': componentsRoot,
      'tdesign-react': componentsRoot,
      '@tdesign-react/chat': chatRoot,
      '@test/utils': internalTestsRoot,
    },
  },
  test: {
    name: '@tdesign/react-aigc-test',
    include: [`${chatRoot}/**/__tests__/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}`],
    globals: true,
    environment: 'jsdom',
    testTimeout: 16000,
    testTransformMode: {
      web: ['\\.[jt]sx$'],
    },
  },
});
