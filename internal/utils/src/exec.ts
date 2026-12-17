import { execaCommand } from 'execa';

import { getWorkspaceRoot } from './paths.ts';

import type { Options } from 'execa';

/**
 * 在 workspace 根目录下执行命令
 */
const run = async (command: string, options: Options = {}) => {
  const workspaceDir = getWorkspaceRoot();
  const { stdout, stderr } = await execaCommand(command, {
    cwd: workspaceDir,
    stdio: 'inherit',
    ...options,
  });

  return { stdout, stderr };
};

export { run };
