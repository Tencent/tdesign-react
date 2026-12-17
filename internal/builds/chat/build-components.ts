import fs from 'fs-extra';
import { rollup } from 'rollup';
import analyzer from 'rollup-plugin-analyzer';
import esbuild from 'rollup-plugin-esbuild';
import multiInput from 'rollup-plugin-multi-input';
import styles from 'rollup-plugin-styles';
import { terser } from 'rollup-plugin-terser';
import { DEFAULT_EXTENSIONS } from '@babel/core';
import { babel } from '@rollup/plugin-babel';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import nodeResolve from '@rollup/plugin-node-resolve';
import replace from '@rollup/plugin-replace';
import url from '@rollup/plugin-url';
import { joinProComponentsChatRoot, joinTdesignReactAigcRoot, joinWorkspaceRoot } from '@tdesign/internal-utils';

import type { Plugin } from 'rollup';

const { readJsonSync, remove } = fs;

const chatRoot = joinProComponentsChatRoot();
const pkg = readJsonSync(joinTdesignReactAigcRoot('package.json'));
// 与旧配置一致，__VERSION__ 取自 tdesign-react 的版本号
const versionPkg = readJsonSync(joinWorkspaceRoot('packages/tdesign-react/package.json'));

const name = 'tdesign';
const externalDeps = Object.keys(pkg.dependencies || {});
const externalPeerDeps = Object.keys(pkg.peerDependencies || {});

// 分析模式配置
const isAnalyze = process.env.ANALYZE === 'true';

const banner = `/**
 * ${name} v${pkg.version}
 * (c) ${new Date().getFullYear()} ${pkg.author}
 * @license ${pkg.license}
 */
`;

const getAnalyzePlugins = (): Plugin[] => {
  if (!isAnalyze) return [];

  return [
    analyzer({
      limit: 10,
      summaryOnly: false,
      hideDeps: false,
      showExports: true,
    }),
  ];
};

const inputList = [
  joinProComponentsChatRoot('**/*.ts'),
  joinProComponentsChatRoot('**/*.tsx'),
  `!${joinProComponentsChatRoot('**/_example')}`,
  `!${joinProComponentsChatRoot('**/*.d.ts')}`,
  `!${joinProComponentsChatRoot('**/__tests__')}`,
  `!${joinProComponentsChatRoot('**/_usage')}`,
];

const getPlugins = ({ env, isProd = false }: { env?: string; isProd?: boolean } = {}): Plugin[] => {
  const plugins: Plugin[] = [
    nodeResolve({
      extensions: ['.mjs', '.js', '.json', '.node', '.ts', '.tsx'],
    }) as unknown as Plugin,
    commonjs(),
    esbuild({
      include: /\.[jt]sx?$/,
      target: 'esnext',
      minify: false,
      jsx: 'transform',
      jsxFactory: 'React.createElement',
      jsxFragment: 'React.Fragment',
      tsconfig: joinWorkspaceRoot('tsconfig.aigc.build.json'),
    }),
    babel({
      babelHelpers: 'runtime',
      extensions: [...DEFAULT_EXTENSIONS, '.ts', '.tsx'],
      configFile: joinWorkspaceRoot('babel.config.js'),
    }),
    json(),
    url(),
    replace({
      preventAssignment: true,
      values: {
        __VERSION__: JSON.stringify(versionPkg.version),
      },
    }),
  ];

  if (env) {
    plugins.push(
      replace({
        preventAssignment: true,
        values: {
          'process.env.NODE_ENV': JSON.stringify(env),
        },
      }),
    );
  }

  if (isProd) {
    plugins.push(
      terser({
        output: {
          /* eslint-disable */
          ascii_only: true,
          /* eslint-enable */
        },
      }),
    );
  }

  return plugins;
};

/** 清理产物目录 */
export const deleteOutput = async () => {
  await remove(joinTdesignReactAigcRoot('es'));
};

/** 按需加载组件产物（es）与样式 */
export const buildComponents = async () => {
  await deleteOutput();

  const external = (id: string) =>
    externalDeps.some((dep) => id === dep || id.startsWith(`${dep}/`)) ||
    externalPeerDeps.some((dep) => id === dep || id.startsWith(`${dep}/`));

  // 按需加载组件 带 css 样式
  const esBundle = await rollup({
    input: inputList,
    // 为了保留 style/css.js
    treeshake: false,
    external,
    plugins: [multiInput({ relative: chatRoot }), ...getPlugins(), ...getAnalyzePlugins()],
  });
  await esBundle.write({
    banner,
    dir: joinTdesignReactAigcRoot('es/'),
    format: 'esm',
    sourcemap: true,
    chunkFileNames: '_chunks/dep-[hash].js',
  });
  await esBundle.close();

  // 单独抽取组件样式
  const cssBundle = await rollup({
    input: [joinProComponentsChatRoot('style/index.js')],
    external: (id) => externalDeps.some((dep) => id === dep || id.startsWith(`${dep}/`)),
    plugins: [multiInput({ relative: chatRoot }), styles({ mode: 'extract' })],
  });
  await cssBundle.write({
    banner,
    dir: joinTdesignReactAigcRoot('es/'),
    sourcemap: true,
    assetFileNames: '[name].css',
  });
  await cssBundle.close();
};
