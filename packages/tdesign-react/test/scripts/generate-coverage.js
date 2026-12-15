import camelCase from 'camelcase';
import DomParser from 'dom-parser';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const parser = new DomParser();

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const testRoot = path.resolve(scriptDir, '..');
const workspaceRoot = path.resolve(testRoot, '../../..');

const COVERAGE_INDEX_PATH = path.join(testRoot, 'coverage/index.html');
const COMPONENTS_INDEX_PATH = path.join(workspaceRoot, 'packages/components/index.ts');
const OUTPUT_PATH = path.join(workspaceRoot, 'packages/tdesign-react/site/test-coverage.js');

const COMPONENT_COVERAGE_PATH = /(?:^|\/)components\/([a-z0-9][a-z0-9-]*)$/;

function getPublishedComponentDirNames() {
  const content = fs.readFileSync(COMPONENTS_INDEX_PATH, 'utf8');
  const dirs = new Set();
  const exportPattern = /export\s+\*\s+from\s+['"]\.\/([^'"]+)['"]/g;
  let match = exportPattern.exec(content);
  while (match) {
    dirs.add(match[1]);
    match = exportPattern.exec(content);
  }
  return dirs;
}

function formatObjectKey(key) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : `'${String(key).replace(/'/g, "\\'")}'`;
}

function serializeCoverage(resultCoverage) {
  const keys = Object.keys(resultCoverage).sort((a, b) => a.localeCompare(b));
  const blocks = keys.map((key) => {
    const metrics = resultCoverage[key];
    return `  ${formatObjectKey(key)}: {
    statements: '${metrics.statements}',
    branches: '${metrics.branches}',
    functions: '${metrics.functions}',
    lines: '${metrics.lines}',
  }`;
  });

  return `export default {\n${blocks.join(',\n')},\n};\n`;
}

function formatWithPrettier(filePath) {
  execSync(`npx prettier --write --single-quote "${filePath}"`, {
    cwd: workspaceRoot,
    stdio: 'inherit',
  });
}

fs.readFile(COVERAGE_INDEX_PATH, 'utf8', (err, html) => {
  if (err) {
    console.info('please execute pnpm test:unit-coverage first!', err);
    return;
  }

  const dom = parser.parseFromString(html);
  const tds = dom.getElementsByTagName('td');
  const size = 10;
  const groups = Math.ceil(tds.length / size);

  const resultCoverage = {};
  const componentDirNames = getPublishedComponentDirNames();

  for (let i = 0; i < groups; i++) {
    const item = tds.slice(i * size, (i + 1) * size);
    const dataVal = item[0]?.getAttribute('data-value');
    if (!dataVal) continue;

    const match = dataVal.match(COMPONENT_COVERAGE_PATH);
    if (!match) continue;

    const dirName = match[1];
    if (!componentDirNames.has(dirName)) continue;

    const key = camelCase(dirName);
    resultCoverage[key] = {
      statements: `${item[2].getAttribute('data-value')}%`,
      branches: `${item[4].getAttribute('data-value')}%`,
      functions: `${item[6].getAttribute('data-value')}%`,
      lines: `${item[8].getAttribute('data-value')}%`,
    };
  }

  fs.writeFileSync(OUTPUT_PATH, serializeCoverage(resultCoverage));
  formatWithPrettier(OUTPUT_PATH);
  console.info('successful re-generate coverage');
});
