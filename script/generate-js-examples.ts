/**
 * 自动将 _example 中的 TSX 示例编译为普通 JSX 版本，
 * 输出到同级的 _example-js 目录。
 *
 * 用法: tsx script/generate-js-examples.ts
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { transform } from 'esbuild';
import * as prettier from 'prettier';

const ROOT_DIR = join(__dirname, '..');
const EXAMPLE_ROOTS = [
  join(ROOT_DIR, 'packages', 'components'),
  join(ROOT_DIR, 'packages', 'pro-components', 'chat'),
];

let prettierConfig: prettier.Options = {};

/**
 * 去掉 TS 类型标注，保留 JSX
 */
async function transformExample(source: string, filePath: string): Promise<string> {
  const { code } = await transform(source, {
    loader: 'tsx',
    jsx: 'preserve',
    charset: 'utf8',
    tsconfigRaw: {
      compilerOptions: {
        jsx: 'preserve',
        // 保留 JSX 依赖的 React 导入（如 import React from 'react'）
        verbatimModuleSyntax: true,
      },
    },
  });

  try {
    return await prettier.format(code, { ...prettierConfig, parser: 'babel' });
  } catch {
    console.warn(`\x1B[33m[generate-js-examples]\x1B[0m prettier 格式化失败: ${filePath}`);
    return code;
  }
}

/**
 * 递归收集目录下所有 _example 目录
 */
function collectExampleDirs(dir: string, result: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === 'node_modules' || entry.name.startsWith('.')) continue;

    const fullPath = join(dir, entry.name);
    if (entry.name === '_example') {
      result.push(fullPath);
    } else {
      collectExampleDirs(fullPath, result);
    }
  }
  return result;
}

/**
 * 递归收集目录下所有 .tsx 文件
 */
function collectTsxFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsxFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      files.push(fullPath);
    }
  }
  return files;
}

/**
 * 主流程
 */
async function main() {
  const startTime = Date.now();
  prettierConfig = (await prettier.resolveConfig(ROOT_DIR)) || {};

  let totalFiles = 0;
  let transformedFiles = 0;
  let skippedFiles = 0;

  const exampleDirs = EXAMPLE_ROOTS.filter(existsSync).flatMap((root) => collectExampleDirs(root));
  console.log(`\x1B[36m[generate-js-examples]\x1B[0m 开始处理 ${exampleDirs.length} 个示例目录...`);

  for (const exampleDir of exampleDirs) {
    const jsExampleDir = join(dirname(exampleDir), '_example-js');

    // 清理旧的 _example-js 目录
    if (existsSync(jsExampleDir)) {
      rmSync(jsExampleDir, { recursive: true, force: true });
    }

    const tsxFiles = collectTsxFiles(exampleDir);
    if (tsxFiles.length === 0) continue;

    for (const tsxPath of tsxFiles) {
      totalFiles++;
      const source = readFileSync(tsxPath, 'utf-8');
      const relativePath = relative(exampleDir, tsxPath).replace(/\.tsx$/, '.jsx');
      const targetPath = join(jsExampleDir, relativePath);
      const targetDir = dirname(targetPath);

      try {
        const transformed = await transformExample(source, tsxPath);
        mkdirSync(targetDir, { recursive: true });
        writeFileSync(targetPath, transformed, 'utf-8');

        if (transformed !== source) {
          transformedFiles++;
        } else {
          skippedFiles++;
        }
      } catch (err) {
        console.error(`\x1B[31m[generate-js-examples]\x1B[0m 转换失败: ${tsxPath}`);
        console.error(err);
        mkdirSync(targetDir, { recursive: true });
        writeFileSync(targetPath, source, 'utf-8');
        skippedFiles++;
      }
    }
  }

  const elapsed = Date.now() - startTime;
  console.log(
    `\x1B[32m[generate-js-examples]\x1B[0m 完成! ` +
      `共 ${totalFiles} 个文件, ` +
      `${transformedFiles} 个已转换, ` +
      `${skippedFiles} 个无需转换, ` +
      `耗时 ${elapsed}ms`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
