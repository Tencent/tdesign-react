import { existsSync } from 'node:fs';
import { dirname, posix, win32 } from 'node:path';

const normalizePathRegExp = new RegExp(`\\${win32.sep}`, 'g');

/**
 * @description 归一化路径，将 windows 风格的路径转换为 posix 风格的路径
 */
const toPosixPath = (filename) => filename.replace(normalizePathRegExp, posix.sep);

/**
 * @description POSIX 风格的路径解析，只能处理相对路径
 */
const resolvePosix = (...paths) => toPosixPath(posix.resolve(...paths));

/**
 * @description POSIX 风格的路径拼接
 */
const joinPosix = (...paths) => toPosixPath(posix.join(...paths));

export { resolvePosix, joinPosix };

/**
 * 通过向上查找 pnpm-workspace.yaml 获取 workspace 根目录
 */
export const getWorkspaceRoot = () => {
  let dir = process.cwd();
  while (dir !== '/' && dir !== '') {
    if (existsSync(`${dir}/pnpm-workspace.yaml`)) {
      return toPosixPath(dir);
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('Could not find workspace root');
};

// packages
export const getPackagesRoot = () => joinPosix(getWorkspaceRoot(), 'packages');

// internal
export const getInternalRoot = () => joinPosix(getWorkspaceRoot(), 'internal');

// packages/common
export const getCommonRoot = () => joinPosix(getPackagesRoot(), 'common');

// packages/components
export const getComponentsRoot = () => joinPosix(getPackagesRoot(), 'components');

// packages/pro-components
export const getProComponentsRoot = () => joinPosix(getPackagesRoot(), 'pro-components');

// packages/pro-components/chat
export const getProComponentsChatRoot = () => joinPosix(getProComponentsRoot(), 'chat');

// packages/tdesign-react
export const getTdesignReactRoot = () => joinPosix(getPackagesRoot(), 'tdesign-react');

// packages/tdesign-react-aigc
export const getTdesignReactAigcRoot = () => joinPosix(getPackagesRoot(), 'tdesign-react-aigc');

// packages/mobile-components
export const getMobileComponentsRoot = () => joinPosix(getPackagesRoot(), 'mobile-components');

// packages/tdesign-mobile-react
export const getTdesignMobileReactRoot = () => joinPosix(getPackagesRoot(), 'tdesign-mobile-react');

// join*
export const joinWorkspaceRoot = (...paths) => joinPosix(getWorkspaceRoot(), ...paths);

export const joinInternalRoot = (...paths) => joinPosix(getInternalRoot(), ...paths);

export const joinPackagesRoot = (...paths) => joinPosix(getPackagesRoot(), ...paths);

export const joinCommonRoot = (...paths) => joinPosix(getCommonRoot(), ...paths);

export const joinComponentsRoot = (...paths) => joinPosix(getComponentsRoot(), ...paths);

export const joinProComponentsRoot = (...paths) => joinPosix(getProComponentsRoot(), ...paths);

export const joinProComponentsChatRoot = (...paths) => joinPosix(getProComponentsChatRoot(), ...paths);

export const joinTdesignReactRoot = (...paths) => joinPosix(getTdesignReactRoot(), ...paths);

export const joinTdesignReactAigcRoot = (...paths) => joinPosix(getTdesignReactAigcRoot(), ...paths);

export const joinMobileComponentsRoot = (...paths) => joinPosix(getMobileComponentsRoot(), ...paths);

export const joinTdesignMobileReactRoot = (...paths) => joinPosix(getTdesignMobileReactRoot(), ...paths);

/**
 * @description 获取相对于 workspace 根目录的路径，以 '.' 开头
 */
export const getRelativeWorkspaceRootPath = (absolutePath) => {
  const workspaceRoot = getWorkspaceRoot();
  if (!absolutePath.startsWith(workspaceRoot)) {
    throw new Error('path is not a workspaceRoot path');
  }
  return absolutePath.replace(workspaceRoot, '.');
};
