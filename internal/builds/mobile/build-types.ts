import { remove } from 'fs-extra';
import { globSync } from 'glob';
import { joinWorkspaceRoot, run } from '@tdesign/internal-utils';

const targets = ['es', 'esm', 'lib', 'cjs'] as const;

export const buildTypes = async () => {
  const tsconfig = joinWorkspaceRoot('tsconfig.mobile.build.json');
  await Promise.all(
    targets.map(async (target) => {
      const outDir = joinWorkspaceRoot('packages/tdesign-mobile-react', target);
      await run(`tsc --emitDeclarationOnly -d -p ${tsconfig} --outDir ${outDir}`);
    }),
  );

  // 所有产物的 style 目录不生成声明文件
  const styleDeclarations = targets.flatMap((target) =>
    globSync(joinWorkspaceRoot('packages/tdesign-mobile-react', target, '**/style/*.d.ts')),
  );
  await Promise.all(styleDeclarations.map((file) => remove(file)));

  // lib/cjs 无样式资产，style 目录一并移除
  const emptyStyleDirs = ['lib', 'cjs'].flatMap((target) =>
    globSync(joinWorkspaceRoot('packages/tdesign-mobile-react', target, '**/style')),
  );
  await Promise.all(emptyStyleDirs.map((dir) => remove(dir)));
};
