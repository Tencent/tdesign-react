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
};
