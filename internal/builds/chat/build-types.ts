import { joinWorkspaceRoot, run } from '@tdesign/internal-utils';

export const buildTypes = async () => {
  const tsconfig = joinWorkspaceRoot('tsconfig.aigc.build.json');
  const outDir = joinWorkspaceRoot('packages/tdesign-react-aigc/es');
  await run(`tsc --emitDeclarationOnly -d -p ${tsconfig} --outDir ${outDir}`);
};
