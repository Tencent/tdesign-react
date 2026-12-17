import fs from 'fs-extra';
import { globSync } from 'glob';
import { dirname, relative, sep } from 'node:path';
import { joinCommonRoot, joinWorkspaceRoot } from '@tdesign/internal-utils';

const { readFile, readJson, writeFile, writeJson } = fs;

const toPosix = (filePath: string) => filePath.split(sep).join('/');

/**
 * 替代 bundle-override.js：修正 esm 产物中 common 样式的相对路径。
 */
export const fixEsmStylePaths = async (esmRoot: string, pkgName: string) => {
  const styleFiles = globSync(`${esmRoot}/**/style/index.js`);
  const stylePathReg = new RegExp(`packages/${pkgName}/esm/style`);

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

/**
 * rollup-plugin-postcss 会把 sourcemap 的 sources 转成相对「构建时 CWD」的路径，
 * 而浏览器是按 map 文件所在目录解析 sources，导致 dist 下的 CSS map 全部指向不存在的路径。
 * 这里把每条 source 解析成绝对路径后，重写为相对 map 文件目录的路径。
 */
export const fixCssMapSources = async (distRoot: string, styleScope: 'web' | 'mobile') => {
  const styleRoot = joinCommonRoot('style', styleScope);
  const mapFiles = globSync(`${distRoot}/**/*.css.map`);

  /** sources 形如 ../../packages/common/style/... ，核心是自 packages/ 起的路径 */
  const resolveSource = (source: string): string | undefined => {
    const pkgIndex = source.indexOf('packages/');
    if (pkgIndex !== -1) {
      const fromWorkspace = joinWorkspaceRoot(source.slice(pkgIndex));
      if (fs.existsSync(fromWorkspace)) return fromWorkspace;
    }
    if (!source.includes('/')) {
      const candidates = [
        `${styleRoot}/theme/${source}`,
        `${styleRoot}/${source}`,
        ...globSync(`${styleRoot}/**/${source}`),
      ];
      return candidates.find((candidate) => fs.existsSync(candidate));
    }
    return undefined;
  };

  await Promise.all(
    mapFiles.map(async (mapFile) => {
      const cssMap = await readJson(mapFile);
      const mapDir = dirname(mapFile);

      cssMap.sources = cssMap.sources.map((source: string) => {
        const resolved = resolveSource(source);
        return resolved ? toPosix(relative(mapDir, resolved)) : source;
      });

      await writeJson(mapFile, cssMap);
    }),
  );
};
