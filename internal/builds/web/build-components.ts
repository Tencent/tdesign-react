import fs from 'fs-extra';
import { globSync } from 'glob';
import { join } from 'node:path';
import { rollup } from 'rollup';
import analyzer from 'rollup-plugin-analyzer';
import copyPlugin from 'rollup-plugin-copy';
import esbuild from 'rollup-plugin-esbuild';
import ignoreImport from 'rollup-plugin-ignore-import';
import multiInput from 'rollup-plugin-multi-input';
import postcss from 'rollup-plugin-postcss';
import staticImportPlugin from 'rollup-plugin-static-import';
import styles from 'rollup-plugin-styles';
import { terser } from 'rollup-plugin-terser';
import { DEFAULT_EXTENSIONS } from '@babel/core';
import { babel } from '@rollup/plugin-babel';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import nodeResolve from '@rollup/plugin-node-resolve';
import replace from '@rollup/plugin-replace';
import url from '@rollup/plugin-url';
import { joinCommonRoot, joinComponentsRoot, joinTdesignReactRoot, joinWorkspaceRoot } from '@tdesign/internal-utils';

import type { Plugin } from 'rollup';

const { copy, readFile, readJsonSync, remove, writeFile } = fs;
const staticImport = staticImportPlugin.default;

const componentsRoot = joinComponentsRoot();
const pkg = readJsonSync(joinTdesignReactRoot('package.json'));

const name = 'tdesign';
const externalDeps = Object.keys(pkg.dependencies || {});
const externalPeerDeps = Object.keys(pkg.peerDependencies || {});
const banner = `/**
 * ${name} v${pkg.version}
 * (c) ${new Date().getFullYear()} ${pkg.author}
 * @license ${pkg.license}
 */
`;

const input = joinComponentsRoot('index-lib.ts');
const inputList = [
  joinComponentsRoot('**/*.ts'),
  joinComponentsRoot('**/*.jsx'),
  joinComponentsRoot('**/*.tsx'),
  `!${joinComponentsRoot('_util/react-19-adapter.ts')}`, // 单独处理 external
  `!${joinComponentsRoot('**/_example')}`,
  `!${joinComponentsRoot('**/_example-js')}`,
  `!${joinComponentsRoot('**/*.d.ts')}`,
  `!${joinComponentsRoot('**/__tests__')}`,
  `!${joinComponentsRoot('**/_usage')}`,
];

const getPlugins = ({
  env,
  isProd = false,
  ignoreLess = true,
  extractOneCss = false,
  extractMultiCss = false,
}: {
  env?: string;
  isProd?: boolean;
  ignoreLess?: boolean;
  extractOneCss?: boolean;
  extractMultiCss?: boolean;
} = {}): Plugin[] => {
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
      tsconfig: joinWorkspaceRoot('tsconfig.build.json'),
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
        __VERSION__: JSON.stringify(pkg.version),
      },
    }),
  ];

  // css
  if (extractOneCss) {
    plugins.push(
      postcss({
        extract: `${isProd ? `${name}.min` : name}.css`,
        minimize: isProd,
        sourceMap: true,
        extensions: ['.sass', '.scss', '.css', '.less'],
      }),
    );
  } else if (extractMultiCss) {
    plugins.push(
      staticImport({
        baseDir: componentsRoot,
        include: [joinComponentsRoot('**/style/css.js')],
      }),
      ignoreImport({
        include: [joinComponentsRoot('*/style/*')],
        body: 'import "./css.js";',
      }),
    );
  } else if (ignoreLess) {
    plugins.push(ignoreImport({ include: [joinWorkspaceRoot('**/*.less')] }));
  } else {
    plugins.push(
      staticImport({
        baseDir: componentsRoot,
        include: [joinComponentsRoot('**/style/index.js')],
      }),
      staticImport({
        baseDir: joinCommonRoot(),
        include: [joinCommonRoot('style/web/**/*.less')],
      }),
      ignoreImport({
        include: [joinComponentsRoot('*/style/*')],
        body: 'import "./style/index.js";',
      }),
    );
  }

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

/** 单独导出 reset.css 到 dist 目录，兼容旧版本样式 */
const buildResetCss = async () => {
  const bundle = await rollup({
    input: joinCommonRoot('style/web/_reset.less'),
    plugins: [postcss({ extract: true })],
  });
  await bundle.write({
    banner,
    file: joinTdesignReactRoot('dist/reset.css'),
  });
  await bundle.close();
};

/** 适配 React 19 的 adapter，写完后复制到 lib/esm 对应目录 */
function postWritePlugin(): Plugin {
  return {
    name: 'post-write-plugin',
    async writeBundle(outputOptions) {
      const outputDir = outputOptions.dir;
      if (!outputDir) return;

      const filePath = join(outputDir, 'react-19-adapter.js');
      await Promise.all(
        [
          joinTdesignReactRoot('lib/_util/react-19-adapter.js'),
          joinTdesignReactRoot('esm/_util/react-19-adapter.js'),
        ].map((dest) => copy(filePath, dest)),
      );
    },
  };
}

const buildAdapter = async () => {
  const input = joinComponentsRoot('_util/react-19-adapter.ts');
  const external = ['react-dom', './react-render'];

  const esBundle = await rollup({
    input,
    external,
    plugins: [postWritePlugin()],
  });
  await esBundle.write({
    banner,
    dir: joinTdesignReactRoot('es/_util/'),
    format: 'esm',
  });
  await esBundle.close();

  const cjsBundle = await rollup({
    input,
    external,
  });
  await cjsBundle.write({
    banner,
    dir: joinTdesignReactRoot('cjs/_util/'),
    format: 'cjs',
  });
  await cjsBundle.close();
};

/** 清理产物目录 */
export const deleteOutput = async () => {
  const removes = ['es', 'esm', 'lib', 'cjs', 'dist'].map(async (filePath) => remove(joinTdesignReactRoot(filePath)));
  await Promise.all(removes);
};

/** 按需加载组件产物（es/esm/lib/cjs）与 umd 产物 */
export const buildComponents = async () => {
  await deleteOutput();

  // css：单独抽取组件样式
  const cssBundle = await rollup({
    input: [joinComponentsRoot('**/style/index.js')],
    plugins: [multiInput({ relative: componentsRoot }), styles({ mode: 'extract' })],
  });
  await cssBundle.write({
    banner,
    dir: joinTdesignReactRoot('es'),
    sourcemap: true,
    assetFileNames: '[name].css',
  });
  await cssBundle.close();

  // 按需加载组件 不带 css 样式
  const libBundle = await rollup({
    input: inputList.concat(`!${joinComponentsRoot('index-lib.ts')}`),
    external: externalDeps.concat(externalPeerDeps),
    plugins: [multiInput({ relative: componentsRoot }), ...getPlugins()],
  });
  await libBundle.write({
    banner,
    dir: joinTdesignReactRoot('lib/'),
    format: 'esm',
    sourcemap: true,
    chunkFileNames: '_chunks/dep-[hash].js',
  });
  await libBundle.close();

  // commonjs 导出规范，不带 css 样式
  const cjsExternalException = ['lodash-es'];
  const cjsExternal = externalDeps.concat(externalPeerDeps).filter((value) => !cjsExternalException.includes(value));
  const cjsBundle = await rollup({
    input: inputList,
    external: cjsExternal,
    plugins: [multiInput({ relative: componentsRoot }), ...getPlugins()],
  });
  await cjsBundle.write({
    banner,
    dir: joinTdesignReactRoot('cjs/'),
    format: 'cjs',
    sourcemap: true,
    exports: 'named',
    chunkFileNames: '_chunks/dep-[hash].js',
  });
  await cjsBundle.close();

  // 按需加载组件 带 css 样式
  const esBundle = await rollup({
    input: inputList.concat(`!${joinComponentsRoot('index-lib.ts')}`),
    // 为了保留 style/css.js
    treeshake: false,
    external: externalDeps.concat(externalPeerDeps),
    plugins: [multiInput({ relative: componentsRoot }), ...getPlugins({ extractMultiCss: true })],
  });
  await esBundle.write({
    banner,
    dir: joinTdesignReactRoot('es/'),
    format: 'esm',
    sourcemap: true,
    chunkFileNames: '_chunks/dep-[hash].js',
  });
  await esBundle.close();

  // 按需加载组件 带原始 less 文件，可定制主题
  const esmBundle = await rollup({
    input: inputList.concat(`!${joinComponentsRoot('index-lib.ts')}`),
    // 为了保留 style/index.js
    treeshake: false,
    external: externalDeps.concat(externalPeerDeps),
    plugins: [
      multiInput({ relative: componentsRoot }),
      copyPlugin({
        targets: [
          {
            src: joinCommonRoot('style/web/**/*.less'),
            dest: joinTdesignReactRoot('esm/common'),
            rename: (_name, _ext, fullPath) => `${fullPath.replace(joinCommonRoot(), '')}`,
          },
        ],
        verbose: true,
      }),
      ...getPlugins({ ignoreLess: false }),
    ],
  });
  await esmBundle.write({
    banner,
    dir: joinTdesignReactRoot('esm/'),
    format: 'esm',
    sourcemap: true,
    chunkFileNames: '_chunks/dep-[hash].js',
  });
  await esmBundle.close();

  // umd
  const umdBundle = await rollup({
    input,
    external: externalPeerDeps,
    plugins: [...getPlugins({ env: 'development', extractOneCss: true }), analyzer({ limit: 5, summaryOnly: true })],
  });
  await umdBundle.write({
    name: 'TDesign',
    banner,
    format: 'umd',
    exports: 'named',
    globals: { react: 'React' },
    sourcemap: true,
    file: joinTdesignReactRoot(`dist/${name}.js`),
  });
  await umdBundle.close();

  // umd min
  const umdMinBundle = await rollup({
    input,
    external: externalPeerDeps,
    plugins: getPlugins({ isProd: true, extractOneCss: true, env: 'production' }),
  });
  await umdMinBundle.write({
    name: 'TDesign',
    banner,
    format: 'umd',
    exports: 'named',
    globals: { react: 'React' },
    sourcemap: true,
    file: joinTdesignReactRoot(`dist/${name}.min.js`),
  });
  await umdMinBundle.close();

  await buildResetCss();
  await buildAdapter();

  // 替代 bundle-override.js：修正 esm 产物中 common 样式的相对路径
  const styleFiles = globSync(joinTdesignReactRoot('esm/**/style/index.js'));
  const stylePathReg = /packages\/tdesign-react\/esm\/style/;
  await Promise.all(
    styleFiles.map(async (filePath) => {
      const content = await readFile(filePath, 'utf8');
      const isStylePath = stylePathReg.test(filePath);
      const rewritten = isStylePath
        ? content.replace(/\.\.\/\.\.\/common/g, '../common')
        : content.replace(/\.\.\/\.\.\/\.\.\/common/g, '../../common');
      await writeFile(filePath, rewritten, 'utf8');
    }),
  );
};
